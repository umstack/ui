import { JSDOM, VirtualConsole } from 'jsdom'
import './source-modules.mjs'

const { buildSandboxSrcdoc, parseSandboxMessage } = await import('../../src/live-sandbox-model.ts')

/** Runs the document of the frame. jsdom has no module scripts and no policy checks, so modules run as they would: last. */
export async function runSandboxFrame(userCode, options) {
  const messages = []
  const srcdoc = buildSandboxSrcdoc({ userCode, theme: 'light', dir: 'ltr', lang: 'en', sandboxId: 'frame-1', ...options })
    .replace(/<script type="module">([\s\S]*?)<\/script>/g, '<script>addEventListener("DOMContentLoaded", () => {$1})</script>')
  const { window: frame } = new JSDOM(srcdoc, {
    runScripts: 'dangerously',
    pretendToBeVisual: true,
    includeNodeLocations: true,
    virtualConsole: new VirtualConsole(),
    beforeParse(target) {
      target.postMessage = message => messages.push(parseSandboxMessage(structuredClone(message), 'frame-1') ?? message)
      target.matchMedia ??= () => ({ matches: false, addEventListener() {}, removeEventListener() {} })
      target.ResizeObserver ??= class { observe() {} unobserve() {} disconnect() {} }
      for (const name of ['showPopover', 'hidePopover', 'togglePopover', 'scrollIntoView']) target.HTMLElement.prototype[name] ??= () => {}
      // The preview of a window that is open from the start. A real `<dialog>` has these.
      for (const name of ['show', 'showModal']) target.HTMLDialogElement.prototype[name] ??= function () { this.open = true }
      target.HTMLDialogElement.prototype.close ??= function () { this.open = false }
    },
  })
  await new Promise(resolve => setTimeout(resolve, 20))
  return { frame, messages, problems: messages.filter(message => !['ready', 'size'].includes(message.kind)) }
}
