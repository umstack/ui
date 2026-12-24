import type { Rule } from 'eslint'
import type { JSXElement } from 'estree-jsx'
import { dialogBodies, dialogHeadings } from '../components.js'
import {
  elementContent,
  elementKind,
  findAttribute,
  hasSpread,
  isJsxChild,
  mayHaveText,
  readProp,
  type Content,
} from '../jsx.js'

export const dialogAccessibleName: Rule.RuleModule = {
  meta: {
    type: 'problem',
    docs: { description: 'Require a title or label on dialogs', recommended: true },
    schema: [],
    messages: {
      missing: 'This {{component}} has no accessible name. Add {{heading}}, `aria-label` or `aria-labelledby`.',
      alertHeader:
        'AlertDialogHeader does not name the dialog. Put the title in AlertDialogHeading, or add `aria-label`.',
    },
  },
  create(context) {
    const { sourceCode } = context

    return {
      JSXElement(node: JSXElement) {
        const kind = elementKind(sourceCode, node)
        if (kind.type !== 'umstack' || hasSpread(node)) return
        const heading = dialogHeadings.get(kind.name)
        if (!heading) return
        if (['aria-label', 'aria-labelledby'].some(name => mayHaveText(readProp(node, name)))) return

        let hasAlertHeader = false
        /** Whether the title is here, or could be hidden in content this file cannot show. */
        const mayContainHeading = (content: Content[], insideBody: boolean): boolean => content.some(item => {
          if (item.type === 'text') return false
          // Values shown in the body are text and data; elsewhere `{children}` may include the header.
          if (item.type === 'opaque') return !insideBody
          const child = item.node
          const part = elementKind(sourceCode, child)
          if (part.type === 'foreign') return true
          if (part.type === 'umstack') {
            if (part.name === heading.component) return true
            // A nested dialog's title belongs to that dialog.
            if (dialogHeadings.has(part.name)) return false
            if (part.name === 'AlertDialogHeader') hasAlertHeader = true
          } else if (part.type === 'native') {
            if (part.name === 'dialog') return false
            const className = findAttribute(child, 'className') ?? findAttribute(child, 'class')
            if (className && sourceCode.getText(className).includes(heading.className)) return true
          }
          const inBody = insideBody || (part.type === 'umstack' && dialogBodies.has(part.name))
          return mayContainHeading(elementContent(child, sourceCode), inBody)
        })

        const content = elementContent(node, sourceCode)
        // An empty dialog passed around as a value may receive its content later.
        if (content.length === 0 && !isJsxChild(node)) return
        if (mayContainHeading(content, false)) return

        context.report({
          node: node.openingElement,
          messageId: hasAlertHeader && kind.name === 'AlertDialog' ? 'alertHeader' : 'missing',
          data: { component: kind.name, heading: heading.component },
        })
      },
    }
  },
}
