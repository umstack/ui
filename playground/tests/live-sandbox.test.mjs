import assert from 'node:assert/strict'
import { afterEach, test } from 'node:test'
import { installPage } from './support/page-dom.mjs'
import './support/source-modules.mjs'

installPage('<!doctype html><html lang="en"><body><main></main></body></html>', 'http://localhost:3000/#button')

const { setLocale } = await import('../src/i18n.ts')
const {
  SANDBOX_ATTR,
  SANDBOX_CSP,
  buildSandboxSrcdoc,
  escapeInlineTag,
  extractEditableHtml,
  parseSandboxMessage,
} = await import('../src/live-sandbox-model.ts')
const { createLiveSandbox } = await import('../src/views/live-sandbox.ts')

const main = document.querySelector('main')
let activeSandbox

afterEach(() => {
  activeSandbox?.dispose()
  activeSandbox = undefined
  main.replaceChildren()
  setLocale('en')
})

test('sandbox attributes enforce an opaque origin without page or storage access', () => {
  const tokens = SANDBOX_ATTR.split(/\s+/).filter(Boolean)
  assert.deepEqual(tokens, ['allow-scripts'])
  assert.ok(!tokens.includes('allow-same-origin'))
  assert.ok(!tokens.includes('allow-top-navigation'))
  assert.ok(!tokens.includes('allow-popups'))
  assert.ok(!tokens.includes('allow-modals'))
  assert.match(SANDBOX_CSP, /default-src 'none'/)
})

test('escapeInlineTag prevents closing-tag breakout and buildSandboxSrcdoc sets CSP, theme, and dir', () => {
  assert.equal(escapeInlineTag('alert("</SCRIPT>")', 'script'), 'alert("<\\/script>")')
  const doc = buildSandboxSrcdoc({
    userCode: '<um-button color="danger">Remove</um-button>',
    runtimeCss: 'body{}</style><script>bad</script>',
    runtimeJs: 'console.log("</script>")',
    theme: 'dark',
    dir: 'rtl',
    lang: 'uk',
    sandboxId: 'sb-1',
  })
  assert.match(doc, /Content-Security-Policy/)
  assert.match(doc, /data-theme="dark"/)
  assert.match(doc, /dir="rtl"/)
  assert.match(doc, /lang="uk"/)
  assert.match(doc, /<\\\/style>/)
  assert.match(doc, /<\\\/script>/)
  assert.match(doc, /<um-button color="danger">Remove<\/um-button>/)
})

test('extractEditableHtml strips @umstack/web module import boilerplate while keeping markup', () => {
  const guideSnippet = `<script type="module">\n  import '@umstack/web'\n</script>\n\n<um-button variant="solid">Save</um-button>`
  assert.equal(extractEditableHtml(guideSnippet, 'Button'), '<um-button variant="solid">Save</um-button>')
  const fallback = extractEditableHtml('import { createMediaQuery } from "@umstack/core"', 'Hooks')
  assert.match(fallback, /<um-button/)
})

test('parseSandboxMessage validates sender id, rejects malformed data, and clamps height', () => {
  assert.equal(parseSandboxMessage(null, 'sb-1'), null)
  assert.equal(parseSandboxMessage({ type: 'other', id: 'sb-1', ok: true }, 'sb-1'), null)
  assert.equal(parseSandboxMessage({ type: 'umstack-sandbox-status', id: 'sb-other', ok: true }, 'sb-1'), null)
  assert.deepEqual(
    parseSandboxMessage({ type: 'umstack-sandbox-status', id: 'sb-1', ok: true, height: 9999 }, 'sb-1'),
    { type: 'umstack-sandbox-status', id: 'sb-1', ok: true, height: 720 },
  )
  assert.deepEqual(
    parseSandboxMessage({ type: 'umstack-sandbox-status', id: 'sb-1', ok: false, error: 'ReferenceError: x' }, 'sb-1'),
    { type: 'umstack-sandbox-status', id: 'sb-1', ok: false, error: 'ReferenceError: x' },
  )
})

test('live sandbox mounts isolated iframe, applies edits on Run, resets, and localizes to Ukrainian', async () => {
  activeSandbox = createLiveSandbox({
    componentName: 'Button',
    initialWebCode: '<um-button color="primary">Initial</um-button>',
  })
  main.append(activeSandbox.element)
  await activeSandbox.ready

  const iframe = main.querySelector('iframe.live-sandbox__frame')
  assert.ok(iframe)
  assert.equal(iframe.getAttribute('sandbox'), 'allow-scripts')
  assert.equal(iframe.getAttribute('referrerpolicy'), 'no-referrer')
  assert.match(iframe.srcdoc, /Initial/)

  const textarea = main.querySelector('textarea.live-sandbox__textarea')
  textarea.value = '<um-button color="danger">Edited label</um-button>'
  textarea.dispatchEvent(new window.Event('input', { bubbles: true }))
  const runBtn = main.querySelector('.live-sandbox__btn--primary')
  runBtn.click()
  await new Promise(resolve => queueMicrotask(resolve))
  assert.match(iframe.srcdoc, /Edited label/)

  const resetBtn = [...main.querySelectorAll('.live-sandbox__btn')].find(btn => btn !== runBtn)
  resetBtn.click()
  await new Promise(resolve => queueMicrotask(resolve))
  assert.match(iframe.srcdoc, /Initial/)

  // Ukrainian UI check
  activeSandbox.dispose()
  main.replaceChildren()
  setLocale('uk')
  activeSandbox = createLiveSandbox({ componentName: 'Button', initialWebCode: '<um-button>OK</um-button>' })
  main.append(activeSandbox.element)
  assert.match(main.querySelector('.live-sandbox__badge').textContent, /Ізольований фрейм/)
})
