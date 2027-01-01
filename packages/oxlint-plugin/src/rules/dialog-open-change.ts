import type { ESTree, Rule } from '@oxlint/plugins'
import { dialogHeadings } from '../components.js'
import {
  elementKind,
  findAttribute,
  hasSpread,
  isKnownOn,
  readProp,
  unwrap,
  type Framework,
} from '../jsx.js'

function ignoresArguments(handler: ESTree.JSXAttribute): boolean {
  if (handler.value?.type !== 'JSXExpressionContainer') return false
  const expression = unwrap(handler.value.expression)
  return (expression.type === 'ArrowFunctionExpression' || expression.type === 'FunctionExpression')
    && expression.params.length === 0
}

export const dialogOpenChange: Rule = {
  meta: {
    type: 'problem',
    docs: { description: 'Require a close request handler on controlled dialogs', recommended: true },
    hasSuggestions: true,
    schema: [],
    messages: {
      missing:
        'This {{component}} ignores Escape, the backdrop and its close button, because `open` is controlled and nothing handles close requests. Add `onOpenChange`.',
      closedCallback:
        '`onClose` runs only after this {{component}} has closed, so it cannot close it. Update `open` in `onOpenChange`.',
      staysOpen:
        'This {{component}} can open only once. It closes itself, but your `open` stays true, so setting it to true again changes nothing. {{fix}}',
      rename: 'Rename `onClose` to `onOpenChange`.',
    },
  },
  create(context) {
    const { sourceCode } = context

    /** How these adapters connect `open` in both directions. */
    const bindings: Partial<Record<Framework, string>> = {
      vue: 'Use `v-model:open`.', svelte: 'Use `bind:open`.', angular: 'Use `[(open)]`.',
    }

    function mayIgnoreEscape(element: ESTree.JSXElement, framework: Framework, component: string): boolean {
      const flags = ['noKeyboardDismiss', 'keyboardDismissDisabled']
      if (component === 'Drawer') {
        flags.push('noDismiss')
        const dismissable = readProp(element, 'dismissable')
        if (dismissable && !isKnownOn(dismissable)) return true
      }
      const values = flags.map(flag => readProp(element, flag)).filter(value => value !== undefined)
      // Remix AlertDialog keeps Escape and the backdrop off unless the author turns them on.
      if (framework === 'remix' && component === 'AlertDialog' && values.length === 0) return true
      return values.some(value => !value.known || Boolean(value.value))
    }

    return {
      JSXElement(node: ESTree.JSXElement) {
        const kind = elementKind(sourceCode, node)
        if (kind.type !== 'umstack' || !dialogHeadings.has(kind.name)) return
        const { framework, name: component } = kind
        const open = readProp(node, 'open')
        if (!open || (open.known && !open.value)) return
        // A Remix mixin or an unseen prop may handle closing.
        if (['onOpenChange', 'onBeforeClose', 'mix'].some(name => findAttribute(node, name)) || hasSpread(node)) return
        const onClose = findAttribute(node, 'onClose')
        // Drawer kept `onClose` as a close request everywhere except Remix.
        if (onClose && component === 'Drawer' && framework !== 'remix') return
        // `open` without a value is usually a story, a test or a dialog its parent unmounts.
        if (!onClose && open.known) return
        if (mayIgnoreEscape(node, framework, component)) return
        // `um-*` dialogs change their own attribute.
        if (framework === 'web') return
        const fix = bindings[framework]
        if (fix !== undefined) {
          // Any handler may set `open` back.
          if (!onClose) context.report({ node: node.openingElement, messageId: 'staysOpen', data: { component, fix } })
          return
        }

        context.report({
          node: onClose ?? node.openingElement,
          messageId: onClose ? 'closedCallback' : 'missing',
          data: { component },
          suggest: onClose && ignoresArguments(onClose)
            ? [{ messageId: 'rename', fix: fixer => fixer.replaceText(onClose.name, 'onOpenChange') }]
            : [],
        })
      },
    }
  },
}
