import { assertResolved, parseVueFile } from './props-program.mjs'
import { describeProp, literalDefault, patternDefaults, readPropsType, stringValues } from './props-types.mjs'

const unique = values => [...new Set(values)].sort()

function walk(ts, node, visit) {
  visit(node)
  ts.forEachChild(node, child => { walk(ts, child, visit) })
}

function callsTo(ts, node, name) {
  const calls = []
  walk(ts, node, child => {
    if (ts.isCallExpression(child) && child.expression.getText() === name) calls.push(child)
  })
  return calls
}

/** Symbol exported by the component file (or by the file a barrel sends it to). */
function exportedSymbol({ ts, program, checker }, path, exportName) {
  const module = checker.getSymbolAtLocation(program.getSourceFile(path))
  const symbol = module && checker.getExportsOfModule(module).find(s => s.getName() === exportName)
  if (!symbol) throw new Error(`"${exportName}" is not exported.`)
  return symbol.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(symbol) : symbol
}

function componentFunction(context, path, exportName) {
  const { ts, checker } = context
  const symbol = exportedSymbol(context, path, exportName)
  const signatures = checker.getTypeOfSymbol(symbol).getCallSignatures()
  if (signatures.length === 0) throw new Error('It is not a function component.')
  const declaration = signatures[0].getDeclaration()
  if (!declaration || !ts.isFunctionLike(declaration)) throw new Error('Its function has no declaration.')
  return { signatures, declaration }
}

/** Destructured defaults in the parameter and in `const { … } = props` inside the component. */
function functionDefaults(context, declaration, sources) {
  const { ts } = context
  const patterns = declaration.parameters.map(p => p.name).filter(ts.isObjectBindingPattern)
  if (declaration.body) {
    walk(ts, declaration.body, node => {
      if (!ts.isVariableDeclaration(node) || !ts.isObjectBindingPattern(node.name) || !node.initializer) return
      if (sources.includes(node.initializer.getText().replace(/ \?\? \{\}$/, ''))) patterns.push(node.name)
    })
  }
  return new Map(patterns.flatMap(pattern => [...patternDefaults(context, pattern).defaults]))
}

function withDefaults(props, defaults) {
  return props.map(prop => {
    const defaultValue = defaults.get(prop.name)
    return defaultValue === undefined ? prop : { ...prop, defaultValue }
  })
}

const callbackNames = props => unique(props.map(p => p.name).filter(name => /^on[A-Za-z]/.test(name)))

function merge({ props, picked, native }, extra = {}) {
  return { props: [...props, ...picked], events: callbackNames(props), slots: [], ...(native ? { native } : {}), ...extra }
}

/** React and Solid: the type of the function's first parameter. */
export function extractFunctionComponent(context, { path, exportName }) {
  const { checker } = context
  const { signatures, declaration } = componentFunction(context, path, exportName)
  if (signatures.length > 1) throw new Error('Overloaded components are not supported; use a union of props types.')
  const parameter = signatures[0].getParameters()[0]
  if (!parameter) return { props: [], events: [], slots: [] }
  const info = readPropsType(context, checker.getTypeOfSymbolAtLocation(parameter, declaration), declaration)
  const defaults = functionDefaults(context, declaration, [parameter.getName()])
  return merge({ ...info, props: withDefaults(info.props, defaults) })
}

/** Remix: `Handle<Props & { setup?: Setup }>`. Setup options are read once; other props on every render. */
export function extractRemix(context, { path, exportName }) {
  const { checker } = context
  const { signatures, declaration } = componentFunction(context, path, exportName)
  const handle = signatures[0].getParameters()[0]
  const propsSymbol = handle && checker.getTypeOfSymbolAtLocation(handle, declaration).getProperty('props')
  if (!propsSymbol) throw new Error('Its first parameter is not a Handle<Props>.')
  const name = handle.getName()
  const type = checker.getTypeOfSymbolAtLocation(propsSymbol, declaration)
  const render = readPropsType(context, type, declaration)
  const setupSymbol = type.getProperty('setup')
  const setup = setupSymbol
    ? readPropsType(context, checker.getNonNullableType(checker.getTypeOfSymbolAtLocation(setupSymbol, declaration)), declaration)
    : { props: [], picked: [] }

  const defaults = functionDefaults(context, declaration, [`${name}.props`, `${name}.props.setup`, 'props', 'setup'])
  const renderProps = render.props.filter(p => p.name !== 'setup')
  const setupNames = new Set(setup.props.map(p => p.name))
  const renderByName = new Map(renderProps.map(p => [p.name, p]))
  const props = withDefaults([
    ...setup.props.map(p => {
      const live = renderByName.get(p.name)
      return live ? { ...live, stage: 'both' } : { ...p, stage: 'setup' }
    }),
    ...renderProps.filter(p => !setupNames.has(p.name)).map(p => ({ ...p, stage: 'render' })),
  ], defaults)
  return merge({ props, picked: render.picked, native: render.native })
}

/** Vue: `defineProps`, `defineModel`, `defineEmits`, `defineSlots` and `<slot>` in the template. */
/** A Vue component without a template: `defineComponent({ props })` next to an `<Name>Props` interface. */
function extractVueDefinition(context, { path, exportName }) {
  const { ts, checker } = context
  const file = assertResolved(context, path)
  const declaration = file.statements.find(node => ts.isInterfaceDeclaration(node) && node.name.text === `${exportName}Props`)
  if (!declaration) throw new Error(`Export an interface ${exportName}Props next to the component.`)
  const info = readPropsType(context, checker.getTypeAtLocation(declaration), declaration)
  const defaults = new Map()
  const component = callsTo(ts, file, 'defineComponent').find(call => call.parent.name?.getText() === exportName)
  const props = component?.arguments[0]?.properties.find(property => property.name?.getText() === 'props')?.initializer
  for (const property of props?.properties ?? []) {
    const value = property.initializer?.properties?.find(item => item.name?.getText() === 'default')?.initializer
    const text = value && literalDefault(context, value)
    if (text !== undefined && text !== 'undefined') defaults.set(property.name.getText(), text)
  }
  return merge({ ...info, props: withDefaults(info.props, defaults) }, { events: [], slots: ['default'] })
}

export function extractVue(context, { path, exportName }) {
  if (path.endsWith('.ts')) return extractVueDefinition(context, { path, exportName })
  const { ts, checker, compilers } = context
  const file = assertResolved(context, path)
  const typeArgument = (call, macro) => {
    const node = call.typeArguments?.[0]
    if (!node) throw new Error(`${macro}() has no type argument.`)
    return node
  }

  let info = { props: [], picked: [] }
  const defaults = new Map()
  for (const call of callsTo(ts, file, 'defineProps')) {
    const node = typeArgument(call, 'defineProps')
    info = readPropsType(context, checker.getTypeFromTypeNode(node), node)
    if (ts.isVariableDeclaration(call.parent) && ts.isObjectBindingPattern(call.parent.name)) {
      for (const [key, value] of patternDefaults(context, call.parent.name).defaults) defaults.set(key, value)
    }
  }
  for (const call of callsTo(ts, file, 'withDefaults')) {
    const values = call.arguments[1]
    if (!values || !ts.isObjectLiteralExpression(values)) throw new Error('withDefaults() needs an object literal.')
    for (const property of values.properties) {
      if (!ts.isPropertyAssignment(property) || !('text' in property.name)) continue
      const text = literalDefault(context, property.initializer)
      if (text !== undefined) defaults.set(property.name.text, text)
    }
  }

  const props = new Map(withDefaults(info.props, defaults).map(p => [p.name, p]))
  const events = []
  for (const call of callsTo(ts, file, 'defineModel')) {
    const node = typeArgument(call, 'defineModel')
    const [first, second] = call.arguments
    const named = first && ts.isStringLiteral(first)
    const name = named ? first.text : 'modelValue'
    const options = named ? second : first
    const option = key => options && ts.isObjectLiteralExpression(options)
      ? options.properties.find(p => ts.isPropertyAssignment(p) && p.name.getText() === key)?.initializer
      : undefined
    props.set(name, describeProp(context, {
      name,
      type: checker.getTypeFromTypeNode(node),
      node,
      required: option('required')?.kind === ts.SyntaxKind.TrueKeyword,
      defaultValue: literalDefault(context, option('default')),
      bindable: true,
    }))
    events.push(`update:${name}`)
  }
  for (const call of callsTo(ts, file, 'defineEmits')) {
    const type = checker.getTypeFromTypeNode(typeArgument(call, 'defineEmits'))
    if (type.getCallSignatures().length > 0) throw new Error('defineEmits() must use the `{ name: [payload] }` form.')
    events.push(...checker.getPropertiesOfType(type).map(symbol => symbol.getName()))
  }
  // `foo` with an `update:foo` event works with `v-model:foo`, however the component declares it.
  for (const event of events) {
    const name = event.startsWith('update:') ? event.slice('update:'.length) : undefined
    const prop = name && props.get(name)
    if (prop) props.set(name, { ...prop, bindable: true })
  }

  const slots = callsTo(ts, file, 'defineSlots')
    .flatMap(call => checker.getPropertiesOfType(checker.getTypeFromTypeNode(typeArgument(call, 'defineSlots'))))
    .map(symbol => symbol.getName())
  const visit = node => {
    if (node.tag === 'slot') {
      const name = node.props.find(p => p.name === 'name')
      if (!node.props.some(p => p.name === 'bind' && p.arg?.content === 'name')) slots.push(name?.value.content ?? 'default')
    }
    for (const child of node.children ?? []) if (typeof child === 'object') visit(child)
  }
  const { template } = parseVueFile(compilers, path)
  if (template) visit(template.ast)

  return merge({ ...info, props: [...props.values()] }, { events: unique(events), slots: unique(slots) })
}

/** Svelte: the type and the destructuring pattern of `$props()`. `Snippet` props are slots. */
export function extractSvelte(context, { path }) {
  const { ts, checker } = context
  const file = assertResolved(context, path)
  const [call, second] = callsTo(ts, file, '$props')
  if (!call) return { props: [], events: [], slots: [] }
  const declaration = call.parent
  if (second || !ts.isVariableDeclaration(declaration)) throw new Error('$props() must be assigned once to a variable.')
  const node = declaration.type ?? call.typeArguments?.[0]
  if (!node) throw new Error('$props() has no type.')

  const info = readPropsType(context, checker.getTypeFromTypeNode(node), node)
  const { defaults, bindable } = ts.isObjectBindingPattern(declaration.name)
    ? patternDefaults(context, declaration.name)
    : { defaults: new Map(), bindable: new Set() }
  const isSnippet = prop => /^Snippet\b/.test(prop.type)
  const props = withDefaults(info.props.filter(p => !isSnippet(p)), defaults)
    .map(prop => bindable.has(prop.name) ? { ...prop, bindable: true } : prop)
  return merge({ ...info, props }, { slots: unique(info.props.filter(isSnippet).map(p => p.name)) })
}

function decoratorOptions(ts, declaration) {
  for (const decorator of ts.getDecorators(declaration) ?? []) {
    const call = decorator.expression
    if (!ts.isCallExpression(call) || !['Component', 'Directive'].includes(call.expression.getText())) continue
    const options = new Map()
    for (const property of call.arguments[0]?.properties ?? []) {
      if (ts.isPropertyAssignment(property)) options.set(property.name.getText(), property.initializer)
    }
    return options
  }
  throw new Error('It has no @Component or @Directive decorator.')
}

/** Angular: public members typed as signal inputs, models and outputs, inherited ones included. */
export function extractAngular(context, { path, exportName }) {
  const { ts, checker } = context
  const symbol = exportedSymbol(context, path, exportName)
  const declaration = symbol.valueDeclaration
  if (!declaration || !ts.isClassDeclaration(declaration)) throw new Error('It is not a class.')
  const options = decoratorOptions(ts, declaration)
  for (const unsupported of ['templateUrl', 'inputs', 'outputs', 'hostDirectives']) {
    if (options.has(unsupported)) throw new Error(`"${unsupported}" is not supported.`)
  }

  const props = []
  const events = []
  for (const member of checker.getPropertiesOfType(checker.getDeclaredTypeOfSymbol(symbol))) {
    const field = member.valueDeclaration
    if (!field || !ts.isPropertyDeclaration(field)) continue
    if (ts.getDecorators(field)?.some(d => /^@(?:Input|Output)\b/.test(d.getText()))) {
      throw new Error(`"${member.getName()}" uses a decorator; declare it with input() or output().`)
    }
    const type = checker.getTypeOfSymbolAtLocation(member, field)
    const kind = type.symbol?.getName() ?? type.aliasSymbol?.getName()
    if (!['InputSignal', 'InputSignalWithTransform', 'ModelSignal', 'OutputEmitterRef', 'OutputRef'].includes(kind)) continue
    if (ts.getCombinedModifierFlags(field) & (ts.ModifierFlags.Private | ts.ModifierFlags.Protected)) {
      throw new Error(`"${member.getName()}" is an input or output but not public.`)
    }

    const call = field.initializer && ts.isCallExpression(field.initializer) ? field.initializer : undefined
    const settings = call?.arguments.find((argument, index) => ts.isObjectLiteralExpression(argument)
      && (index > 0 || kind.startsWith('Output') || call.expression.getText().endsWith('.required')))
    const alias = settings?.properties.find(p => ts.isPropertyAssignment(p) && p.name.getText() === 'alias')?.initializer
    if (alias && !ts.isStringLiteral(alias)) throw new Error(`The alias of "${member.getName()}" is not a string literal.`)
    const name = alias?.text ?? member.getName()
    if (kind.startsWith('Output')) { events.push(name); continue }

    const required = Boolean(call?.expression.getText().endsWith('.required'))
    const [valueType] = checker.getTypeArguments(type)
    props.push(describeProp(context, {
      name,
      type: valueType,
      node: call?.typeArguments?.[0],
      required,
      defaultValue: required ? undefined : literalDefault(context, call?.arguments[0]),
      bindable: kind === 'ModelSignal',
    }))
    if (kind === 'ModelSignal') events.push(`${name}Change`)
  }

  let template = options.get('template')
  // Two components of one file can share a template constant.
  if (template && ts.isIdentifier(template)) template = resolveValue(context, template)?.initializer ?? template
  if (template && !ts.isStringLiteralLike(template)) throw new Error('Its template is not a plain string.')
  const slots = [...(template?.text ?? '').matchAll(/<ng-content\b([^>]*)>/g)]
    .map(([, attributes]) => /\bselect=(["'])(.*?)\1/.exec(attributes)?.[2] ?? 'default')
  const selector = options.get('selector')
  if (!selector || !ts.isStringLiteralLike(selector)) throw new Error('Its selector is not a string.')
  return { tagName: selector.text, props, events: unique(events), slots: unique(slots) }
}

// Code of the element itself: not the DOM library, a dependency or core.
const isWebSource = ({ coreRoot }, node) => {
  const { fileName } = node.getSourceFile()
  return !fileName.includes('/node_modules/') && !fileName.startsWith(coreRoot)
}

/** The class itself and its base classes inside the web package, nearest first. */
function classChain(context, declaration) {
  const { ts } = context
  const chain = []
  for (let current = declaration; current;) {
    chain.push(current)
    const base = current.heritageClauses?.find(c => c.token === ts.SyntaxKind.ExtendsKeyword)?.types[0]?.expression
    if (!base) break
    const next = resolveValue(context, base)
    if (!next || !isWebSource(context, next)) break // `HTMLElement` itself
    if (!ts.isClassDeclaration(next)) throw new Error(`Base class "${base.getText()}" is not a class.`)
    current = next
  }
  return chain
}

function resolveValue({ ts, checker }, node) {
  let symbol = checker.getSymbolAtLocation(node)
  if (symbol && symbol.flags & ts.SymbolFlags.Alias) symbol = checker.getAliasedSymbol(symbol)
  return symbol?.valueDeclaration
}

/** Strings in `observedAttributes`, following spreads of shared arrays and of the base class. */
function attributeNames(context, node) {
  const { ts } = context
  if (ts.isAsExpression(node) || ts.isSatisfiesExpression(node)) return attributeNames(context, node.expression)
  if (ts.isStringLiteral(node)) return [node.text]
  if (ts.isSpreadElement(node)) return attributeNames(context, node.expression)
  if (ts.isArrayLiteralExpression(node)) return node.elements.flatMap(element => attributeNames(context, element))
  if (ts.isIdentifier(node) || ts.isPropertyAccessExpression(node)) {
    const value = resolveValue(context, node)
    if (value?.initializer) return attributeNames(context, value.initializer)
  }
  throw new Error(`observedAttributes contains "${node.getText()}", which is not a list of strings.`)
}

/** Functions of the web package reachable from the element's classes, so shared helpers count for the elements that use them. */
function reachableCode(context, chain) {
  const { ts, checker } = context
  const seen = new Set(chain)
  const queue = [...chain]
  for (const node of queue) {
    walk(ts, node, child => {
      if (!ts.isCallExpression(child) && !ts.isNewExpression(child)) return
      const target = checker.getResolvedSignature(child)?.getDeclaration()
      if (!target?.body || seen.has(target) || !isWebSource(context, target)) return
      // A call to another element's method belongs to that element.
      if (ts.isClassLike(target.parent) && checker.getTypeAtLocation(target.parent).getProperty('connectedCallback') && !chain.includes(target.parent)) return
      seen.add(target)
      queue.push(target)
    })
  }
  return queue
}

/** Names of the custom events that this code dispatches, following `emit(name)` helpers to their callers. */
function dispatchedEvents(context, code) {
  const { ts, checker } = context
  const events = []
  const literals = node => {
    const type = checker.getTypeAtLocation(node)
    return (type.isUnion() ? type.types : [type]).filter(t => t.isStringLiteral()).map(t => t.value)
  }
  for (const root of code) {
    walk(ts, root, node => {
      if (!ts.isNewExpression(node) || node.expression.getText() !== 'CustomEvent' || !node.arguments?.[0]) return
      // `other.dispatchEvent(…)` is an event of another element.
      const dispatch = node.parent
      if (ts.isCallExpression(dispatch) && ts.isPropertyAccessExpression(dispatch.expression)
        && dispatch.expression.expression.kind !== ts.SyntaxKind.ThisKeyword
        && checker.getTypeAtLocation(dispatch.expression.expression).getProperty('connectedCallback')) return
      const [name] = node.arguments
      const found = literals(name)
      if (found.length > 0) { events.push(...found); return }
      const parameter = ts.isIdentifier(name) ? resolveValue(context, name) : undefined
      if (!parameter || !ts.isParameter(parameter)) throw new Error(`The event name "${name.getText()}" is not a string or a parameter.`)
      const index = parameter.parent.parameters.indexOf(parameter)
      for (const caller of code) {
        walk(ts, caller, call => {
          if (!ts.isCallExpression(call) || checker.getResolvedSignature(call)?.getDeclaration() !== parameter.parent) return
          const names = call.arguments[index] ? literals(call.arguments[index]) : []
          if (names.length === 0) throw new Error(`The event name in "${call.getText()}" is not a string.`)
          events.push(...names)
        })
      }
    })
  }
  return unique(events)
}

/** Every string that an expression can hold, following variables, `for…of` loops, templates and parameters to their callers. */
function possibleStrings(context, node, code, seen = new Set()) {
  const { ts, checker } = context
  const all = nodes => nodes.flatMap(child => possibleStrings(context, child, code, seen))
  if (ts.isStringLiteralLike(node)) return [node.text]
  if (ts.isAsExpression(node) || ts.isSatisfiesExpression(node) || ts.isParenthesizedExpression(node)) return all([node.expression])
  if (ts.isConditionalExpression(node)) return all([node.whenTrue, node.whenFalse])
  if (ts.isTemplateExpression(node)) {
    return node.templateSpans.reduce((texts, span) => {
      const parts = all([span.expression])
      return texts.flatMap(text => parts.map(part => text + part + span.literal.text))
    }, [node.head.text])
  }
  const type = checker.getTypeAtLocation(node)
  const types = type.isUnion() ? type.types : [type]
  if (types.every(t => t.isStringLiteral())) return types.map(t => t.value)

  const declaration = ts.isIdentifier(node) ? resolveValue(context, node) : undefined
  if (declaration && seen.has(declaration)) return []
  if (declaration) seen.add(declaration)
  if (declaration && ts.isParameter(declaration) && ts.isFunctionLike(declaration.parent)) {
    const index = declaration.parent.parameters.indexOf(declaration)
    const callers = []
    for (const root of code) {
      walk(ts, root, call => {
        if (ts.isCallExpression(call) && checker.getResolvedSignature(call)?.getDeclaration() === declaration.parent && call.arguments[index]) {
          callers.push(call.arguments[index])
        }
      })
    }
    if (callers.length > 0) return all(unique(callers))
  }
  // `for (const name of names)` and `for (const [name, other] of pairs)`.
  const [binding, position] = declaration && ts.isBindingElement(declaration)
    ? [declaration.parent.parent, declaration.parent.elements.indexOf(declaration)]
    : [declaration, undefined]
  if (binding && ts.isVariableDeclaration(binding)) {
    const loop = binding.parent.parent
    if (ts.isForOfStatement(loop)) {
      const [, method] = ts.isCallExpression(loop.expression) ? /^Object\.(entries|keys)$/.exec(loop.expression.expression.getText()) ?? [] : []
      if (method === 'keys' || (method === 'entries' && position === 0)) return objectKeys(context, loop.expression.arguments[0])
      return all(listElements(context, loop.expression).map(item => position === undefined ? item : listElements(context, item)[position]))
    }
    if (position === undefined && binding.initializer) return all([binding.initializer])
  }
  throw new Error(`The attribute name "${node.getText()}" cannot be read from the source.`)
}

function listElements(context, node) {
  const { ts } = context
  if (ts.isAsExpression(node) || ts.isSatisfiesExpression(node)) return listElements(context, node.expression)
  if (ts.isArrayLiteralExpression(node)) return node.elements.flatMap(item => ts.isSpreadElement(item) ? listElements(context, item.expression) : [item])
  const value = ts.isIdentifier(node) || ts.isPropertyAccessExpression(node) ? resolveValue(context, node) : undefined
  if (value?.initializer) return listElements(context, value.initializer)
  throw new Error(`"${node.getText()}" is not a list that can be read from the source.`)
}

function objectKeys(context, node) {
  const { ts } = context
  if (ts.isConditionalExpression(node)) return [node.whenTrue, node.whenFalse].flatMap(branch => objectKeys(context, branch))
  if (ts.isObjectLiteralExpression(node) && node.properties.every(p => p.name && !ts.isComputedPropertyName(p.name))) return node.properties.map(p => p.name.text)
  const value = ts.isIdentifier(node) ? resolveValue(context, node) : undefined
  if (value?.initializer) return objectKeys(context, value.initializer)
  throw new Error(`The keys of "${node.getText()}" cannot be read from the source.`)
}

/** Attributes read from the element without being observed, such as a starting value used once while building. */
function readAttributes(context, chain, code) {
  const { ts, checker } = context
  const names = []
  const isRead = node => ts.isCallExpression(node) && ts.isPropertyAccessExpression(node.expression)
    && ['getAttribute', 'hasAttribute'].includes(node.expression.name.text) && node.arguments[0]
  for (const declaration of chain) {
    walk(ts, declaration, node => {
      if (!ts.isCallExpression(node)) return
      if (isRead(node) && node.expression.expression.kind === ts.SyntaxKind.ThisKeyword) {
        names.push(...possibleStrings(context, node.arguments[0], code))
      }
      // `read(this, 'name')`: a shared function that reads the attribute from its parameter.
      const helper = node.arguments.some(argument => argument.kind === ts.SyntaxKind.ThisKeyword)
        ? checker.getResolvedSignature(node)?.getDeclaration() : undefined
      if (!helper?.body || !isWebSource(context, helper)) return
      const parameterIndex = expression => ts.isIdentifier(expression) ? helper.parameters.indexOf(resolveValue(context, expression)) : -1
      walk(ts, helper.body, read => {
        if (!isRead(read) || node.arguments[parameterIndex(read.expression.expression)]?.kind !== ts.SyntaxKind.ThisKeyword) return
        const [name] = read.arguments
        names.push(...possibleStrings(context, node.arguments[parameterIndex(name)] ?? name, code))
      })
    })
  }
  return unique(names).filter(name => !/^(?:id|class|style|slot|role|tabindex|data-.*)$/.test(name))
}

function slotNames(context, code) {
  const { ts } = context
  const slots = []
  const isSlot = node => {
    if (ts.isPropertyAccessExpression(node)) return node.name.text === 'slot'
    if (ts.isCallExpression(node)) return node.expression.getText().endsWith('.getAttribute') && node.arguments[0]?.text === 'slot'
    if (!ts.isIdentifier(node)) return false
    const value = resolveValue(context, node)
    if (!value || !ts.isVariableDeclaration(value) || !value.initializer) return false
    let found = false
    walk(ts, value.initializer, child => { if (!ts.isIdentifier(child) && isSlot(child)) found = true })
    return found
  }
  for (const root of code) {
    walk(ts, root, node => {
      if (ts.isBinaryExpression(node) && ts.isStringLiteral(node.right) && isSlot(node.left)
        && [ts.SyntaxKind.EqualsEqualsEqualsToken, ts.SyntaxKind.ExclamationEqualsEqualsToken].includes(node.operatorToken.kind)) {
        slots.push(node.right.text)
      }
      if (ts.isStringLiteralLike(node)) for (const [, name] of node.text.matchAll(/\[slot=["']?([\w-]+)["']?\]/g)) slots.push(name)
    })
  }
  return unique(slots.filter(Boolean))
}

/** Web Components: attributes, writable public properties, dispatched events and named slots. */
export function extractWeb(context, { path, exportName, tagName }) {
  const { ts, checker } = context
  if (!tagName) throw new Error('It is not registered in packages/web/src/register.ts.')
  const symbol = exportedSymbol(context, path, exportName)
  const declaration = symbol.valueDeclaration
  if (!declaration || !ts.isClassDeclaration(declaration)) throw new Error('It is not a class.')
  const chain = classChain(context, declaration)
  const code = reachableCode(context, chain)

  const observed = chain
    .map(node => node.members.find(m => m.name?.getText() === 'observedAttributes'))
    .find(Boolean)
  if (observed && !ts.isPropertyDeclaration(observed)) throw new Error('observedAttributes must be a static field.')
  const attributes = new Set([
    ...observed?.initializer ? attributeNames(context, observed.initializer) : [],
    ...readAttributes(context, chain, code),
  ])

  const props = []
  for (const name of attributes) props.push({ name, type: 'string', required: false })
  for (const member of checker.getPropertiesOfType(checker.getDeclaredTypeOfSymbol(symbol))) {
    const own = member.declarations?.filter(d => isWebSource(context, d)) ?? []
    const [first] = own
    if (!first || member.getName().startsWith('_')) continue
    if (own.some(d => ts.getCombinedModifierFlags(d) & (ts.ModifierFlags.Private | ts.ModifierFlags.Protected))) continue
    const setter = own.find(ts.isSetAccessor)
    const field = own.find(d => ts.isPropertyDeclaration(d) && !(ts.getCombinedModifierFlags(d) & ts.ModifierFlags.Readonly))
    if (!setter && !field) continue
    const type = checker.getTypeOfSymbolAtLocation(member, first)
    const name = member.getName()
    if (attributes.has(name)) {
      // One name for the attribute and the property: the property has the exact type.
      const node = setter?.parameters[0]?.type ?? field?.type
      const values = stringValues(context, type, node)
      Object.assign(props.find(p => p.name === name), describeProp(context, { name, type, node }), values ? { values } : {})
      continue
    }
    props.push(describeProp(context, { name, type, node: setter?.parameters[0]?.type ?? field?.type, required: false, property: true }))
  }
  return { tagName, props, events: dispatchedEvents(context, code), slots: slotNames(context, code) }
}
