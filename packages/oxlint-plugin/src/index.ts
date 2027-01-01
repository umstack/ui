import type { Rule } from '@oxlint/plugins'
import { buttonAccessibleName } from './rules/button-accessible-name.js'
import { dialogAccessibleName } from './rules/dialog-accessible-name.js'
import { dialogOpenChange } from './rules/dialog-open-change.js'
import { fieldAccessibleName } from './rules/field-accessible-name.js'
import { formSubmitButton } from './rules/form-submit-button.js'
import { noDeprecatedProps } from './rules/no-deprecated-props.js'
import { noNestedInteractive } from './rules/no-nested-interactive.js'
import { noRawColors } from './rules/no-raw-colors.js'
import { noReactInRemix } from './rules/no-react-in-remix.js'
import { remixStaticSetup } from './rules/remix-static-setup.js'
import { withTemplates } from './templates/with-templates.js'

const rules: Record<string, Rule> = {
  'button-accessible-name': withTemplates(buttonAccessibleName),
  'dialog-accessible-name': withTemplates(dialogAccessibleName),
  'dialog-open-change': withTemplates(dialogOpenChange),
  'field-accessible-name': withTemplates(fieldAccessibleName),
  'form-submit-button': withTemplates(formSubmitButton),
  'no-deprecated-props': withTemplates(noDeprecatedProps),
  'no-nested-interactive': withTemplates(noNestedInteractive),
  'no-raw-colors': withTemplates(noRawColors),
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
