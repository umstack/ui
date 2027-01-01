import type { ESTree, Scope, SourceCode, Variable } from '@oxlint/plugins'
import { webTags } from './catalog.js'

export type Framework = 'react' | 'remix' | 'solid' | 'vue' | 'svelte' | 'angular' | 'web'

/** What a JSX tag refers to. `foreign` covers everything whose output this file cannot show. */
export type ElementKind =
  | { type: 'umstack'; framework: Framework; name: string }
  | { type: 'native'; name: string }
  | { type: 'fragment' }
  | { type: 'foreign'; name: string; source: string | undefined }

export type StaticValue = { known: true; value: unknown } | { known: false }

/** One thing an element may render. `opaque` is an expression whose value is not visible here. */
export type Content =
  | { type: 'text' }
  | { type: 'opaque' }
  | { type: 'element'; node: ESTree.JSXElement }

type Child = ESTree.JSXText | ESTree.JSXExpressionContainer | ESTree.JSXSpreadChild | ESTree.JSXElement | ESTree.JSXFragment

export const adapterSource = /^@umstack\/(react|remix|solid|vue|svelte|angular)(?:\/|$)/
/** Elements of templates know what they are, because their tags are not bound in a scope. */
const templateKinds = new WeakMap<ESTree.JSXElement, ElementKind>()
const unknownValue: StaticValue = { known: false }

/** The parent, or `undefined` for the program itself. */
export function parentOf(node: ESTree.Node): ESTree.Node | undefined {
  return node.parent ?? undefined
}

/** Every ancestor, nearest first. */
export function ancestorsOf(node: ESTree.Node): ESTree.Node[] {
  const ancestors: ESTree.Node[] = []
  for (let parent = parentOf(node); parent; parent = parentOf(parent)) ancestors.push(parent)
  return ancestors
}

function findVariable(sourceCode: SourceCode, node: ESTree.Node, name: string): Variable | undefined {
  for (let scope: Scope | null = sourceCode.getScope(node); scope; scope = scope.upper) {
    const variable = scope.set.get(name)
    if (variable) return variable
  }
  return undefined
}

function importOf(sourceCode: SourceCode, node: ESTree.Node, name: string) {
  const definition = findVariable(sourceCode, node, name)?.defs[0]
  if (definition?.type !== 'ImportBinding' || definition.parent?.type !== 'ImportDeclaration') return undefined
  const source = String(definition.parent.source.value)
  const specifier = definition.node
  if (specifier.type !== 'ImportSpecifier') return { source, imported: undefined }
  const { imported } = specifier
  return { source, imported: imported.type === 'Identifier' ? imported.name : String(imported.value) }
}

export function setElementKind(element: ESTree.JSXElement, kind: ElementKind): void {
  templateKinds.set(element, kind)
}

/** A custom element of `@umstack/web`. Its tag is enough, because no other library may define it. */
export function webElement(tag: string): ElementKind | undefined {
  const name = webTags.get(tag)
  return name === undefined ? undefined : { type: 'umstack', framework: 'web', name }
}

export function elementKind(sourceCode: SourceCode, element: ESTree.JSXElement): ElementKind {
  const known = templateKinds.get(element)
  if (known !== undefined) return known
  const tag = element.openingElement.name
  if (tag.type === 'JSXNamespacedName') return { type: 'native', name: `${tag.namespace.name}:${tag.name.name}` }

  let local: string
  let member: string | undefined
  if (tag.type === 'JSXIdentifier') {
    local = tag.name
    // Other custom elements render on their own, so their output is as unknown as a foreign component's.
    if (/^[a-z]/.test(local)) {
      return webElement(local) ?? (local.includes('-') ? { type: 'foreign', name: local, source: undefined } : { type: 'native', name: local })
    }
  } else {
    member = tag.property.name
    if (tag.object.type !== 'JSXIdentifier') return { type: 'foreign', name: member, source: undefined }
    local = tag.object.name
  }

  const binding = importOf(sourceCode, element, local)
  const name = member ?? binding?.imported ?? local
  if (binding && name === 'Fragment') return { type: 'fragment' }
  const framework = binding ? adapterSource.exec(binding.source)?.[1] as Framework | undefined : undefined
  // `Slots.Header` is only an adapter export when `Slots` is a namespace import.
  if (framework && (member === undefined || binding?.imported === undefined)) {
    return { type: 'umstack', framework, name }
  }
  return { type: 'foreign', name, source: binding?.source }
}

/** Remove TypeScript-only wrappers such as `value as const` and `value!`. */
export function unwrap(expression: ESTree.Node): ESTree.Node {
  let current = expression as ESTree.Node & { expression?: ESTree.Node }
  while (/^TS(?:As|Satisfies|NonNull|TypeAssertion)/.test(current.type) && current.expression) {
    current = current.expression as typeof current
  }
  return current
}

export function staticValue(expression: ESTree.Node): StaticValue {
  const node = unwrap(expression)
  if (node.type === 'Literal') return { known: true, value: node.value }
  if (node.type === 'Identifier' && node.name === 'undefined') return { known: true, value: undefined }
  if (node.type === 'TemplateLiteral' && node.expressions.length === 0) {
    return { known: true, value: node.quasis[0]?.value.cooked }
  }
  return unknownValue
}

export function hasSpread(element: ESTree.JSXElement): boolean {
  return element.openingElement.attributes.some(attribute => attribute.type === 'JSXSpreadAttribute')
}

export function attributeName(attribute: ESTree.JSXAttribute): string {
  const { name, parent } = attribute
  if (name.type !== 'JSXIdentifier') return `${name.namespace.name}:${name.name.name}`
  // `um-*` elements have attributes such as `icon-only`. The rules know them as `iconOnly`.
  const isWeb = parent.type === 'JSXOpeningElement' && parent.name.type === 'JSXIdentifier' && webTags.has(parent.name.name)
  return isWeb && !/^(?:aria|data)-/.test(name.name)
    ? name.name.replace(/-([a-z])/g, (_, letter: string) => letter.toUpperCase())
    : name.name
}

export function findAttribute(element: ESTree.JSXElement, name: string): ESTree.JSXAttribute | undefined {
  return element.openingElement.attributes.findLast((attribute): attribute is ESTree.JSXAttribute =>
    attribute.type === 'JSXAttribute' && attributeName(attribute) === name)
}

function attributeValue(attribute: ESTree.JSXAttribute): StaticValue {
  const { value } = attribute
  if (!value) return { known: true, value: true }
  if (value.type === 'Literal') return { known: true, value: value.value }
  return value.type === 'JSXExpressionContainer' ? staticValue(value.expression) : unknownValue
}

/** The object literal passed to a Remix component's `setup`, when it is written inline. */
export function setupObject(element: ESTree.JSXElement) {
  const value = findAttribute(element, 'setup')?.value
  if (value?.type !== 'JSXExpressionContainer') return undefined
  const expression = unwrap(value.expression)
  return expression.type === 'ObjectExpression' ? expression : undefined
}

function setupValue(element: ESTree.JSXElement, name: string): StaticValue | undefined {
  if (!findAttribute(element, 'setup')) return undefined
  const setup = setupObject(element)
  if (!setup) return unknownValue
  for (const property of setup.properties.toReversed()) {
    if (property.type !== 'Property' || property.computed) return unknownValue
    const key = property.key.type === 'Identifier' ? property.key.name : property.key.type === 'Literal' ? property.key.value : undefined
    if (key === name) return staticValue(property.value)
  }
  return undefined
}

/** Read a prop, including one given through Remix `setup`. Returns `undefined` when it is not set. */
export function readProp(element: ESTree.JSXElement, name: string): StaticValue | undefined {
  const attribute = findAttribute(element, name)
  return attribute ? attributeValue(attribute) : setupValue(element, name)
}

export function isKnownOn(value: StaticValue | undefined): boolean {
  return value !== undefined && value.known && Boolean(value.value) && value.value !== 'false'
}

/** True unless the prop is absent or visibly blank, so an expression counts as a value. */
export function mayHaveText(value: StaticValue | undefined): boolean {
  if (value === undefined) return false
  return !value.known || (value.value != null && value.value !== false && String(value.value).trim() !== '')
}

function expressionContent(expression: ESTree.Node, sourceCode: SourceCode): Content[] {
  const node = unwrap(expression)
  if (node.type === 'JSXEmptyExpression') return []
  if (node.type === 'JSXElement' || node.type === 'JSXFragment') return childContent([node], sourceCode)
  if (node.type === 'ConditionalExpression') {
    return [...expressionContent(node.consequent, sourceCode), ...expressionContent(node.alternate, sourceCode)]
  }
  if (node.type === 'LogicalExpression') {
    const right = expressionContent(node.right, sourceCode)
    return node.operator === '&&' ? right : [...expressionContent(node.left, sourceCode), ...right]
  }
  if (node.type === 'ArrayExpression') {
    return node.elements.flatMap(item => item ? expressionContent(item, sourceCode) : [])
  }
  const value = staticValue(node)
  if (!value.known) return [{ type: 'opaque' }]
  return typeof value.value !== 'boolean' && mayHaveText(value) ? [{ type: 'text' }] : []
}

function childContent(children: readonly Child[], sourceCode: SourceCode): Content[] {
  return children.flatMap((child): Content[] => {
    switch (child.type) {
      case 'JSXText':
        return child.value.trim() ? [{ type: 'text' }] : []
      case 'JSXExpressionContainer':
        return expressionContent(child.expression, sourceCode)
      case 'JSXSpreadChild':
        return [{ type: 'opaque' }]
      case 'JSXFragment':
        return childContent(child.children, sourceCode)
      case 'JSXElement':
        return elementKind(sourceCode, child).type === 'fragment'
          ? elementContent(child, sourceCode)
          : [{ type: 'element', node: child }]
    }
  })
}

/** Content passed through an attribute, such as `startContent`. */
export function attributeContent(element: ESTree.JSXElement, name: string, sourceCode: SourceCode): Content[] {
  const value = findAttribute(element, name)?.value
  if (!value) return []
  if (value.type === 'Literal') return String(value.value).trim() ? [{ type: 'text' }] : []
  return childContent([value], sourceCode)
}

const rawContentProps = ['dangerouslySetInnerHTML', 'innerHTML', 'textContent', 'innerText']

/** What an element renders between its tags, with fragments and conditions flattened. */
export function elementContent(element: ESTree.JSXElement, sourceCode: SourceCode): Content[] {
  if (rawContentProps.some(name => findAttribute(element, name))) return [{ type: 'opaque' }]
  const children = childContent(element.children, sourceCode)
  if (children.length > 0) return children
  if (hasSpread(element)) return [{ type: 'opaque' }]
  return attributeContent(element, 'children', sourceCode)
}

/** True when the element sits between JSX tags, so nothing can clone it and add children. */
export function isJsxChild(element: ESTree.JSXElement): boolean {
  let parent = parentOf(element)
  while (parent && ['JSXExpressionContainer', 'ConditionalExpression', 'LogicalExpression'].includes(parent.type)) {
    parent = parentOf(parent)
  }
  return parent?.type === 'JSXElement' || parent?.type === 'JSXFragment'
}
