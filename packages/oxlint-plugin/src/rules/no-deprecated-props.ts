import type { ESTree, FixFn, Rule } from '@oxlint/plugins'
import { allUmstackComponents } from '../catalog.js'
import {
  attributeName,
  elementKind,
  findAttribute,
  setupObject,
  staticValue,
  unwrap,
  type Framework,
} from '../jsx.js'

interface PropReplacement {
  replacement: string
  reason: string
  /** Optional custom replacement for the entire JSXAttribute node (e.g. `noDismiss` -> `dismissable={false}`). */
  fullAttribute?: (attribute: ESTree.JSXAttribute) => { text: string; safeAutofix: boolean } | undefined
  /** Whether renaming just the attribute name is safe to autofix directly. */
  safeRename?: (attribute: ESTree.JSXAttribute) => boolean
}

const DIALOGS = new Set(['Modal', 'AlertDialog', 'Drawer'])
const KEYBOARD_DIALOGS = new Set(['Modal', 'AlertDialog'])
const CHECKED_CONTROLS = new Set(['Checkbox', 'Switch'])
const OPEN_CONTROLS = new Set(['Modal', 'Drawer', 'AlertDialog', 'Popover', 'Tooltip', 'Dropdown', 'CommandPalette'])
const PRESS_CONTROLS = new Set(['Button', 'Link', 'ToggleButton'])

function isZeroArgHandler(attribute: ESTree.JSXAttribute): boolean {
  if (attribute.value?.type !== 'JSXExpressionContainer') return false
  const expr = unwrap(attribute.value.expression)
  return (expr.type === 'ArrowFunctionExpression' || expr.type === 'FunctionExpression') && expr.params.length === 0
}

function lookupDeprecatedProp(framework: Framework, component: string, prop: string): PropReplacement | undefined {
  if (framework === 'react' && prop === 'noDismiss' && DIALOGS.has(component)) {
    return {
      replacement: 'dismissable',
      reason: '`noDismiss` is a legacy React alias; use `dismissable={false}` instead.',
      fullAttribute(attribute) {
        if (!attribute.value) return { text: 'dismissable={false}', safeAutofix: true }
        if (attribute.value.type !== 'JSXExpressionContainer') return undefined
        const value = staticValue(attribute.value.expression)
        if (!value.known) return undefined
        return value.value
          ? { text: 'dismissable={false}', safeAutofix: true }
          : { text: 'dismissable', safeAutofix: true }
      },
    }
  }

  if (framework === 'react' && prop === 'noKeyboardDismiss' && KEYBOARD_DIALOGS.has(component)) {
    return {
      replacement: 'keyboardDismissDisabled',
      reason: '`noKeyboardDismiss` is a legacy React alias; use `keyboardDismissDisabled` instead.',
      safeRename: () => true,
    }
  }

  if (prop === 'isDisabled' && component !== 'Tooltip') {
    return { replacement: 'disabled', reason: 'umstack uses the native `disabled` prop instead of `isDisabled`.', safeRename: () => true }
  }
  if (prop === 'isLoading') {
    return { replacement: 'loading', reason: 'umstack uses `loading` instead of `isLoading`.', safeRename: () => true }
  }
  if (prop === 'isIconOnly') {
    return { replacement: 'iconOnly', reason: 'umstack uses `iconOnly` instead of `isIconOnly`.', safeRename: () => true }
  }
  if (prop === 'isRequired') {
    return { replacement: 'required', reason: 'umstack uses the native `required` prop instead of `isRequired`.', safeRename: () => true }
  }
  if (prop === 'isReadOnly') {
    return { replacement: 'readOnly', reason: 'umstack uses the native `readOnly` prop instead of `isReadOnly`.', safeRename: () => true }
  }
  if (prop === 'isFullWidth' && component === 'Button') {
    return { replacement: 'fullWidth', reason: 'umstack `Button` uses `fullWidth` instead of `isFullWidth`.', safeRename: () => true }
  }
  if (prop === 'isExternal' && component === 'Link') {
    return { replacement: 'external', reason: 'umstack `Link` uses `external` instead of `isExternal`.', safeRename: () => true }
  }
  if (prop === 'isIndeterminate' && (component === 'Checkbox' || component === 'Progress')) {
    return { replacement: 'indeterminate', reason: 'umstack uses `indeterminate` instead of `isIndeterminate`.', safeRename: () => true }
  }
  if (prop === 'isClearable' && component === 'Select') {
    return { replacement: 'clearable', reason: 'umstack `Select` uses `clearable` instead of `isClearable`.', safeRename: () => true }
  }
  if (prop === 'isDismissable' && DIALOGS.has(component) && framework !== 'solid') {
    return { replacement: 'dismissable', reason: 'umstack uses `dismissable` instead of `isDismissable`.', safeRename: () => true }
  }
  if (prop === 'isKeyboardDismissDisabled' && DIALOGS.has(component) && framework !== 'solid') {
    return {
      replacement: 'keyboardDismissDisabled',
      reason: 'umstack uses `keyboardDismissDisabled` instead of `isKeyboardDismissDisabled`.',
      safeRename: () => true,
    }
  }
  if (prop === 'isSelected' && CHECKED_CONTROLS.has(component)) {
    return { replacement: 'checked', reason: `umstack \`${component}\` uses \`checked\` instead of \`isSelected\`.`, safeRename: () => true }
  }
  if (prop === 'defaultSelected' && CHECKED_CONTROLS.has(component)) {
    return {
      replacement: 'defaultChecked',
      reason: `umstack \`${component}\` uses \`defaultChecked\` instead of \`defaultSelected\`.`,
      safeRename: () => true,
    }
  }
  if (prop === 'isOpen' && OPEN_CONTROLS.has(component)) {
    return { replacement: 'open', reason: `umstack \`${component}\` uses \`open\` instead of \`isOpen\`.`, safeRename: () => true }
  }
  if (prop === 'isInvalid') {
    return {
      replacement: 'validationState',
      reason: 'umstack uses `validationState="invalid"` (or `errorMessage`) instead of `isInvalid`.',
      fullAttribute(attribute) {
        if (!attribute.value) return { text: 'validationState="invalid"', safeAutofix: true }
        if (attribute.value.type !== 'JSXExpressionContainer') return undefined
        const val = staticValue(attribute.value.expression)
        return val.known && val.value === true ? { text: 'validationState="invalid"', safeAutofix: true } : undefined
      },
    }
  }
  if (prop === 'onPress' && PRESS_CONTROLS.has(component) && framework !== 'remix') {
    return {
      replacement: 'onClick',
      reason: 'umstack uses the native `onClick` handler instead of `onPress`.',
      safeRename: isZeroArgHandler,
    }
  }

  return undefined
}

export const noDeprecatedProps: Rule = {
  meta: {
    type: 'suggestion',
    docs: { description: 'Warn about legacy or HeroUI-style props on umstack components and offer a quick fix', recommended: true },
    fixable: 'code',
    hasSuggestions: true,
    schema: [],
    messages: {
      deprecated: 'Prop `{{old}}` on {{component}} is deprecated or legacy. {{reason}}',
      replace: 'Replace `{{old}}` with `{{next}}`.',
    },
  },
  create(context) {
    const { sourceCode } = context

    return {
      JSXElement(node: ESTree.JSXElement) {
        const kind = elementKind(sourceCode, node)
        if (kind.type !== 'umstack' || !allUmstackComponents.has(kind.name)) return

        for (const attribute of node.openingElement.attributes) {
          if (attribute.type !== 'JSXAttribute') continue
          const name = attributeName(attribute)
          const spec = lookupDeprecatedProp(kind.framework, kind.name, name)
          if (!spec) continue

          const hasConflict = findAttribute(node, spec.replacement) !== undefined
          let fix: FixFn | undefined
          let suggestion: { next: string; fix: FixFn } | undefined

          if (!hasConflict) {
            if (spec.fullAttribute) {
              const plan = spec.fullAttribute(attribute)
              if (plan) {
                const apply: FixFn = fixer => fixer.replaceText(attribute, plan.text)
                if (plan.safeAutofix) fix = apply
                suggestion = { next: plan.text, fix: apply }
              }
            } else {
              const apply: FixFn = fixer => fixer.replaceText(attribute.name, spec.replacement)
              if (spec.safeRename?.(attribute)) fix = apply
              suggestion = { next: spec.replacement, fix: apply }
            }
          }

          context.report({
            node: attribute,
            messageId: 'deprecated',
            data: { old: name, component: kind.name, reason: spec.reason },
            fix,
            suggest: suggestion
              ? [{ messageId: 'replace', data: { old: name, next: suggestion.next }, fix: suggestion.fix }]
              : [],
          })
        }

        // Also check Remix `setup={{ ... }}` object literal keys for deprecated props.
        if (kind.framework === 'remix') {
          const setup = setupObject(node)
          if (!setup) return
          const existingKeys = new Set<string>()
          for (const prop of setup.properties) {
            if (prop.type === 'Property' && !prop.computed && prop.key.type === 'Identifier') {
              existingKeys.add(prop.key.name)
            }
          }
          for (const prop of setup.properties) {
            if (prop.type !== 'Property' || prop.computed || prop.key.type !== 'Identifier') continue
            const oldKey = prop.key.name
            const spec = lookupDeprecatedProp('remix', kind.name, oldKey)
            if (!spec || spec.fullAttribute) continue
            const canFix = !existingKeys.has(spec.replacement) && !prop.shorthand
            const apply: FixFn = fixer => fixer.replaceText(prop.key, spec.replacement)
            context.report({
              node: prop.key,
              messageId: 'deprecated',
              data: { old: oldKey, component: kind.name, reason: spec.reason },
              fix: canFix ? apply : undefined,
              suggest: canFix ? [{ messageId: 'replace', data: { old: oldKey, next: spec.replacement }, fix: apply }] : [],
            })
          }
        }
      },
    }
  },
}
