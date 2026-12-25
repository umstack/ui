import { copyTextToClipboard } from './clipboard'
import { guideHeadingText, resolveMarkdownHref, type MarkdownLinkTargets } from './guide-search'
import { createSectionSlugger } from './section-anchors'
import { el } from './ui'

export interface MarkdownCopyLabels {
  readonly copy: string
  readonly copied: string
  readonly codeExample: string
  readonly table: string
}

export interface GuideTocItem {
  readonly id: string
  readonly label: string
  readonly level: number
}

const defaultLabels: MarkdownCopyLabels = { copy: 'Copy', copied: 'Copied', codeExample: 'Code example', table: 'Table' }

const INLINE = /(`+)(.+?)\1|\*\*(.+?)\*\*|(?<![\w*])\*([^*\s](?:[^*]*[^*\s])?)\*|\[((?:`[^`]*`|[^\]`])+)\]\(([^)\s]+)\)/g
const LIST_ITEM = /^(\s*)([-*+]|\d+[.)])\s+(.*)$/
const TABLE_DIVIDER = /^\|?\s*:?-+:?\s*(\|\s*:?-+:?\s*)*\|?$/

/** Adds `code`, bold, italic and links as elements. Anything else, HTML included, stays plain text. */
export function appendInlineMarkdown(parent: HTMLElement, text: string, links?: MarkdownLinkTargets) {
  let end = 0
  for (const match of text.matchAll(INLINE)) {
    if (match.index > end) parent.append(text.slice(end, match.index))
    end = match.index + match[0].length
    const [, , code, bold, italic, label, href] = match
    if (code !== undefined) {
      parent.append(el('code', { className: 'guide__inline-code' }, code.replace(/^ (.*) $/, '$1')))
      continue
    }
    if (bold !== undefined || italic !== undefined) {
      const mark = el(bold === undefined ? 'em' : 'strong')
      appendInlineMarkdown(mark, (bold ?? italic)!, links)
      parent.append(mark)
      continue
    }
    const target = links ? resolveMarkdownHref(href!, links) : null
    const holder = target
      ? el('a', { href: target, className: 'guide__link', rel: /^https?:/i.test(target) ? 'noreferrer noopener' : null })
      : parent
    appendInlineMarkdown(holder, label!, links)
    if (target) parent.append(holder)
  }
  if (end < text.length) parent.append(text.slice(end))
}

function splitTableRow(line: string): string[] {
  const cells = line.trim().replace(/^\|/, '').replace(/(?<!\\)\|$/, '').split(/(?<!\\)\|/)
  return cells.map(cell => cell.trim().replace(/\\\|/g, '|'))
}

const isTableStart = (lines: readonly string[], i: number) =>
  lines[i]!.trim().startsWith('|') && TABLE_DIVIDER.test(lines[i + 1]?.trim() ?? '')

const startsBlock = (lines: readonly string[], i: number) => {
  const line = lines[i]!.trim()
  return !line || /^#{1,6}\s/.test(line) || line.startsWith('```') || line.startsWith('>') || LIST_ITEM.test(line) || isTableStart(lines, i)
}

const indentOf = (line: string) => line.length - line.trimStart().length

/** Builds the page from Markdown with DOM calls only, so markup in a guide is shown as text and never runs. */
export function renderMarkdownToDom(
  markdown: string,
  links: MarkdownLinkTargets,
  labels: MarkdownCopyLabels = defaultLabels,
): { content: HTMLElement; toc: GuideTocItem[] } {
  const content = el('div', { className: 'guide__prose' })
  const toc: GuideTocItem[] = []
  const slugger = createSectionSlugger()

  function codeBlock(language: string, code: string): HTMLElement {
    const status = el('span', { className: 'sr-only', role: 'status' })
    const copyButton = el('button', {
      type: 'button',
      className: 'guide__copy',
      async onClick() {
        if (!await copyTextToClipboard(code) || !copyButton.isConnected) return
        copyButton.textContent = labels.copied
        status.textContent = labels.copied
      },
    }, labels.copy)
    return el('div', { className: 'guide__code-wrap' },
      el('div', { className: 'guide__code-head' }, el('span', { className: 'guide__code-lang' }, language || 'text'), copyButton, status),
      el('pre', { className: 'guide__pre', tabindex: '0', role: 'region', 'aria-label': labels.codeExample }, el('code', null, code)))
  }

  function table(header: readonly string[], rows: readonly string[][]): HTMLElement {
    const cell = (tag: 'th' | 'td', text: string) => {
      const node = el(tag, tag === 'th' ? { scope: 'col' } : null)
      appendInlineMarkdown(node, text, links)
      return node
    }
    return el('div', { className: 'guide__table-wrap', tabindex: '0', role: 'region', 'aria-label': labels.table },
      el('table', { className: 'guide__table' },
        el('thead', null, el('tr', null, ...header.map(text => cell('th', text)))),
        el('tbody', null, ...rows.map(row => el('tr', null, ...header.map((_, column) => cell('td', row[column] ?? '')))))))
  }

  function list(lines: readonly string[], start: number): { node: HTMLElement; next: number } {
    const first = LIST_ITEM.exec(lines[start]!)!
    const indent = first[1]!.length
    const ordered = /\d/.test(first[2]!)
    const node = el(ordered ? 'ol' : 'ul', { className: 'guide__list', start: ordered && parseInt(first[2]!, 10) !== 1 ? parseInt(first[2]!, 10) : null })
    let i = start
    while (i < lines.length) {
      const item = LIST_ITEM.exec(lines[i]!)
      if (!item || item[1]!.length !== indent || /\d/.test(item[2]!) !== ordered) break
      // Everything indented under the marker belongs to the item; so does a wrapped line without a blank line before it.
      const body = [item[3]!]
      i++
      while (i < lines.length) {
        const line = lines[i]!
        if (!line.trim()) {
          const next = lines.findIndex((value, index) => index > i && value.trim())
          if (next === -1 || indentOf(lines[next]!) <= indent) break
          body.push('')
        } else if (indentOf(line) > indent) body.push(line)
        else if (startsBlock(lines, i) || !body.at(-1)) break
        else body.push(line)
        i++
      }
      const inner = Math.min(...body.slice(1).filter(line => line.trim()).map(indentOf))
      const li = el('li')
      blocks(li, body.map((line, index) => index === 0 ? line : line.slice(Math.min(inner, indentOf(line)))), true)
      node.append(li)
      while (i < lines.length && !lines[i]!.trim() && LIST_ITEM.exec(lines[i + 1] ?? '')?.[1]!.length === indent) i++
    }
    return { node, next: i }
  }

  /** Every branch consumes at least one line, so a guide can never hang the page. */
  function blocks(parent: HTMLElement, lines: readonly string[], tight = false) {
    let i = 0
    while (i < lines.length) {
      const line = lines[i]!.trim()
      if (!line) {
        i++
        continue
      }

      if (line.startsWith('```')) {
        const indent = indentOf(lines[i]!)
        const code: string[] = []
        i++
        while (i < lines.length && !lines[i]!.trim().startsWith('```')) {
          code.push(lines[i]!.slice(Math.min(indent, indentOf(lines[i]!))))
          i++
        }
        i++
        parent.append(codeBlock(line.slice(3).trim(), code.join('\n')))
        continue
      }

      const heading = /^(#{1,6})\s+(.+)$/.exec(line)
      if (heading) {
        const level = heading[1]!.length
        // The page shows the first-level heading as its title.
        if (level > 1) {
          const id = level <= 3 ? slugger(guideHeadingText(heading[2]!), 'section') : null
          const node = el(`h${level}`, { id, className: 'guide__heading' })
          appendInlineMarkdown(node, heading[2]!, links)
          if (id) toc.push({ id, label: node.textContent, level })
          parent.append(node)
        }
        i++
        continue
      }

      if (isTableStart(lines, i)) {
        const header = splitTableRow(line)
        const rows: string[][] = []
        i += 2
        while (i < lines.length && lines[i]!.trim().startsWith('|')) rows.push(splitTableRow(lines[i++]!))
        parent.append(table(header, rows))
        continue
      }

      if (line.startsWith('>')) {
        const quote: string[] = []
        while (i < lines.length && lines[i]!.trim().startsWith('>')) quote.push(lines[i++]!.trim().replace(/^>\s?/, ''))
        const node = el('blockquote', { className: 'guide__quote' })
        blocks(node, quote)
        parent.append(node)
        continue
      }

      if (LIST_ITEM.test(lines[i]!)) {
        const { node, next } = list(lines, i)
        parent.append(node)
        i = next
        continue
      }

      const text = [line]
      i++
      while (i < lines.length && !startsBlock(lines, i)) text.push(lines[i++]!.trim())
      const holder = tight && parent.childNodes.length === 0 ? parent : parent.appendChild(el('p', { className: 'guide__p' }))
      appendInlineMarkdown(holder, text.join(' '), links)
    }
  }

  blocks(content, markdown.replace(/^<!--[\s\S]*?-->\s*/gm, '').split(/\r?\n/))
  return { content, toc }
}
