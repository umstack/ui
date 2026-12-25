import type { Rule } from '@oxlint/plugins'
import { buttonAccessibleName } from './rules/button-accessible-name.js'
import { dialogAccessibleName } from './rules/dialog-accessible-name.js'
import { dialogOpenChange } from './rules/dialog-open-change.js'
import { fieldAccessibleName } from './rules/field-accessible-name.js'
import { formSubmitButton } from './rules/form-submit-button.js'
import { noReactInRemix } from './rules/no-react-in-remix.js'
import { remixStaticSetup } from './rules/remix-static-setup.js'

const rules: Record<string, Rule> = {
  'button-accessible-name': buttonAccessibleName,
  'dialog-accessible-name': dialogAccessibleName,
  'dialog-open-change': dialogOpenChange,
  'field-accessible-name': fieldAccessibleName,
  'form-submit-button': formSubmitButton,
  'no-react-in-remix': noReactInRemix,
  'remix-static-setup': remixStaticSetup,
}

/** Oxlint loads the plugin by name, so the published type needs no Oxlint types. */
const plugin: { meta: { name: string }; rules: Record<string, object> } = {
  // Oxlint uses this name as the rule prefix.
  meta: { name: '@umstack' },
  rules,
}

export default plugin
