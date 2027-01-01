import { angularKind, type ImportedName } from './kinds.js'
import {
  attribute, conditional, element, eventName, expression, fragment, literal, object, propName, text, unknownValue,
  type Range, type TemplateNode,
} from './tree.js'

/** The parts of `@angular/compiler` that are used. The application's own copy is loaded, so its types are not available. */
interface Span { start: { offset: number }; end: { offset: number } }
interface AngularValue { ast?: AngularValue; value?: unknown; trueExp?: AngularValue; falseExp?: AngularValue; keys?: { key?: string }[]; values?: AngularValue[] }
interface AngularAttribute { name: string; type?: number; value?: string | AngularValue; valueSpan?: Span; sourceSpan: Span }
interface AngularNode {
  name?: string
  tagName?: string | null
  value?: unknown
  attributes?: AngularAttribute[]
  inputs?: AngularAttribute[]
  outputs?: AngularAttribute[]
  templateAttrs?: unknown[]
  references?: unknown[]
  children?: AngularNode[]
  sourceSpan: Span
  startSourceSpan?: Span
  [key: string]: unknown
}
export interface AngularCompiler {
  parseTemplate(template: string, url: string, options: { preserveWhitespaces?: boolean }): { nodes: AngularNode[]; errors: unknown[] | null }
}

const STYLE = 3, CLASS = 2
/** The fields of a block, such as `@if`, that hold content besides `children`. */
const blockParts = ['branches', 'groups', 'empty', 'placeholder', 'loading', 'error']

const rangeOf = ({ start, end }: Span): Range => [start.offset, end.offset]

function valueOf(value: AngularValue | undefined, range: Range): TemplateNode {
  if (value === undefined) return unknownValue(range)
  if (value.ast !== undefined) return valueOf(value.ast, range)
  if (value.trueExp !== undefined) return conditional(valueOf(value.trueExp, range), valueOf(value.falseExp, range), range)
  const { keys, values } = value
  if (keys !== undefined && values !== undefined) {
    return object(keys.flatMap(({ key }, index) => key === undefined ? [] : [{ name: key, value: valueOf(values[index], range) }]), range)
  }
  // Only a literal has a value and nothing else that describes it.
  const isLiteral = 'value' in value && ['string', 'number', 'boolean'].includes(typeof value.value) && !('receiver' in value) && !('name' in value)
  return isLiteral ? literal(value.value, range) : unknownValue(range)
}

function readAttributes(node: AngularNode): TemplateNode[] {
  const fixed = (node.attributes ?? []).map(item => {
    const range = rangeOf(item.sourceSpan)
    return attribute(propName(item.name), range, item.valueSpan === undefined ? undefined : literal(item.value, range))
  })
  const inputs = (node.inputs ?? []).map(item => {
    const range = rangeOf(item.sourceSpan)
    const value = valueOf(item.value as AngularValue, range)
    if (item.type === STYLE) return attribute('style', range, object([{ name: item.name, value }], range))
    return item.type === CLASS ? attribute('class', range, unknownValue(range)) : attribute(propName(item.name), range, value)
  })
  const outputs = (node.outputs ?? []).map(item => {
    const range = rangeOf(item.sourceSpan)
    return attribute(item.name === 'ngSubmit' ? 'onSubmit' : eventName(item.name), range, unknownValue(range))
  })
  // Code can reach the element through `#name`.
  const references = (node.references ?? []).map(() => attribute('ref', rangeOf(node.startSourceSpan ?? node.sourceSpan), undefined))
  return [...fixed, ...inputs, ...outputs, ...references]
}

function readNode(node: AngularNode, imports: ReadonlyMap<string, ImportedName>): TemplateNode[] {
  const range = rangeOf(node.sourceSpan)
  const children = (node.children ?? []).flatMap(child => readNode(child, imports))
  if ('selector' in node) return [expression(unknownValue(range))]
  // `<ng-template>`, and the wrapper that `*ngIf` puts around an element.
  if ('tagName' in node || node.name === 'ng-container') return [fragment(children, range)]
  if (node.inputs !== undefined && node.name !== undefined) {
    return [element(angularKind(node.name, imports), node.name, rangeOf(node.startSourceSpan ?? node.sourceSpan), readAttributes(node), children)]
  }
  const parts = blockParts.flatMap(part => {
    const value = node[part]
    return (Array.isArray(value) ? value : value === null || value === undefined ? [] : [value]) as AngularNode[]
  })
  if (node.children !== undefined || parts.length > 0) {
    return [fragment([...children, ...parts.flatMap(part => readNode(part, imports))], range)]
  }
  if (typeof node.value === 'string') return [text(node.value, range)]
  return node.value === undefined ? [] : [expression(unknownValue(range))]
}

export function readAngularTemplate(
  compiler: AngularCompiler, source: string, imports: ReadonlyMap<string, ImportedName>,
): TemplateNode | undefined {
  const { nodes, errors } = compiler.parseTemplate(source, 'template.html', {})
  if (errors !== null && errors.length > 0) return undefined
  return fragment(nodes.flatMap(node => readNode(node, imports)), [0, source.length])
}
