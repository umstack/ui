import { existsSync, readFileSync } from 'node:fs'
import { registerHooks } from 'node:module'
import { fileURLToPath } from 'node:url'
import { installPage } from './page-dom.mjs'
import './source-modules.mjs'

// TSX and Svelte examples need their own compilers. These tests look at the Web previews, so the framework
// examples inside them mount nothing.
registerHooks({
  resolve(specifier, context, nextResolve) {
    // The guides are loaded through a Vite glob import.
    if (specifier.endsWith('/component-guide-loader')) {
      return {
        url: 'data:text/javascript,export const hasComponentGuide = () => true; export const getCachedComponentGuide = () => ({}); export const loadComponentGuide = async () => ({})',
        shortCircuit: true,
      }
    }
    if (specifier === 'svelte' && context.parentURL?.includes('/playground/src/')) {
      return { url: 'data:text/javascript,export const mount = () => ({}); export const unmount = () => {}', shortCircuit: true }
    }
    if (specifier.startsWith('.') && context.parentURL?.includes('/playground/src/')) {
      const file = fileURLToPath(new URL(specifier, context.parentURL))
      const compiled = specifier.endsWith('.svelte') ? file : [`${file}.tsx`].find(existsSync)
      if (compiled && !existsSync(`${file}.ts`)) {
        const names = [...readFileSync(compiled, 'utf8').matchAll(/^export (?:async )?(?:function|const) (\w+)/gm)].map(match => match[1])
        const source = names.map(name => `export const ${name} = () => () => {}`).join('\n')
        return { url: `data:text/javascript,${encodeURIComponent(`${source}\nexport default {}`)}`, shortCircuit: true }
      }
    }
    return nextResolve(specifier, context)
  },
})

const phoneWidth = '(max-width: 768px)'
let onPhone = false

/** Answers the media query of a narrow screen. Every other query never matches. */
export const setPhoneWidth = (narrow) => { onPhone = narrow }

/** Adds the browser parts jsdom does not have, as far as the components read them: popovers, dialogs and observers. */
function addBrowserParts(window) {
  const open = new WeakSet()
  const matches = window.Element.prototype.matches
  const toggle = (element, state) => {
    if (open.has(element) === (state === 'open')) return
    const tell = (type) => {
      const event = new window.Event(type, { cancelable: type === 'beforetoggle' })
      event.newState = state
      event.oldState = state === 'open' ? 'closed' : 'open'
      element.dispatchEvent(event)
    }
    tell('beforetoggle')
    if (state === 'open') open.add(element)
    else open.delete(element)
    // jsdom hides every popover, and a hidden element cannot take focus.
    element.style.display = state === 'open' ? 'block' : ''
    tell('toggle')
  }
  const element = window.HTMLElement.prototype
  element.showPopover = function () { toggle(this, 'open') }
  element.hidePopover = function () { toggle(this, 'closed') }
  element.togglePopover = function () { toggle(this, open.has(this) ? 'closed' : 'open') }
  element.scrollIntoView = function () {}
  element.scrollTo = function () {}
  window.Element.prototype.matches = function (selector) {
    return selector === ':popover-open' ? open.has(this) : matches.call(this, selector)
  }
  // jsdom does no layout. Give every shown element the same box, so components see it as visible.
  const box = { x: 0, y: 0, left: 0, top: 0, right: 100, bottom: 24, width: 100, height: 24 }
  const shown = node => node.isConnected && !node.closest('[hidden]')
  window.Element.prototype.getClientRects = function () { return shown(this) ? [box] : [] }
  window.Element.prototype.getBoundingClientRect = function () {
    return shown(this) ? box : { x: 0, y: 0, left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0 }
  }
  const dialog = window.HTMLDialogElement.prototype
  dialog.showModal = function () { this.open = true }
  dialog.show = function () { this.open = true }
  dialog.close = function () {
    if (!this.open) return
    this.open = false
    queueMicrotask(() => this.dispatchEvent(new window.Event('close')))
  }
  window.HTMLCanvasElement.prototype.getContext = () => null
  // jsdom plays nothing and has no full screen.
  const playing = new WeakSet()
  const player = window.HTMLMediaElement.prototype
  Object.defineProperty(player, 'paused', { configurable: true, get() { return !playing.has(this) } })
  player.load = function () {}
  player.play = async function () { playing.add(this); this.dispatchEvent(new window.Event('play')) }
  player.pause = function () { playing.delete(this); this.dispatchEvent(new window.Event('pause')) }
  let fullscreen = null
  const setFullscreen = async (target) => { fullscreen = target; window.document.dispatchEvent(new window.Event('fullscreenchange')) }
  Object.defineProperties(window.document, { fullscreenEnabled: { value: true }, fullscreenElement: { get: () => fullscreen } })
  window.document.exitFullscreen = () => setFullscreen(null)
  window.Element.prototype.requestFullscreen = function () { return setFullscreen(this) }
  const observer = class { observe() {} unobserve() {} disconnect() {} }
  const media = (query) => ({ get matches() { return query === phoneWidth && onPhone }, media: query, addEventListener() {}, removeEventListener() {} })
  Object.assign(window, { ResizeObserver: observer, matchMedia: media })
  Object.assign(globalThis, { ResizeObserver: observer, matchMedia: media })
  window.document.addEventListener('click', (event) => {
    const button = event.target.closest?.('[popovertarget]')
    if (button && !event.defaultPrevented) window.document.getElementById(button.getAttribute('popovertarget'))?.togglePopover()
  })
}

const window = installPage(`<!doctype html><html lang="en"><body>
  <header class="topbar"><a href="#">umstack</a></header>
  <nav id="sidebar" aria-label="Components"></nav>
  <main id="main" tabindex="-1"></main>
</body></html>`)
addBrowserParts(window)

const { renderPreview, disposePreview } = await import('../../src/previews.ts')
const { setLocale } = await import('../../src/i18n.ts')
const { registry } = await import('../../src/registry.ts')
const { renderComponentPage } = await import('../../src/views/component-page.ts')
const main = document.querySelector('main')

/** Lets microtasks and the components' own short timers finish. */
export const settle = (ms = 2) => new Promise((resolve) => setTimeout(resolve, ms))

/** Mounts the real Web preview of a component, the one its page shows, and runs `check` with its container. */
export const withPreview = (slug, check) => mounted(() => renderPreview(slug, main), check)

/** Mounts the whole page of a component with its real Web preview inside. */
export const withComponentPage = async (slug, locale, check) => {
  // The texts of a language load on demand. Without waiting, the page is checked in the language before it.
  await setLocale(locale)
  return mounted(() => renderComponentPage(main, registry.find(entry => entry.slug === slug)), check)
}

async function mounted(render, check) {
  main.replaceChildren()
  render()
  await settle()
  try {
    return await check(main)
  } finally {
    disposePreview()
    setPhoneWidth(false)
    main.replaceChildren()
    await setLocale('en')
  }
}
