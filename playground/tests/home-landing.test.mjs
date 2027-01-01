import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { afterEach, test } from 'node:test'
import { compileExamples, compiledFrameworks } from '../../scripts/compile-samples.mjs'
import { installPage } from './support/page-dom.mjs'
import './support/source-modules.mjs'

installPage('<!doctype html><html lang="en"><body><main></main></body></html>', 'http://localhost:3000/')

const { BUILTIN_DOCS_PAGES } = await import('../src/docs-pages.ts')
const { FRAMEWORK_IDS } = await import('../src/framework-preference.ts')
const { setLocale, t } = await import('../src/i18n.ts')
const { registry } = await import('../src/registry.ts')
const {
  HOME_FRAMEWORK_SNIPPETS,
  HOME_GITHUB_URL,
  HOME_NATIVE_SELECT_KB,
  HOME_PAGE_GROUPS,
  HOME_SIZE_CHECKED_DATE,
  HOME_SIZE_ENTRIES,
} = await import('../src/views/home-data.ts')
const { renderHome } = await import('../src/views/home.ts')

const repoRoot = new URL('../../', import.meta.url)

afterEach(async () => {
  document.querySelector('main').replaceChildren()
  await setLocale('en')
})

test('landing download size numbers and date match docs/comparison.md', () => {
  const markdown = readFileSync(new URL('docs/comparison.md', repoRoot), 'utf8')
  assert.ok(
    markdown.includes(`Checked on ${HOME_SIZE_CHECKED_DATE}.`),
    `docs/comparison.md must contain Checked on ${HOME_SIZE_CHECKED_DATE}.`,
  )

  const sectionStart = markdown.indexOf('## Download size')
  assert.notEqual(sectionStart, -1, 'docs/comparison.md must have a ## Download size section')
  const sectionEnd = markdown.indexOf('\n## ', sectionStart + 1)
  const section = sectionEnd === -1 ? markdown.slice(sectionStart) : markdown.slice(sectionStart, sectionEnd)

  const docRows = []
  for (const line of section.split('\n')) {
    const match = /^\|\s*(.+?)\s*\|\s*(\d+\.\d+)\s*\|$/.exec(line.trim())
    if (match) {
      docRows.push({ label: match[1].trim(), sizeKb: Number(match[2]) })
    }
  }

  assert.equal(docRows.length, HOME_SIZE_ENTRIES.length, 'Row count must match docs/comparison.md')
  for (let i = 0; i < docRows.length; i++) {
    assert.equal(HOME_SIZE_ENTRIES[i].docLabel, docRows[i].label)
    assert.equal(HOME_SIZE_ENTRIES[i].sizeKb, docRows[i].sizeKb)
  }
  assert.equal(HOME_NATIVE_SELECT_KB, docRows[0].sizeKb)
})

test('landing seven-framework snippets match real exports, compile with each framework compiler, and omit npm install claims', async () => {
  for (const fw of FRAMEWORK_IDS) {
    const snippet = HOME_FRAMEWORK_SNIPPETS[fw]
    assert.ok(snippet, `Missing snippet for ${fw}`)
    assert.equal(snippet.packageName, `@umstack/${fw}`)
    assert.doesNotMatch(snippet.code, /\b(?:npm|pnpm|yarn)\s+(?:install|add)\b/i)

    const indexSource = readFileSync(new URL(`packages/${fw}/src/index.ts`, repoRoot), 'utf8')
    for (const symbol of snippet.exportsUsed) {
      const exportPattern = new RegExp(`export\\s+(?:\\{[^}]*\\b${symbol}\\b[^}]*\\}|(?:const|function|class)\\s+${symbol}\\b)`)
      assert.match(indexSource, exportPattern, `packages/${fw}/src/index.ts must export ${symbol}`)
    }
  }

  for (const fw of compiledFrameworks) {
    const output = await compileExamples(fw, [{ name: `home-${fw}`, code: HOME_FRAMEWORK_SNIPPETS[fw].code }])
    assert.equal(output, '', `${fw} snippet failed compiler check:\n${output}`)
  }

  const webMatch = /<script type="module">([\s\S]*?)<\/script>/.exec(HOME_FRAMEWORK_SNIPPETS.web.code)
  assert.ok(webMatch, 'Web snippet must include a module script')
  const webScriptOutput = await compileExamples('web', [{ name: 'home-web', code: webMatch[1] }])
  assert.equal(webScriptOutput, '', `web snippet script failed compiler check:\n${webScriptOutput}`)

  const probe = document.createElement('div')
  probe.innerHTML = HOME_FRAMEWORK_SNIPPETS.web.code.slice(0, webMatch.index)
  const umSelect = probe.querySelector('um-select')
  const umButton = probe.querySelector('um-button')
  assert.ok(umSelect && umButton, 'Web snippet must render um-select and um-button')
  const parsedOptions = JSON.parse(umSelect.getAttribute('options'))
  assert.ok(Array.isArray(parsedOptions) && parsedOptions.length === 2)
  assert.equal(umButton.getAttribute('type'), 'submit')
})

test('landing page groups cover every docs page route once', () => {
  const groupedRoutes = HOME_PAGE_GROUPS.flatMap(group => [...group.routes])
  const expectedRoutes = BUILTIN_DOCS_PAGES.map(page => page.route)
  assert.equal(groupedRoutes.length, new Set(groupedRoutes).size, 'No duplicate routes across groups')
  assert.deepEqual([...groupedRoutes].sort(), [...expectedRoutes].sort())
})

test('landing page calls full registry counts "catalog entries" rather than claiming all entries are components', async () => {
  await setLocale('en')
  const main = document.querySelector('main')
  const dispose = renderHome(main)
  try {
    const introText = main.querySelector('.home__intro').textContent
    const catalogMeta = main.querySelector('.home__catalog-meta').textContent
    assert.ok(introText.includes(`${registry.length} catalog entries`), `Hero intro must label ${registry.length} as catalog entries, got: ${introText}`)
    assert.doesNotMatch(introText, new RegExp(`\\b${registry.length}\\s+components\\b`, 'i'))
    assert.ok(catalogMeta.includes(`${registry.length} catalog entries`), `Catalog meta must label ${registry.length} as catalog entries, got: ${catalogMeta}`)
    assert.doesNotMatch(catalogMeta, new RegExp(`\\b${registry.length}\\s+components\\b`, 'i'))

    for (const nonComponentCategory of ['Hooks', 'Frameworks', 'Screens']) {
      const details = main.querySelector(`details.home__category[data-category="${nonComponentCategory}"]`)
      assert.ok(details, `Missing category details for ${nonComponentCategory}`)
      const countText = details.querySelector('.home__category-count').textContent
      assert.doesNotMatch(countText, /\bcomponents?\b/i, `${nonComponentCategory} count must not say components: ${countText}`)
    }
  } finally {
    dispose()
  }
})

test('renderHome mounts size proof, GitHub links, mono tokens, radio switcher, size meters, and compact catalog', async () => {
  await setLocale('en')
  const main = document.querySelector('main')
  const dispose = renderHome(main)
  try {
    const proofButton = main.querySelector('button.home__proof-link')
    assert.ok(proofButton)
    assert.ok(proofButton.textContent.includes(`${HOME_NATIVE_SELECT_KB.toFixed(1)} kB`))

    const tokenCodes = [...main.querySelectorAll('code.home__inline-code')].map(node => node.textContent)
    assert.ok(tokenCodes.filter(text => text === '--um-*').length >= 3, 'All --um-* mentions should render in mono <code>')

    const githubLinks = [...main.querySelectorAll(`a[href="${HOME_GITHUB_URL}"]`)]
    assert.equal(githubLinks.length, 2, 'Hero and closing CTA should each link to GitHub')

    const radios = [...main.querySelectorAll('input[type="radio"][name="home-framework"]')]
    assert.equal(radios.length, FRAMEWORK_IDS.length)

    const vueRadio = radios.find(input => input.value === 'vue')
    assert.ok(vueRadio)
    vueRadio.checked = true
    vueRadio.dispatchEvent(new window.Event('change', { bubbles: true }))
    assert.match(main.querySelector('.home__code-pre').textContent, /@umstack\/vue/)

    const meters = [...main.querySelectorAll('meter.home__size-meter')]
    assert.equal(meters.length, HOME_SIZE_ENTRIES.length)
    assert.equal(meters[0].getAttribute('value'), '15.1')

    const categoryDetails = [...main.querySelectorAll('details.home__category')]
    assert.ok(categoryDetails.length > 1)
    assert.deepEqual(categoryDetails.filter(item => item.open).map(item => item.dataset.category), ['Actions'])

    const secondPill = main.querySelectorAll('.home__category-pill')[2]
    assert.ok(secondPill)
    secondPill.click()
    assert.equal(categoryDetails[0].hidden, true)
    assert.equal(categoryDetails[1].hidden, false)
    assert.equal(categoryDetails[1].open, true)
  } finally {
    dispose()
  }
})

for (const [locale, language, date, time] of [
  ['en', 'en', /2027/, '2:00 PM'],
  ['uk', 'uk', /2027/, '14:00'],
  ['de', 'de', /2027/, '14:00'],
]) {
  test(`the landing form speaks ${locale}: own errors, separate date and time`, async (context) => {
    context.mock.timers.enable({ apis: ['Date', 'setTimeout'], now: new Date(2027, 0, 4, 12) })
    await setLocale(locale)
    const main = document.querySelector('main')
    const dispose = renderHome(main)
    try {
      const demo = main.querySelector('.home__demo')
      const form = demo.querySelector('form')
      const name = demo.querySelector('[name="teammate"] input, input[name="teammate"]')
      const press = type => demo.querySelector(`button[type="${type}"]`).click()
      assert.equal(form.noValidate, true, 'the browser must not show its own messages')
      assert.equal(main.querySelector('um-locale').lang, language)

      press('submit')
      assert.ok(demo.textContent.includes(t('home.demoNameError')))
      assert.equal(document.activeElement, name)
      assert.equal(demo.querySelector('um-alert'), null)

      name.value = 'Olena Koval'
      name.dispatchEvent(new window.Event('input', { bubbles: true }))
      assert.equal(demo.textContent.includes(t('home.demoNameError')), false)

      const timeSelect = demo.querySelector('select[name="startTime"]')
      timeSelect.value = '14:00'
      timeSelect.dispatchEvent(new window.Event('change', { bubbles: true }))
      assert.equal(timeSelect.selectedOptions[0].textContent.replace(/\s/g, ' ').replace(/^0/, ''), time)

      const picker = demo.querySelector('um-date-picker')
      picker.value = ''
      press('submit')
      assert.equal(demo.querySelector('um-alert'), null, 'a missing date must stop the form')
      assert.notEqual(demo.querySelector('.date-picker-error').textContent, '')

      picker.value = '2027-01-15'
      press('submit')
      const [day, hour] = demo.querySelectorAll('um-alert time')
      assert.equal(day.getAttribute('datetime'), '2027-01-15')
      assert.match(day.textContent, date)
      assert.equal(hour.getAttribute('datetime'), '14:00')

      press('reset')
      context.mock.timers.tick(1)
      assert.equal(demo.querySelector('um-alert'), null)
      assert.equal(name.value, '')
    } finally {
      dispose()
    }
  })
}
