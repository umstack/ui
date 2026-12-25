import coreCss from 'virtual:umstack-cdn-css'
import './register.js'
import { createToastQueue, defaultToastQueue } from './elements/um-toast.js'

const STYLE_ATTR = 'data-umstack-cdn'

function readCurrentNonce(): string | undefined {
  if (typeof document === 'undefined') return undefined
  const script = document.currentScript as HTMLScriptElement | null
  const nonce = script?.nonce || script?.getAttribute('nonce') || undefined
  return nonce || undefined
}

/**
 * Injects the bundled `@umstack/core` CSS into `document.head` once.
 * Safe to call repeatedly; honors CSP `nonce` from the loading `<script>` tag.
 */
export function injectUmstackStyles(nonce?: string): HTMLStyleElement | null {
  if (typeof document === 'undefined') return null
  const existing = document.head?.querySelector<HTMLStyleElement>(`style[${STYLE_ATTR}]`)
  if (existing) return existing
  const style = document.createElement('style')
  style.setAttribute(STYLE_ATTR, 'true')
  const resolvedNonce = nonce ?? readCurrentNonce()
  if (resolvedNonce) style.setAttribute('nonce', resolvedNonce)
  style.textContent = coreCss
  ;(document.head ?? document.documentElement).append(style)
  return style
}

injectUmstackStyles()

export const ready = true
export { createToastQueue, defaultToastQueue }
