import type { ESTree } from '@oxlint/plugins'
import { setElementKind, type ElementKind } from '../jsx.js'

/**
 * Builds the JSX nodes that the rules read from the parts of a template, so that one rule works for every framework.
 * `range` holds positions in the text of the template's file.
 */
export type Range = [number, number]

interface TemplateNode {
  type: string
  range: Range
  parent?: TemplateNode
  [key: string]: unknown
}

/** An expression whose value the template does not show. */
export function unknownValue(range: Range): TemplateNode {
  return { type: 'TemplateExpression', range }
}

export function literal(value: unknown, range: Range): TemplateNode {
  return { type: 'Literal', value, range }
}

/** The expression types that the rules look into. Everything else counts as unknown. */
export function conditional(consequent: TemplateNode, alternate: TemplateNode, range: Range): TemplateNode {
  return { type: 'ConditionalExpression', consequent, alternate, range }
}

export function object(entries: { name: string; value: TemplateNode }[], range: Range): TemplateNode {
  return {
    type: 'ObjectExpression',
    range,
    properties: entries.map(({ name, value }) => ({
      type: 'Property', computed: false, shorthand: false, key: { type: 'Literal', value: name, range: value.range }, value, range: value.range,
    })),
  }
}

/** `value` is missing for an attribute that is only a name, such as `disabled`. */
export function attribute(name: string, range: Range, value?: TemplateNode): TemplateNode {
  const node: TemplateNode = {
    type: 'JSXAttribute',
    name: { type: 'JSXIdentifier', name, range },
    value: value === undefined || value.type === 'Literal' ? value ?? null : { type: 'JSXExpressionContainer', expression: value, range: value.range },
    range,
  }
  return node
}

export function spread(range: Range): TemplateNode {
  return { type: 'JSXSpreadAttribute', argument: unknownValue(range), range }
}

export function text(value: string, range: Range): TemplateNode {
  return { type: 'JSXText', value, raw: value, range }
}

export function expression(value: TemplateNode): TemplateNode {
  return { type: 'JSXExpressionContainer', expression: value, range: value.range }
}

export function element(kind: ElementKind, tag: string, range: Range, attributes: TemplateNode[], children: TemplateNode[]): TemplateNode {
  const node: TemplateNode = {
    type: 'JSXElement',
    openingElement: { type: 'JSXOpeningElement', name: { type: 'JSXIdentifier', name: tag, range }, attributes, selfClosing: false, range },
    closingElement: null,
    children,
    range,
  }
  setElementKind(node as unknown as ESTree.JSXElement, kind)
  const opening = node.openingElement as TemplateNode
  opening.parent = node
  for (const item of attributes) {
    item.parent = opening
    const value = item.value as TemplateNode | null | undefined
    if (value !== null && value !== undefined) value.parent = item
  }
  for (const child of children) child.parent = node
  return node
}

export function fragment(children: TemplateNode[], range: Range): TemplateNode {
  const node: TemplateNode = { type: 'JSXFragment', children, range }
  for (const child of children) child.parent = node
  return node
}

export type { TemplateNode }

/** Attributes keep their names in HTML, but props and events have one name for all frameworks here: that of JSX. */
export function propName(name: string): string {
  const aria = /^aria-?(label(?:ledby)?)$/i.exec(name)
  if (aria !== null) return `aria-${String(aria[1]).toLowerCase()}`
  if (/^(?:aria|data)-/.test(name)) return name
  return name.replace(/-([a-z])/g, (_, letter: string) => letter.toUpperCase())
}

/** `click` and `update:open` become `onClick` and `onOpenChange`. */
export function eventName(name: string): string {
  const update = /^update:(.+)$/.exec(name)
  const event = propName(update === null ? name : `${propName(String(update[1]))}Change`)
  return `on${event.charAt(0).toUpperCase()}${event.slice(1)}`
}
