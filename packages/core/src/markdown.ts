export interface MarkdownParseOptions {
  /** Maximum characters to parse. A longer text gives no blocks and `truncated: true`. Defaults to 500,000. */
  maxLength?: number
  /** Allow `mailto:` links. Defaults to true. */
  allowMailto?: boolean
  /** Allow `tel:` links. Defaults to true. */
  allowTel?: boolean
  /** Allow image elements (still restricted to safe http/https/relative URLs). Defaults to true. */
  allowImages?: boolean
  /** Maximum nesting depth for blockquotes and list items. Deeper markers stay text. Defaults to 16. */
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
  | { type: 'list'; ordered: boolean; start: number; tight: boolean; items: MarkdownListItem[] }
  | { type: 'hr' }
  /** A row can have fewer cells than the header, never more. */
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

/** The named references people type. Any other name stays as written; numbers always work. */
const NAMED_ENTITIES = /*#__PURE__*/ new Map(Object.entries({
  amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: '\u00a0', shy: '\u00ad', ensp: '\u2002', emsp: '\u2003', thinsp: '\u2009',
  copy: '©', reg: '®', trade: '™', hellip: '…', mdash: '—', ndash: '–', bull: '•', middot: '·', sect: '§', para: '¶',
  laquo: '«', raquo: '»', lsquo: '‘', rsquo: '’', ldquo: '“', rdquo: '”', sbquo: '‚', bdquo: '„', lsaquo: '‹', rsaquo: '›',
  deg: '°', plusmn: '±', times: '×', divide: '÷', minus: '−', frac12: '½', frac14: '¼', frac34: '¾', sup1: '¹', sup2: '²', sup3: '³',
  ne: '≠', le: '≤', ge: '≥', asymp: '≈', equiv: '≡', infin: '∞', sum: '∑', radic: '√', micro: 'µ', permil: '‰', prime: '′',
  euro: '€', pound: '£', yen: '¥', cent: '¢', curren: '¤', larr: '←', uarr: '↑', rarr: '→', darr: '↓', harr: '↔', check: '✓',
  auml: 'ä', ouml: 'ö', uuml: 'ü', Auml: 'Ä', Ouml: 'Ö', Uuml: 'Ü', szlig: 'ß', eacute: 'é', egrave: 'è', agrave: 'à', ccedil: 'ç',
  colon: ':', Tab: '\t', NewLine: '\n', lpar: '(', rpar: ')', lsqb: '[', rsqb: ']', ast: '*', lowbar: '_', grave: '`', num: '#', vert: '|',
}))

function codePointText(code: number): string {
  return code === 0 || code > 0x10ffff || (code >= 0xd800 && code <= 0xdfff) ? '\ufffd' : String.fromCodePoint(code)
}

/** Browsers decode references without a semicolon and in any case, so the scheme check does too. */
function decodeHtmlEntitiesForSchemeCheck(value: string): string {
  return value.replace(/&(?:#x([0-9a-f]+)|#(\d+)|([a-z]+));?/gi, (match, hex?: string, dec?: string, named?: string) => {
    if (hex) return codePointText(Number.parseInt(hex, 16))
    if (dec) return codePointText(Number.parseInt(dec, 10))
    const name = named!.toLowerCase()
    return name === 'tab' ? '\t' : name === 'newline' ? '\n' : NAMED_ENTITIES.get(name) ?? match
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

/** Without a regular expression: `/ +$/` takes quadratic time on a long run of spaces inside the text. */
function trimBlanksEnd(text: string): string {
  let end = text.length
  while (end > 0 && isBlankChar(text[end - 1])) end--
  return text.slice(0, end)
}

function isBlankChar(ch: string | undefined): boolean {
  return ch === ' ' || ch === '\t'
}

const ESCAPABLE = /[!-/:-@[-`{-~]/
const ESCAPE_OR_ENTITY = /\\[!-/:-@[-`{-~]|&(?:#x[a-f0-9]{1,6}|#[0-9]{1,7}|[a-z][a-z0-9]{1,31});/gi

function decodeEntity(entity: string): string | undefined {
  if (entity[1] !== '#') return NAMED_ENTITIES.get(entity.slice(1, -1))
  const hex = entity[2] === 'x' || entity[2] === 'X'
  return codePointText(Number.parseInt(entity.slice(hex ? 3 : 2, -1), hex ? 16 : 10))
}

/** Backslash escapes and character references, as they work in link addresses, titles, and code languages. */
function unescapeText(text: string): string {
  if (!text.includes('\\') && !text.includes('&')) return text
  return text.replace(ESCAPE_OR_ENTITY, match => match[0] === '\\' ? match[1]! : decodeEntity(match) ?? match)
}

function slugifyHeading(text: string, used: Map<string, number>): string {
  const base = text
    .toLowerCase()
    .trim()
    .replace(/[^\p{L}\p{N}\s-]/gu, '')
    .replace(/[\s-]+/g, '-')
    .replace(/^-|-$/g, '') || 'section'
  let count = used.get(base) ?? 0
  let slug = base
  while (count > 0 && used.has(slug = `${base}-${count + 1}`)) count++
  used.set(base, count + 1)
  if (slug !== base) used.set(slug, 1)
  return slug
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
      default:
        out += inlinePlainText(node.children)
    }
  }
  return out
}

// ── Links ────────────────────────────────────────────────────

interface LinkTarget { destination: string; title?: string }

interface References {
  targets: Map<string, LinkTarget>
  /** One long definition used thousands of times would grow the document far beyond the source. */
  budget: number
}

const LINK_LABEL = /\[(?:[^\\[\]]|\\[\s\S]){0,999}\]/y
const LINK_TITLE = /"(?:[^"\\]|\\[\s\S])*"|'(?:[^'\\]|\\[\s\S])*'|\((?:[^()\\]|\\[\s\S])*\)/y
const ANGLE_DESTINATION = /<(?:[^<>\n\\]|\\.)*>/y
const MAX_PARENS = 32

function matchAt(pattern: RegExp, text: string, position: number): string | undefined {
  pattern.lastIndex = position
  return pattern.exec(text)?.[0]
}

/** Spaces and at most one line ending. */
function skipSpaceAndNewline(text: string, position: number): number {
  let newline = false
  for (;;) {
    const ch = text[position]
    if (ch === '\n' && !newline) newline = true
    else if (!isBlankChar(ch)) return position
    position++
  }
}

function readDestination(text: string, position: number): { value: string; end: number } | undefined {
  if (text[position] === '<') {
    const match = matchAt(ANGLE_DESTINATION, text, position)
    return match === undefined ? undefined : { value: unescapeText(match.slice(1, -1)), end: position + match.length }
  }
  let depth = 0
  let end = position
  for (; end < text.length; end++) {
    const ch = text[end]!
    if (ch <= ' ' || ch === '\u007f') break
    if (ch === '\\' && ESCAPABLE.test(text[end + 1] ?? '')) end++
    else if (ch === '(') {
      if (++depth > MAX_PARENS) return undefined
    } else if (ch === ')' && --depth < 0) break
  }
  return depth > 0 ? undefined : { value: unescapeText(text.slice(position, end)), end }
}

function readTitle(text: string, position: number): { value: string; end: number } | undefined {
  const match = matchAt(LINK_TITLE, text, position)
  return match === undefined ? undefined : { value: unescapeText(match.slice(1, -1)), end: position + match.length }
}

/** Reads `(destination "title")` that follows a link text. */
function readInlineTarget(text: string, position: number): (LinkTarget & { end: number }) | undefined {
  if (text[position] !== '(') return undefined
  const destination = readDestination(text, skipSpaceAndNewline(text, position + 1))
  if (!destination) return undefined
  let end = skipSpaceAndNewline(text, destination.end)
  const title = end > destination.end ? readTitle(text, end) : undefined
  if (title) end = skipSpaceAndNewline(text, title.end)
  if (text[end] !== ')') return undefined
  return { destination: destination.value, ...(title ? { title: title.value } : {}), end: end + 1 }
}

function normalizeLabel(label: string): string {
  // Lower then upper case folds letters such as ß and ẞ together.
  return label.slice(1, -1).trim().replace(/[ \t\n]+/g, ' ').toLowerCase().toUpperCase()
}

/** Reads one `[label]: destination "title"`. Returns the position after it, or undefined. */
function readDefinition(text: string, position: number, targets: Map<string, LinkTarget>): number | undefined {
  const lineEnd = (from: number): number | undefined => {
    while (isBlankChar(text[from])) from++
    return from >= text.length ? from : text[from] === '\n' ? from + 1 : undefined
  }
  const label = matchAt(LINK_LABEL, text, position)
  if (label === undefined || text[position + label.length] !== ':') return undefined
  const key = normalizeLabel(label)
  const start = skipSpaceAndNewline(text, position + label.length + 1)
  const destination = readDestination(text, start)
  if (!key || !destination || destination.end === start) return undefined
  const titleStart = skipSpaceAndNewline(text, destination.end)
  let title = titleStart > destination.end ? readTitle(text, titleStart) : undefined
  let end = title && lineEnd(title.end)
  // Text after the title means that it is not a title. The definition can still end on the line before.
  if (end === undefined) {
    title = undefined
    end = lineEnd(destination.end)
  }
  if (end === undefined) return undefined
  if (!targets.has(key)) targets.set(key, { destination: destination.value, ...(title ? { title: title.value } : {}) })
  return end
}

// ── Inline text ──────────────────────────────────────────────

/** A doubly linked list, because emphasis wraps ranges that are already in the output. */
interface InlineNode {
  /** `group` keeps the parts of a pair that is nested too deeply to become an element. */
  type: 'text' | 'group' | 'code' | 'strong' | 'em' | 'del' | 'link' | 'image' | 'break'
  value: string
  link?: { href: string; external: boolean; title?: string }
  depth: number
  previous?: InlineNode
  next?: InlineNode
  first?: InlineNode
  last?: InlineNode
}

interface Delimiter {
  marker: string
  node: InlineNode
  /** Place in the text. It still works as a limit after the delimiter was removed. */
  order: number
  count: number
  /** Length of the run before parts of it were used. */
  length: number
  canOpen: boolean
  canClose: boolean
  previous?: Delimiter
  next?: Delimiter
}

interface Bracket {
  node: InlineNode
  previous?: Bracket
  before: Delimiter | undefined
  /** Position of the opening bracket in the text. */
  position: number
  order: number
  image: boolean
  /** Another bracket follows, so the text cannot be a reference label itself. */
  bracketAfter: boolean
}

interface InlineOptions {
  allowMailto: boolean
  allowTel: boolean
  allowImages: boolean
}

const MAX_INLINE_DEPTH = 32
const PLAIN_TEXT = /[^\n`[\]\\!<&*_~]+/y
const ENTITY = /&(?:#x[a-f0-9]{1,6}|#[0-9]{1,7}|[a-z][a-z0-9]{1,31});/iy
const URI_AUTOLINK = /<[a-z][a-z0-9.+-]{1,31}:[^<>\u0000-\u0020]*>/iy
const EMAIL_AUTOLINK = /<[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)*>/iy
const UNICODE_SPACE = /^\s$/
const UNICODE_PUNCTUATION = /^[\p{P}\p{S}]$/u

function appendNode(parent: InlineNode, node: InlineNode): InlineNode {
  node.previous = parent.last
  node.next = undefined
  if (parent.last) parent.last.next = node
  else parent.first = node
  parent.last = node
  return node
}

function unlinkNode(parent: InlineNode, node: InlineNode): void {
  if (node.previous) node.previous.next = node.next
  else parent.first = node.next
  if (node.next) node.next.previous = node.previous
  else parent.last = node.previous
}

/** Moves everything between two siblings into `target`, which takes their place. `until` undefined means to the end. */
function wrapBetween(parent: InlineNode, from: InlineNode, until: InlineNode | undefined, target: InlineNode): void {
  let child = from.next
  while (child && child !== until) {
    const next = child.next
    if (child.type === 'group' && child.first) {
      // Joined without a walk over its parts, so that deep nesting stays linear.
      if (target.last) { target.last.next = child.first; child.first.previous = target.last } else target.first = child.first
      target.last = child.last
    } else {
      appendNode(target, child)
    }
    target.depth = Math.max(target.depth, child.depth + 1)
    child = next
  }
  if (target.last) target.last.next = undefined
  target.previous = from
  target.next = until
  from.next = target
  if (until) until.previous = target
  else parent.last = target
}

class InlineParser {
  private position = 0
  private readonly root: InlineNode = { type: 'group', value: '', depth: 0 }
  private delimiters: Delimiter | undefined
  private brackets: Bracket | undefined
  private bracketCount = 0
  private delimiterCount = 0
  /** Links cannot contain links: brackets opened before the last link are plain text. */
  private inactiveBefore = 0
  /** Positions of the backtick runs that are still ahead, by length. */
  private backticks: Map<number, number[]> | undefined
  private readonly text: string
  private readonly references: References
  private readonly options: InlineOptions

  constructor(text: string, references: References, options: InlineOptions) {
    this.text = text
    this.references = references
    this.options = options
  }

  parse(): MarkdownInline[] {
    const { text } = this
    while (this.position < text.length) this.next()
    this.pairDelimiters(undefined)
    return this.output(this.root)
  }

  private add(type: InlineNode['type'], value = ''): InlineNode {
    return appendNode(this.root, { type, value, depth: 0 })
  }

  private next(): void {
    const { text, position } = this
    const plain = matchAt(PLAIN_TEXT, text, position)
    if (plain !== undefined) {
      this.position += plain.length
      this.add('text', plain)
      return
    }
    const ch = text[position]!
    switch (ch) {
      case '\n': this.newline(); return
      case '\\': this.escape(); return
      case '`': this.code(); return
      case '*':
      case '_':
      case '~': this.delimiterRun(ch); return
      case '[': this.openBracket(false); return
      case '!':
        if (text[position + 1] === '[') { this.openBracket(true); return }
        break
      case ']': this.closeBracket(); return
      case '<':
        if (this.autolink()) return
        break
      case '&': {
        const entity = matchAt(ENTITY, text, position)
        const value = entity && decodeEntity(entity)
        if (entity && value !== undefined) {
          this.position += entity.length
          this.add('text', value)
          return
        }
      }
    }
    this.position++
    this.add('text', ch)
  }

  private newline(): void {
    const { last } = this.root
    this.position++
    const hard = last?.type === 'text' && last.value.endsWith('  ')
    if (last?.type === 'text') last.value = trimBlanksEnd(last.value)
    if (hard) this.add('break')
    else this.add('text', '\n')
  }

  private escape(): void {
    const next = this.text[this.position + 1]
    if (next === '\n') {
      this.position += 2
      this.add('break')
    } else if (next !== undefined && ESCAPABLE.test(next)) {
      this.position += 2
      this.add('text', next)
    } else {
      this.position++
      this.add('text', '\\')
    }
  }

  private code(): void {
    const { text, position } = this
    if (!this.backticks) {
      this.backticks = new Map()
      for (const run of text.matchAll(/`+/g)) {
        const positions = this.backticks.get(run[0].length)
        if (positions) positions.push(run.index)
        else this.backticks.set(run[0].length, [run.index])
      }
      // Taken from the end as the parser moves forward.
      for (const positions of this.backticks.values()) positions.reverse()
    }
    let length = 1
    while (text[position + length] === '`') length++
    const ahead = this.backticks.get(length) ?? []
    while (ahead.length && ahead.at(-1)! <= position) ahead.pop()
    const close = ahead.at(-1)
    if (close === undefined) {
      this.position += length
      this.add('text', '`'.repeat(length))
      return
    }
    let value = text.slice(position + length, close).replaceAll('\n', ' ')
    if (value.length > 2 && value.startsWith(' ') && value.endsWith(' ') && /[^ ]/.test(value)) value = value.slice(1, -1)
    this.position = close + length
    this.add('code', value)
  }

  private autolink(): boolean {
    const { text, position } = this
    const uri = matchAt(URI_AUTOLINK, text, position)
    const match = uri ?? matchAt(EMAIL_AUTOLINK, text, position)
    if (match === undefined) return false
    const label = match.slice(1, -1)
    this.position += match.length
    const safe = sanitizeMarkdownUrl(uri === undefined ? `mailto:${label}` : label, { ...this.options, kind: 'link' })
    if (!safe) {
      this.add('text', match)
      return true
    }
    const node = this.add('link')
    node.link = safe
    node.depth = 1
    appendNode(node, { type: 'text', value: label, depth: 0 })
    return true
  }

  private delimiterRun(marker: string): void {
    const { text, position } = this
    let end = position
    while (text[end] === marker) end++
    const length = end - position
    const node = this.add('text', text.slice(position, end))
    this.position = end
    // Strikethrough takes exactly two tildes on each side.
    if (marker === '~' && length !== 2) return

    const before = position === 0 ? '\n' : charBefore(text, position)
    const after = end >= text.length ? '\n' : String.fromCodePoint(text.codePointAt(end)!)
    const spaceBefore = UNICODE_SPACE.test(before)
    const spaceAfter = UNICODE_SPACE.test(after)
    const punctuationBefore = UNICODE_PUNCTUATION.test(before)
    const punctuationAfter = UNICODE_PUNCTUATION.test(after)
    const left = !spaceAfter && (!punctuationAfter || spaceBefore || punctuationBefore)
    const right = !spaceBefore && (!punctuationBefore || spaceAfter || punctuationAfter)
    const canOpen = marker === '_' ? left && (!right || punctuationBefore) : left
    const canClose = marker === '_' ? right && (!left || punctuationAfter) : right
    if (!canOpen && !canClose) return
    const delimiter: Delimiter = { marker, node, order: this.delimiterCount++, count: length, length, canOpen, canClose, previous: this.delimiters }
    if (this.delimiters) this.delimiters.next = delimiter
    this.delimiters = delimiter
  }

  private removeDelimiter(delimiter: Delimiter): void {
    if (delimiter.previous) delimiter.previous.next = delimiter.next
    if (delimiter.next) delimiter.next.previous = delimiter.previous
    else this.delimiters = delimiter.previous
  }

  /** The "process emphasis" step of CommonMark, for every delimiter after `bottom`. */
  private pairDelimiters(bottom: Delimiter | undefined): void {
    // Below these there is no opener for this kind of closer. Without them, many unmatched closers take quadratic time.
    const searched = new Map<string, number>()
    let closer = this.delimiters
    if (closer === bottom) return
    while (closer && closer.previous !== bottom) closer = closer.previous

    while (closer) {
      if (!closer.canClose) {
        closer = closer.next
        continue
      }
      const kind: string = `${closer.marker}${closer.canOpen}${closer.length % 3}`
      const limit = Math.max(searched.get(kind) ?? -1, bottom?.order ?? -1)
      let opener: Delimiter | undefined = closer.previous
      while (opener && opener.order > limit && !pairs(opener, closer)) opener = opener.previous
      const current: Delimiter = closer
      if (!opener || opener.order <= limit) {
        searched.set(kind, closer.previous?.order ?? -1)
        closer = closer.next
        if (!current.canOpen) this.removeDelimiter(current)
        continue
      }

      const used = opener.count >= 2 && closer.count >= 2 ? 2 : 1
      const target: InlineNode = { type: closer.marker === '~' ? 'del' : used === 2 ? 'strong' : 'em', value: '', depth: 1 }
      // Everything between the pair is plain text now.
      opener.next = closer
      closer.previous = opener
      wrapBetween(this.root, opener.node, closer.node, target)
      if (target.depth > MAX_INLINE_DEPTH) {
        const marker = closer.marker.repeat(used)
        const first: InlineNode = { type: 'text', value: marker, depth: 0, next: target.first }
        if (target.first) target.first.previous = first
        target.first = first
        target.last ??= first
        appendNode(target, { type: 'text', value: marker, depth: 0 })
        target.type = 'group'
        target.depth = MAX_INLINE_DEPTH
      }

      for (const side of [opener, closer]) {
        side.count -= used
        side.node.value = side.node.value.slice(used)
      }
      if (opener.count === 0) {
        unlinkNode(this.root, opener.node)
        this.removeDelimiter(opener)
      }
      if (closer.count === 0) {
        unlinkNode(this.root, closer.node)
        closer = closer.next
        this.removeDelimiter(current)
      }
    }
    while (this.delimiters && this.delimiters !== bottom) this.removeDelimiter(this.delimiters)
  }

  private openBracket(image: boolean): void {
    const node = this.add('text', image ? '![' : '[')
    if (this.brackets) this.brackets.bracketAfter = true
    this.brackets = {
      node, previous: this.brackets, before: this.delimiters, position: this.position + (image ? 1 : 0),
      order: this.bracketCount++, image, bracketAfter: false,
    }
    this.position += image ? 2 : 1
  }

  private closeBracket(): void {
    const { text, references } = this
    const start = this.position++
    const opener = this.brackets
    const usable = opener && (opener.image || opener.order >= this.inactiveBefore)
    let target: LinkTarget | undefined
    if (usable) {
      const inline = readInlineTarget(text, this.position)
      if (inline) {
        target = inline
        this.position = inline.end
      } else if (references.targets.size > 0) {
        const label = matchAt(LINK_LABEL, text, this.position)
        const own = label === undefined || label.length <= 2
        const key = own
          ? opener.bracketAfter || start - opener.position > 1000 ? undefined : text.slice(opener.position, start + 1)
          : label
        target = key && references.targets.get(normalizeLabel(key)) || undefined
        const size = target ? target.destination.length + (target.title?.length ?? 0) : 0
        if (size > references.budget) target = undefined
        else if (target) {
          references.budget -= size
          if (label !== undefined) this.position += label.length
        }
      }
    }
    if (opener) this.brackets = opener.previous
    if (!opener || !target) {
      this.add('text', ']')
      return
    }

    this.pairDelimiters(opener.before)
    const { options, root } = this
    const safe = opener.image
      ? options.allowImages ? sanitizeMarkdownUrl(target.destination, { kind: 'image' }) : undefined
      : sanitizeMarkdownUrl(target.destination, { ...options, kind: 'link' })
    const node: InlineNode = { type: 'group', value: '', depth: 0 }
    wrapBetween(root, opener.node, undefined, node)
    unlinkNode(root, opener.node)
    if (opener.image) {
      const alt = inlinePlainText(this.output(node))
      node.first = node.last = undefined
      node.depth = 0
      node.type = safe ? 'image' : 'text'
      node.value = alt
    } else {
      this.inactiveBefore = opener.order
      // An unsafe address leaves only its text.
      if (safe) node.type = 'link'
    }
    if (safe) node.link = { ...safe, ...(target.title === undefined ? {} : { title: target.title }) }
  }

  private output(parent: InlineNode, result: MarkdownInline[] = []): MarkdownInline[] {
    for (let node = parent.first; node; node = node.next) {
      switch (node.type) {
        case 'group':
          this.output(node, result)
          break
        case 'text': {
          const last = result.at(-1)
          if (last?.type === 'text') last.value += node.value
          else if (node.value) result.push({ type: 'text', value: node.value })
          break
        }
        case 'code':
          result.push({ type: 'code', value: node.value })
          break
        case 'break':
          result.push({ type: 'break' })
          break
        case 'image': {
          const { href, title } = node.link!
          result.push({ type: 'image', src: href, alt: node.value, ...(title === undefined ? {} : { title }) })
          break
        }
        case 'link':
          result.push({ type: 'link', ...node.link!, children: this.output(node) })
          break
        default:
          result.push({ type: node.type, children: this.output(node) })
      }
    }
    return result
  }
}

function charBefore(text: string, position: number): string {
  const low = text.charCodeAt(position - 1)
  const pair = low >= 0xdc00 && low <= 0xdfff && position > 1
  return pair ? text.slice(position - 2, position) : text[position - 1]!
}

function pairs(opener: Delimiter, closer: Delimiter): boolean {
  if (opener.marker !== closer.marker || !opener.canOpen) return false
  // "Multiple of three" rule: `*foo**bar*` is one emphasis, not two.
  return !((opener.canClose || closer.canOpen) && closer.length % 3 !== 0 && (opener.length + closer.length) % 3 === 0)
}

// ── Blocks ───────────────────────────────────────────────────

interface ListData {
  ordered: boolean
  marker: string
  start: number
  /** Columns before the marker, and from there to the content. */
  offset: number
  padding: number
}

interface Block {
  type: 'document' | 'quote' | 'list' | 'item' | 'paragraph' | 'heading' | 'hr' | 'code' | 'table'
  parent: Block | undefined
  children: Block[]
  firstLine: number
  lastLine: number
  open: boolean
  /** Number of quotes and items around it. */
  depth: number
  lines: string[]
  level: number
  list?: ListData
  tight: boolean
  fence?: { marker: string; length: number; indent: number; info: string }
  align: MarkdownAlign[]
}

const THEMATIC_BREAK = /^(?:(?:\*[ \t]*){3,}|(?:_[ \t]*){3,}|(?:-[ \t]*){3,})$/
const FENCE_OPEN = /^(?:`{3,}|~{3,})/
const FENCE_CLOSE = /^(`{3,}|~{3,})[ \t]*$/
const LIST_MARKER = /^(?:([*+-])|(\d{1,9})([.)]))(?=[ \t]|$)/
const TABLE_DELIMITER = /^[ \t]*:?-+:?[ \t]*$/

function splitTableRow(line: string): string[] {
  let start = 0
  let end = line.length
  while (isBlankChar(line[start])) start++
  while (end > start && isBlankChar(line[end - 1])) end--
  if (line[start] === '|') start++
  const cells: string[] = []
  let cell = ''
  let from = start
  for (let i = start; i < end; i++) {
    if (line[i] === '\\') {
      // An escaped pipe is a pipe even inside code. Other escapes are left for the inline parser.
      if (line[i + 1] === '|') { cell += line.slice(from, i); from = i + 1 }
      i++
    } else if (line[i] === '|') {
      cells.push((cell + line.slice(from, i)).trim())
      cell = ''
      from = i + 1
    }
  }
  const last = (cell + line.slice(from, end)).trim()
  if (last || line[end - 1] !== '|' || cells.length === 0) cells.push(last)
  return cells
}

function readTableAlign(line: string): MarkdownAlign[] | undefined {
  if (!/^[ \t|:-]+$/.test(line) || !/[|:]/.test(line)) return undefined
  const cells = splitTableRow(line)
  if (!cells.every(cell => TABLE_DELIMITER.test(cell))) return undefined
  return cells.map(cell => {
    const left = cell.startsWith(':')
    const right = cell.endsWith(':')
    return left && right ? 'center' : right ? 'right' : left ? 'left' : null
  })
}

/** `# Title ##` without the closing marks. */
function headingText(line: string): string {
  const text = trimBlanksEnd(line)
  let end = text.length
  while (text[end - 1] === '#') end--
  return end === 0 ? '' : end < text.length && isBlankChar(text[end - 1]) ? trimBlanksEnd(text.slice(0, end)) : text
}

/** Follows the block structure algorithm of CommonMark: containers that stay open from line to line. */
class BlockParser {
  readonly targets = new Map<string, LinkTarget>()
  private readonly document = this.create('document', undefined, 1)
  private tip = this.document
  private line = ''
  private lineNumber = 0
  private offset = 0
  private column = 0
  private nextNonspace = 0
  private nextNonspaceColumn = 0
  private indent = 0
  private blank = false
  /** Only a part of a tab was used. */
  private partialTab = false
  private readonly maxDepth: number

  constructor(maxDepth: number) {
    this.maxDepth = maxDepth
  }

  parse(source: string): Block {
    for (const line of source.split('\n')) this.addLine(line)
    while (this.tip.parent) this.close(this.tip, this.lineNumber)
    return this.document
  }

  private create(type: Block['type'], parent: Block | undefined, line: number): Block {
    const depth = (parent?.depth ?? 0) + (type === 'quote' || type === 'item' ? 1 : 0)
    return { type, parent, children: [], firstLine: line, lastLine: line, open: true, depth, lines: [], level: 0, tight: true, align: [] }
  }

  private findNextNonspace(): void {
    let position = this.offset
    let { column } = this
    for (;;) {
      const ch = this.line[position]
      if (ch === ' ') column++
      else if (ch === '\t') column += 4 - column % 4
      else break
      position++
    }
    this.blank = position >= this.line.length
    this.nextNonspace = position
    this.nextNonspaceColumn = column
    this.indent = column - this.column
  }

  private advance(count: number, columns = false): void {
    while (count > 0 && this.offset < this.line.length) {
      if (this.line[this.offset] === '\t') {
        const toStop = 4 - this.column % 4
        if (columns) {
          this.partialTab = toStop > count
          const moved = Math.min(count, toStop)
          this.column += moved
          if (!this.partialTab) this.offset++
          count -= moved
        } else {
          this.partialTab = false
          this.column += toStop
          this.offset++
          count--
        }
      } else {
        this.partialTab = false
        this.offset++
        this.column++
        count--
      }
    }
  }

  private advanceToText(): void {
    this.offset = this.nextNonspace
    this.column = this.nextNonspaceColumn
    this.partialTab = false
  }

  private rest(): string {
    if (!this.partialTab) return this.line.slice(this.offset)
    return ' '.repeat(4 - this.column % 4) + this.line.slice(this.offset + 1)
  }

  /** Whether an open block goes on in this line. `done` means that the line was its closing fence. */
  private continues(block: Block): boolean | 'done' {
    switch (block.type) {
      case 'quote':
        if (this.indent > 3 || this.line[this.nextNonspace] !== '>') return false
        this.advanceToText()
        this.advance(1)
        if (isBlankChar(this.line[this.offset])) this.advance(1, true)
        return true
      case 'item': {
        const { offset, padding } = block.list!
        if (this.blank) {
          if (block.children.length === 0) return false
          this.advanceToText()
          return true
        }
        if (this.indent < offset + padding) return false
        this.advance(offset + padding, true)
        return true
      }
      case 'code':
        if (block.fence) {
          const close = this.indent <= 3 ? FENCE_CLOSE.exec(this.line.slice(this.nextNonspace)) : null
          if (close && close[1]![0] === block.fence.marker && close[1]!.length >= block.fence.length) {
            this.close(block, this.lineNumber)
            return 'done'
          }
          for (let left = block.fence.indent; left > 0 && isBlankChar(this.line[this.offset]); left--) this.advance(1, true)
          return true
        }
        if (this.indent >= 4) this.advance(4, true)
        else if (this.blank) this.advanceToText()
        else return false
        return true
      case 'paragraph':
      case 'table':
        return !this.blank
      case 'heading':
      case 'hr':
        return false
      default:
        return true
    }
  }

  private addLine(line: string): void {
    this.line = line
    this.lineNumber++
    this.offset = this.column = 0
    this.partialTab = false

    let container = this.document
    for (let child = container.children.at(-1); child?.open; child = container.children.at(-1)) {
      this.findNextNonspace()
      const result = this.continues(child)
      if (result === 'done') return
      if (!result) break
      container = child
    }
    this.findNextNonspace()
    const matched = container
    let unclosed = this.tip !== matched
    const closeUnmatched = () => {
      // Once only: a block that this line opens is a new tip.
      while (unclosed && this.tip !== matched) this.close(this.tip, this.lineNumber - 1)
      unclosed = false
    }

    while (container.type !== 'code') {
      this.findNextNonspace()
      const opened = this.openBlock(container, closeUnmatched)
      if (!opened) {
        this.advanceToText()
        break
      }
      container = opened
      if (['code', 'heading', 'hr', 'table'].includes(container.type)) return
    }

    // A line without its `>` or indent can still belong to the paragraph.
    if (unclosed && !this.blank && this.tip.type === 'paragraph') {
      this.tip.lines.push(this.rest())
      return
    }
    closeUnmatched()
    if (container.type === 'code') container.lines.push(this.rest())
    else if (container.type === 'paragraph' || container.type === 'table') container.lines.push(this.rest())
    else if (!this.blank) this.open('paragraph').lines.push(this.rest())
  }

  private open(type: Block['type']): Block {
    while (!canContain(this.tip, type)) this.close(this.tip, this.lineNumber - 1)
    const block = this.create(type, this.tip, this.lineNumber)
    this.tip.children.push(block)
    this.tip = block
    return block
  }

  /** Starts the block that this line opens inside `container`, if any. */
  private openBlock(container: Block, closeUnmatched: () => void): Block | undefined {
    if (this.blank) return undefined
    if (this.indent >= 4) {
      if (this.tip.type === 'paragraph' || container.type === 'table') return undefined
      this.advance(4, true)
      closeUnmatched()
      const code = this.open('code')
      code.lines.push(this.rest())
      return code
    }
    const text = this.line.slice(this.nextNonspace)
    const ch = text[0]!
    // Most lines are prose.
    if (!'>#`~=*_-+:|'.includes(ch) && !(ch >= '0' && ch <= '9')) return undefined

    if (ch === '>' && container.depth < this.maxDepth) {
      this.advanceToText()
      this.advance(1)
      if (isBlankChar(this.line[this.offset])) this.advance(1, true)
      closeUnmatched()
      return this.open('quote')
    }
    const hashes = ch === '#' ? /^#{1,6}(?=[ \t]|$)/.exec(text)?.[0].length : undefined
    if (hashes) {
      closeUnmatched()
      const heading = this.open('heading')
      heading.level = hashes
      heading.lines.push(headingText(text.slice(hashes).trimStart()))
      return heading
    }
    const fence = FENCE_OPEN.exec(text)?.[0]
    // The rest of a backtick fence cannot have a backtick: that is a code span.
    if (fence && (ch === '~' || !text.includes('`', fence.length))) {
      closeUnmatched()
      const code = this.open('code')
      code.fence = { marker: ch, length: fence.length, indent: this.indent, info: text.slice(fence.length).trim() }
      return code
    }
    if (container.type === 'paragraph') {
      const align = readTableAlign(text)
      const header = align && container.lines.at(-1)!
      if (align && header?.includes('|') && splitTableRow(header).length === align.length) {
        closeUnmatched()
        container.lines.pop()
        this.close(container, this.lineNumber - 2)
        const table = this.open('table')
        table.firstLine--
        table.align = align
        table.lines.push(header)
        return table
      }
      if (/^(?:=+|-+)[ \t]*$/.test(text)) {
        closeUnmatched()
        this.takeDefinitions(container)
        if (container.lines.length > 0) {
          container.type = 'heading'
          container.level = ch === '=' ? 1 : 2
          return container
        }
      }
    }
    if (THEMATIC_BREAK.test(text)) {
      closeUnmatched()
      return this.open('hr')
    }
    return container.depth < this.maxDepth ? this.openItem(container, text, closeUnmatched) : undefined
  }

  private openItem(container: Block, text: string, closeUnmatched: () => void): Block | undefined {
    const match = LIST_MARKER.exec(text)
    if (!match) return undefined
    const ordered = match[1] === undefined
    const start = ordered ? Number(match[2]) : 1
    const empty = text.slice(match[0].length).trimStart() === ''
    // Inside a paragraph, `1986. A great year` or an empty item is text.
    if (container.type === 'paragraph' && (empty || start !== 1)) return undefined
    const offset = this.indent
    this.advanceToText()
    this.advance(match[0].length, true)
    const { column, offset: position, partialTab } = this
    do this.advance(1, true)
    while (this.column - column < 5 && isBlankChar(this.line[this.offset]))
    const spaces = this.column - column
    let padding = match[0].length + spaces
    if (spaces >= 5 || spaces < 1 || empty) {
      padding = match[0].length + 1
      this.column = column
      this.offset = position
      this.partialTab = partialTab
      if (isBlankChar(this.line[this.offset])) this.advance(1, true)
    }
    closeUnmatched()
    const list: ListData = { ordered, marker: match[1] ?? match[3]!, start, offset, padding }
    if (this.tip.type === 'paragraph') this.close(this.tip, this.lineNumber - 1)
    const same = container.type === 'list' && container.list!.ordered === ordered && container.list!.marker === list.marker
    if (!same) this.open('list').list = list
    const item = this.open('item')
    item.list = list
    return item
  }

  private takeDefinitions(block: Block): void {
    if (!block.lines[0]?.startsWith('[')) return
    const text = block.lines.join('\n')
    let position = 0
    while (text[position] === '[') {
      const end = readDefinition(text, position, this.targets)
      if (end === undefined) break
      position = end
    }
    if (position > 0) block.lines = position >= text.length ? [] : text.slice(position).split('\n')
  }

  private close(block: Block, line: number): void {
    const parent = block.parent!
    block.open = false
    block.lastLine = line
    switch (block.type) {
      case 'paragraph':
        this.takeDefinitions(block)
        // Only the last child can be open.
        if (block.lines.length === 0) parent.children.pop()
        break
      case 'code':
        if (!block.fence) {
          while (block.lines.length > 0 && block.lines.at(-1)!.trim() === '') block.lines.pop()
          block.lastLine = block.firstLine + block.lines.length - 1
        }
        break
      case 'item':
        block.lastLine = block.children.at(-1)?.lastLine ?? block.firstLine
        break
      case 'list': {
        const gap = (blocks: Block[]) => blocks.some((child, index) => index > 0 && blocks[index - 1]!.lastLine !== child.firstLine - 1)
        block.tight = !gap(block.children) && !block.children.some(item => gap(item.children))
        block.lastLine = block.children.at(-1)!.lastLine
      }
    }
    this.tip = parent
  }
}

function canContain(parent: Block, type: Block['type']): boolean {
  if (parent.type === 'list') return type === 'item'
  return (parent.type === 'document' || parent.type === 'quote' || parent.type === 'item') && type !== 'item'
}

/**
 * Parses untrusted Markdown text into a safe structured AST: CommonMark, plus tables, task lists and `~~strikethrough~~`.
 * Raw HTML is never parsed as markup and stays text; unsafe link and image addresses leave only their text.
 * Takes linear time for any input.
 */
export function parseMarkdown(source: string, options: MarkdownParseOptions = {}): MarkdownDocument {
  const maxLength = options.maxLength ?? DEFAULT_MAX_LENGTH
  if (source.length > maxLength) return { blocks: [], truncated: true, maxLength }

  const inlineOptions: InlineOptions = {
    allowMailto: options.allowMailto ?? true,
    allowTel: options.allowTel ?? true,
    allowImages: options.allowImages ?? true,
  }
  const parser = new BlockParser(options.maxDepth ?? DEFAULT_MAX_DEPTH)
  const document = parser.parse(source.replace(/\r\n?/g, '\n').replaceAll('\0', '\ufffd'))
  const references: References = { targets: parser.targets, budget: Math.max(100_000, source.length) }
  const slugs = new Map<string, number>()
  const inline = (text: string) => new InlineParser(text, references, inlineOptions).parse()
  const paragraph = (block: Block) => trimBlanksEnd(block.lines.join('\n'))

  const convert = (block: Block): MarkdownBlock => {
    switch (block.type) {
      case 'heading': {
        const children = inline(paragraph(block))
        return { type: 'heading', level: block.level as 1 | 2 | 3 | 4 | 5 | 6, id: slugifyHeading(inlinePlainText(children), slugs), children }
      }
      case 'hr':
        return { type: 'hr' }
      case 'code':
        return { type: 'code', language: unescapeText(/^\S*/.exec(block.fence?.info ?? '')![0]), code: block.lines.join('\n') }
      case 'quote':
        return { type: 'blockquote', children: block.children.map(convert) }
      case 'list':
        return { type: 'list', ordered: block.list!.ordered, start: block.list!.start, tight: block.tight, items: block.children.map(convertItem) }
      case 'table': {
        const [header = [], ...rows] = block.lines.map(line => splitTableRow(line).slice(0, block.align.length).map(inline))
        return { type: 'table', align: block.align, header, rows }
      }
      default:
        return { type: 'paragraph', children: inline(paragraph(block)) }
    }
  }
  const convertItem = (item: Block): MarkdownListItem => {
    const [first] = item.children
    const task = first?.type === 'paragraph' ? /^\[([ xX])\][ \t]+(?=\S)/.exec(first.lines[0]!) : null
    if (!task) return { blocks: item.children.map(convert) }
    first!.lines[0] = first!.lines[0]!.slice(task[0].length)
    return { checked: task[1] !== ' ', blocks: item.children.map(convert) }
  }
  return { blocks: document.children.map(convert), truncated: false, maxLength }
}
