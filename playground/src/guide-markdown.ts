import { copyTextToClipboard } from './clipboard'
import { resolveMarkdownHref } from './guide-search'
import { createSectionSlugger } from './section-anchors'
import { el } from './ui'

export interface MarkdownCopyLabels {
  readonly copy: string
  readonly copied: string
}

function appendInlineMarkdown(
  parent: HTMLElement,
  text: string,
  currentGuidePath: string,
  knownGuideIds: ReadonlySet<string>,
) {
  // Parse inline `code`, **bold**, *italic*, and [label](href) safely without innerHTML.
  const pattern = /(`[^`]+`|\*\*[^*]+\*\*|\*[^*]+\*|\[[^\]]+\]\([^)]+\))/g
  let lastIndex = 0
  for (const match of text.matchAll(pattern)) {
    const idx = match.index ?? 0
    if (idx > lastIndex) {
      parent.append(document.createTextNode(text.slice(lastIndex, idx)))
    }
    const token = match[0]
    if (token.startsWith('`')) {
      parent.append(el('code', { className: 'guide__inline-code' }, token.slice(1, -1)))
    } else if (token.startsWith('**')) {
      parent.append(el('strong', null, token.slice(2, -2)))
    } else if (token.startsWith('*')) {
      parent.append(el('em', null, token.slice(1, -1)))
    } else if (token.startsWith('[')) {
      const linkMatch = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(token)
      if (linkMatch?.[1] && linkMatch[2]) {
        const resolved = resolveMarkdownHref(linkMatch[2], currentGuidePath, knownGuideIds)
        if (resolved) {
          const isExternal = /^https?:\/\//i.test(resolved)
          parent.append(
            el(
              'a',
              isExternal
                ? { href: resolved, target: '_blank', rel: 'noreferrer noopener', className: 'guide__link' }
                : { href: resolved, className: 'guide__link' },
              linkMatch[1],
            ),
          )
        } else {
          parent.append(document.createTextNode(linkMatch[1]))
        }
      }
    }
    lastIndex = idx + token.length
  }
  if (lastIndex < text.length) {
    parent.append(document.createTextNode(text.slice(lastIndex)))
  }
}

export function renderMarkdownToDom(
  markdown: string,
  currentGuidePath: string,
  knownGuideIds: ReadonlySet<string>,
  labels: MarkdownCopyLabels = { copy: 'Copy', copied: 'Copied' },
): { content: HTMLElement; toc: { id: string; label: string; level: number }[] } {
  const content = el('div', { className: 'guide__prose' })
  const toc: { id: string; label: string; level: number }[] = []
  const slugger = createSectionSlugger()
  const lines = markdown.replace(/^<!--[\s\S]*?-->\s*/gm, '').split('\n')

  let i = 0
  while (i < lines.length) {
    const raw = lines[i]!
    const trimmed = raw.trim()
    if (!trimmed) {
      i++
      continue
    }

    if (trimmed.startsWith('```')) {
      const lang = trimmed.slice(3).trim()
      const codeLines: string[] = []
      i++
      while (i < lines.length && !lines[i]!.trim().startsWith('```')) {
        codeLines.push(lines[i]!)
        i++
      }
      if (i < lines.length) i++
      const codeText = codeLines.join('\n')
      const copyBtn = el(
        'button',
        {
          type: 'button',
          className: 'guide__copy',
          async onClick() {
            const ok = await copyTextToClipboard(codeText)
            if (ok && copyBtn.isConnected) {
              copyBtn.textContent = labels.copied
            }
          },
        },
        labels.copy,
      ) as HTMLButtonElement
      content.append(
        el(
          'div',
          { className: 'guide__code-wrap' },
          el(
            'div',
            { className: 'guide__code-head' },
            el('span', { className: 'guide__code-lang' }, lang || 'text'),
            copyBtn,
          ),
          el('pre', { className: 'guide__pre', tabindex: '0' }, el('code', null, codeText)),
        ),
      )
      continue
    }

    const headingMatch = /^(#{1,4})\s+(.+)$/.exec(trimmed)
    if (headingMatch?.[1] && headingMatch[2]) {
      const level = headingMatch[1].length
      const text = headingMatch[2].trim()
      if (level === 1) {
        i++
        continue
      }
      const id = level <= 3 ? slugger(text.replace(/[`*_[\]()]/g, ''), 'section') : undefined
      const headingEl = el(`h${level}`, id ? { id, className: 'guide__heading' } : { className: 'guide__heading' })
      appendInlineMarkdown(headingEl, text, currentGuidePath, knownGuideIds)
      if (id) toc.push({ id, label: headingEl.textContent ?? text, level })
      content.append(headingEl)
      i++
      continue
    }

    if (trimmed.startsWith('|') && i + 1 < lines.length && /^\|[\s:|-]+\|?$/.test(lines[i + 1]!.trim())) {
      const splitRow = (line: string) =>
        line
          .trim()
          .replace(/^\|/, '')
          .replace(/\|$/, '')
          .split('|')
          .map(cell => cell.trim())
      const headerCells = splitRow(trimmed)
      i += 2
      const bodyRows: string[][] = []
      while (i < lines.length && lines[i]!.trim().startsWith('|')) {
        bodyRows.push(splitRow(lines[i]!))
        i++
      }
      const thead = el(
        'thead',
        null,
        el(
          'tr',
          null,
          ...headerCells.map(cell => {
            const th = el('th', { scope: 'col' })
            appendInlineMarkdown(th, cell, currentGuidePath, knownGuideIds)
            return th
          }),
        ),
      )
      const tbody = el(
        'tbody',
        null,
        ...bodyRows.map(row =>
          el(
            'tr',
            null,
            ...row.map(cell => {
              const td = el('td')
              appendInlineMarkdown(td, cell, currentGuidePath, knownGuideIds)
              return td
            }),
          ),
        ),
      )
      content.append(el('div', { className: 'guide__table-wrap', tabindex: '0' }, el('table', { className: 'guide__table' }, thead, tbody)))
      continue
    }

    if (trimmed.startsWith('>')) {
      const quoteLines: string[] = []
      while (i < lines.length && lines[i]!.trim().startsWith('>')) {
        quoteLines.push(lines[i]!.trim().replace(/^>\s?/, ''))
        i++
      }
      const bq = el('blockquote', { className: 'guide__quote' })
      appendInlineMarkdown(bq, quoteLines.join(' '), currentGuidePath, knownGuideIds)
      content.append(bq)
      continue
    }

    if (/^[-*+]\s+/.test(trimmed) || /^\d+\.\s+/.test(trimmed)) {
      const ordered = /^\d+\.\s+/.test(trimmed)
      const listEl = el(ordered ? 'ol' : 'ul', { className: 'guide__list' })
      const itemPattern = ordered ? /^\d+\.\s+(.*)$/ : /^[-*+]\s+(.*)$/
      while (i < lines.length) {
        const lineTrim = lines[i]!.trim()
        const itemMatch = itemPattern.exec(lineTrim)
        if (!itemMatch?.[1]) break
        const li = el('li')
        appendInlineMarkdown(li, itemMatch[1], currentGuidePath, knownGuideIds)
        listEl.append(li)
        i++
      }
      content.append(listEl)
      continue
    }

    const paraLines: string[] = []
    while (i < lines.length) {
      const nextTrim = lines[i]!.trim()
      if (
        !nextTrim ||
        nextTrim.startsWith('#') ||
        nextTrim.startsWith('```') ||
        nextTrim.startsWith('>') ||
        nextTrim.startsWith('|') ||
        /^[-*+]\s+/.test(nextTrim) ||
        /^\d+\.\s+/.test(nextTrim)
      ) {
        break
      }
      paraLines.push(nextTrim)
      i++
    }
    const p = el('p', { className: 'guide__p' })
    appendInlineMarkdown(p, paraLines.join(' '), currentGuidePath, knownGuideIds)
    content.append(p)
  }

  return { content, toc }
}
