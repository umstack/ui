import { createEffect, merge, onSettled, untrack } from 'solid-js'
import { CookieConsentController } from '@umstack/core'
import type { CookieConsentOptions } from '@umstack/core'
import { useI18n } from './i18n.js'
import '@umstack/core/css/cookie-consent'

export { readCookieConsent } from '@umstack/core'
export type { CookieCategory, CookieConsentChoice, CookieConsentOptions } from '@umstack/core'

export interface CookieConsentProps extends CookieConsentOptions {
  class?: string
  ref?: (el: HTMLDivElement) => void
}

export function CookieConsent(props: CookieConsentProps) {
  const contextI18n = useI18n()
  const options = merge(props, { get i18n() { return props.i18n ?? contextI18n() } })
  let root!: HTMLDivElement
  let controller: CookieConsentController | undefined
  onSettled(() => {
    const current = controller = new CookieConsentController(root, () => options)
    untrack(() => current.connect())
    return () => current.disconnect()
  })
  createEffect(
    () => [props.open, props.modal, props.placement, props.title, props.description, props.policyHref, props.policyLabel, props.categories, props.value, props.acceptAllLabel, props.rejectAllLabel, props.customizeLabel, props.saveLabel, props.storageKey, props.queue, props.disableAnimation, options.i18n],
    () => { untrack(() => controller?.sync()) },
  )
  return <div ref={node => { root = node; untrack(() => props.ref?.(node)) }} class={props.class} data-cookie-consent-root="" />
}
