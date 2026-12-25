export interface MarkdownParseOptions {
  /** Maximum characters to parse. Inputs above this return a truncated document. Defaults to 500,000. */
  maxLength?: number
  /** Allow `mailto:` links. Defaults to true. */
  allowMailto?: boolean
  /** Allow `tel:` links. Defaults to true. */
  allowTel?: boolean
  /** Allow image elements (still restricted to safe http/https/relative URLs). Defaults to true. */
  allowImages?: boolean
  /** Maximum nesting depth for blockquotes and lists. Defaults to 16. */
  maxDepth?: number
}

export interface SanitizeUrlOptions {
  allowMailto?: boolean
  allowTel?: boolean
  kind?: 'link' | 'image'
}

export interface SanitizedUrl {
  href: string
  external: boolean
}

export type MarkdownInline =
  | { type: 'text'; value: string }
  | { type: 'code'; value: string }
  | { type: 'strong'; children: MarkdownInline[] }
  | { type: 'em'; children: MarkdownInline[] }
  | { type: 'del'; children: MarkdownInline[] }
  | { type: 'link'; href: string; external: boolean; title?: string; children: MarkdownInline[] }
  | { type: 'image'; src: string; alt: string; title?: string }
  | { type: 'break' }

export interface MarkdownListItem {
  checked?: boolean
  blocks: MarkdownBlock[]
}

export type MarkdownAlign = 'left' | 'center' | 'right' | null

export type MarkdownBlock =
  | { type: 'heading'; level: 1 | 2 | 3 | 4 | 5 | 6; id: string; children: MarkdownInline[] }
  | { type: 'paragraph'; children: MarkdownInline[] }
  | { type: 'code'; language: string; code: string }
  | { type: 'blockquote'; children: MarkdownBlock[] }
  | { type: 'list'; ordered: boolean; start: number; items: MarkdownListItem[] }
  | { type: 'hr' }
  | { type: 'table'; align: MarkdownAlign[]; header: MarkdownInline[][]; rows: MarkdownInline[][][] }

export interface MarkdownDocument {
  blocks: MarkdownBlock[]
  truncated: boolean
  maxLength: number
}

const DEFAULT_MAX_LENGTH = 500_000
const DEFAULT_MAX_DEPTH = 16
const RELATIVE_BASE = 'https://relative.invalid'
const CONTROL_AND_WHITESPACE = /[\u0000-\u0020\u007f-\u009f\u200b-\u200f\ufeff]/g

const NAMED_ENTITIES: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  colon: ':',
  tab: '\t',
  newline: '\n',
  nbsp: ' ',
}

function decodeHtmlEntitiesForSchemeCheck(value: string): string {
  return value.replace(/&(?:#x([0-9a-f]+)|#(\d+)|([a-z]+));?/gi, (match, hex?: string, dec?: string, named?: string) => {
    if (hex) {
      const code = Number.parseInt(hex, 16)
      return Number.isFinite(code) && code >= 0 && code <= 0x10ffff ? String.fromCodePoint(code) : ''
    }
    if (dec) {
      const code = Number.parseInt(dec, 10)
      return Number.isFinite(code) && code >= 0 && code <= 0x10ffff ? String.fromCodePoint(code) : ''
    }
    if (named) return NAMED_ENTITIES[named.toLowerCase()] ?? match
    return match
  })
}

/**
 * Validates and sanitizes an untrusted URL for Markdown links or images.
 * Rejects `javascript:`, `vbscript:`, `data:`, `file:`, `blob:`, protocol-relative `//`,
 * backslash tricks, and control-character/entity-obfuscated schemes.
 */
export function sanitizeMarkdownUrl(raw: string, options: SanitizeUrlOptions = {}): SanitizedUrl | undefined {
  const { allowMailto = true, allowTel = true, kind = 'link' } = options
  const trimmed = raw.trim()
  if (!trimmed) return undefined

  // Decode entities and strip control characters / whitespace to inspect the true scheme.
  const decoded = decodeHtmlEntitiesForSchemeCheck(trimmed)
  const stripped = decoded.replace(CONTROL_AND_WHITESPACE, '')
  if (!stripped) return undefined

  // Reject protocol-relative URLs and backslash-prefixed paths (which browsers normalize to //).
  if (stripped.startsWith('//') || stripped.startsWith('\\') || stripped.startsWith('/\\')) {
    return undefined
  }

  // Relative paths & fragments: no colon before the first /, ?, or #.
  const schemeMatch = /^([a-zA-Z][a-zA-Z0-9+.-]*):/.exec(stripped)
  if (!schemeMatch) {
    // Reject any stray control chars in the original URL as well.
    if (/[\u0000-\u001f\u007f]/.test(trimmed)) return undefined
    if (stripped.startsWith('#') || stripped.startsWith('?') || stripped.startsWith('/') || stripped.startsWith('./') || stripped.startsWith('../')) {
      return { href: trimmed, external: false }
    }
    // Plain relative path like "docs/guide.md" — verify it parses cleanly against relative base.
    if (!URL.canParse(trimmed, RELATIVE_BASE)) return undefined
    const parsed = new URL(trimmed, RELATIVE_BASE)
    if (parsed.origin !== RELATIVE_BASE) return undefined
    return { href: trimmed, external: false }
  }

  const scheme = `${schemeMatch[1]!.toLowerCase()}:`
  if (kind === 'image') {
    if (scheme !== 'http:' && scheme !== 'https:') return undefined
  } else {
    const allowed = scheme === 'http:' || scheme === 'https:' || (allowMailto && scheme === 'mailto:') || (allowTel && scheme === 'tel:')
    if (!allowed) return undefined
  }

  if (/[\u0000-\u001f\u007f]/.test(trimmed)) return undefined
  if (!URL.canParse(trimmed)) return undefined
  const parsed = new URL(trimmed)
  if (parsed.protocol !== scheme) return undefined
  return {
    href: trimmed,
    external: scheme === 'http:' || scheme === 'https:',
  }
}

function slugifyHeading(text: string, seen: Map<string, number>): string {
  const base = text
    .toLowerCase()
    .trim()
    .replace(/[^\p{L}\p{N}\s-]/gu, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '') || 'section'
  const count = seen.get(base) ?? 0
  seen.set(base, count + 1)
  return count === 0 ? base : `${base}-${count + 1}`
}

function inlinePlainText(nodes: readonly MarkdownInline[]): string {
  let out = ''
  for (const node of nodes) {
    switch (node.type) {
      case 'text':
      case 'code':
        out += node.value
        break
      case 'image':
        out += node.alt
        break
      case 'break':
        out += ' '
        break
      case 'strong':
      case 'em':
      case 'del':
      case 'link':
        out += inlinePlainText(node.children)
        break
    }
  }
  return out
}

function pushText(nodes: MarkdownInline[], value: string): void {
  if (!value) return
  const last = nodes[nodes.length - 1]
  if (last && last.type === 'text') last.value += value
  else nodes.push({ type: 'text', value })
}

/** Reads `[label](destination "title")` starting at `[` (or `![` when `isImage`). */
function readBracketLink(
  source: string,
  start: number,
  isImage: boolean,
): { label: string; destination: string; title?: string; end: number } | undefined {
  const bracketStart = isImage ? start + 1 : start
  if (source[bracketStart] !== '[') return undefined

  let depth = 0
  let i = bracketStart
  let labelEnd = -1
  while (i < source.length) {
    const ch = source[i]
    if (ch === '\\') { i += 2; continue }
    if (ch === '`') {
      let ticks = 1
      while (source[i + ticks] === '`') ticks++
      const close = source.indexOf('`'.repeat(ticks), i + ticks)
      if (close === -1) { i += ticks; continue }
      i = close + ticks
      continue
    }
    if (ch === '[') depth++
    else if (ch === ']') {
      depth--
      if (depth === 0) { labelEnd = i; break }
    }
    i++
  }
  if (labelEnd === -1 || source[labelEnd + 1] !== '(') return undefined

  const label = source.slice(bracketStart + 1, labelEnd)
  let pos = labelEnd + 2
  while (pos < source.length && (source[pos] === ' ' || source[pos] === '\t')) pos++

  let destination = ''
  if (source[pos] === '<') {
    const close = source.indexOf('>', pos + 1)
    if (close === -1) return undefined
    destination = source.slice(pos + 1, close)
    pos = close + 1
  } else {
    let parenDepth = 0
    const destStart = pos
    while (pos < source.length) {
      const ch = source[pos]!
      if (ch === '\\') { pos += 2; continue }
      if (ch === '(') { parenDepth++; pos++; continue }
      if (ch === ')') {
        if (parenDepth === 0) break
        parenDepth--
        pos++
        continue
      }
      if (ch === ' ' || ch === '\t' || ch === '\n') break
      pos++
    }
    destination = source.slice(destStart, pos)
  }

  while (pos < source.length && (source[pos] === ' ' || source[pos] === '\t')) pos++
  let title: string | undefined
  if (source[pos] === '"' || source[pos] === "'") {
    const quote = source[pos]!
    let tPos = pos + 1
    while (tPos < source.length) {
      if (source[tPos] === '\\') { tPos += 2; continue }
      if (source[tPos] === quote) break
      tPos++
    }
    if (source[tPos] !== quote) return undefined
    title = source.slice(pos + 1, tPos).replace(/\\(["'\\])/g, '$1')
    pos = tPos + 1
    while (pos < source.length && (source[pos] === ' ' || source[pos] === '\t')) pos++
  }

  if (source[pos] !== ')') return undefined
  return { label, destination, title, end: pos + 1 }
}

interface InlineOptions {
  allowMailto: boolean
  allowTel: boolean
  allowImages: boolean
  inLink: boolean
  depth: number
}

function parseInline(source: string, opts: InlineOptions): MarkdownInline[] {
  const nodes: MarkdownInline[] = []
  if (opts.depth > 16) {
    pushText(nodes, source)
    return nodes
  }

  let i = 0
  while (i < source.length) {
    const ch = source[i]!

    // Backslash escape for ASCII punctuation
    if (ch === '\\' && i + 1 < source.length) {
      const next = source[i + 1]!
      if (next === '\n') {
        nodes.push({ type: 'break' })
        i += 2
        continue
      }
      if (/[\\`*_{}[\]()#+\-.!~|<>]/.test(next)) {
        pushText(nodes, next)
        i += 2
        continue
      }
    }

    // Hard line break (two trailing spaces before \n)
    if (ch === '\n') {
      const prev = nodes[nodes.length - 1]
      if (prev && prev.type === 'text' && prev.value.endsWith('  ')) {
        prev.value = prev.value.replace(/ +$/, '')
        nodes.push({ type: 'break' })
      } else {
        pushText(nodes, '\n')
      }
      i++
      continue
    }

    // Inline code span
    if (ch === '`') {
      let ticks = 1
      while (source[i + ticks] === '`') ticks++
      const fence = '`'.repeat(ticks)
      const close = source.indexOf(fence, i + ticks)
      if (close !== -1) {
        let code = source.slice(i + ticks, close).replace(/\n/g, ' ')
        if (code.length >= 2 && code.startsWith(' ') && code.endsWith(' ') && /[^ ]/.test(code)) {
          code = code.slice(1, -1)
        }
        nodes.push({ type: 'code', value: code })
        i = close + ticks
        continue
      }
      pushText(nodes, fence)
      i += ticks
      continue
    }

    // Image ![alt](url)
    if (ch === '!' && source[i + 1] === '[') {
      const parsed = readBracketLink(source, i, true)
      if (parsed) {
        const safe = opts.allowImages ? sanitizeMarkdownUrl(parsed.destination, { kind: 'image' }) : undefined
        if (safe) {
          nodes.push({ type: 'image', src: safe.href, alt: parsed.label, ...(parsed.title !== undefined ? { title: parsed.title } : {}) })
        } else {
          pushText(nodes, parsed.label)
        }
        i = parsed.end
        continue
      }
    }

    // Link [text](url)
    if (ch === '[' && !opts.inLink) {
      const parsed = readBracketLink(source, i, false)
      if (parsed) {
        const children = parseInline(parsed.label, { ...opts, inLink: true, depth: opts.depth + 1 })
        const safe = sanitizeMarkdownUrl(parsed.destination, { allowMailto: opts.allowMailto, allowTel: opts.allowTel, kind: 'link' })
        if (safe) {
          nodes.push({
            type: 'link',
            href: safe.href,
            external: safe.external,
            ...(parsed.title !== undefined ? { title: parsed.title } : {}),
            children,
          })
        } else {
          // Unsafe scheme: render label content as safe plain inline nodes, never as a link.
          nodes.push(...children)
        }
        i = parsed.end
        continue
      }
    }

    // Autolink <https://...> or <mailto:...> (NEVER parses raw HTML tags!)
    if (ch === '<' && !opts.inLink) {
      const close = source.indexOf('>', i + 1)
      if (close > i + 1) {
        const inner = source.slice(i + 1, close)
        if (!/\s/.test(inner) && /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(inner)) {
          const safe = sanitizeMarkdownUrl(inner, { allowMailto: opts.allowMailto, allowTel: opts.allowTel, kind: 'link' })
          if (safe) {
            nodes.push({ type: 'link', href: safe.href, external: safe.external, children: [{ type: 'text', value: inner }] })
            i = close + 1
            continue
          }
        }
      }
    }

    // Strikethrough ~~text~~
    if (ch === '~' && source[i + 1] === '~') {
      const close = source.indexOf('~~', i + 2)
      if (close > i + 2) {
        nodes.push({ type: 'del', children: parseInline(source.slice(i + 2, close), { ...opts, depth: opts.depth + 1 }) })
        i = close + 2
        continue
      }
    }

    // Bold **text** or __text__
    if ((ch === '*' && source[i + 1] === '*') || (ch === '_' && source[i + 1] === '_' && (i === 0 || !/\w/.test(source[i - 1]!)))) {
      const marker = ch + ch
      const close = source.indexOf(marker, i + 2)
      if (close > i + 2 && source[i + 2] !== ' ') {
        nodes.push({ type: 'strong', children: parseInline(source.slice(i + 2, close), { ...opts, depth: opts.depth + 1 }) })
        i = close + 2
        continue
      }
    }

    // Italic *text* or _text_
    if ((ch === '*' && source[i + 1] !== '*') || (ch === '_' && source[i + 1] !== '_' && (i === 0 || !/\w/.test(source[i - 1]!)))) {
      if (source[i + 1] !== ' ' && source[i + 1] !== undefined) {
        let close = -1
        for (let j = i + 1; j < source.length; j++) {
          if (source[j] === '\\') { j++; continue }
          if (source[j] === ch && source[j - 1] !== ' ' && source[j + 1] !== ch) {
            if (ch === '_' && source[j + 1] !== undefined && /\w/.test(source[j + 1]!)) continue
            close = j
            break
          }
        }
        if (close > i + 1) {
          nodes.push({ type: 'em', children: parseInline(source.slice(i + 1, close), { ...opts, depth: opts.depth + 1 }) })
          i = close + 1
          continue
        }
      }
    }

    pushText(nodes, ch)
    i++
  }

  return nodes
}

function splitTableRow(line: string): string[] {
  let trimmed = line.trim()
  if (trimmed.startsWith('|')) trimmed = trimmed.slice(1)
  if (trimmed.endsWith('|') && !trimmed.endsWith('\\|')) trimmed = trimmed.slice(0, -1)
  const cells: string[] = []
  let current = ''
  for (let i = 0; i < trimmed.length; i++) {
    const ch = trimmed[i]!
    if (ch === '\\' && trimmed[i + 1] === '|') {
      current += '|'
      i++
      continue
    }
    if (ch === '|') {
      cells.push(current.trim())
      current = ''
      continue
    }
    current += ch
  }
  cells.push(current.trim())
  return cells
}

function parseTableSeparator(line: string): MarkdownAlign[] | undefined {
  if (!line.includes('|') && !/^\s*:?-{3,}:?\s*$/.test(line)) return undefined
  const cells = splitTableRow(line)
  if (cells.length === 0) return undefined
  const aligns: MarkdownAlign[] = []
  for (const cell of cells) {
    if (!/^:?-{3,}:?$/.test(cell)) return undefined
    const left = cell.startsWith(':')
    const right = cell.endsWith(':')
    aligns.push(left && right ? 'center' : right ? 'right' : left ? 'left' : null)
  }
  return aligns
}

function isHorizontalRule(line: string): boolean {
  return /^\s{0,3}(?:(?:\*\s*){3,}|(?:-\s*){3,}|(?:_\s*){3,})$/.test(line)
}

function isBlockStart(lines: string[], index: number): boolean {
  const line = lines[index] ?? ''
  if (!line.trim()) return true
  if (/^\s{0,3}(#{1,6})(?:\s+|$)/.test(line)) return true
  if (/^\s{0,3}(`{3,}|~{3,})/.test(line)) return true
  if (/^\s{0,3}>/.test(line)) return true
  if (isHorizontalRule(line)) return true
  if (/^\s{0,3}(?:[-*+]\s+|\d{1,9}[.)]\s+)/.test(line)) return true
  if (index + 1 < lines.length && line.includes('|') && parseTableSeparator(lines[index + 1]!) !== undefined) return true
  return false
}

function parseBlocks(
  lines: string[],
  depth: number,
  maxDepth: number,
  inlineOpts: Omit<InlineOptions, 'inLink' | 'depth'>,
  seenSlugs: Map<string, number>,
): MarkdownBlock[] {
  const blocks: MarkdownBlock[] = []
  let i = 0

  while (i < lines.length) {
    const line = lines[i]!
    if (!line.trim()) { i++; continue }

    // Fenced code block
    const fenceMatch = /^\s{0,3}(`{3,}|~{3,})(.*)$/.exec(line)
    if (fenceMatch) {
      const fenceChar = fenceMatch[1]![0]!
      const fenceLen = fenceMatch[1]!.length
      const language = fenceMatch[2]!.trim().split(/\s+/)[0] ?? ''
      const codeLines: string[] = []
      i++
      while (i < lines.length) {
        const current = lines[i]!
        const closeMatch = /^\s{0,3}(`{3,}|~{3,})\s*$/.exec(current)
        if (closeMatch && closeMatch[1]![0] === fenceChar && closeMatch[1]!.length >= fenceLen) {
          i++
          break
        }
        codeLines.push(current)
        i++
      }
      blocks.push({ type: 'code', language, code: codeLines.join('\n') })
      continue
    }

    // Heading
    const headingMatch = /^\s{0,3}(#{1,6})(?:\s+(.*?))?\s*#*\s*$/.exec(line)
    if (headingMatch) {
      const level = headingMatch[1]!.length as 1 | 2 | 3 | 4 | 5 | 6
      const children = parseInline(headingMatch[2] ?? '', { ...inlineOpts, inLink: false, depth: 0 })
      blocks.push({ type: 'heading', level, id: slugifyHeading(inlinePlainText(children), seenSlugs), children })
      i++
      continue
    }

    // Horizontal rule
    if (isHorizontalRule(line)) {
      blocks.push({ type: 'hr' })
      i++
      continue
    }

    // Blockquote
    if (/^\s{0,3}>/.test(line) && depth < maxDepth) {
      const quoteLines: string[] = []
      while (i < lines.length && /^\s{0,3}>/.test(lines[i]!)) {
        quoteLines.push(lines[i]!.replace(/^\s{0,3}> ?/, ''))
        i++
      }
      blocks.push({ type: 'blockquote', children: parseBlocks(quoteLines, depth + 1, maxDepth, inlineOpts, seenSlugs) })
      continue
    }

    // GFM Table
    if (i + 1 < lines.length && line.includes('|')) {
      const align = parseTableSeparator(lines[i + 1]!)
      if (align) {
        const headerRaw = splitTableRow(line)
        if (headerRaw.length === align.length) {
          const header = headerRaw.map(cell => parseInline(cell, { ...inlineOpts, inLink: false, depth: 0 }))
          const rows: MarkdownInline[][][] = []
          i += 2
          while (i < lines.length && lines[i]!.trim() && lines[i]!.includes('|')) {
            const rawCells = splitTableRow(lines[i]!)
            const row = align.map((_, col) => parseInline(rawCells[col] ?? '', { ...inlineOpts, inLink: false, depth: 0 }))
            rows.push(row)
            i++
          }
          blocks.push({ type: 'table', align, header, rows })
          continue
        }
      }
    }

    // List (unordered or ordered)
    const ulMatch = /^(\s{0,3})([-*+])\s+(.*)$/.exec(line)
    const olMatch = !ulMatch ? /^(\s{0,3})(\d{1,9})[.)]\s+(.*)$/.exec(line) : null
    if ((ulMatch || olMatch) && depth < maxDepth) {
      const ordered = Boolean(olMatch)
      const start = olMatch ? Number(olMatch[2]) : 1
      const items: MarkdownListItem[] = []

      while (i < lines.length) {
        const itemLine = lines[i]!
        const m = ordered
          ? /^(\s{0,3})(\d{1,9})[.)]\s+(.*)$/.exec(itemLine)
          : /^(\s{0,3})([-*+])\s+(.*)$/.exec(itemLine)
        if (!m) break
        const indent = m[1]!.length + (ordered ? m[2]!.length + 2 : 2)
        const itemLines: string[] = [m[3]!]
        i++
        while (i < lines.length) {
          const next = lines[i]!
          if (!next.trim()) {
            // Look ahead: stay in list only if next non-empty line is indented continuation.
            if (i + 1 < lines.length && /^\s{2,}/.test(lines[i + 1]!)) {
              itemLines.push('')
              i++
              continue
            }
            break
          }
          if (/^\s{0,3}(?:[-*+]\s+|\d{1,9}[.)]\s+)/.test(next) && next.search(/\S/) < indent) break
          if (next.search(/\S/) >= Math.min(indent, 2)) {
            itemLines.push(next.slice(Math.min(indent, next.search(/\S/))))
            i++
            continue
          }
          break
        }

        let checked: boolean | undefined
        const taskMatch = /^\[([ xX])\]\s+(.*)$/.exec(itemLines[0]!)
        if (taskMatch) {
          checked = taskMatch[1]!.toLowerCase() === 'x'
          itemLines[0] = taskMatch[2]!
        }

        const itemBlocks = parseBlocks(itemLines, depth + 1, maxDepth, inlineOpts, seenSlugs)
        items.push({ ...(checked !== undefined ? { checked } : {}), blocks: itemBlocks })
      }
      blocks.push({ type: 'list', ordered, start, items })
      continue
    }

    // Paragraph
    const paragraphLines: string[] = [line]
    i++
    while (i < lines.length && !isBlockStart(lines, i)) {
      paragraphLines.push(lines[i]!)
      i++
    }
    const text = paragraphLines.join('\n').trim()
    if (text) {
      blocks.push({ type: 'paragraph', children: parseInline(text, { ...inlineOpts, inLink: false, depth: 0 }) })
    }
  }

  return blocks
}

/**
 * Parses untrusted Markdown text into a safe structured AST.
 * Raw HTML is never parsed as markup; unsafe link/image URLs are stripped to plain text.
 */
export function parseMarkdown(source: string, options: MarkdownParseOptions = {}): MarkdownDocument {
  const maxLength = options.maxLength ?? DEFAULT_MAX_LENGTH
  const maxDepth = options.maxDepth ?? DEFAULT_MAX_DEPTH
  const inlineOpts = {
    allowMailto: options.allowMailto ?? true,
    allowTel: options.allowTel ?? true,
    allowImages: options.allowImages ?? true,
  }

  if (source.length > maxLength) {
    return { blocks: [], truncated: true, maxLength }
  }

  const normalized = source.replace(/\r\n?/g, '\n')
  const lines = normalized.split('\n')
  const seenSlugs = new Map<string, number>()
  const blocks = parseBlocks(lines, 0, maxDepth, inlineOpts, seenSlugs)
  return { blocks, truncated: false, maxLength }
}
