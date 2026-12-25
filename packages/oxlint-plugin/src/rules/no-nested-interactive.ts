import type { ESTree, Rule } from '@oxlint/plugins'
import { interactiveUmstackControls } from '../catalog.js'
import { attributeName, elementKind, findAttribute, parentOf, readProp } from '../jsx.js'

const NATIVE_NESTED_CONTROLS = new Set(['button', 'a', 'input', 'select', 'textarea', 'summary'])
const CONTENT_PROPS = new Set(['startContent', 'endContent', 'children'])
const OVERLAY_PORTALS = new Set(['Modal', 'Drawer', 'AlertDialog', 'Popover', 'Dropdown'])
const FUNCTION_NODES = new Set(['ArrowFunctionExpression', 'FunctionExpression', 'FunctionDeclaration'])

function describeInteractive(
  element: ESTree.JSXElement,
  sourceCode: Parameters<typeof elementKind>[0],
): { label: string; isContainer: boolean } | undefined {
  const kind = elementKind(sourceCode, element)
  if (kind.type === 'umstack') {
    if (interactiveUmstackControls.has(kind.name)) {
      return { label: kind.name, isContainer: true }
    }
    return undefined
  }
  if (kind.type !== 'native') return undefined
  if (kind.name === 'button' || kind.name === 'summary') {
    return { label: `<${kind.name}>`, isContainer: true }
  }
  if (kind.name === 'a') {
    const hasHref = findAttribute(element, 'href') !== undefined
    const hasClick = findAttribute(element, 'onClick') !== undefined
    const role = readProp(element, 'role')
    const interactiveRole = role?.known && (role.value === 'button' || role.value === 'link')
    if (hasHref || hasClick || interactiveRole) {
      return { label: '<a>', isContainer: true }
    }
    return undefined
  }
  if (kind.name === 'input') {
    const type = readProp(element, 'type')
    if (type?.known && type.value === 'hidden') return undefined
    return { label: '<input>', isContainer: false }
  }
  if (NATIVE_NESTED_CONTROLS.has(kind.name)) {
    return { label: `<${kind.name}>`, isContainer: false }
  }
  return undefined
}

export const noNestedInteractive: Rule = {
  meta: {
    type: 'problem',
    docs: { description: 'Disallow nesting buttons, links, or interactive controls inside a button or link', recommended: true },
    schema: [],
    messages: {
      nested:
        'Do not nest {{inner}} inside {{outer}}. Interactive controls inside a button or link produce invalid HTML and break keyboard and screen reader activation.',
    },
  },
  create(context) {
    const { sourceCode } = context

    function findInteractiveAncestor(node: ESTree.JSXElement): string | undefined {
      let current: ESTree.Node | undefined = parentOf(node)
      while (current) {
        if (FUNCTION_NODES.has(current.type)) return undefined
        if (current.type === 'JSXAttribute') {
          if (!CONTENT_PROPS.has(attributeName(current))) return undefined
        }
        if (current.type === 'JSXElement') {
          const kind = elementKind(sourceCode, current)
          if (kind.type === 'umstack' && OVERLAY_PORTALS.has(kind.name)) return undefined
          const info = describeInteractive(current, sourceCode)
          if (info?.isContainer) return info.label
        }
        current = parentOf(current)
      }
      return undefined
    }

    return {
      JSXElement(node: ESTree.JSXElement) {
        const inner = describeInteractive(node, sourceCode)
        if (!inner) return
        const outer = findInteractiveAncestor(node)
        if (!outer) return

        context.report({
          node: node.openingElement,
          messageId: 'nested',
          data: { inner: inner.label, outer },
        })
      },
    }
  },
}
