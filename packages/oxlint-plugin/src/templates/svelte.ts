import { importedKind, type ImportedName } from './kinds.js'
import {
  attribute, conditional, element, eventName, expression, fragment, literal, object, propName, spread, text, unknownValue,
  type Range, type TemplateNode,
} from './tree.js'

/** The parts of `svelte/compiler` that are used. The application's own copy is loaded, so its types are not available. */
interface SvelteNode { type: string; start: number; end: number; name?: string; [key: string]: unknown }
interface SvelteFragment { nodes: SvelteNode[] }
export interface SvelteCompiler {
  parse(source: string, options: { modern: true }): { fragment: SvelteFragment; instance: { content: SvelteNode } | null }
}

/** The fields of a block, such as `{#if}`, that hold content. */
const blockParts = ['consequent', 'alternate', 'body', 'fallback', 'pending', 'then', 'catch', 'fragment']
const elementTypes = new Set(['RegularElement', 'Component', 'TitleElement', 'SvelteHead'])

const rangeOf = (node: SvelteNode): Range => [node.start, node.end]

function valueOf(node: SvelteNode, range: Range): TemplateNode {
  const inner = (key: string) => valueOf(node[key] as SvelteNode, range)
  switch (node.type) {
    case 'Literal': return literal(node.value, range)
    case 'ConditionalExpression': return conditional(inner('consequent'), inner('alternate'), range)
    case 'TSAsExpression':
    case 'TSNonNullExpression': return inner('expression')
    default: return unknownValue(range)
  }
}

/** The value of `name="text"`, `name={expression}` or `name="text {expression}"`. */
function attributeValue(value: unknown, range: Range): TemplateNode | undefined {
  if (value === true) return undefined
  const parts = (Array.isArray(value) ? value : [value]) as SvelteNode[]
  const [first] = parts
  if (first === undefined) return literal('', range)
  if (parts.length > 1) return unknownValue(range)
  return first.type === 'Text' ? literal(first.data, range) : valueOf(first.expression as SvelteNode, range)
}

/** Svelte events are props in lowercase, and some components use the JSX spelling. */
function attributeName(name: string): string {
  return /^on[a-z]/.test(name) ? eventName(name.slice(2)) : propName(name)
}

function readAttribute(node: SvelteNode): TemplateNode[] {
  const range = rangeOf(node)
  const name = String(node.name)
  switch (node.type) {
    case 'Attribute': return [attribute(attributeName(name), range, attributeValue(node.value, range))]
    case 'SpreadAttribute': return [spread(range)]
    case 'BindDirective': return [
      attribute(propName(name), range, unknownValue(range)), attribute(eventName(`update:${name}`), range, unknownValue(range)),
    ]
    case 'OnDirective': return [attribute(eventName(name), range, unknownValue(range))]
    case 'ClassDirective': return [attribute('class', range, unknownValue(range))]
    case 'StyleDirective': {
      const value = attributeValue(node.value, range)
      return value === undefined ? [] : [attribute('style', range, object([{ name, value }], range))]
    }
    default: return [attribute('directive', range, unknownValue(range))]
  }
}

function readFragment(part: unknown, imports: ReadonlyMap<string, ImportedName>): TemplateNode[] {
  if (typeof part !== 'object' || part === null || !('nodes' in part)) return []
  return (part as SvelteFragment).nodes.flatMap(node => readNode(node, imports))
}

function readNode(node: SvelteNode, imports: ReadonlyMap<string, ImportedName>): TemplateNode[] {
  const range = rangeOf(node)
  if (node.type === 'Text') return [text(String(node.data), range)]
  if (['Comment', 'ConstTag', 'DebugTag', 'DeclarationTag'].includes(node.type)) return []
  if (elementTypes.has(node.type)) {
    const tag = String(node.name)
    const attributes = (node.attributes as SvelteNode[]).flatMap(readAttribute)
    return [element(importedKind(tag, node.type === 'Component', imports), tag, range, attributes, readFragment(node.fragment, imports))]
  }
  // `<svelte:element>`, `<svelte:component>` and similar can be anything.
  if ('attributes' in node) {
    const tag = String(node.name)
    return [element({ type: 'foreign', name: tag, source: undefined }, tag, range, [], readFragment(node.fragment, imports))]
  }
  if (node.type.endsWith('Block')) return [fragment(blockParts.flatMap(part => readFragment(node[part], imports)), range)]
  return [expression(unknownValue(range))]
}

export function readSvelteTemplate(
  compiler: SvelteCompiler, source: string, script: string, imports: ReadonlyMap<string, ImportedName>,
): TemplateNode | undefined {
  const { fragment: root, instance } = compiler.parse(source, { modern: true })
  // Oxlint runs a rule once for each script. `<script module>` is not the one that the markup belongs to.
  if (instance !== null && source.slice(instance.content.start, instance.content.end).trim() !== script.trim()) return undefined
  return fragment(readFragment(root, imports), [0, source.length])
}
