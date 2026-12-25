import { createEffect, onSettled, untrack } from 'solid-js'
import { CookieConsentController } from '@umstack/core'
import type { CookieConsentOptions } from '@umstack/core'
import '@umstack/core/css/cookie-consent'

export { readCookieConsent } from '@umstack/core'
export type { CookieCategory, CookieConsentChoice, CookieConsentOptions } from '@umstack/core'

export interface CookieConsentProps extends CookieConsentOptions {
  class?: string
  ref?: (el: HTMLDivElement) => void
}

export function CookieConsent(props: CookieConsentProps) {
  let root!: HTMLDivElement
  let controller: CookieConsentController | undefined
  onSettled(() => {
    const current = controller = new CookieConsentController(root, () => props)
    untrack(() => current.connect())
    return () => current.disconnect()
  })
  createEffect(
    () => [props.open, props.modal, props.placement, props.title, props.description, props.policyHref, props.policyLabel, props.categories, props.value, props.acceptAllLabel, props.rejectAllLabel, props.customizeLabel, props.saveLabel, props.storageKey, props.queue, props.disableAnimation],
    () => { untrack(() => controller?.sync()) },
  )
  return <div ref={node => { root = node; untrack(() => props.ref?.(node)) }} class={props.class} style={{ display: 'contents' }} />
}
