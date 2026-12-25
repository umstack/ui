// @vitest-environment node
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { parseMarkdown } from '../markdown.js'
import type { MarkdownBlock, MarkdownInline } from '../markdown.js'

const { examples } = JSON.parse(readFileSync(new URL('./commonmark-examples.json', import.meta.url), 'utf8')) as {
  examples: [number: number, markdown: string, html: string][]
}

const escapeHtml = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
/** The reference renderer encodes addresses. Here the browser does it, so the test does the same. */
const encodeUrl = (url: string) => escapeHtml(encodeURI(url).replace(/%25([0-9a-f]{2})/gi, '%$1'))
const titleAttribute = (title: string | undefined) => title ? ` title="${escapeHtml(title)}"` : ''

const inlineHtml = (nodes: readonly MarkdownInline[]): string => nodes.map(node => {
  switch (node.type) {
    case 'text': return escapeHtml(node.value)
    case 'code': return `<code>${escapeHtml(node.value)}</code>`
    case 'break': return '<br />\n'
    case 'link': return `<a href="${encodeUrl(node.href)}"${titleAttribute(node.title)}>${inlineHtml(node.children)}</a>`
    case 'image': return `<img src="${encodeUrl(node.src)}" alt="${escapeHtml(node.alt)}"${titleAttribute(node.title)} />`
    default: return `<${node.type}>${inlineHtml(node.children)}</${node.type}>`
  }
}).join('')

const blockHtml = (blocks: readonly MarkdownBlock[], tight = false): string => blocks.map(block => {
  switch (block.type) {
    case 'heading': return `<h${block.level}>${inlineHtml(block.children)}</h${block.level}>\n`
    case 'paragraph': return tight ? `${inlineHtml(block.children)}\n` : `<p>${inlineHtml(block.children)}</p>\n`
    case 'hr': return '<hr />\n'
    case 'code': {
      const language = block.language ? ` class="language-${escapeHtml(block.language)}"` : ''
      return `<pre><code${language}>${escapeHtml(block.code)}${block.code ? '\n' : ''}</code></pre>\n`
    }
    case 'blockquote': return `<blockquote>\n${blockHtml(block.children)}</blockquote>\n`
    case 'list': {
      const tag = block.ordered ? 'ol' : 'ul'
      const start = block.ordered && block.start !== 1 ? ` start="${block.start}"` : ''
      return `<${tag}${start}>\n${block.items.map(item => `<li>${blockHtml(item.blocks, block.tight)}</li>\n`).join('')}</${tag}>\n`
    }
    case 'table': return '<table>'
  }
}).join('')

/** Line endings next to a tag do not show in a browser. */
const normalize = (html: string) => html.replace(/\s*\n\s*/g, '\n').replace(/>\n/g, '>').replace(/\n</g, '<').trim()

const range = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, index) => from + index)

/** Every official example with another result, by the documented reason. */
const differences = {
  'HTML in the source is shown as text': [
    21, 31, ...range(148, 191), 201, 308, 309, 344, 475, 476, 477, 491, 494, 524, 536,
    613, 614, 615, 616, 617, 623, 625, 626, 627, 628, 629, 630, 631, 642, 643,
  ],
  'Rare entity names stay as written': [25],
  'A link without an address is text': [200, 485, 486, 487, 567],
  'Only http, https, mailto and tel addresses become links': [596, 598, 599, 601],
}

describe('CommonMark 0.31.2 examples', () => {
  it('has the official result for every example without a documented difference', () => {
    expect(examples).toHaveLength(652)
    const different = examples
      .filter(([, markdown, html]) => normalize(blockHtml(parseMarkdown(markdown).blocks)) !== normalize(html))
      .map(([number]) => number)
    expect(different).toEqual(Object.values(differences).flat().sort((a, b) => a - b))
  })
})
