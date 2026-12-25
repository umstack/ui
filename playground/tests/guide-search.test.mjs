import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { afterEach, test } from 'node:test'
import { installPage } from './support/page-dom.mjs'
import './support/source-modules.mjs'

installPage('<!doctype html><html lang="en"><body><main></main></body></html>', 'http://localhost:3000/#guides')

const {
  buildGuideSearchIndex,
  parseGuideDocument,
  resolveMarkdownHref,
  searchGuides,
  splitGuideSections,
} = await import('../src/guide-search.ts')
const { renderMarkdownToDom } = await import('../src/guide-markdown.ts')
const { renderGuidePage, renderGuidesIndex } = await import('../src/views/guide-page.ts')
const { getAllGuides, getGuideSearchIndex, getKnownGuideIds } = await import('../src/guide-loader.ts')
const { setLocale } = await import('../src/i18n.ts')
await setLocale('en')

const main = document.querySelector('main')

afterEach(async () => {
  main.replaceChildren()
  await setLocale('en')
})

const render = (markdown, links = { guidePath: 'docs/hooks.md', knownGuideIds: new Set() }) => {
  const result = renderMarkdownToDom(markdown, links)
  main.append(result.content)
  return result
}

test('parses real repository guides, ignores AGENTS.md, and searches inside guide prose', () => {
  const nativeHtmlRaw = readFileSync(new URL('../../docs/components/native-html.md', import.meta.url), 'utf8')
  const hooksRaw = readFileSync(new URL('../../docs/hooks.md', import.meta.url), 'utf8')

  const nativeDoc = parseGuideDocument('../../docs/components/native-html.md', nativeHtmlRaw)
  const hooksDoc = parseGuideDocument('../../docs/hooks.md', hooksRaw)
  assert.ok(nativeDoc)
  assert.ok(hooksDoc)
  assert.equal(nativeDoc.id, 'components-native-html')
  assert.equal(hooksDoc.id, 'hooks')
  assert.equal(parseGuideDocument('../../docs/AGENTS.md', '# Agent'), null)

  const sections = splitGuideSections(nativeHtmlRaw)
  assert.ok(sections.length >= 3)

  const index = buildGuideSearchIndex([nativeDoc, hooksDoc])

  // Matches text INSIDE guide bodies, not just titles
  const modalHits = searchGuides(index, 'showModal')
  assert.ok(modalHits.length >= 1)
  assert.equal(modalHits[0].item.guideId, 'components-native-html')
  assert.match(modalHits[0].excerpt, /showModal/i)

  const motionHits = searchGuides(index, 'prefers-reduced-motion')
  assert.ok(motionHits.some(hit => hit.item.guideId === 'hooks'))

  // Matches built-in docs pages in Ukrainian too
  const ukPageHits = searchGuides(index, 'перехід heroui')
  assert.ok(ukPageHits.some(hit => hit.item.route === 'migration'))
})

test('links between guides open pages of the site, and unsafe or unknown links open nothing', () => {
  const links = {
    guidePath: 'docs/components/native-html.md',
    knownGuideIds: new Set(['hooks', 'components-color-picker', 'components-native-html']),
    componentRoute: slug => slug === 'upload' ? 'file-upload' : null,
  }
  const hrefs = {
    'color-picker.md': '#guide/components-color-picker',
    '../hooks.md#reduced-motion': '#guide/hooks/section-reduced-motion',
    '#rule': '#guide/components-native-html/section-rule',
    'upload/AGENTS.md': '#file-upload',
    'missing/AGENTS.md': null,
    '../publishing.md': null,
    '../../README': null,
    'https://example.com/a': 'https://example.com/a',
    '//example.com/a': null,
    'javascript:alert(1)': null,
    ' JaVaScRiPt:alert(1)': null,
    'data:text/html,<script>': null,
  }
  for (const [href, expected] of Object.entries(hrefs)) assert.equal(resolveMarkdownHref(href, links), expected, href)
})

test('markup inside a guide is shown as text and never becomes an element', () => {
  render(`# Ignored

<script>window.__pwned = true</script>

<img src=x onerror="window.__pwned = true"> and [bad](javascript:alert(1)) and [**<b>x</b>**](https://example.com)

| <iframe src="https://example.com"></iframe> | B |
| --- | --- |
| <svg onload=alert(1)> | 2 |

\`\`\`html
</code></pre><script>1</script>
\`\`\`
`)
  assert.equal(main.querySelector('script, img, iframe, svg, b'), null)
  assert.equal(window.__pwned, undefined)
  assert.deepEqual([...main.querySelectorAll('a')].map(link => link.getAttribute('href')), ['https://example.com'])
  assert.equal(main.querySelector('pre code').textContent, '</code></pre><script>1</script>')
})

// Each of these lines once made the reader loop forever, because no block and no paragraph accepted it.
test('the reader finishes on lines that only look like a block', { timeout: 5000 }, () => {
  render(['| not a table', '#hashtag', '##### Deep heading', '```', 'never closed'].join('\n'))
  assert.deepEqual([...main.querySelector('.guide__prose').children].map(node => node.localName), ['p', 'h5', 'div'])
  assert.match(main.textContent, /\| not a table #hashtag/)
  assert.equal(main.querySelector('pre').textContent, 'never closed')
})

test('wrapped and nested list items, escaped table cells and code in links keep their meaning', () => {
  render(`Intro:
- first item that
  continues here
  - nested
- second [\`code\`](https://example.com) item

3. third
4. fourth

| Value | Meaning |
| --- | --- |
| \`a \\| b\` | either |
`)
  const [list, ordered] = main.querySelectorAll('.guide__prose > :is(ul, ol)')
  assert.deepEqual([...list.children].map(item => item.firstChild.textContent), ['first item that continues here', 'second '])
  assert.equal(list.querySelector('li li').textContent, 'nested')
  assert.equal(list.querySelector('a code').textContent, 'code')
  assert.equal(ordered.getAttribute('start'), '3')
  assert.deepEqual([...main.querySelectorAll('td')].map(cell => cell.textContent), ['a | b', 'either'])
})

test('every section found by the search exists on its guide page', () => {
  const guides = getAllGuides()
  assert.ok(guides.length > 20)
  const sections = getGuideSearchIndex().filter(entry => entry.sectionId)
  assert.ok(sections.length > guides.length)
  for (const guide of guides) {
    renderGuidePage(main, guide.id)
    const wanted = sections.filter(entry => entry.guideId === guide.id).map(entry => entry.sectionId)
    assert.deepEqual(wanted.filter(id => !document.getElementById(id)), [], guide.id)
    for (const link of main.querySelectorAll('a[href^="#guide/"]')) {
      const [, id, section] = link.getAttribute('href').slice(1).split('/')
      assert.ok(getKnownGuideIds().has(id), link.outerHTML)
      if (section && id === guide.id) assert.ok(document.getElementById(section), link.outerHTML)
    }
  }
})

test('the guides page finds text inside guides, clears with Escape, and works in Ukrainian', async () => {
  await setLocale('uk')
  renderGuidesIndex(main)
  assert.equal(main.querySelector('h1').textContent, 'Посібники')
  const input = main.querySelector('#guides-search-input')
  const search = value => {
    input.value = value
    input.dispatchEvent(new window.Event('input', { bubbles: true }))
  }
  search('showModal')
  assert.ok(main.querySelectorAll('.guides__hit').length > 0)
  assert.match(main.querySelector('[role="status"]').textContent, /Знайдено розділів: \d+/)
  search('zzzz-nothing')
  assert.match(main.querySelector('[role="status"]').textContent, /немає згадок/)
  input.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }))
  assert.equal(input.value, '')
  assert.equal(main.querySelector('.guides__catalog').hidden, false)
})
