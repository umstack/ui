import type { Rule } from 'eslint'
import type { JSXElement } from 'estree-jsx'
import { childLabelledFields, propLabelledFields, remixLabelOnlyFields } from '../components.js'
import { elementContent, elementKind, findAttribute, hasSpread, mayHaveText, readProp } from '../jsx.js'
import { hasExplicitName, mayProvideName } from '../names.js'

/** A `<label>` cannot sensibly wrap these, so nothing above them can name the field. */
const labelBoundaries = new Set([
  'article', 'aside', 'fieldset', 'footer', 'form', 'header', 'li', 'main', 'nav', 'ol', 'section',
  'table', 'tbody', 'td', 'tfoot', 'th', 'thead', 'tr', 'ul',
])

export const fieldAccessibleName: Rule.RuleModule = {
  meta: {
    type: 'problem',
    docs: { description: 'Require a label on form fields', recommended: true },
    schema: [],
    messages: {
      missing: 'This {{component}} has no label, so people using a screen reader cannot tell what it is for. Add {{fix}}.',
    },
  },
  create(context) {
    const { sourceCode } = context

    /** False when a wrapper this file cannot see into, or a `<label>`, may supply the name. */
    function isVisiblyUnlabelled(element: JSXElement): boolean {
      let hasContainer = false
      for (const ancestor of sourceCode.getAncestors(element).toReversed()) {
        // An element passed as a prop is rendered wherever its receiver decides.
        if (ancestor.type === 'JSXAttribute') return false
        if (ancestor.type !== 'JSXElement') continue
        const kind = elementKind(sourceCode, ancestor)
        if (kind.type === 'foreign') return false
        if (kind.type === 'fragment') continue
        if (kind.type === 'native') {
          if (kind.name === 'label') return false
          if (labelBoundaries.has(kind.name)) return true
        }
        hasContainer = true
      }
      // A field returned on its own may be wrapped in a label by the caller.
      return hasContainer
    }

    return {
      JSXElement(node: JSXElement) {
        const kind = elementKind(sourceCode, node)
        if (kind.type !== 'umstack') return
        const usesChildren = childLabelledFields.has(kind.name)
        if (!usesChildren && !propLabelledFields.has(kind.name)) return
        // An `id` can be the target of a label elsewhere.
        if (hasSpread(node) || hasExplicitName(node) || findAttribute(node, 'id')) return
        if (usesChildren) {
          if (mayProvideName(elementContent(node, sourceCode), sourceCode)) return
        } else {
          // Browsers fall back to the placeholder, which is a weak name but still a name.
          if (mayHaveText(readProp(node, 'label')) || mayHaveText(readProp(node, 'placeholder'))) return
          const type = readProp(node, 'type')
          if (type && (!type.known || type.value === 'hidden')) return
        }
        if (!isVisiblyUnlabelled(node)) return

        const fix = usesChildren
          ? 'text between its tags, or `aria-label`'
          : kind.framework === 'remix' && remixLabelOnlyFields.has(kind.name)
            ? 'a `label` prop'
            : 'a `label` prop, or `aria-label`'
        context.report({ node: node.openingElement, messageId: 'missing', data: { component: kind.name, fix } })
      },
    }
  },
}
