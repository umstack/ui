// Turns a compiler type into manifest props. Framework-specific reading lives in props-extractors.mjs.

const byName = (a, b) => a.name < b.name ? -1 : a.name > b.name ? 1 : 0
const flat = text => text.replace(/\s+/g, ' ').trim()

export const sortProps = props => props.sort(byName)

function withoutUndefined(ts, type) {
  return type.isUnion() ? type.types.filter(t => !(t.flags & (ts.TypeFlags.Undefined | ts.TypeFlags.Null))) : [type]
}

/** String literals named by a type node, in the order the author wrote them. */
function writtenOrder({ ts, checker }, node, order = [], seen = new Set()) {
  if (!node || seen.has(node)) return order
  seen.add(node)
  if (ts.isLiteralTypeNode(node) && ts.isStringLiteral(node.literal)) order.push(node.literal.text)
  else if (ts.isTypeReferenceNode(node)) {
    let symbol = checker.getSymbolAtLocation(node.typeName)
    if (symbol && symbol.flags & ts.SymbolFlags.Alias) symbol = checker.getAliasedSymbol(symbol)
    for (const declaration of symbol?.declarations ?? []) {
      if (ts.isTypeAliasDeclaration(declaration)) writtenOrder({ ts, checker }, declaration.type, order, seen)
    }
  }
  ts.forEachChild(node, child => { writtenOrder({ ts, checker }, child, order, seen) })
  return order
}

/** Allowed values when the type is a union of string literals only. */
export function stringValues(context, type, node) {
  const members = withoutUndefined(context.ts, type)
  if (members.length === 0 || !members.every(member => member.isStringLiteral())) return undefined
  const order = writtenOrder(context, node)
  const rank = value => order.includes(value) ? order.indexOf(value) : order.length
  return [...new Set(members.map(member => member.value))]
    .sort((a, b) => rank(a) - rank(b) || (a < b ? -1 : 1))
}

function declaredTypeNode(ts, symbol) {
  const declaration = symbol.declarations?.find(d => (ts.isPropertySignature(d) || ts.isPropertyDeclaration(d)) && d.type)
  return declaration?.type
}

/** Text of a type without `undefined`: what the author wrote, or the compiler's text for a generic or inferred type. */
export function typeText({ ts, checker }, type, node) {
  const required = checker.getNonNullableType(type)
  if (node && checker.getNonNullableType(checker.getTypeFromTypeNode(node)) === required) {
    if (!ts.isUnionTypeNode(node)) return flat(node.getText())
    return node.types.filter(member => member.kind !== ts.SyntaxKind.UndefinedKeyword).map(member => flat(member.getText())).join(' | ')
  }
  // Print a union from the full type: without `undefined` the compiler forgets the name of an alias such as `Ref<T>`.
  const text = flat(checker.typeToString(required.isUnion() ? type : required, undefined, ts.TypeFormatFlags.NoTruncation | ts.TypeFormatFlags.UseAliasDefinedOutsideCurrentScope))
  return required.isUnion() ? text.replace(/ \| undefined$/, '') : text
}

/** One manifest prop. Throws when the compiler could not resolve its type. */
export function describeProp(context, { name, type, node, required, ...extra }) {
  const { ts, checker } = context
  if (type.flags & ts.TypeFlags.Any && node?.kind !== ts.SyntaxKind.AnyKeyword) {
    throw new Error(`The type of prop "${name}" did not resolve${node ? ` (${flat(node.getText())})` : ''}.`)
  }
  const values = stringValues(context, type, node)
  const entry = { name, type: typeText(context, type, node), required: Boolean(required) }
  if (values) entry.values = values
  for (const [key, value] of Object.entries(extra)) if (value !== undefined && value !== false) entry[key] = value
  return entry
}

// Everything outside node_modules is written by us: the adapter itself and core, which is read from source.
const isOwn = declaration => !declaration.getSourceFile().fileName.includes('/node_modules/')

/**
 * Read every property of a props type: inherited, `Omit`ted, generic and union types included.
 * Attributes that come from a framework's HTML types are grouped by interface instead of repeated for each component.
 */
export function readPropsType(context, type, location) {
  const { ts, checker } = context
  if (type.flags & (ts.TypeFlags.Any | ts.TypeFlags.Unknown)) throw new Error('The props type did not resolve.')
  // A union of props types accepts the props of every member; the compiler itself lists only the shared ones.
  const members = type.isUnion() ? type.types : [type]
  const own = new Map()
  const inherited = new Map()
  for (const member of members) {
    for (const symbol of checker.getPropertiesOfType(member)) {
      const name = symbol.getName()
      if (name.startsWith('__')) continue
      const declarations = symbol.declarations ?? []
      if (declarations.length > 0 && !declarations.some(isOwn)) {
        inherited.set(name, symbol)
        continue
      }
      const found = own.get(name) ?? { name, types: [], node: declaredTypeNode(ts, symbol), count: 0, optional: false }
      found.types.push(checker.getTypeOfSymbolAtLocation(symbol, location))
      found.count++
      if (symbol.flags & ts.SymbolFlags.Optional) found.optional = true
      own.set(name, found)
    }
  }

  const props = [...own.values()].map(({ name, types, node, count, optional }) => {
    const required = !optional && count === members.length
    const [first] = types
    if (types.every(t => t === first)) return describeProp(context, { name, type: first, node, required })
    const variants = types.map(t => describeProp(context, { name, type: t, required }))
    const values = variants.every(v => v.values) ? [...new Set(variants.flatMap(v => v.values))] : undefined
    return { name, type: [...new Set(variants.map(v => v.type))].join(' | '), required, ...(values ? { values } : {}) }
  })
  return { props, ...groupInherited(context, own, inherited, location) }
}

/** `props`: single inherited attributes the component picked. `native`: whole HTML interfaces it accepts. */
function groupInherited(context, own, inherited, location) {
  const { ts, checker } = context
  const groups = new Map()
  for (const [name, symbol] of inherited) {
    // `$`-names are compiler internals of the framework's JSX types, not attributes.
    if (own.has(name) || name.startsWith('$')) continue
    const parent = symbol.declarations[0].parent
    const key = ts.isInterfaceDeclaration(parent) ? parent.name.text : 'other'
    const group = groups.get(key) ?? { parent, symbols: [] }
    group.symbols.push(symbol)
    groups.set(key, group)
  }
  const picked = []
  const native = []
  const without = []
  for (const [key, { parent, symbols }] of groups) {
    const all = ts.isInterfaceDeclaration(parent)
      ? parent.members.flatMap(member => member.name && 'text' in member.name ? [member.name.text] : [])
      : []
    if (symbols.length * 2 <= all.length || all.length === 0) {
      for (const symbol of symbols) {
        picked.push(describeProp(context, {
          name: symbol.getName(),
          type: checker.getTypeOfSymbolAtLocation(symbol, location),
          node: declaredTypeNode(ts, symbol),
          required: !(symbol.flags & ts.SymbolFlags.Optional),
          native: true,
        }))
      }
      continue
    }
    native.push(key)
    context.nativeAttributes.set(key, [...new Set([...context.nativeAttributes.get(key) ?? [], ...all])].sort())
    without.push(...all.filter(name => !inherited.has(name) && !own.has(name)))
  }
  return {
    picked,
    ...(native.length > 0 ? { native: { from: native.sort(), ...(without.length > 0 ? { without: [...new Set(without)].sort() } : {}) } } : {}),
  }
}

/** Source text of a default value when it is a literal; a computed default is left out. */
export function literalDefault({ ts, checker }, expression) {
  if (!expression) return undefined
  if (ts.isAsExpression(expression) || ts.isSatisfiesExpression(expression) || ts.isParenthesizedExpression(expression)) {
    return literalDefault({ ts, checker }, expression.expression)
  }
  if (ts.isStringLiteral(expression) || ts.isNoSubstitutionTemplateLiteral(expression)) return `'${expression.text}'`
  if (ts.isNumericLiteral(expression)) return expression.text
  if (ts.isPrefixUnaryExpression(expression) && ts.isNumericLiteral(expression.operand)) return expression.getText()
  if ([ts.SyntaxKind.TrueKeyword, ts.SyntaxKind.FalseKeyword, ts.SyntaxKind.NullKeyword].includes(expression.kind)) return expression.getText()
  if (ts.isArrayLiteralExpression(expression) && expression.elements.length === 0) return '[]'
  if (ts.isIdentifier(expression) && expression.text !== 'undefined') {
    const type = checker.getTypeAtLocation(expression)
    if (type.isStringLiteral()) return `'${type.value}'`
    if (type.isNumberLiteral()) return String(type.value)
  }
  return undefined
}

/** Default values and `$bindable()` marks written in a destructuring pattern. */
export function patternDefaults(context, pattern) {
  const { ts } = context
  const defaults = new Map()
  const bindable = new Set()
  for (const element of pattern.elements) {
    if (element.dotDotDotToken || !element.initializer) continue
    const key = element.propertyName ?? element.name
    if (!('text' in key)) continue
    let value = element.initializer
    if (ts.isCallExpression(value) && value.expression.getText() === '$bindable') {
      bindable.add(key.text)
      value = value.arguments[0]
    }
    const text = literalDefault(context, value)
    if (text !== undefined) defaults.set(key.text, text)
  }
  return { defaults, bindable }
}
