import type { CookieConsentOptions } from '@umstack/core'

export interface CookieConsentProps extends CookieConsentOptions {
  class?: string
}

export { default as CookieConsent } from './CookieConsent.svelte'
export { readCookieConsent } from '@umstack/core'
export type { CookieCategory, CookieConsentChoice, CookieConsentOptions } from '@umstack/core'
