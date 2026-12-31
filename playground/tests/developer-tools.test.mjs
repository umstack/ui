import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { afterEach, test } from 'node:test'
import { installPage } from './support/page-dom.mjs'
import './support/source-modules.mjs'

installPage('<!doctype html><html lang="en"><body><main></main></body></html>', 'http://localhost:3000/#developer-tools')

const {
  developerToolGuides,
  developerToolSearchCategory,
  developerToolSearchEntries,
  developerToolUkDescriptions,
} = await import('../src/views/developer-tools-data.ts')
const { renderDeveloperTools } = await import('../src/views/developer-tools.ts')
const { docsPageTitle } = await import('../src/docs-pages.ts')
const { setLocale } = await import('../src/i18n.ts')
await setLocale('en')
const { buildSearchIndex, searchComponents } = await import('../src/shell-search.ts')

const main = document.querySelector('main')

afterEach(() => {
  main.replaceChildren()
  document.documentElement.lang = 'en'
})

test('every tool has a text in both languages, commands and their output', () => {
  assert.deepEqual(developerToolGuides.map(guide => guide.id), ['doctor', 'init', 'lint', 'snippets', 'codemods', 'report', 'figma'])
  for (const { id, en, uk, commands, outputs } of developerToolGuides) {
    assert.ok(en.title && en.summary && en.details, `Missing English text for ${id}`)
    assert.ok(uk.title && uk.summary && uk.details, `Missing Ukrainian text for ${id}`)
    assert.equal(en.notes.length, uk.notes.length, `Different notes for ${id}`)
    assert.ok(commands.length > 0 && outputs.length > 0, `Missing commands or output for ${id}`)
  }
})

test('the page names only commands that exist', async () => {
  const { scripts } = JSON.parse(await readFile(new URL('../../package.json', import.meta.url), 'utf8'))
  const cli = await readFile(new URL('../../packages/cli/README.md', import.meta.url), 'utf8')
  const commands = developerToolGuides.flatMap(guide => guide.commands)
  for (const command of commands) {
    const [, tool] = /@umstack\/cli (.+?)(?: apps.*| [\da-f]{6}.*)?$/.exec(command) ?? []
    if (tool) assert.ok(cli.includes(`npx @umstack/cli ${tool}`), `The CLI README has no "${tool}"`)
    const [, script] = /^pnpm ([\w-]+:[\w-]+)/.exec(command) ?? []
    if (script) assert.ok(script in scripts, `package.json has no "${script}"`)
  }
})

test('renderDeveloperTools mounts all sections, marks active section, switches to Ukrainian, and copies commands', async () => {
  renderDeveloperTools(main, 'codemods')
  assert.equal(docsPageTitle('developer-tools'), 'Developer tools')
  assert.equal(main.querySelectorAll('.dev-tools__section').length, 7)
  assert.equal(main.querySelector('#tool-codemods')?.getAttribute('data-active'), 'true')
  assert.equal(main.querySelector('#tool-doctor')?.getAttribute('data-active'), 'false')
  assert.equal(main.querySelector('a[href="#developer-tools/codemods"]')?.getAttribute('aria-current'), 'location')
  assert.match(main.textContent ?? '', /HeroUIProvider/)
  assert.match(main.textContent ?? '', /react-aria-components/)

  let copied = ''
  Object.defineProperty(navigator, 'clipboard', {
    configurable: true,
    value: { writeText: async text => { copied = text } },
  })
  const firstCopy = main.querySelector('.dev-tools__copy')
  firstCopy.click()
  await Promise.resolve()
  assert.match(copied, /@umstack\/cli doctor/)
  assert.equal(firstCopy.textContent, 'Copied')
  assert.equal(firstCopy.getAttribute('aria-label'), 'Copy the CLI doctor commands')
  assert.equal(main.querySelector('[role="status"]').textContent, 'Copied')

  await setLocale('uk')
  renderDeveloperTools(main)
  assert.equal(docsPageTitle('developer-tools'), 'Інструменти розробника')
  assert.match(main.querySelector('h1')?.textContent ?? '', /Інструменти розробника/)
  assert.match(main.textContent ?? '', /Сніпети VS Code/)
  assert.match(main.textContent ?? '', /Звіт використання/)
})

test('developer tools guides are searchable in both English and Ukrainian', () => {
  const index = buildSearchIndex(
    developerToolSearchEntries,
    developerToolUkDescriptions,
    { [developerToolSearchCategory.en]: developerToolSearchCategory.uk },
  )

  for (const [query, expectedSlug] of [
    ['doctor', 'developer-tools/doctor'],
    ['init', 'developer-tools/init'],
    ['oxlint', 'developer-tools/lint'],
    ['snippets', 'developer-tools/snippets'],
    ['heroui', 'developer-tools/codemods'],
    ['report', 'developer-tools/report'],
    ['figma', 'developer-tools/figma'],
    ['сніпети', 'developer-tools/snippets'],
    ['кодемоди', 'developer-tools/codemods'],
    ['звіт', 'developer-tools/report'],
  ]) {
    const matches = searchComponents(index, query)
    assert.ok(
      matches.some(m => m.entry.slug === expectedSlug),
      `Expected search "${query}" to find ${expectedSlug}, got: ${matches.map(m => m.entry.slug).join(', ')}`,
    )
  }
})
