import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { after, afterEach, test } from 'node:test'
import { pathToFileURL } from 'node:url'
import { build } from 'vite'
import { installPage } from './support/page-dom.mjs'
import './support/source-modules.mjs'

const { COMPARE_CODE } = await import('../src/compare-code.ts')
const { FRAMEWORK_IDS, FRAMEWORK_LABELS } = await import('../src/framework-preference.ts')

const root = resolve(import.meta.dirname, '..')
const outDir = mkdtempSync(join(tmpdir(), 'umstack-compare-'))
after(() => rmSync(outDir, { recursive: true, force: true }))

const [, webMarkup, webScript] = COMPARE_CODE.web.code.match(/^([\s\S]*?)<script type="module">([\s\S]*)<\/script>$/)

// The page as the site builds it, and every program that the page shows, each with the few lines that start it.
const programs = {
  'page.ts': `export { renderFrameworksCompare } from './views/frameworks-compare'
export { setLocale } from './i18n'`,
  'web-start.ts': `export default main => {
  main.innerHTML = ${JSON.stringify(webMarkup)}
  void import('./web-code')
  return () => main.replaceChildren()
}`,
  'web-code.js': webScript,
  'remix-start.tsx': `/** @jsxImportSource @remix-run/component */
import { createRoot } from '@remix-run/component'
import { EnrollmentScreen } from './remix-code'
export default main => {
  const app = createRoot(main)
  app.render(<EnrollmentScreen />)
  return () => app.dispose()
}`,
  'remix-code.tsx': `/** @jsxImportSource @remix-run/component */\n${COMPARE_CODE.remix.code}`,
  'react-start.ts': `import { createElement } from 'react'
import { createRoot } from 'react-dom/client'
import { EnrollmentScreen } from './react-code'
export default main => {
  const app = createRoot(main)
  app.render(createElement(EnrollmentScreen))
  return () => app.unmount()
}`,
  'react-code.tsx': `/** @jsxImportSource react */\n${COMPARE_CODE.react.code}`,
  'vue-start.ts': `import { createApp } from 'vue'
import Screen from './EnrollmentVue.vue'
export default main => {
  const app = createApp(Screen)
  app.mount(main)
  return () => app.unmount()
}`,
  'EnrollmentVue.vue': COMPARE_CODE.vue.code,
  'svelte-start.ts': `import { mount, unmount } from 'svelte'
import Screen from './EnrollmentSvelte.svelte'
export default main => {
  const app = mount(Screen, { target: main })
  return () => void unmount(app)
}`,
  'EnrollmentSvelte.svelte': COMPARE_CODE.svelte.code,
  'solid-start.tsx': `/** @jsxImportSource @solidjs/web */
import { render } from '@solidjs/web'
import { EnrollmentScreen } from './solid-code'
export default main => render(() => <EnrollmentScreen />, main)`,
  'solid-code.tsx': `/** @jsxImportSource @solidjs/web */\n${COMPARE_CODE.solid.code}`,
  'angular-start.ts': `import '@angular/compiler'
import { provideZonelessChangeDetection } from '@angular/core'
import { bootstrapApplication } from '@angular/platform-browser'
import { EnrollmentScreen } from './angular-code'
export default async main => {
  main.append(document.createElement('app-enrollment-screen'))
  const app = await bootstrapApplication(EnrollmentScreen, { providers: [provideZonelessChangeDetection()] })
  return () => { app.destroy(); main.replaceChildren() }
}`,
  'angular-code.ts': COMPARE_CODE.angular.code,
}
const programPath = name => resolve(root, 'src', name)
const programFiles = new Map(Object.entries(programs).map(([name, code]) => [programPath(name), code]))

const { default: vue } = createRequire(new URL('../../packages/vue/package.json', import.meta.url))('@vitejs/plugin-vue')
await build({
  root,
  configFile: resolve(root, 'vite.config.ts'),
  logLevel: 'error',
  define: { 'process.env.NODE_ENV': '"production"' },
  plugins: [
    {
      name: 'compare-programs',
      enforce: 'pre',
      resolveId(id, importer) {
        const path = id.startsWith('./') && importer ? resolve(importer, '..', id) : id
        return ['', '.ts', '.tsx', '.js'].map(end => path + end).find(file => programFiles.has(file)) ?? null
      },
      load: id => programFiles.get(id) ?? null,
    },
    vue(),
  ],
  oxc: { decorator: { legacy: true } },
  build: {
    outDir,
    emptyOutDir: false,
    copyPublicDir: false,
    minify: false,
    modulePreload: false,
    rolldownOptions: {
      input: Object.fromEntries(['page.ts', ...Object.keys(programs).filter(name => name.includes('-start.'))]
        .map(name => [name.split('.')[0], programPath(name)])),
      preserveEntrySignatures: 'strict',
      output: { entryFileNames: '[name].mjs', chunkFileNames: 'chunks/[name]-[hash].mjs' },
    },
  },
})

installPage('<!doctype html><html lang="en"><body><main></main></body></html>', 'http://localhost:3000/#frameworks-compare')
const load = name => import(pathToFileURL(join(outDir, `${name}.mjs`)).href)
const { renderFrameworksCompare, setLocale } = await load('page')

const main = document.querySelector('main')
let cleanup

afterEach(() => {
  cleanup?.()
  cleanup = undefined
  main.replaceChildren()
  localStorage.clear()
  setLocale('en')
})

async function until(check, message) {
  for (let turn = 0; turn < 400; turn++) {
    const result = check()
    if (result) return result
    await new Promise(done => setTimeout(done))
  }
  assert.fail(message)
}

const form = (scope = main) => scope.querySelector('form')
const control = name => form().querySelector(`[name="${name}"]:is(input, select)`)
const buttons = () => [...form().querySelectorAll('button')].filter(button => button.type !== 'button')
const press = type => buttons().find(button => button.type === type).click()
const values = () => [control('student').value, control('track').value, control('reminders').checked, control('terms').checked]

/** Changes a value as the browser does. React ignores a value that is set on the element itself. */
function enter(field, value, event) {
  Object.getOwnPropertyDescriptor(Object.getPrototypeOf(field), 'value').set.call(field, value)
  field.dispatchEvent(new window.Event(event, { bubbles: true }))
}

/** Fills the form in as a person does, sends it, and resets it. */
async function fillSendReset(name, savedText) {
  await until(() => form() && control('terms') && control('track')?.options.length > 1 && buttons().length === 2, `${name}: no form`)
  assert.deepEqual(values(), ['', 'web', true, false], `${name}: first values`)

  enter(control('student'), 'Olena Koval', 'input')
  enter(control('track'), 'data', 'change')
  control('reminders').click()
  control('terms').click()
  await until(() => control('terms').checked && !control('reminders').checked, `${name}: the switches do not change`)
  press('submit')
  await until(() => savedText.test(form().textContent), `${name}: not saved: ${form().textContent}`)

  press('reset')
  await until(() => !savedText.test(form().textContent), `${name}: Reset keeps the message`)
  await until(() => JSON.stringify(values()) === JSON.stringify(['', 'web', true, false]), `${name}: Reset leaves ${values()}`)
}

// Web Components run last: they take over the `um-*` tags that the Angular components use as selectors.
for (const fw of FRAMEWORK_IDS.toSorted((a, b) => Number(a === 'web') - Number(b === 'web'))) {
  test(`the ${FRAMEWORK_LABELS[fw]} code on the page works`, async () => {
    const start = (await load(`${fw}-start`)).default
    const unmount = await start(main)
    cleanup = unmount
    await until(() => form() && buttons().length === 2, 'no form')
    press('submit')
    assert.equal(form().checkValidity(), false)
    assert.doesNotMatch(form().textContent, /Enrollment saved/)
    await fillSendReset(fw, /Olena Koval/)
    unmount()
    cleanup = undefined
    assert.equal(form(), null)
  })
}

for (const fw of FRAMEWORK_IDS) {
  test(`the page runs the ${FRAMEWORK_LABELS[fw]} form in English and Ukrainian`, async () => {
    cleanup = renderFrameworksCompare(main)
    const tab = main.querySelector(`#compare-tab-${fw}`)
    tab.click()
    assert.equal(tab.getAttribute('aria-selected'), 'true')
    assert.equal(main.querySelector('[role="tabpanel"]').getAttribute('aria-labelledby'), tab.id)
    await until(() => form() && buttons().length === 2, 'no form')
    press('submit')
    await until(() => form().textContent.includes('Check the highlighted fields'), 'an empty form gives no error')
    await until(() => form().textContent.includes('Enter the student name.'), 'no error text')
    press('reset')
    await until(() => !form().textContent.includes('Enter the student name.'), 'Reset keeps the error')
    await fillSendReset(fw, /Olena Koval · Data analysis · reminders off/)
    assert.equal(main.querySelectorAll('form').length, 1)
    cleanup()

    setLocale('uk')
    cleanup = renderFrameworksCompare(main)
    assert.equal(main.querySelector('h1').textContent, 'Один екран у семи фреймворках')
    await until(() => form() && buttons().length === 2, 'no Ukrainian form')
    assert.equal(form().querySelector('h3').textContent, 'Запис на курс')
    await fillSendReset(fw, /Olena Koval · Аналіз даних · без нагадувань/)
  })
}

test('two frameworks side by side: a new choice keeps the focus and the other form', async () => {
  cleanup = renderFrameworksCompare(main)
  const compare = [...main.querySelectorAll('button')].find(button => button.textContent === 'Two side by side')
  compare.click()
  assert.equal(compare.getAttribute('aria-pressed'), 'true')
  assert.equal(main.querySelector('[role="tablist"]').hidden, true)
  assert.equal(main.querySelector('[role="tabpanel"]'), null)
  const pane = index => main.querySelectorAll('.compare-pane')[index]
  await until(() => main.querySelectorAll('form').length === 2, 'no two forms')

  const [first, second] = main.querySelectorAll('select.compare__select')
  const firstForm = form(pane(0))
  second.focus()
  second.value = 'svelte'
  second.dispatchEvent(new window.Event('change', { bubbles: true }))
  await until(() => form(pane(1)), 'no second form')
  assert.equal(document.activeElement, second)
  assert.equal(pane(1).dataset.framework, 'svelte')
  assert.equal(form(pane(0)), firstForm)
  assert.equal(pane(0).dataset.framework, first.value)

  const rtl = [...main.querySelectorAll('button')].find(button => button.textContent === 'Right-to-left layout')
  rtl.click()
  assert.deepEqual([...main.querySelectorAll('.compare-pane__mount')].map(host => host.dir), ['rtl', 'rtl'])
  assert.equal(main.querySelector('pre').dir, 'ltr')
})

test('arrow keys open the next framework, and leaving the page removes the form', async () => {
  cleanup = renderFrameworksCompare(main)
  const selected = main.querySelector('[role="tab"][aria-selected="true"]')
  const index = FRAMEWORK_IDS.findIndex(fw => selected.id === `compare-tab-${fw}`)
  selected.focus()
  selected.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true }))
  assert.equal(document.activeElement.id, `compare-tab-${FRAMEWORK_IDS[(index + 1) % 7]}`)
  assert.equal(document.activeElement.getAttribute('tabindex'), '0')
  assert.equal(main.querySelectorAll('.compare-pane').length, 1)
  cleanup()
  cleanup = undefined
  assert.equal(main.querySelector('.compare-pane'), null)
})
