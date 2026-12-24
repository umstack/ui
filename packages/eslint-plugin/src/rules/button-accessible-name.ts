import type { Rule } from 'eslint'
import type { JSXElement } from 'estree-jsx'
import { contentNamedControls } from '../components.js'
import {
  attributeContent,
  elementContent,
  elementKind,
  hasSpread,
  isJsxChild,
  isKnownOn,
  parentOf,
  readProp,
} from '../jsx.js'
import { hasExplicitName, mayProvideName } from '../names.js'

export const buttonAccessibleName: Rule.RuleModule = {
  meta: {
    type: 'problem',
    docs: { description: 'Require an accessible name on buttons and links that show only an icon', recommended: true },
    schema: [],
    messages: {
      missing:
        'This {{component}} has no accessible name, so screen readers announce only its role. Add `aria-label`. A Tooltip describes the control but does not name it.',
    },
  },
  create(context) {
    const { sourceCode } = context

    function isInsideLabel(element: JSXElement): boolean {
      return sourceCode.getAncestors(element).some(ancestor => {
        if (ancestor.type !== 'JSXElement') return false
        const kind = elementKind(sourceCode, ancestor)
        return kind.type === 'native' && kind.name === 'label'
      })
    }

    return {
      JSXElement(node: JSXElement) {
        const kind = elementKind(sourceCode, node)
        if (kind.type !== 'umstack' || !contentNamedControls.has(kind.name)) return
        if (hasSpread(node) || hasExplicitName(node)) return

        const content = [
          ...elementContent(node, sourceCode),
          ...attributeContent(node, 'startContent', sourceCode),
          ...attributeContent(node, 'endContent', sourceCode),
        ]
        // `render={<Button />}` may receive its children from the component it is passed to.
        if (content.length === 0 && (parentOf(node)?.type === 'JSXAttribute' || !isJsxChild(node))) return
        if (mayProvideName(content, sourceCode, isKnownOn(readProp(node, 'iconOnly'))) || isInsideLabel(node)) return

        context.report({ node: node.openingElement, messageId: 'missing', data: { component: kind.name } })
      },
    }
  },
}
