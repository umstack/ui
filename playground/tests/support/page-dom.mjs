import { JSDOM } from 'jsdom'

/** Makes a jsdom page global, so page source and the built Web elements run in Node. It does no layout. */
export function installPage(html, url = 'http://localhost:3000/') {
  const { window } = new JSDOM(html, { url, pretendToBeVisual: true })
  const replaced = ['Event', 'CustomEvent', 'EventTarget', 'AbortController', 'AbortSignal', 'FormData', 'navigator', 'localStorage']
  for (const name of Object.getOwnPropertyNames(window)) {
    if (!(name in globalThis) || replaced.includes(name)) {
      Object.defineProperty(globalThis, name, { configurable: true, writable: true, value: window[name] })
    }
  }
  globalThis.window = window
  globalThis.document = window.document
  return window
}
