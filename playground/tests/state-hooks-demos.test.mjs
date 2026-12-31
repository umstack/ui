import assert from 'node:assert/strict'
import { afterEach, test } from 'node:test'
import { installPage } from './support/page-dom.mjs'
import './support/source-modules.mjs'

const window = installPage('<!doctype html><body></body>')
globalThis.IntersectionObserver = window.IntersectionObserver = class { observe() {} unobserve() {} disconnect() {} }
// Node's own channel rejects jsdom events and would keep the test process open.
delete globalThis.BroadcastChannel

const { setLocale } = await import('../src/i18n.ts')
const { mountStateHooksPreview } = await import('../src/state-hooks-previews.ts')
// React, Solid and Remix need JSX and Svelte needs its compiler, so Node can load only these two.
const { mountVueStateHooks } = await import('../src/vue-state-hooks-example.ts')
const { mountAngularStateHooks } = await import('../src/angular-state-hooks-example.ts')

afterEach(() => {
  localStorage.clear()
  document.body.replaceChildren()
})

async function open(mount, locale) {
  await setLocale(locale)
  const host = document.body.appendChild(document.createElement('div'))
  const close = await mount(host)
  await new Promise(resolve => setTimeout(resolve, 20))
  return { host, close }
}

function type(field, value) {
  field.value = value
  field.dispatchEvent(new window.Event('input', { bubbles: true }))
}

const demos = [['plain', mountStateHooksPreview], ['Vue', mountVueStateHooks], ['Angular', mountAngularStateHooks]]

for (const [name, mount] of demos) {
  test(`the ${name} state hooks demo speaks Ukrainian and closes`, async () => {
    const { host, close } = await open(mount, 'uk')
    // API values, value names and language names stay as they are.
    const english = host.textContent
      .replace(/https?:\S+|English|\b(sort|page|pageSize|filters?|status|name|asc|none|px|y|uk-UA|en-US|online|connectionAPI|true|false|idle|unknown|unavailable|consent-required|ok|blocked|unsupported|IntersectionObserver|storage|memory|empty|PIN)\b/g, '')
      .match(/[A-Za-z]{3,}(?: [A-Za-z]+)*/g)
    assert.deepEqual(english, null)
    close()
    // The page shell clears the plain demo itself.
    if (name !== 'plain') assert.equal(host.textContent, '')
  })
}

for (const [name, mount, title, secret] of [
  ['plain', mountStateHooksPreview, '#sh-draft-title', '#sh-draft-pin'],
  ['Vue', mountVueStateHooks, 'input[name=title]', 'input[name=code]'],
  ['Angular', mountAngularStateHooks, 'input[name=title]', 'input[name=code]'],
]) {
  test(`the ${name} state hooks demo keeps the title but never the secret code`, async () => {
    const { host, close } = await open(mount, 'en')
    type(host.querySelector(secret), '9999')
    type(host.querySelector(title), 'Linear Algebra')
    host.querySelector('#sh-draft-save')?.click()
    close()
    const stored = JSON.stringify(Object.entries(localStorage))
    assert.match(stored, /Linear Algebra/)
    assert.doesNotMatch(stored, /9999/)
  })
}
