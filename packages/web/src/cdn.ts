import coreCss from 'virtual:umstack-cdn-css'
import './register.js'
import { createToastQueue, defaultToastQueue as ownToastQueue } from './elements/um-toast.js'

const STYLE_ATTR = 'data-umstack-cdn'

interface SharedState {
  defaultToastQueue: typeof ownToastQueue
  stylesAdopted?: boolean
}

const sharedKey = Symbol.for('umstack.cdn')
const page = globalThis as { [sharedKey]?: SharedState }
const shared = page[sharedKey] ??= { defaultToastQueue: ownToastQueue }

function readCurrentNonce(): string | undefined {
  const script = document.currentScript as HTMLScriptElement | null
  const nonce = script?.nonce || script?.getAttribute('nonce') || undefined
  return nonce || undefined
}

/**
 * Adds the bundled `@umstack/core` styles to the page once, before the page's own styles so that those win.
 * A `<style>` element takes the CSP `nonce` of the loading `<script>`. When the policy still blocks it, the
 * document adopts the same styles, because `style-src` does not cover constructed stylesheets.
 */
export function injectUmstackStyles(nonce?: string): HTMLStyleElement | null {
  const existing = document.head.querySelector<HTMLStyleElement>(`style[${STYLE_ATTR}]`)
  if (existing || shared.stylesAdopted) return existing
  // csp: takes the nonce of the loading script, and falls back to an adopted stylesheet when the policy blocks it.
  const style = document.createElement('style')
  style.setAttribute(STYLE_ATTR, 'true')
  const resolvedNonce = nonce ?? readCurrentNonce()
  if (resolvedNonce) style.setAttribute('nonce', resolvedNonce)
  style.textContent = coreCss
  document.head.prepend(style)
  if (style.sheet) return style

  style.remove()
  const sheet = new CSSStyleSheet()
  sheet.replaceSync(coreCss)
  document.adoptedStyleSheets = [sheet, ...document.adoptedStyleSheets]
  shared.stylesAdopted = true
  return null
}

injectUmstackStyles()

export const ready = true
// A second copy of this file keeps the queue that the registered <um-toaster> already listens to.
export const defaultToastQueue = shared.defaultToastQueue
export { createToastQueue }
