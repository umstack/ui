import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { afterEach, before, mock, test } from 'node:test'
import { JSDOM } from 'jsdom'
import { buildSandboxRuntime } from '../sandbox-runtime.ts'
import { installPage } from './support/page-dom.mjs'
import './support/source-modules.mjs'
import { runSandboxFrame } from './support/sandbox-frame.mjs'

installPage('<!doctype html><html lang="en"><body><main></main></body></html>', 'http://localhost:3000/#button')

const { setLocale } = await import('../src/i18n.ts')
await setLocale('en')
const { guardLoops } = await import('../src/loop-guard.ts')
const { SANDBOX_ATTR, SANDBOX_CSP, buildSandboxSrcdoc, parseSandboxMessage } = await import('../src/live-sandbox-model.ts')
const { createLiveSandbox } = await import('../src/views/live-sandbox.ts')

const main = document.querySelector('main')
let runtime
let sandbox

before(async () => {
  runtime = await buildSandboxRuntime()
})

afterEach(async () => {
  sandbox?.dispose()
  sandbox = undefined
  main.replaceChildren()
  await setLocale('en')
  mock.timers.reset()
})

const runFrame = (code, options) => runSandboxFrame(code, { ...runtime, ...options })

test('the frame keeps an opaque origin and has no network, pop-ups or top navigation', () => {
  assert.deepEqual(SANDBOX_ATTR.split(' ').sort(), ['allow-forms', 'allow-scripts'])
  const policy = Object.fromEntries(SANDBOX_CSP.split(';').map(part => part.trim().split(/ (.*)/s)))
  assert.deepEqual(policy, {
    'default-src': "'none'",
    'style-src': "'unsafe-inline'",
    'script-src': "'unsafe-inline'",
    'img-src': 'data:',
    'font-src': 'data:',
    'form-action': "'none'",
    'base-uri': "'none'",
  })
  // The frame can still try to open a page in itself. Only the policy of the site stops that.
  const site = readFileSync(new URL('../index.html', import.meta.url), 'utf8')
  assert.match(site, /<meta http-equiv="Content-Security-Policy" content="frame-src 'self' blob: data:" \/>/)
})

test('text of the runtime cannot end its element, and the policy comes before any script', () => {
  const page = buildSandboxSrcdoc({
    userCode: '<p>mine</p>',
    runtimeCss: 'a{}</STYLE><script>bad()</script>',
    runtimeJs: 'x = "</SCRIPT><!--<script>"',
    theme: 'dark', dir: 'rtl', lang: 'uk', sandboxId: 'a',
  })
  const { document: frame } = new JSDOM(page).window
  assert.equal(frame.querySelectorAll('style').length, 2)
  assert.equal(frame.querySelectorAll('script').length, 2)
  assert.equal(frame.querySelector('#sandbox-root p').textContent, 'mine')
  assert.deepEqual([frame.documentElement.dir, frame.documentElement.lang, frame.documentElement.dataset.theme], ['rtl', 'uk', 'dark'])
  assert.ok(page.indexOf('Content-Security-Policy') < page.indexOf('<script'))
})

test('visitor code with a closing script tag inside a string behaves as on any page and leaves the frame working', async () => {
  const { frame, problems, messages } = await runFrame('<script>\nconst a = "</script>";\n<p id="after">after</p>')
  assert.ok(frame.document.querySelector('#after'))
  assert.equal(problems[0].kind, 'error')
  assert.ok(messages.some(message => message.kind === 'ready'))
})

test('components find their content, because they start after the markup is read', async () => {
  const { frame, problems } = await runFrame(
    '<um-snippet>pnpm add @umstack/web</um-snippet>\n<um-stack><p>First</p><p>Second</p></um-stack>')
  assert.deepEqual(problems, [])
  assert.equal(frame.document.querySelector('.snippet-content').textContent, 'pnpm add @umstack/web')
  assert.equal(frame.document.querySelectorAll('.layout-stack > p').length, 2)
  frame.close()
})

test('an error names the line in the editor', async () => {
  const { problems } = await runFrame('<um-button>One</um-button>\n<script>\n  const ok = 1\n  missing()\n</script>')
  assert.equal(problems.length, 1)
  assert.equal(problems[0].line, 4)
  assert.match(problems[0].detail, /^(?:ReferenceError: )?missing is not defined/)
})

test('an endless loop stops with its own message, and later code still runs', { timeout: 20_000 }, async () => {
  const { frame, problems } = await runFrame('<script>\nwhile (true) { try { window.count = (window.count ?? 0) + 1 } catch {} }\n</script><script>window.later = true</script>')
  assert.ok(frame.count > 1)
  assert.equal(frame.later, true)
  assert.deepEqual(problems.map(problem => problem.kind), ['timeout'])
})

test('the loop guard changes loop conditions only', () => {
  const G = '__umstackLoopGuard()'
  const cases = {
    'while (a) b()': `while (${G} && (a)) b()`,
    'do { a() } while (b)': `do { a() } while (${G} && (b))`,
    'for (;;) {}': `for (; ${G};) {}`,
    'for (let i = 0, f = () => { a; b }; i < 3; i++) while (c) {}': `for (let i = 0, f = () => { a; b }; ${G} && ( i < 3); i++) while (${G} && (c)) {}`,
  }
  for (const [code, expected] of Object.entries(cases)) assert.equal(guardLoops(code), expected)
  for (const same of ['for (const a of b) {}', 'for (const a in b) {}', 'x.while(a)', 'meanwhile(a)', '"while(a)"', "'for(;;)'", '`while(a) ${b}`', '// while (a)', '/* for(;;) */', '/while(a)/.test(b)', 'a / b / c']) {
    assert.equal(guardLoops(same), same)
  }
  // Every result is still valid code with the same meaning.
  const code = 'let n = 0; for (let i = 0; i < 3; i++) { let j = 0; while (j < /[/)]/.source.length) { j++; n++ } } do n++; while (n < 20)\nreturn n'
  assert.equal(new Function('__umstackLoopGuard', guardLoops(code))(() => true), new Function(code)())
})

test('imports from the package work, and any other import explains itself', async () => {
  const good = await runFrame('<um-toaster></um-toaster><script type="module">\nimport { defaultToastQueue,\n  createToastQueue as make } from "@umstack/web"\nwindow.result = [typeof defaultToastQueue.add, typeof make]\n</script>')
  assert.deepEqual(good.problems, [])
  assert.deepEqual([...good.frame.result], ['function', 'function'])
  const german = await runFrame('<um-locale lang="de"><um-pagination total="3" show-controls></um-pagination></um-locale><script type="module">\nimport { de } from "@umstack/core/locales/de"\ndocument.querySelector("um-locale").locales = [de]\n</script>')
  assert.deepEqual(german.problems, [])
  assert.ok(german.frame.document.querySelector('[aria-label="Nächste Seite"]'))
  const bad = await runFrame('<script type="module">\nimport x from "https://example.com/x.js"\n</script>')
  assert.match(bad.problems[0].detail, /"https:\/\/example\.com\/x\.js" is not available here/)
})

test('a link does not replace the preview, and a form runs its own submit handler', async () => {
  const { frame } = await runFrame('<a href="/courses"><b>Courses</b></a><form><button>Send</button></form><script>document.querySelector("form").addEventListener("submit", event => { event.preventDefault(); window.sent = true })</script>')
  const click = new frame.MouseEvent('click', { bubbles: true, cancelable: true, composed: true })
  frame.document.querySelector('b').dispatchEvent(click)
  assert.equal(click.defaultPrevented, true)
  frame.document.querySelector('button').click()
  assert.equal(frame.sent, true)
})

test('messages with another id, kind or shape are ignored, and values are limited', () => {
  const type = 'umstack-sandbox'
  for (const wrong of [null, 'x', {}, { type, id: 'b', kind: 'ready' }, { type: 'x', id: 'a', kind: 'ready' }, { type, id: 'a', kind: 'other' }, { type, id: 'a', kind: 'size', height: NaN }]) {
    assert.equal(parseSandboxMessage(wrong, 'a'), null)
  }
  assert.deepEqual(parseSandboxMessage({ type, id: 'a', kind: 'size', height: 9999 }, 'a'), { kind: 'size', height: 720 })
  assert.deepEqual(parseSandboxMessage({ type, id: 'a', kind: 'error', detail: 'x'.repeat(999), line: -1 }, 'a'), { kind: 'error', detail: 'x'.repeat(300) })
})

const frameOf = () => main.querySelector('iframe')
const idOf = frame => /\("(live-sandbox-[\d-]+)", /.exec(frame.srcdoc)[1]
const send = (frame, message, source = frame.contentWindow) =>
  window.dispatchEvent(new window.MessageEvent('message', { data: { type: 'umstack-sandbox', id: idOf(frame), ...message }, source }))

async function open(code = '<um-button>First</um-button>') {
  sandbox = createLiveSandbox({ componentName: 'Button', initialWebCode: code })
  main.append(sandbox.element)
  await sandbox.ready
}

async function press(text) {
  [...main.querySelectorAll('button')].find(button => button.textContent === text).click()
  await new Promise(resolve => setImmediate(resolve))
}

test('Run shows the edited markup in a new frame, and Restore brings the example back', async () => {
  await open()
  const first = frameOf()
  assert.equal(first.getAttribute('sandbox'), SANDBOX_ATTR)
  assert.equal(first.getAttribute('referrerpolicy'), 'no-referrer')

  const editor = main.querySelector('textarea')
  editor.value = '<um-button>Second</um-button>'
  editor.dispatchEvent(new window.Event('input', { bubbles: true }))
  sandbox.setSourceFromGuide('<um-button>From the guide</um-button>')
  assert.match(editor.value, /Second/)
  await press('Run')
  assert.notEqual(frameOf(), first)
  assert.equal(main.querySelectorAll('iframe').length, 1)
  assert.match(frameOf().srcdoc, /Second/)
  send(frameOf(), { kind: 'ready' })
  assert.equal(main.querySelector('[role="status"]').textContent, 'The result is up to date.')

  await press('Restore the example')
  assert.match(frameOf().srcdoc, /From the guide/)
})

test('only the current frame can report to the page', async () => {
  await open()
  const alert = main.querySelector('[role="alert"]')
  const frame = frameOf()
  for (const source of [window, null]) {
    send(frame, { kind: 'error', detail: 'fake' }, source)
    assert.equal(alert.hidden, true)
  }
  send(frame, { kind: 'error', detail: '<b>x</b> is not defined', line: 3 })
  assert.equal(alert.textContent, 'Line 3 has an error: <b>x</b> is not defined')
  assert.equal(alert.querySelector('b'), null)

  await press('Run')
  assert.equal(alert.hidden, true)
  send(frame, { kind: 'error', detail: 'old frame' })
  assert.equal(alert.hidden, true)
})

test('a frame that goes to another page or stops responding is closed with an explanation', async () => {
  await open()
  // jsdom fires the load of the markup itself as soon as the frame is in the page.
  assert.ok(frameOf())
  frameOf().dispatchEvent(new window.Event('load'))
  assert.equal(frameOf(), null)
  assert.match(main.querySelector('[role="alert"]').textContent, /tried to open another page/)

  mock.timers.enable({ apis: ['setTimeout'] })
  await setLocale('uk')
  sandbox.dispose()
  main.replaceChildren()
  await open()
  mock.timers.tick(10_000)
  assert.equal(frameOf(), null)
  assert.match(main.querySelector('[role="alert"]').textContent, /Перегляд не відповідає/)
})
