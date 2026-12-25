import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { afterEach, test } from 'node:test'
import { openScreens, ScreenPage, until } from './support/screen-page.mjs'

const {
  createReadyScreenPreview, loadScreenGuide, mountReadyScreen, problems, sampleRequest, SCREEN_NAMES, screenFile, setPreferredFramework,
} = await openScreens()
const frameworks = ['web', 'remix', 'react', 'vue', 'svelte', 'solid', 'angular']
const source = path => readFileSync(new URL(`../src/${path}`, import.meta.url), 'utf8')

let close = () => {}
afterEach(() => {
  close()
  setPreferredFramework('web')
})

function open(name, ...options) {
  const container = document.body.appendChild(document.createElement('div'))
  const dispose = createReadyScreenPreview(name, ...options)(container)
  close = () => {
    dispose()
    assert.equal(container.childNodes.length, 0)
    container.remove()
    close = () => {}
  }
  const [framework, state] = container.querySelectorAll('select')
  const choose = (select, value) => {
    select.value = value
    select.dispatchEvent(new window.Event('change'))
  }
  return { page: new ScreenPage(container), stage: container.lastElementChild, framework, state, choose }
}

test('the example is the live source, with every file that it imports', async () => {
  for (const name of SCREEN_NAMES) {
    const guides = await loadScreenGuide(`screen-${name}`, 'uk')
    assert.deepEqual(Object.keys(guides), frameworks)
    for (const framework of frameworks) {
      const { code, files } = guides[framework]
      assert.equal(files[0].path, `screens/${screenFile(name, framework)}`)
      const paths = files.map(({ path }) => path)
      assert.equal(new Set(paths).size, paths.length)
      for (const file of files) {
        assert.equal(file.code, source(file.path).trimEnd(), file.path)
        assert.match(file.path, /^screens\//)
        // Nothing may point outside the copied files, except to packages that the project installs.
        for (const [, specifier] of file.code.matchAll(/^\s*(?:import|export)\b(?:[^'"]*?\bfrom)?\s*['"]([^'"]+)['"]/gm)) {
          if (specifier.startsWith('.')) {
            const target = new URL(specifier, `file:///${file.path}`).pathname.slice(1)
            assert.ok(paths.some(path => path === target || path === `${target}.ts` || path === `${target}.tsx`), `${file.path} needs ${specifier}`)
          } else {
            const allowed = { web: /^@umstack\/(core|web)(\/|$)/, angular: /^@(umstack\/(core|angular)(\/|$)|angular\/)/ }[framework]
              ?? new RegExp(`^(@umstack/(core|${framework})(/|$)|react$|vue$|svelte$|solid-js$|@solidjs/web$|@remix-run/component$)`)
            assert.match(specifier, allowed, file.path)
          }
        }
      }
      assert.ok(paths.includes('screens/screen.css') && paths.includes('screens/screen.ts') && paths.includes(`screens/${name}/${name}.ts`))
      assert.ok(code.includes("import '@umstack/core/css'") && code.includes("'uk'") || code.includes('"uk"'))
      const imported = code.match(/from '\.\/(screens\/[^']+)'/)[1]
      assert.ok(files[0].path.startsWith(imported), code)
    }
  }
  assert.equal(await loadScreenGuide('button', 'en'), null)
})

test('the preview starts with the framework of the visitor and shows a failed first answer once', async () => {
  setPreferredFramework('react')
  const { page, framework, state, choose } = open('list')
  assert.equal(framework.value, 'react')
  await page.shows('12 courses found')
  assert.equal(page.headings()[0].level, 3)

  choose(state, 'error')
  await page.shows('This page did not load')
  await page.click('Try again')
  await page.says('Loading…')
  await page.shows('12 courses found')

  choose(state, 'empty')
  await page.shows('Check again')
  choose(state, 'loading')
  await page.says('Loading…')
  assert.deepEqual(problems, [])
})

test('links and forms of a sample screen do not leave the page', async () => {
  const { page, stage } = open('detail')
  await page.shows('Basic statistics')
  const link = page.all('a[href="/courses"]')[0]
  const click = new window.MouseEvent('click', { bubbles: true, cancelable: true })
  link.dispatchEvent(click)
  assert.equal(click.defaultPrevented, true)
  const source = stage.appendChild(document.createElement('a'))
  source.href = 'https://example.com/'
  source.target = '_blank'
  const visit = new window.MouseEvent('click', { bubbles: true, cancelable: true })
  // jsdom cannot open a tab, so the click ends at the page.
  document.addEventListener('click', event => {
    assert.equal(event.defaultPrevented, false)
    event.preventDefault()
  }, { once: true })
  source.dispatchEvent(visit)
})

test('a slow framework cannot replace a newer choice, and its screen is removed', async () => {
  const waiting = []
  let removed = 0
  const mount = (framework, name, host) => new Promise(resolve => {
    waiting.push(() => {
      host.append(`${framework} screen`)
      resolve(() => { removed++ })
    })
  })
  const { framework, stage, choose } = open('auth', mount, sampleRequest)
  await until(() => waiting.length === 1, 'The first framework does not start')
  choose(framework, 'vue')
  await until(() => waiting.length === 2, 'The second framework does not start')
  waiting[1]()
  await until(() => stage.textContent === 'vue screen', () => stage.textContent)
  waiting[0]()
  await until(() => removed === 1, 'The old screen stays mounted')
  assert.equal(stage.textContent, 'vue screen')
  close()
  assert.equal(removed, 2)
})

test('a framework that does not load can be tried again', async () => {
  let isOnline = false
  const mount = (...options) => isOnline ? mountReadyScreen(...options) : Promise.reject(new Error('No connection'))
  const { page, framework } = open('report', mount, sampleRequest)
  await page.shows('No connection')
  assert.equal(page.all('[role="alert"]').length, 1)
  isOnline = true
  await page.click('Retry')
  assert.equal(document.activeElement, framework, 'The focus is lost with the button')
  await page.shows('Course results')
  assert.equal(page.all('[role="alert"]').length, 0)
})

test('all seven frameworks show the same words', async () => {
  // Frameworks differ in spaces, and in whether the initials next to a name are hidden from screen readers.
  const words = page => {
    page.host.querySelectorAll('.avatar').forEach(avatar => avatar.remove())
    return page.text().replace(/\s+/g, '')
  }
  for (const name of SCREEN_NAMES) {
    for (const locale of ['en', 'uk']) {
      const shown = await Promise.all(frameworks.map(async framework => {
        const host = document.body.appendChild(document.createElement('main'))
        const stop = await mountReadyScreen(framework, name, host, { locale })
        const page = new ScreenPage(host)
        await until(() => page.all('button').length > 0 || page.rows().length > 0 || page.all('.stat').length > 0, `${framework} ${name} does not load`)
        await new Promise(resolve => setTimeout(resolve, 20))
        const text = words(page)
        stop()
        host.remove()
        return text
      }))
      frameworks.forEach((framework, index) => assert.equal(shown[index], shown[2], `${framework} differs from React in ${name} (${locale})`))
    }
  }
})
