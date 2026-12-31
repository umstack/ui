import { defaultI18nContext } from '@umstack/core'
import type { I18nContextValue } from '@umstack/core'

const english = /* @__PURE__ */ defaultI18nContext()

/**
 * `useI18n` for a Server Component, which has no context and no browser: built-in texts are English there.
 * The build points the components at `#i18n`, and package.json picks this file for the `react-server` condition.
 */
export function useI18n(): I18nContextValue {
  return english
}
