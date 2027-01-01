import { importedKind, type ImportedName } from './kinds.js'
import {
  attribute, conditional, element, eventName, expression, fragment, literal, object, propName, spread, text, unknownValue,
  type Range, type TemplateNode,
} from './tree.js'

/** The parts of `vue/compiler-sfc` that are used. The application's own copy is loaded, so its types are not available. */
interface Located { loc: { start: { offset: number }; end: { offset: number } } }
interface BabelNode { type: string; [key: string]: unknown }
interface VueExpression extends Located { content: string; isStatic?: boolean; ast?: BabelNode | false | null }
interface VueProp extends Located {
  type: number
  name: string
  rawName?: string
  value?: Located & { content: string }
  arg?: VueExpression
  exp?: VueExpression
}
interface VueNode extends Located { type: number; tag: string; tagType?: number; content?: unknown; props?: VueProp[]; children?: VueNode[] }
interface VueBlock { content: string; lang?: string }
export interface VueCompiler {
  parse(source: string): {
    descriptor: { template: { ast?: VueNode } | null; script: VueBlock | null; scriptSetup: VueBlock | null }
  }
}

const TEXT = 2, COMMENT = 3, ATTRIBUTE = 6
const COMPONENT = 1, SLOT = 2, TEMPLATE = 3
/** Directives that change neither the props nor the handlers of an element. */
const silent = new Set(['cloak', 'else', 'else-if', 'for', 'if', 'memo', 'once', 'pre', 'show', 'slot'])

const rangeOf = (node: Located): Range => [node.loc.start.offset, node.loc.end.offset]

function fromBabel(node: BabelNode, range: Range): TemplateNode {
  const inner = (key: string) => fromBabel(node[key] as BabelNode, range)
  switch (node.type) {
    case 'StringLiteral':
    case 'NumericLiteral':
    case 'BooleanLiteral': return literal(node.value, range)
    case 'NullLiteral': return literal(null, range)
    case 'ConditionalExpression': return conditional(inner('consequent'), inner('alternate'), range)
    case 'TSAsExpression':
    case 'TSNonNullExpression':
    case 'ParenthesizedExpression': return inner('expression')
    case 'ObjectExpression': return object((node.properties as BabelNode[]).flatMap(property => {
      const key = property.key as { name?: string; value?: unknown } | undefined
      if (property.type !== 'ObjectProperty' || property.computed === true || key === undefined) return []
      return [{ name: String(key.name ?? key.value), value: fromBabel(property.value as BabelNode, range) }]
    }), range)
    default: return unknownValue(range)
  }
}

function valueOf(exp: VueExpression | undefined, range: Range): TemplateNode {
  if (exp === undefined) return unknownValue(range)
  if (exp.content === 'true' || exp.content === 'false') return literal(exp.content === 'true', range)
  return exp.ast ? fromBabel(exp.ast, range) : unknownValue(range)
}

function readProp(prop: VueProp): TemplateNode[] {
  const range = rangeOf(prop)
  if (prop.type === ATTRIBUTE) {
    return [attribute(propName(prop.name), range, prop.value === undefined ? undefined : literal(prop.value.content, range))]
  }
  if (silent.has(prop.name)) return []
  if (prop.name === 'html' || prop.name === 'text') return [attribute('innerHTML', range, unknownValue(range))]
  const { arg } = prop
  if (prop.name === 'model') {
    const name = arg === undefined ? 'modelValue' : propName(arg.content)
    return [attribute(name, range, unknownValue(range)), attribute(eventName(`update:${name}`), range, unknownValue(range))]
  }
  if (prop.name !== 'bind' && prop.name !== 'on') return [attribute('directive', range, unknownValue(range))]
  // `v-bind="props"` and `:[name]` can set anything.
  if (arg === undefined || arg.isStatic === false) return [spread(range)]
  return prop.name === 'on'
    ? [attribute(eventName(arg.content), range, unknownValue(range))]
    : [attribute(propName(arg.content), range, valueOf(prop.exp, range))]
}

function readNode(node: VueNode, imports: ReadonlyMap<string, ImportedName>): TemplateNode[] {
  const range = rangeOf(node)
  if (node.type === TEXT) return [text(String(node.content), range)]
  if (node.type === COMMENT) return []
  if (node.type !== 1 || node.tagType === SLOT) return [expression(unknownValue(range))]
  const children = (node.children ?? []).flatMap(child => readNode(child, imports))
  if (node.tagType === TEMPLATE) return [fragment(children, range)]
  const kind = importedKind(node.tag, node.tagType === COMPONENT, imports)
  return [element(kind, node.tag, range, (node.props ?? []).flatMap(readProp), children)]
}

export function readVueTemplate(
  compiler: VueCompiler, source: string, script: string, imports: ReadonlyMap<string, ImportedName>,
): TemplateNode | undefined {
  const { template, script: plain, scriptSetup } = compiler.parse(source).descriptor
  // Another language, such as Pug, has no tree.
  if (template === null || template.ast === undefined) return undefined
  // Oxlint runs a rule once for each script. The template belongs to `<script setup>` when there is one.
  const main = scriptSetup ?? plain
  if (main !== null && main.content.trim() !== script.trim()) return undefined
  return fragment((template.ast.children ?? []).flatMap(child => readNode(child, imports)), [0, source.length])
}
