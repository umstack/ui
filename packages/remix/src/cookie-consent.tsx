import { ref } from '@remix-run/component'
import type { Handle, MixValue } from '@remix-run/component'
import { CookieConsentController } from '@umstack/core'
import type { CookieConsentOptions } from '@umstack/core'
import { useI18n } from './i18n.js'
import '@umstack/core/css/cookie-consent'

export { readCookieConsent } from '@umstack/core'
export type { CookieCategory, CookieConsentChoice, CookieConsentOptions } from '@umstack/core'

export interface CookieConsentProps extends CookieConsentOptions {
  class?: string
  mix?: MixValue<HTMLDivElement>
}

export function CookieConsent(handle: Handle<CookieConsentProps>) {
  const contextI18n = useI18n(handle)
  const options = () => ({ ...handle.props, i18n: handle.props.i18n ?? contextI18n() })
  let controller: CookieConsentController | undefined
  const bind = ref((node: HTMLDivElement, signal: AbortSignal) => {
    const current = controller = new CookieConsentController(node, options)
    current.connect()
    signal.addEventListener('abort', () => { current.disconnect(); controller = undefined }, { once: true })
  })
  return () => {
    const { class: className, mix } = handle.props
    handle.queueTask(() => controller?.sync())
    return <div class={className} data-cookie-consent-root="" mix={[bind, ...(Array.isArray(mix) ? mix : mix ? [mix] : [])]} />
  }
}
