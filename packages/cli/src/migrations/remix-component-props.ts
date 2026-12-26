import type {
  Directive,
  FunctionBody,
  Node,
  Program,
  Statement,
  TSTypeReference,
} from 'oxc-parser'
import type { Migration, MigrationResult } from './index'
import type { Edit } from '../edits'
import { importsOf, isFunction, parseSource, walk } from '../syntax'
import type { FunctionNode } from '../syntax'

const RUNTIME = '@remix-run/component'

/**
 * `@umstack/remix` moved from the 0.x component runtime to 1.x on 2026-11-13. Components used to
 * receive `(handle, setup)` and return `(props) => ...`; now both are read from `handle.props`.
 * The `counter` and `toggle` templates copied by this CLI before that date use the old form.
 *
 * `setup` stays a prop, so elements written as `<Counter setup={...} />` keep working.
 */
export const remixComponentProps: Migration = {
  name: 'remix-component-props',
  changed: '2026-11-13',
  summary: 'Remix components, including copied templates: read `setup` and props from `handle.props`',
  files: /(?:\.tsx?|(?:^|\/)package\.json)$/,
  migrate(path, source) {
    let result: MigrationResult = { edits: [], manual: [] }
    if (!source.includes(RUNTIME)) return result
    if (path.endsWith('package.json')) return reportOldRuntime(source)

    let parsed = parseSource(path, source)
    if (!parsed.ok) {
      result.manual.push(parsed)
      return result
    }
    let handles = importsOf(parsed.program, /^@remix-run\/component$/, 'Handle').names
    if (handles.size === 0) return result

    for (let component of findComponents(parsed.program, handles)) {
      let outcome = migrateComponent(source, component)
      if (outcome.kind === 'edits') result.edits.push(...outcome.edits)
      if (outcome.kind === 'manual') {
        let label = component.name ?? 'This component'
        result.manual.push({ offset: component.node.start, message: `${label} uses the Remix 0.x signature, but ${outcome.reason}. Read \`setup\` and props from \`handle.props\` by hand.` })
      }
    }
    return result
  },
}

function reportOldRuntime(source: string): MigrationResult {
  let match = /"@remix-run\/component"\s*:\s*"[\^~>=v\s]*0\./.exec(source)
  if (!match) return { edits: [], manual: [] }
  return { edits: [], manual: [{ offset: match.index, message: `Upgrade ${RUNTIME} to the 1.x version that @umstack/remix asks for, in the same change. Migrated components do not run on 0.x.` }] }
}

interface Component {
  node: FunctionNode
  name: string | undefined
  handleName: string
  handleType: TSTypeReference
}

type Outcome =
  | { kind: 'current' }
  | { kind: 'edits'; edits: Edit[] }
  | { kind: 'manual'; reason: string }

type Render = FunctionNode

function findComponents(program: Program, handles: Set<string>): Component[] {
  let components: Component[] = []
  walk(program, (node, parent) => {
    if (node.type !== 'FunctionDeclaration' && node.type !== 'FunctionExpression' && node.type !== 'ArrowFunctionExpression') return
    let [first] = node.params
    if (first?.type !== 'Identifier' || first.typeAnnotation?.type !== 'TSTypeAnnotation') return
    let handleType = first.typeAnnotation.typeAnnotation
    if (handleType.type !== 'TSTypeReference' || handleType.typeName.type !== 'Identifier' || !handles.has(handleType.typeName.name)) return

    let name = node.type === 'ArrowFunctionExpression' ? undefined : node.id?.name
    if (name === undefined && parent?.type === 'VariableDeclarator' && parent.id.type === 'Identifier') name = parent.id.name
    // JSX only treats capitalized names as components; other functions are helpers that take a handle.
    if (name !== undefined && !/^\p{Lu}/u.test(name)) return
    components.push({ node, name, handleName: first.name, handleType })
  })
  return components
}

function migrateComponent(source: string, component: Component): Outcome {
  let { node, name, handleName, handleType } = component
  if (node.params.length > 2) return { kind: 'current' }
  let setup = node.params[1]
  let returned = returnedValues(node)
  let render = returned.length === 1 && isRender(returned[0]) ? returned[0] : undefined

  if (!render) {
    let old = returned.some((value) => (isRender(value) ? value : localFunction(node, value))?.params.length)
    let returnsFunction = returned.some((value) => isRender(value) || localFunction(node, value))
    if (old || (setup && returnsFunction)) return { kind: 'manual', reason: 'it does not return one inline render function' }
    return { kind: 'current' }
  }

  let typeArguments = handleType.typeArguments?.params ?? []
  let props = render.params[0]
  if (!setup && !props) {
    if (typeArguments.length === 1 && setsContext(node, handleName)) {
      return { kind: 'manual', reason: 'it provides context through the first `Handle` type argument, which now holds the props. Context is the second argument' }
    }
    return { kind: 'current' }
  }

  if (name === undefined) return { kind: 'manual', reason: 'it has no name that shows it is a component' }
  if (typeArguments.length > 1) return { kind: 'manual', reason: '`Handle` already has the new type arguments' }
  if (render.params.length > 1) return { kind: 'manual', reason: 'its render function takes more than one argument' }

  let edits: Edit[] = []
  let types: string[] = []

  if (props) {
    let binding = readParameter(source, props)
    if (!binding) return { kind: 'manual', reason: 'its render props have no type or have a default value' }
    if (binding.fallback !== undefined) return { kind: 'manual', reason: 'its render props have a default value' }
    if (setup && forwardsProps(render, props)) return { kind: 'manual', reason: 'its render props are spread, and would now include `setup`' }
    let list = parameterList(source, props)
    if (!list) return { kind: 'manual', reason: 'its render parameters contain comments' }
    types.push(binding.type)
    edits.push({ ...list, text: '' })
    edits.push(...declareInRender(source, render, `let ${binding.pattern} = ${handleName}.props`))
  }

  if (setup) {
    if (node.body?.type !== 'BlockStatement') return { kind: 'manual', reason: 'it has no function body to read `setup` in' }
    let binding = readParameter(source, setup)
    if (!binding) return { kind: 'manual', reason: '`setup` has no type' }
    let handleEnd = node.params[0]!.end
    let setupStart = setup.start
    if (/[^\s,]/.test(source.slice(handleEnd, setupStart))) return { kind: 'manual', reason: 'its parameters contain comments' }
    let fallback = binding.fallback === undefined ? '' : ` = ${binding.fallback}`
    let target = binding.pattern === 'setup' ? `setup${fallback}` : `setup: ${binding.pattern}${fallback}`
    let optional = binding.optional || binding.fallback !== undefined
    types.push(`{ setup${optional ? '?' : ''}: ${binding.type} }`)
    edits.push({ start: handleEnd, end: setup.end, text: '' })
    edits.push(declareInBlock(source, node, node.body, `let { ${target} } = ${handleName}.props`))
  }

  let context = typeArguments[0] ? `, ${textOf(source, typeArguments[0])}` : ''
  edits.push({
    start: handleType.start,
    end: handleType.end,
    text: `${textOf(source, handleType.typeName)}<${types.join(' & ')}${context}>`,
  })
  return { kind: 'edits', edits }
}

function unwrapParens(node: Node): Node {
  while (node.type === 'ParenthesizedExpression') node = node.expression
  return node
}

function isRender(node: Node | undefined): node is Render {
  return node?.type === 'ArrowFunctionExpression' || node?.type === 'FunctionExpression'
}

function returnedValues(node: FunctionNode): Node[] {
  if (!node.body) return []
  if (node.body.type !== 'BlockStatement') return [unwrapParens(node.body)]
  let values: Node[] = []
  walk(node.body, (child) => {
    if (isFunction(child) || child.type === 'ClassDeclaration' || child.type === 'ClassExpression') return false
    if (child.type === 'ReturnStatement' && child.argument) values.push(unwrapParens(child.argument))
    return true
  })
  return values
}

function localFunction(component: FunctionNode, value: Node): FunctionNode | undefined {
  if (value.type !== 'Identifier' || component.body?.type !== 'BlockStatement') return undefined
  for (let statement of component.body.body) {
    if (statement.type === 'FunctionDeclaration' && statement.id?.name === value.name) return statement
    if (statement.type !== 'VariableDeclaration') continue
    for (let { id, init } of statement.declarations) {
      let target = init ? unwrapParens(init) : undefined
      if (id.type === 'Identifier' && id.name === value.name && target && isRender(target)) return target
    }
  }
  return undefined
}

function setsContext(component: FunctionNode, handleName: string): boolean {
  if (!component.body) return false
  let found = false
  walk(component.body, (node) => {
    if (node.type !== 'CallExpression' || node.callee.type !== 'MemberExpression') return
    let { object, property } = node.callee
    if (property.type !== 'Identifier' || property.name !== 'set' || object.type !== 'MemberExpression') return
    if (object.object.type === 'Identifier' && object.object.name === handleName
      && object.property.type === 'Identifier' && object.property.name === 'context') found = true
  })
  return found
}

function forwardsProps(render: Render, props: Node): boolean {
  if (props.type === 'ObjectPattern') return props.properties.some((property) => property.type === 'RestElement')
  if (props.type !== 'Identifier' || !render.body) return false
  let found = false
  walk(render.body, (node) => {
    let spread = node.type === 'SpreadElement' || node.type === 'JSXSpreadAttribute' ? node.argument : undefined
    if (node.type === 'VariableDeclarator' && node.id.type === 'ObjectPattern'
      && node.id.properties.some((property) => property.type === 'RestElement')) spread = node.init ?? undefined
    if (spread?.type === 'Identifier' && spread.name === props.name) found = true
  })
  return found
}

/** Types that need parentheses before they can be joined with `&`. */
const LOOSE_TYPES = new Set(['TSUnionType', 'TSFunctionType', 'TSConstructorType', 'TSConditionalType'])

interface Parameter {
  pattern: string
  type: string
  optional: boolean
  fallback: string | undefined
}

function readParameter(source: string, param: Node): Parameter | undefined {
  let target = param.type === 'AssignmentPattern' ? param.left : param
  if (target.type !== 'Identifier' && target.type !== 'ObjectPattern' && target.type !== 'ArrayPattern') return undefined
  if (target.typeAnnotation?.type !== 'TSTypeAnnotation') return undefined
  let type = target.typeAnnotation.typeAnnotation
  let optional = target.type === 'Identifier' && Boolean(target.optional)
  return {
    pattern: target.type === 'Identifier'
      ? target.name
      : source.slice(target.start, target.typeAnnotation.start).trimEnd(),
    type: LOOSE_TYPES.has(type.type) ? `(${textOf(source, type)})` : textOf(source, type),
    optional,
    fallback: param.type === 'AssignmentPattern' ? textOf(source, param.right) : undefined,
  }
}

/** The text between the parentheses around a single parameter, or nothing when it holds comments. */
function parameterList(source: string, param: Node): { start: number; end: number } | undefined {
  let { start, end } = param
  while (/\s/.test(source[start - 1] ?? '')) start--
  while (/[\s,]/.test(source[end] ?? '')) end++
  return source[start - 1] === '(' && source[end] === ')' ? { start, end } : undefined
}

function declareInRender(source: string, render: Render, declaration: string): Edit[] {
  let { body } = render
  if (!body) return []
  if (body.type === 'BlockStatement') return [declareInBlock(source, render, body, declaration)]

  let eol = lineEnding(source)
  let outer = indentAt(source, render.start)
  let inner = outer + (outer.includes('\t') ? '\t' : '  ')
  let bodyStart = body.start
  let arrow = source.lastIndexOf('=>', bodyStart) + 2
  let end = render.end
  // A line break directly after `return` would end the statement.
  let wrap = source[bodyStart] !== '(' && source.slice(arrow, bodyStart).includes('\n')
  let returned = source[bodyStart] === '(' ? bodyStart : arrow
  return [
    { start: arrow, end: returned, text: ` {${eol}${inner}${declaration}${terminator(source)}${eol}${inner}return${returned === bodyStart ? ' ' : ''}${wrap ? ' (' : ''}` },
    { start: end, end, text: `${wrap ? ')' : ''}${eol}${outer}}` },
  ]
}

function isDirective(statement: Directive | Statement): statement is Directive {
  return statement.type === 'ExpressionStatement' && typeof statement.directive === 'string'
}

function declareInBlock(source: string, owner: Node, body: FunctionBody, declaration: string): Edit {
  let eol = lineEnding(source)
  let directiveCount = 0
  while (directiveCount < body.body.length && isDirective(body.body[directiveCount]!)) directiveCount++
  let last = directiveCount > 0 ? body.body[directiveCount - 1] : undefined
  let first = body.body[directiveCount]
  let position = last ? last.end : body.start + 1
  let outer = indentAt(source, owner.start)
  let inner = outer + (outer.includes('\t') ? '\t' : '  ')
  if (first && source.slice(position, first.start).includes('\n')) inner = indentAt(source, first.start)
  let next = first ? source[first.start] : undefined
  let end = next !== undefined && '([`+-/'.includes(next) ? ';' : terminator(source)
  let sameLine = first && !source.slice(position, first.start).includes('\n')
  return { start: position, end: position, text: `${eol}${inner}${declaration}${end}${sameLine ? eol + inner : ''}` }
}

function terminator(source: string): string {
  return /^\uFEFF?(?:import\b|\} from\b)[^\n]*;\s*$/m.test(source) ? ';' : ''
}

function lineEnding(source: string): string {
  return source.includes('\r\n') ? '\r\n' : '\n'
}

function indentAt(source: string, offset: number): string {
  let start = source.lastIndexOf('\n', offset - 1) + 1
  return /^[ \t]*/.exec(source.slice(start, offset))?.[0] ?? ''
}

function textOf(source: string, node: Node): string {
  return source.slice(node.start, node.end)
}
