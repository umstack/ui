import type { ESLint, Linter, Rule } from 'eslint'
import { buttonAccessibleName } from './rules/button-accessible-name.js'
import { dialogAccessibleName } from './rules/dialog-accessible-name.js'
import { dialogOpenChange } from './rules/dialog-open-change.js'
import { fieldAccessibleName } from './rules/field-accessible-name.js'
import { formSubmitButton } from './rules/form-submit-button.js'
import { noReactInRemix } from './rules/no-react-in-remix.js'
import { remixStaticSetup } from './rules/remix-static-setup.js'

declare const __PLUGIN_VERSION__: string

const rules = {
  'button-accessible-name': buttonAccessibleName,
  'dialog-accessible-name': dialogAccessibleName,
  'dialog-open-change': dialogOpenChange,
  'field-accessible-name': fieldAccessibleName,
  'form-submit-button': formSubmitButton,
  'no-react-in-remix': noReactInRemix,
  'remix-static-setup': remixStaticSetup,
} satisfies Record<string, Rule.RuleModule>

/** Named so the published types stay independent of ESLint's internal packages. */
export interface UmstackPlugin extends ESLint.Plugin {
  rules: Record<keyof typeof rules, Rule.RuleModule>
  configs: { recommended: Linter.Config }
}

const plugin: UmstackPlugin = {
  meta: { name: '@umstack/eslint-plugin', version: __PLUGIN_VERSION__, namespace: '@umstack' },
  rules,
  configs: {
    recommended: {
      name: '@umstack/recommended',
      // The config needs the plugin itself, which exists only once this object does.
      get plugins() {
        return { '@umstack': plugin }
      },
      rules: Object.fromEntries(Object.keys(rules).map(name => [`@umstack/${name}`, 'error'])),
    },
  },
}

export default plugin
