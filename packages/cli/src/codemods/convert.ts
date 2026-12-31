import type {
  CallExpression,
  ImportDeclaration,
  ImportSpecifier,
  JSXAttribute,
  JSXElement,
  JSXOpeningElement,
  Node,
} from 'oxc-parser'
import { cliCatalog } from '../catalog'
import type { Edit } from '../edits'
import type { ManualChange, MigrationResult } from '../migrations/index'
import { declarationsOf, importsOf, isFunction, isRedeclared, isStringLiteral, parseSource, walk } from '../syntax'
import type { ParsedFile } from '../syntax'
import { importEdits } from './imports'

const TARGET = '@umstack/react'

/** What one prop needs: edits that keep its meaning, or the reason it cannot be converted. */
export type PropOutcome = { edits: Edit[] } | { refuse: string }
export type PropRule = (attribute: JSXAttribute, context: ElementContext) => PropOutcome

export interface ComponentRule {
  /** The `@umstack/react` export, or `null` for a wrapper that umstack does not have: only its tags are removed. */
  to: string | null
  /** Every prop that can be converted. Any other prop leaves the component as it is. */
  props: Record<string, PropRule>
  /** The target passes `data-*` and `aria-*` on to its element. */
  forwardsAttributes?: boolean
  /** `text` accepts only text, because other content would lose its meaning. */
  children?: 'text' | 'none'
  /** The part only works inside this component. */
  root?: string
  /** Parts that read this component's context, so they convert together or not at all. */
  parts?: readonly string[]
  /** Its `element` rule writes the content into props, so the closing tag goes away. */
  replacesContent?: boolean
  /** A part that must be a direct child. */
  requires?: string
  /** Checks and edits that need the whole element. */
  element?: (element: JSXElement, context: ElementContext) => PropOutcome
}

export interface HookRule {
  to: string
  /** Names the hook returns, and what umstack calls them. */
  returns: Record<string, string>
  /** Returned functions that ignore their arguments. */
  handlers: ReadonlySet<string>
}

export interface LibraryRules {
  label: string
  hint: RegExp
  source: RegExp
  components: Record<string, ComponentRule>
  hooks: Record<string, HookRule>
  /** Why a component without a rule stays, and what to use instead. */
  notes: Record<string, string>
  /** Containers that do nothing to the controls inside them. */
  plainContainers: ReadonlySet<string>
  /** Containers that shield their content from the containers around them. */
  boundaries: ReadonlySet<string>
}

export interface ElementContext {
  file: ParsedFile
  source: string
  library: LibraryRules
  /** The library component a local name stands for. */
  importedAs(local: string): string | undefined
  slice(node: Node): string
}

interface Binding {
  local: string
  imported: string
  statement: ImportDeclaration
  specifier: ImportSpecifier
  rule?: ComponentRule
  hook?: HookRule
  blockers: ManualChange[]
}

interface Use {
  binding: Binding
  element: JSXElement
  /** Library elements around this one, nearest first. */
  around: Use[]
  edits: Edit[]
}

/**
 * Moves components of another library to `@umstack/react`.
 *
 * A component is converted in a file only when every use of it there can be converted with the same
 * meaning. Otherwise its import and all its uses stay exactly as they were, and each reason is reported.
 */
export function convertLibrary(path: string, source: string, library: LibraryRules): MigrationResult {
  const result: MigrationResult = { edits: [], manual: [] }
  if (!library.hint.test(source)) return result
  const parsed = parseSource(path, source, { preserveParens: false })
  if (!parsed.ok) {
    result.manual.push(parsed)
    return result
  }
  const file: ParsedFile = parsed

  const bindings = collectBindings(file, library, result.manual)
  const context: ElementContext = {
    file,
    source,
    library,
    importedAs: local => bindings.get(local)?.imported,
    slice: node => source.slice(node.start, node.end),
  }
  const uses = collectUses(file, bindings, context)
  settle(uses, bindings, library)

  const converted = new Set([...bindings.values()].filter(isConverted))
  const names = tagNames(file, converted)
  for (const use of uses) {
    if (!converted.has(use.binding)) continue
    result.edits.push(...use.edits, ...tagEdits(use, names))
  }
  for (const binding of converted) {
    if (binding.hook) result.edits.push(...hookEdits(file, binding, binding.hook))
  }

  for (const statement of new Set([...converted].map(binding => binding.statement))) {
    const moved = [...converted].filter(binding => binding.statement === statement)
    result.edits.push(...importEdits(source, file, statement, TARGET, new Map(moved.map(binding => [
      binding.specifier,
      importedText(binding, names),
    ]))))
  }

  for (const binding of bindings.values()) {
    if (isConverted(binding)) continue
    const seen = new Set<string>()
    for (const blocker of binding.blockers) {
      const key = `${blocker.offset}:${blocker.message}`
      if (seen.has(key)) continue
      seen.add(key)
      result.manual.push({ offset: blocker.offset, message: `\`${binding.local}\` was left as it is. ${blocker.message}` })
    }
  }
  result.manual.sort((a, b) => a.offset - b.offset)
  return result
}

function isConverted(binding: Binding): boolean {
  return binding.blockers.length === 0
}

function block(binding: Binding, node: Node, message: string): void {
  binding.blockers.push({ offset: node.start, message })
}

function collectBindings(file: ParsedFile, library: LibraryRules, manual: ManualChange[]): Map<string, Binding> {
  const available = new Set([...cliCatalog.adapters.react ?? [], ...cliCatalog.hooks.react ?? []])
  const bindings = new Map<string, Binding>()

  for (const statement of file.program.body) {
    if (statement.type !== 'ImportDeclaration' || !library.source.test(statement.source.value)) continue
    let mixed = false
    for (const specifier of statement.specifiers) {
      const offset = specifier.start
      if (specifier.type !== 'ImportSpecifier') {
        // One statement cannot be split around these, so the names beside them stay too.
        mixed = true
        manual.push({ offset, message: `\`${specifier.local.name}\` imports all of ${library.label} at once, so its uses were left as they are. Import the components by name and run the codemod again.` })
        continue
      }
      const imported = specifier.imported.type === 'Identifier' ? specifier.imported.name : specifier.imported.value
      if (statement.importKind === 'type' || specifier.importKind === 'type') {
        manual.push({ offset, message: `The type \`${imported}\` still comes from ${library.label}. Its props differ from the umstack type, so replace it by hand.` })
        continue
      }
      const binding: Binding = {
        local: specifier.local.name,
        imported,
        statement,
        specifier,
        rule: library.components[imported],
        hook: library.hooks[imported],
        blockers: [],
      }
      bindings.set(binding.local, binding)
      const target = binding.rule ? binding.rule.to : binding.hook?.to
      if (target === undefined) {
        block(binding, specifier, library.notes[imported] ?? 'The codemod has no safe conversion for it.')
      } else if (target !== null && !available.has(target)) {
        block(binding, specifier, `This version of ${TARGET} has no \`${target}\`.`)
      }
      if (mixed) block(binding, specifier, 'It is imported together with a default import.')
      if (isRedeclared(file.program, binding.local)) {
        block(binding, specifier, 'The file declares the same name again, so its uses cannot be told apart.')
      }
    }
  }

  walk(file.program, node => {
    if ((node.type === 'ExportNamedDeclaration' || node.type === 'ExportAllDeclaration') && node.source && library.source.test(node.source.value)) {
      manual.push({ offset: node.start, message: `This file passes on ${library.label} exports. Files that import them from here are not converted.` })
    }
    const loaded = node.type === 'ImportExpression' ? node.source : node.type === 'CallExpression' ? node.arguments[0] : undefined
    if (isStringLiteral(loaded) && library.source.test(loaded.value)) {
      manual.push({ offset: node.start, message: `\`${loaded.value}\` is loaded or replaced by a call here. Update it by hand.` })
    }
  })
  return bindings
}

function collectUses(file: ParsedFile, bindings: Map<string, Binding>, context: ElementContext): Use[] {
  const uses: Use[] = []

  const visit = (node: Node, parents: readonly Node[], around: readonly Use[]): void => {
    let inside = around
    if (node.type === 'ImportDeclaration') return
    if (node.type === 'JSXElement') {
      const { name } = node.openingElement
      if (name.type === 'JSXIdentifier') {
        const binding = bindings.get(name.name)
        if (binding) {
          const use: Use = { binding, element: node, around: [...around], edits: [] }
          if (binding.rule) evaluate(use, binding.rule, parents)
          uses.push(use)
          inside = [use, ...around]
        }
      } else if (name.type === 'JSXMemberExpression') {
        let root = name.object
        while (root.type === 'JSXMemberExpression') root = root.object
        const binding = bindings.get(root.name)
        if (binding) block(binding, node, 'umstack exports each part by its own name instead of `Name.Part`.')
      }
    } else if (node.type === 'Identifier') {
      const binding = bindings.get(node.name)
      const parent = parents.at(-1)
      if (binding && parent && !isPropertyName(node, parent)) {
        if (binding.hook) checkHookCall(binding, binding.hook, node, parents)
        else block(binding, node, 'It is used as a value here, not as a JSX tag.')
      }
    }
    const next = [...parents, node]
    forEachChild(node, child => visit(child, next, inside))
  }
  visit(file.program, [], [])
  return uses

  function evaluate(use: Use, rule: ComponentRule, parents: readonly Node[]) {
    const { binding, element } = use
    const opening = element.openingElement
    const present = new Set(opening.attributes.flatMap(attribute => attribute.type === 'JSXAttribute' ? [attributeName(attribute)] : []))
    const add = (outcome: PropOutcome, node: Node) => {
      if ('refuse' in outcome) {
        block(binding, node, outcome.refuse)
        return
      }
      use.edits.push(...outcome.edits)
    }

    if (opening.typeArguments) block(binding, opening, 'It has type arguments.')
    for (const attribute of opening.attributes) {
      if (attribute.type === 'JSXSpreadAttribute') {
        block(binding, attribute, 'Spread props may hold names that umstack does not know.')
        continue
      }
      const name = attributeName(attribute)
      if (name === 'key') continue
      const propRule = Object.hasOwn(rule.props, name) ? rule.props[name] : undefined
      if (propRule) {
        const outcome = propRule(attribute, context)
        if ('edits' in outcome) {
          const clash = outcome.edits.find(edit => edit.start === attribute.name.start && edit.text !== name && present.has(edit.text))
          if (clash) {
            block(binding, attribute, `Both \`${name}\` and \`${clash.text}\` are set.`)
            continue
          }
        }
        add(outcome, attribute)
      } else if (!(rule.forwardsAttributes && /^(?:aria|data)-/.test(name))) {
        block(binding, attribute, rule.to ? `umstack \`${rule.to}\` has no \`${name}\` that does the same.` : `umstack has no such part, so its \`${name}\` would be lost.`)
      }
    }
    if (opening.attributes.some(attribute => attribute.type === 'JSXAttribute' && /^on(?:Press|Click)$/.test(attributeName(attribute)))
      && parents.some(isClickable)) {
      block(binding, element, 'An element around it also handles clicks. A press stops there, but a click reaches both handlers.')
    }

    for (const child of element.children) {
      if (child.type === 'JSXExpressionContainer' && isFunction(child.expression) && rule.to !== null) {
        block(binding, child, 'umstack does not take a function as children.')
      } else if (rule.children && !isBlankText(child) && (rule.children === 'none' || !isTextContent(child))) {
        block(binding, child, rule.children === 'none'
          ? 'umstack draws its content itself, so children would be lost.'
          : 'Its children draw parts of the control that umstack draws itself.')
      }
    }
    if (rule.parts && !element.children.every(child => isKnownContent(child, bindings))) {
      block(binding, element, `Its content comes from another component or variable, which may use the ${context.library.label} parts.`)
    }
    if (rule.requires && !element.children.some(child => child.type === 'JSXElement' && importedTag(child, context) === rule.requires)) {
      block(binding, element, `Its \`${rule.requires}\` is not a direct child.`)
    }
    if (rule.element) add(rule.element(element, context), element)
  }
}

/** Blocks bindings until every converted component is surrounded only by code it still works with. */
function settle(uses: readonly Use[], bindings: Map<string, Binding>, library: LibraryRules): void {
  for (let changed = true; changed;) {
    changed = false
    const stop = (binding: Binding, node: Node, message: string) => {
      if (!isConverted(binding)) return
      block(binding, node, message)
      changed = true
    }
    for (const use of uses) {
      const { binding, element, around } = use
      if (isConverted(binding)) {
        for (const outer of around) {
          if (isConverted(outer.binding) || library.plainContainers.has(outer.binding.imported)) continue
          if (library.boundaries.has(outer.binding.imported)) break
          stop(binding, element, `It is inside \`${outer.binding.local}\`, which stays and may control it.`)
          break
        }
        const root = binding.rule?.root
        if (root && !around.some(outer => outer.binding.imported === root && isConverted(outer.binding))) {
          stop(binding, element, `It needs a converted \`${root}\` around it in the same file.`)
        }
      } else {
        const outer = around.find(item => isConverted(item.binding) && item.binding.rule?.parts?.includes(binding.imported))
        if (outer) stop(outer.binding, element, `Its part \`${binding.local}\` could not be converted.`)
      }
    }
    // An import that nothing uses, or a part whose uses all stay, has nothing to gain from moving.
    for (const binding of bindings.values()) {
      if (binding.rule?.root && isConverted(binding) && !uses.some(use => use.binding === binding)) {
        stop(binding, binding.specifier, 'The file never uses it as a JSX tag.')
      }
    }
  }
}

function tagNames(file: ParsedFile, converted: ReadonlySet<Binding>): Map<Binding, string> {
  const leaving = new Set([...converted].flatMap(binding => binding.rule?.to === null ? [binding.local] : []))
  const taken = new Set<string>()
  walk(file.program, node => {
    if ((node.type === 'Identifier' || node.type === 'JSXIdentifier') && !leaving.has(node.name)) taken.add(node.name)
  })
  const names = new Map<Binding, string>()
  for (const binding of converted) {
    const target = binding.rule?.to
    if (!target) continue
    const free = binding.local === binding.imported && !taken.has(target)
    names.set(binding, free ? target : binding.local)
    if (free) taken.add(target)
  }
  return names
}

function importedText(binding: Binding, names: Map<Binding, string>): string | null {
  const target = binding.rule ? binding.rule.to : binding.hook?.to
  if (!target) return null
  const local = names.get(binding) ?? binding.local
  return target === local ? target : `${target} as ${local}`
}

function tagEdits(use: Use, names: Map<Binding, string>): Edit[] {
  const { binding, element } = use
  const { openingElement: opening, closingElement: closing } = element
  // A wrapper is removed by its own `element` rule, which knows what surrounds its content.
  const name = names.get(binding)
  if (binding.rule?.to === null || !name || name === binding.local) return []
  return [opening.name, ...closing && !binding.rule?.replacesContent ? [closing.name] : []].map(node => ({ start: node.start, end: node.end, text: name }))
}

function checkHookCall(binding: Binding, hook: HookRule, node: Node, parents: readonly Node[]): void {
  const call = parents.at(-1)
  const declarator = parents.at(-2)
  if (call?.type !== 'CallExpression' || call.callee !== node || call.arguments.length > 0) {
    block(binding, node, 'It is called with options that umstack names differently.')
    return
  }
  const pattern = declarator?.type === 'VariableDeclarator' && declarator.init === call ? declarator.id : undefined
  if (pattern?.type !== 'ObjectPattern') {
    block(binding, node, `umstack returns other names (${Object.values(hook.returns).join(', ')}). Take the values out with \`const { … } = ${binding.local}()\` and run the codemod again.`)
    return
  }
  for (const property of pattern.properties) {
    const key = property.type === 'Property' && !property.computed && property.key.type === 'Identifier' ? property.key.name : undefined
    if (key === undefined || !Object.hasOwn(hook.returns, key)) {
      block(binding, property, 'umstack does not return this value.')
    }
  }
}

function hookEdits(file: ParsedFile, binding: Binding, hook: HookRule): Edit[] {
  const edits: Edit[] = []
  walk(file.program, node => {
    if (node.type !== 'VariableDeclarator' || node.id.type !== 'ObjectPattern' || !isCallTo(node.init, binding.local)) return
    for (const property of node.id.properties) {
      if (property.type !== 'Property' || property.key.type !== 'Identifier') continue
      const to = hook.returns[property.key.name]!
      if (to === property.key.name) continue
      const { start, end } = property.key
      edits.push(property.shorthand ? { start, end: start, text: `${to}: ` } : { start, end, text: to })
    }
  })
  return edits
}

function isCallTo(node: Node | null | undefined, local: string): node is CallExpression {
  return node?.type === 'CallExpression' && node.callee.type === 'Identifier' && node.callee.name === local
}

/** True when calling the handler with or without an event is the same. */
export function ignoresArguments(expression: Node, context: ElementContext): boolean {
  if (expression.type === 'ArrowFunctionExpression' || expression.type === 'FunctionExpression' || expression.type === 'FunctionDeclaration') {
    if (expression.params.length > 0) return false
    let readsArguments = false
    if (expression.type !== 'ArrowFunctionExpression' && expression.body) {
      walk(expression.body, node => { if (node.type === 'Identifier' && node.name === 'arguments') readsArguments = true })
    }
    return !readsArguments
  }
  if (expression.type === 'Identifier') {
    const declarations = declarationsOf(context.file.program, expression.name)
    const [declaration] = declarations
    if (declarations.length !== 1 || !declaration) return false
    if (declaration.type === 'FunctionDeclaration') return ignoresArguments(declaration, context)
    if (declaration.type !== 'VariableDeclarator' || !declaration.init || !isConstant(context.file, declaration)) return false
    if (declaration.id.type === 'Identifier') return ignoresArguments(declaration.init, context)
    return isHookHandler(declaration.id, declaration.init, expression.name, context)
  }
  // `useCallback(() => …, [])` returns its first argument.
  if (expression.type === 'CallExpression') {
    const { callee } = expression
    const name = callee.type === 'Identifier' ? callee.name : callee.type === 'MemberExpression' && callee.property.type === 'Identifier' ? callee.property.name : undefined
    const [handler] = expression.arguments
    return name === 'useCallback' && handler !== undefined && ignoresArguments(handler, context)
  }
  return false
}

function isHookHandler(pattern: Node, init: Node, name: string, { file, importedAs, library }: ElementContext): boolean {
  if (pattern.type !== 'ObjectPattern' || init.type !== 'CallExpression' || init.callee.type !== 'Identifier') return false
  const local = init.callee.name
  const before = library.hooks[importedAs(local) ?? '']
  // A second run finds the hook already converted, with the umstack names.
  const after = Object.values(library.hooks).find(hook => importsOf(file.program, /^@umstack\/react$/, hook.to).names.has(local))
  const handlers = before?.handlers ?? new Set(after ? [...after.handlers].map(handler => after.returns[handler]) : [])
  return pattern.properties.some(property =>
    property.type === 'Property' && property.key.type === 'Identifier' && handlers.has(property.key.name)
    && property.value.type === 'Identifier' && property.value.name === name)
}

function isConstant(file: ParsedFile, declarator: Node): boolean {
  let constant = false
  walk(file.program, node => {
    if (node.type === 'VariableDeclaration' && node.kind === 'const' && node.declarations.some(item => item === declarator)) constant = true
  })
  return constant
}

export function attributeName(attribute: JSXAttribute): string {
  const { name } = attribute
  return name.type === 'JSXIdentifier' ? name.name : `${name.namespace.name}:${name.name.name}`
}

export function findAttribute(opening: JSXOpeningElement, name: string): JSXAttribute | undefined {
  return opening.attributes.find((attribute): attribute is JSXAttribute => attribute.type === 'JSXAttribute' && attributeName(attribute) === name)
}

/** The value between the braces, or the string itself. */
export function valueOf(attribute: JSXAttribute): Node | undefined {
  const { value } = attribute
  return value?.type === 'JSXExpressionContainer' ? value.expression : value ?? undefined
}

/** A string or number that can be read from the source, whichever branch of a condition is taken. */
export function isStaticText(node: Node | undefined): boolean {
  if (isStringLiteral(node)) return true
  switch (node?.type) {
    case 'TemplateLiteral':
      return true
    case 'ConditionalExpression':
      return isStaticText(node.consequent) && isStaticText(node.alternate)
    case 'BinaryExpression':
      return node.operator === '+' && (isStaticText(node.left) || isStaticText(node.right))
    default:
      return false
  }
}

function importedTag(element: JSXElement, context: ElementContext): string | undefined {
  const { name } = element.openingElement
  return name.type === 'JSXIdentifier' ? context.importedAs(name.name) : undefined
}

function isBlankText(node: Node): boolean {
  return (node.type === 'JSXText' && node.value.trim() === '')
    || (node.type === 'JSXExpressionContainer' && node.expression.type === 'JSXEmptyExpression')
}

function containsJsx(node: Node): boolean {
  let found = false
  walk(node, child => { if (child.type === 'JSXElement' || child.type === 'JSXFragment') found = true })
  return found
}

function isTextContent(node: Node): boolean {
  return node.type === 'JSXText' || (node.type === 'JSXExpressionContainer' && !containsJsx(node))
}

/** Content written out here, so every library part in it is visible. */
function isKnownContent(node: Node, bindings: Map<string, Binding>): boolean {
  if (node.type === 'JSXText' || isBlankText(node)) return true
  if (node.type === 'JSXFragment') return node.children.every(child => isKnownContent(child, bindings))
  if (node.type === 'JSXElement') {
    const { name } = node.openingElement
    return name.type === 'JSXIdentifier' && (/^[a-z]/.test(name.name) || bindings.has(name.name))
  }
  return node.type === 'JSXExpressionContainer' && containsJsx(node)
}

function isClickable(node: Node): boolean {
  return node.type === 'JSXElement' && node.openingElement.attributes.some(attribute =>
    attribute.type === 'JSXAttribute' && /^on(?:Press|Click)$/.test(attributeName(attribute)))
}

function isPropertyName(node: Node, parent: Node): boolean {
  if (parent.type === 'MemberExpression') return parent.property === node && !parent.computed
  if (parent.type === 'Property') return parent.key === node && !parent.computed && !parent.shorthand
  if (parent.type === 'ExportSpecifier') return parent.exported === node && parent.local !== node
  return 'key' in parent && parent.key === node && !('computed' in parent && parent.computed)
}

function forEachChild(node: Node, visit: (child: Node) => void): void {
  walk(node, child => {
    if (child === node) return
    visit(child)
    return false
  })
}
