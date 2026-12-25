import type { ESTree, Rule, SourceCode } from '@oxlint/plugins'
import { interactiveControls } from '../catalog.js'
import { childLabelledFields, propLabelledFields } from '../components.js'
import { attributeName, elementKind, findAttribute, parentOf, readProp, type Framework } from '../jsx.js'

/** Props that a button or link shows inside itself. */
const contentProps = new Set(['children', 'startContent', 'endContent'])
const nativeFields = new Set(['input', 'select', 'textarea'])
/** Their children open in a layer above the page. */
const overlays = new Set(['AlertDialog', 'Drawer', 'Dropdown', 'Modal', 'Popover'])
/** They put `trigger` inside a button of their own, unless it already is one. */
const triggerOverlays = new Set(['Dropdown', 'Popover'])

/** How the message names a button or link, or `undefined` for anything else. */
function buttonOrLink(element: ESTree.JSXElement, sourceCode: SourceCode): string | undefined {
  const kind = elementKind(sourceCode, element)
  if (kind.type === 'umstack') return interactiveControls.has(kind.name) ? `\`${kind.name}\`` : undefined
  if (kind.type !== 'native') return undefined
  if (kind.name === 'button') return '`<button>`'
  if (kind.name !== 'a') return undefined
  const role = readProp(element, 'role')
  const isInteractive = findAttribute(element, 'href') || findAttribute(element, 'onClick')
    || (role?.known && (role.value === 'button' || role.value === 'link'))
  return isInteractive ? '`<a>`' : undefined
}

function field(element: ESTree.JSXElement, sourceCode: SourceCode): string | undefined {
  const kind = elementKind(sourceCode, element)
  if (kind.type === 'umstack') return childLabelledFields.has(kind.name) || propLabelledFields.has(kind.name) ? `\`${kind.name}\`` : undefined
  if (kind.type !== 'native' || !nativeFields.has(kind.name)) return undefined
  const type = readProp(element, 'type')
  return type?.known && type.value === 'hidden' ? undefined : `\`<${kind.name}>\``
}

/** False when the overlay certainly puts this trigger inside its own button. */
function mayBeTrigger(framework: Framework, element: ESTree.JSXElement, sourceCode: SourceCode): boolean {
  if (framework === 'remix') return false
  const kind = elementKind(sourceCode, element)
  if (kind.type === 'native') return kind.name === 'button'
  if (kind.type !== 'umstack') return true
  // React compares the component; Solid looks at the element that it rendered.
  return framework === 'react' ? kind.name === 'Button' : kind.name !== 'Link' && kind.name !== 'NavLink'
}

export const noNestedInteractive: Rule = {
  meta: {
    type: 'problem',
    docs: { description: 'Do not put a button, link or field inside a button or link', recommended: true },
    schema: [],
    messages: {
      nested: '{{inner}} is inside {{outer}}. A button or link cannot hold another control: browsers and screen readers do not reliably reach the inner one.',
    },
  },
  create(context) {
    const { sourceCode } = context

    /** The nearest button or link around the element, or `undefined` when there is none or it is not certain. */
    function findOuter(element: ESTree.JSXElement): string | undefined {
      /** The overlay whose trigger holds the element. It shows the trigger in place, not in its layer. */
      let triggerOf: ESTree.Node | undefined
      let isDirect = true
      for (let node = parentOf(element); node; node = parentOf(node)) {
        if (node.type === 'JSXElement') {
          const kind = elementKind(sourceCode, node)
          if (kind.type === 'foreign') return undefined
          if (kind.type === 'umstack' && overlays.has(kind.name) && node !== triggerOf) return undefined
          const outer = buttonOrLink(node, sourceCode)
          if (outer) return outer
          isDirect = false
        } else if (node.type === 'JSXAttribute') {
          const owner = node.parent?.parent
          if (owner?.type !== 'JSXElement') return undefined
          const kind = elementKind(sourceCode, owner)
          const name = attributeName(node)
          if (name === 'trigger' && kind.type === 'umstack' && triggerOverlays.has(kind.name)) {
            if (!isDirect || !mayBeTrigger(kind.framework, element, sourceCode)) return `the trigger button of \`${kind.name}\``
            triggerOf = owner
          } else if (!contentProps.has(name)) {
            return undefined
          }
        } else if (/Function/.test(node.type)) {
          return undefined
        }
      }
      return undefined
    }

    return {
      JSXElement(node: ESTree.JSXElement) {
        const inner = buttonOrLink(node, sourceCode) ?? field(node, sourceCode)
        const outer = inner && findOuter(node)
        if (outer) context.report({ node: node.openingElement, messageId: 'nested', data: { inner, outer } })
      },
    }
  },
}
