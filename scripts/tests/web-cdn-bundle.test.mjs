import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { existsSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { describe, it } from 'node:test'

const requireFromWeb = createRequire(new URL('../../packages/web/package.json', import.meta.url))
const { JSDOM } = requireFromWeb('jsdom')
const cdnBundlePath = resolve(import.meta.dirname, '../../packages/web/dist/umstack.cdn.js')

function loadBundle() {
  assert.equal(
    existsSync(cdnBundlePath),
    true,
    'Missing packages/web/dist/umstack.cdn.js. Run `pnpm --filter @umstack/web build` first.',
  )
  return readFileSync(cdnBundlePath, 'utf8')
}

function createPlainHtmlDom(bodyHtml, options = {}) {
  const bundle = loadBundle()
  const nonceAttr = options.nonce ? ` nonce="${options.nonce}"` : ''
  const secondScript = options.loadTwice ? `<script${nonceAttr}>${bundle}</script>` : ''
  return new JSDOM(
    `<!doctype html>
    <html lang="uk">
      <head><meta charset="utf-8"><title>CDN test</title>${options.head ?? ''}</head>
      <body>
        ${bodyHtml}
        <script${nonceAttr}>${bundle}</script>
        ${secondScript}
      </body>
    </html>`,
    {
      runScripts: 'dangerously',
      url: 'https://example.test/',
      beforeParse: options.beforeParse,
    },
  )
}

describe('@umstack/web one-file CDN bundle (Item 714)', () => {
  it('produces a single self-contained IIFE script without module syntax', () => {
    const bundle = loadBundle()
    assert.ok(bundle.length > 20_000, 'CDN bundle should include components and CSS')
    assert.doesNotMatch(bundle, /^\s*import\s+/m)
    assert.doesNotMatch(bundle, /^\s*export\s+/m)
  })

  it('injects @umstack/core styles once, honors CSP nonce, and registers um-* elements', () => {
    const dom = createPlainHtmlDom(
      `<um-button color="primary">Зберегти</um-button><um-input name="title" label="Назва" value="Курс"></um-input>`,
      { nonce: 'csp-nonce-42' },
    )
    try {
      const { document, customElements } = dom.window
      const styles = document.head.querySelectorAll('style[data-umstack-cdn="true"]')
      assert.equal(styles.length, 1)
      assert.equal(styles[0].getAttribute('nonce'), 'csp-nonce-42')
      assert.match(styles[0].textContent, /--um-primary/)
      assert.match(styles[0].textContent, /\.btn\b/)
      assert.match(styles[0].textContent, /\.input-wrapper\b/)

      for (const tag of ['um-button', 'um-input', 'um-select', 'um-checkbox', 'um-modal', 'um-alert']) {
        assert.ok(customElements.get(tag), `Expected ${tag} to be registered`)
      }

      assert.equal(dom.window.Umstack?.ready, true)
      assert.equal(typeof dom.window.Umstack?.createToastQueue, 'function')
      assert.ok(dom.window.Umstack?.defaultToastQueue)

      assert.match(document.querySelector('um-button button')?.textContent ?? '', /Зберегти/)
      assert.equal(document.querySelector('um-input input')?.value, 'Курс')
    } finally {
      dom.window.close()
    }
  })

  it('keeps one toast queue when loaded twice, so a page can still show toasts', () => {
    const dom = createPlainHtmlDom('<um-toaster></um-toaster>', { loadTwice: true })
    try {
      dom.window.Umstack.defaultToastQueue.add({ title: 'Збережено' })
      assert.match(dom.window.document.querySelector('um-toaster').textContent, /Збережено/)
    } finally {
      dom.window.close()
    }
  })

  it('lets the styles of the page win over the bundled ones', () => {
    const dom = createPlainHtmlDom('', { head: '<style id="page">@layer base { :root { --um-primary: hotpink } }</style>' })
    try {
      const styles = [...dom.window.document.querySelectorAll('style')]
      assert.deepEqual(styles.map(style => style.id), ['', 'page'])
    } finally {
      dom.window.close()
    }
  })

  it('adopts the styles when the security policy of the page blocks a style element', () => {
    // jsdom has no CSP. Browsers leave `sheet` empty on a style element that the policy blocked.
    const dom = createPlainHtmlDom('', {
      beforeParse(window) {
        Object.defineProperty(window.HTMLStyleElement.prototype, 'sheet', { get: () => null })
      },
    })
    try {
      const { adoptedStyleSheets } = dom.window.document
      assert.equal(adoptedStyleSheets.length, 1)
      assert.ok(adoptedStyleSheets[0].cssRules.length > 0)
      assert.equal(dom.window.document.querySelectorAll('style').length, 0)
    } finally {
      dom.window.close()
    }
  })

  it('needs no eval and writes no inline style attribute, which a strict policy forbids', () => {
    const bundle = loadBundle()
    assert.doesNotMatch(bundle, /\beval\(|new Function\(/)
    assert.doesNotMatch(bundle, /setAttribute\(\s*[`'"]style|<[a-z][^<>]*\sstyle=/)
  })

  it('has minified styles, keeps the license notices, and records its integrity value', () => {
    const bundle = loadBundle()
    assert.match(bundle.slice(0, 5000), /Copyright \(c\) 2020 Next UI Inc\.[\s\S]*Permission is hereby granted/)
    assert.match(bundle.slice(0, 5000), /@internationalized\/date[\s\S]*Apache-2\.0/)
    assert.doesNotMatch(bundle, /Full colors keep color-mix/)

    const { file, integrity, bytes } = JSON.parse(readFileSync(resolve(cdnBundlePath, '../umstack.cdn.integrity.json'), 'utf8'))
    assert.equal(file, 'umstack.cdn.js')
    assert.equal(bytes, Buffer.byteLength(bundle))
    assert.equal(integrity, `sha384-${createHash('sha384').update(bundle).digest('base64')}`)
  })

  it('is idempotent when loaded twice on the same plain HTML page', () => {
    const dom = createPlainHtmlDom('<um-alert color="success">Готово</um-alert>', { loadTwice: true })
    try {
      const { document } = dom.window
      assert.equal(document.head.querySelectorAll('style[data-umstack-cdn="true"]').length, 1)
      assert.match(document.querySelector('um-alert')?.textContent ?? '', /Готово/)
    } finally {
      dom.window.close()
    }
  })

  it('upgrades and submits a plain HTML <form> with no bundler or extra stylesheet', () => {
    const dom = createPlainHtmlDom(`
      <form id="signup">
        <um-input name="email" label="Email" type="email" value="anna@example.ua" required></um-input>
        <um-select name="role" label="Роль" value="student" options='[{"value":"student","label":"Студент"},{"value":"teacher","label":"Викладач"}]'></um-select>
        <um-checkbox name="agree" value="yes" checked>Погоджуюсь</um-checkbox>
        <um-button type="submit" name="intent" value="register">Надіслати</um-button>
      </form>
    `)
    try {
      const { document, FormData } = dom.window
      const form = document.querySelector('#signup')
      const submitter = form.querySelector('um-button[type="submit"] button')

      assert.equal(form.checkValidity(), true)
      assert.deepEqual(Object.fromEntries(new FormData(form, submitter).entries()), {
        email: 'anna@example.ua',
        role: 'student',
        agree: 'yes',
        intent: 'register',
      })
    } finally {
      dom.window.close()
    }
  })
})
