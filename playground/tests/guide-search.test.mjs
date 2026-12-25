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

const main = document.querySelector('main')

afterEach(() => {
  main.replaceChildren()
})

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

test('resolveMarkdownHref rewrites internal .md links and blocks unsafe protocols', () => {
  const known = new Set(['hooks', 'components-color-picker'])
  assert.equal(
    resolveMarkdownHref('color-picker.md', '../../docs/components/native-html.md', known),
    '#guide/components-color-picker',
  )
  assert.equal(
    resolveMarkdownHref('../hooks.md#reduced-motion', '../../docs/components/native-html.md', known),
    '#guide/hooks/reduced-motion',
  )
  assert.equal(resolveMarkdownHref('javascript:alert(1)', '../../docs/hooks.md', known), null)
  assert.equal(resolveMarkdownHref('data:text/html,<script>', '../../docs/hooks.md', known), null)
})

test('renderMarkdownToDom creates headings, tables, code blocks, and safe links without raw HTML injection', () => {
  const md = `# Ignored H1

## Safe Section

Paragraph with **bold**, \`code\`, and [ColorPicker](color-picker.md) plus [Bad](javascript:alert(1)).

<script>window.__pwned = true</script>

| Col A | Col B |
| --- | --- |
| 1 | 2 |

\`\`\`ts
const x = 1
\`\`\`
`
  const { content, toc } = renderMarkdownToDom(md, '../../docs/components/native-html.md', new Set(['components-color-picker']))
  main.append(content)
  assert.equal(toc.length, 1)
  assert.equal(toc[0].label, 'Safe Section')
  assert.equal(main.querySelector('script'), null)
  assert.equal(main.querySelector('a.guide__link')?.getAttribute('href'), '#guide/components-color-picker')
  assert.equal(main.querySelectorAll('table.guide__table tbody tr').length, 1)
  assert.match(main.querySelector('pre.guide__pre code').textContent, /const x = 1/)
})
