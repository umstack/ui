/** Inline formats of one run of text, as bits so a run can hold any combination. */
export const richTextMarks = { strong: 1, em: 2, u: 4, s: 8, code: 16 } as const

export type RichListType = 'ul' | 'ol'

export interface RichRun {
  /** Plain text. A line break inside a block is `\n`. */
  text: string
  marks: number
  href?: string
}

/**
 * One line-level piece of a document: a paragraph or a list item. Documents are a flat array of blocks,
 * so a selection is two `(block, offset)` points and no command has to repair nested HTML.
 */
export interface RichBlock {
  /** List types from the outermost list to the item. Empty for a paragraph. */
  list: readonly RichListType[]
  quote: boolean
  runs: RichRun[]
}

const MARK_TAGS: Readonly<Record<string, number>> = {
  strong: richTextMarks.strong,
  b: richTextMarks.strong,
  em: richTextMarks.em,
  i: richTextMarks.em,
  u: richTextMarks.u,
  s: richTextMarks.s,
  strike: richTextMarks.s,
  del: richTextMarks.s,
  code: richTextMarks.code,
}

const MARK_ORDER: readonly [tag: string, mark: number][] = [
  ['strong', richTextMarks.strong],
  ['em', richTextMarks.em],
  ['u', richTextMarks.u],
  ['s', richTextMarks.s],
  ['code', richTextMarks.code],
]

/** Elements whose content is not text of the document. */
const DROPPED_TAGS = new Set([
  'script', 'style', 'iframe', 'object', 'noscript', 'template', 'svg', 'math', 'title', 'textarea', 'select',
  'audio', 'video', 'canvas', 'noembed', 'noframes', 'xmp',
])

/** Dropped elements whose content the HTML parser reads as plain characters, so tags inside do not count. */
const RAW_TEXT_TAGS = new Set(['script', 'style', 'iframe', 'title', 'textarea', 'noembed', 'noframes', 'xmp'])

const HEADING = /^h[1-6]$/

/** Elements that start and end a line without being kept themselves. */
const LINE_TAGS = new Set([
  'p', 'div', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'section', 'article', 'header', 'footer', 'main', 'aside', 'nav',
  'figure', 'figcaption', 'address', 'form', 'fieldset', 'table', 'caption', 'tr', 'dl', 'dt', 'dd', 'pre', 'center',
  'hr', 'body', 'html', 'details', 'summary',
])

const VOID_TAGS = new Set([
  'br', 'hr', 'img', 'input', 'meta', 'link', 'area', 'base', 'col', 'embed', 'param', 'source', 'track', 'wbr',
])

const HTML_ENTITIES: Readonly<Record<string, string>> = {
  amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: '\u00a0', colon: ':', tab: '\t', newline: '\n',
  ndash: '–', mdash: '—', laquo: '«', raquo: '»', bdquo: '„', ldquo: '“', rdquo: '”', lsquo: '‘', rsquo: '’', sbquo: '‚',
  hellip: '…', bull: '•', middot: '·', copy: '©', reg: '®', trade: '™', euro: '€', sect: '§', deg: '°', times: '×',
  minus: '−', numero: '№', ensp: '\u2002', emsp: '\u2003', thinsp: '\u2009',
}

const MAX_LIST_DEPTH = 8
const MAX_OPEN_TAGS = 256
/** Stands for whitespace that only formats the HTML source. It never leaves `parseRichText`. */
const SOURCE_SPACE = '\v'
/** Holds the caret while a format is switched on without a selection. It is never part of a value. */
export const CARET_HOLDER = '\u200b'

/** Decode numeric and common named HTML entities. */
export function decodeHtmlEntities(value: string): string {
  if (!value.includes('&')) return value
  return value.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, body: string) => {
    if (body[0] !== '#') return HTML_ENTITIES[body.toLowerCase()] ?? match
    const code = /^#x/i.test(body) ? Number.parseInt(body.slice(2), 16) : Number.parseInt(body.slice(1), 10)
    const valid = code > 0 && code <= 0x10ffff && !(code >= 0xd800 && code <= 0xdfff)
    return valid ? String.fromCodePoint(code) : ''
  })
}

export function escapeHtmlText(value: string): string {
  return value.replace(/[&<>]/g, ch => ch === '&' ? '&amp;' : ch === '<' ? '&lt;' : '&gt;')
}

export function escapeHtmlAttr(value: string): string {
  return escapeHtmlText(value).replace(/"/g, '&quot;')
}

function isSafeUrl(url: string): boolean {
  // Browsers read a backslash as a slash, so "/\host" leaves the site just as "//host" does.
  if (/^[/\\]{2}/.test(url)) return false
  if (/^[/#?]/.test(url)) return true
  const scheme = /^([a-z][a-z0-9+.-]*):/i.exec(url)
  if (scheme) return ['http', 'https', 'mailto', 'tel'].includes(scheme[1]!.toLowerCase())
  // A relative path. A colon before the first slash could still be read as a scheme.
  return /^[^:/?#\\]+(?:$|[/?#])/.test(url)
}

/**
 * Check a link address against an allowlist: `http`, `https`, `mailto`, `tel` and addresses inside the site.
 * Returns the cleaned address, or undefined for `javascript:`, `data:`, `//host` and anything else.
 */
export function sanitizeEditorUrl(raw: string | undefined | null): string | undefined {
  if (!raw) return undefined
  // Browsers ignore these characters inside an address, so "java\tscript:" still runs.
  const url = raw.replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028\u2029\ufeff]+/g, '').trim()
  if (!url || !isSafeUrl(url)) return undefined
  // Refuse an address that turns unsafe when something decodes it once more.
  return isSafeUrl(decodeHtmlEntities(url).replace(/[\u0000-\u0020]+/g, '')) ? url : undefined
}

export function isExternalHttpUrl(url: string): boolean {
  return /^https?:/i.test(url)
}

interface Attributes {
  href?: string
  style?: string
  class?: string
}

/** Reads the tag that starts at `<` in `html`. Quoted attribute values may contain `>`. */
function readTag(html: string, start: number): { name: string; close: boolean; attributes: Attributes; end: number } | undefined {
  const close = html[start + 1] === '/'
  const namePattern = /[a-z][^\s/>]*/iy
  namePattern.lastIndex = start + (close ? 2 : 1)
  const name = namePattern.exec(html)?.[0].toLowerCase()
  if (!name) return
  const attributes: Attributes = {}
  let index = namePattern.lastIndex
  const attributePattern = /([^\s/>=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>"']+)))?/y
  while (index < html.length) {
    if (html[index] === '>') return { name, close, attributes, end: index + 1 }
    attributePattern.lastIndex = index
    const match = attributePattern.exec(html)
    if (!match) {
      index++
      continue
    }
    index = attributePattern.lastIndex
    const key = match[1]!.toLowerCase()
    if ((key === 'href' || key === 'style' || key === 'class') && attributes[key] === undefined) {
      attributes[key] = decodeHtmlEntities(match[2] ?? match[3] ?? match[4] ?? '')
    }
  }
  return { name, close, attributes, end: html.length }
}

/** Bold and italic that Google Docs, Word and browsers write as styles, also when they switch a tag off. */
function styleMarks(style: string | undefined): { on: number; off: number } {
  let on = 0
  let off = 0
  const weight = style && /(?:^|;)\s*font-weight\s*:\s*([a-z0-9]+)/i.exec(style)?.[1]!.toLowerCase()
  if (weight) {
    if (weight === 'bold' || weight === 'bolder' || Number(weight) >= 600) on |= richTextMarks.strong
    else if (weight === 'normal' || Number(weight) > 0) off |= richTextMarks.strong
  }
  const slant = style && /(?:^|;)\s*font-style\s*:\s*([a-z]+)/i.exec(style)?.[1]!.toLowerCase()
  if (slant === 'italic' || slant === 'oblique') on |= richTextMarks.em
  else if (slant === 'normal') off |= richTextMarks.em
  return { on, off }
}

interface Context {
  tag: string
  marks: number
  href: string | undefined
  list: readonly RichListType[]
  quote: boolean
  pre: boolean
  /** The list item that owns this content. */
  item: RichBlock | undefined
  /** Set inside the bullet or number that Word writes as text. */
  wordMarker: boolean
}

interface WordItem {
  level: number
  marker: string
}

/** Turns source whitespace into the spaces a browser would show, and drops empty leftovers. */
function finishRuns(runs: readonly RichRun[]): RichRun[] {
  const result: RichRun[] = []
  let previous = '\n'
  for (const run of runs) {
    let text = ''
    for (const char of run.text) {
      if (char === CARET_HOLDER) continue
      if (char === SOURCE_SPACE) {
        if (previous === '\n' || previous === ' ' || previous === SOURCE_SPACE) continue
        previous = SOURCE_SPACE
        text += SOURCE_SPACE
        continue
      }
      if (char === '\n' || char === ' ') {
        // A break or a real space right after source whitespace replaces it.
        if (previous === SOURCE_SPACE) {
          if (text.endsWith(SOURCE_SPACE)) text = text.slice(0, -1)
          else {
            const last = result[result.length - 1]
            if (last) last.text = last.text.slice(0, -1)
          }
        }
      }
      previous = char
      text += char
    }
    if (text) result.push({ ...run, text })
  }
  const last = result[result.length - 1]
  if (last?.text.endsWith(SOURCE_SPACE)) last.text = last.text.slice(0, -1)
  return mergeRuns(result.map(run => ({ ...run, text: run.text.replaceAll(SOURCE_SPACE, ' ') })))
}

/** Joins neighbours with the same format. */
export function mergeRuns(runs: readonly RichRun[]): RichRun[] {
  const result: RichRun[] = []
  for (const run of runs) {
    if (!run.text) continue
    const last = result[result.length - 1]
    if (last && last.marks === run.marks && last.href === run.href) last.text += run.text
    else result.push({ ...run })
  }
  // A block that holds nothing but the break browsers keep in an empty line is empty.
  return result.length === 1 && result[0]!.text === '\n' ? [] : result
}

export function blockText(block: RichBlock): string {
  let text = ''
  for (const run of block.runs) text += run.text
  return text
}

/** Read untrusted HTML into plain data. Only text, known formats, lists and checked links survive. */
export function parseRichText(html: string): RichBlock[] {
  const blocks: RichBlock[] = []
  const wordItems = new Map<RichBlock, WordItem>()
  const base: Context = {
    tag: '', marks: 0, href: undefined, list: [], quote: false, pre: false, item: undefined, wordMarker: false,
  }
  const stack: Context[] = [base]
  let current: RichBlock | undefined
  let currentWord: WordItem | undefined
  /** A line ended inside a list item, so the next text of that item starts a new line. */
  let itemBreak = false
  let lastAppended: RichRun | undefined

  const top = () => stack[stack.length - 1]!
  const endLine = () => {
    const { item } = top()
    if (item && item === blocks[blocks.length - 1]) {
      if (item.runs.length) itemBreak = true
      current = item
    } else {
      current = undefined
      itemBreak = false
    }
    lastAppended = undefined
  }
  const append = (text: string) => {
    const context = top()
    if (!current) {
      if (/^[ \v]*$/.test(text)) return
      current = { list: context.list, quote: context.quote, runs: [] }
      blocks.push(current)
      if (currentWord) wordItems.set(current, currentWord)
    }
    if (itemBreak && !/^[ \v]*$/.test(text)) {
      current.runs.push({ text: '\n', marks: 0 })
      itemBreak = false
      lastAppended = undefined
    }
    if (lastAppended && lastAppended.marks === context.marks && lastAppended.href === context.href) {
      lastAppended.text += text
      return
    }
    lastAppended = { text, marks: context.marks }
    if (context.href !== undefined) lastAppended.href = context.href
    current.runs.push(lastAppended)
  }
  const addText = (raw: string) => {
    const context = top()
    const decoded = decodeHtmlEntities(raw).replaceAll(SOURCE_SPACE, ' ')
    if (context.wordMarker) {
      if (currentWord) currentWord.marker += decoded
      return
    }
    const text = context.pre
      ? decoded.replace(/\r\n?/g, '\n')
      : decoded.replace(/[ \t\r\n\f]+/g, space => /[^ ]/.test(space) ? SOURCE_SPACE : space)
    if (text) append(text)
  }

  let index = 0
  while (index < html.length) {
    const open = html.indexOf('<', index)
    if (open < 0) {
      addText(html.slice(index))
      break
    }
    if (open > index) addText(html.slice(index, open))
    if (html.startsWith('<!--', open)) {
      const end = html.indexOf('-->', open + 4)
      index = end < 0 ? html.length : end + 3
      continue
    }
    if (html[open + 1] === '!' || html[open + 1] === '?') {
      const end = html.indexOf('>', open)
      index = end < 0 ? html.length : end + 1
      continue
    }
    const tag = readTag(html, open)
    if (!tag) {
      addText('<')
      index = open + 1
      continue
    }
    index = tag.end
    const { name, close, attributes } = tag

    if (DROPPED_TAGS.has(name)) {
      if (close || html[index - 2] === '/' && !RAW_TEXT_TAGS.has(name)) continue
      let depth = 1
      const edge = new RegExp(`<(/?)${name}(?=[\\s/>])`, 'gi')
      edge.lastIndex = index
      while (depth > 0) {
        const match = edge.exec(html)
        if (!match) break
        if (match[1]) depth--
        else if (!RAW_TEXT_TAGS.has(name)) depth++
      }
      const end = depth === 0 ? html.indexOf('>', edge.lastIndex) : -1
      index = end < 0 ? html.length : end + 1
      continue
    }

    if (name === 'br') {
      // Safari and Chrome add this one after copied content. It is not a line of the document.
      if (attributes.class?.includes('Apple-interchange-newline')) continue
      append('\n')
      continue
    }

    const isLine = LINE_TAGS.has(name)
    const isList = name === 'ul' || name === 'ol'
    const isBlock = isLine || isList || name === 'li' || name === 'blockquote'

    if (close) {
      let from = stack.length - 1
      while (from > 0 && stack[from]!.tag !== name) from--
      if (from === 0) continue
      stack.length = from
      if (isBlock) {
        endLine()
        currentWord = undefined
      }
      lastAppended = undefined
      continue
    }

    if (name === 'td' || name === 'th') append(SOURCE_SPACE)
    if (name === 'li' || isLine) {
      // An omitted end tag: a new item closes the open one, a new line closes an open paragraph.
      for (let i = stack.length - 1; i > 0; i--) {
        const openTag = stack[i]!.tag
        if (openTag === 'ul' || openTag === 'ol') break
        if (openTag === (name === 'li' ? 'li' : 'p')) {
          stack.length = i
          break
        }
        if (name !== 'li' && openTag === 'li') break
      }
    }
    if (isBlock) endLine()
    const parent = top()
    const styled = styleMarks(attributes.style)
    const added = (MARK_TAGS[name] ?? 0) | (HEADING.test(name) ? richTextMarks.strong : 0) | styled.on
    const context: Context = {
      ...parent,
      tag: name,
      marks: (parent.marks | added) & ~styled.off,
      wordMarker: parent.wordMarker || /mso-list\s*:\s*ignore/i.test(attributes.style ?? ''),
      pre: parent.pre || name === 'pre',
    }
    if (name === 'a' && parent.href === undefined) context.href = sanitizeEditorUrl(attributes.href)
    if (name === 'blockquote') {
      context.quote = true
      context.list = []
      context.item = undefined
      current = undefined
    }
    if (isList) {
      context.list = [...parent.list, name].slice(-MAX_LIST_DEPTH) as RichListType[]
      context.item = undefined
      current = undefined
      itemBreak = false
    }
    if (name === 'li') {
      if (!context.list.length) context.list = ['ul']
      current = { list: context.list, quote: context.quote, runs: [] }
      context.item = current
      blocks.push(current)
      itemBreak = false
    }
    const word = isLine && /mso-list\s*:[^;]*\blevel(\d+)/i.exec(attributes.style ?? '')
    if (word) currentWord = { level: Math.min(MAX_LIST_DEPTH, Math.max(1, Number(word[1]))), marker: '' }
    lastAppended = undefined
    if (!VOID_TAGS.has(name) && stack.length < MAX_OPEN_TAGS) stack.push(context)
  }

  let previous: readonly RichListType[] = []
  return nestLists(blocks.map(block => {
    const word = wordItems.get(block)
    if (word) {
      const type: RichListType = /^\s*[\p{L}\p{N}]+[.)]/u.test(word.marker) ? 'ol' : 'ul'
      block.list = [...Array.from({ length: word.level - 1 }, (_, i) => previous[i] ?? type), type]
    }
    previous = block.list
    return { ...block, runs: finishRuns(block.runs) }
  }))
}

/** HTML can only nest a list inside an item, so an item is at most one level deeper than the line before it. */
function nestLists(blocks: readonly RichBlock[]): RichBlock[] {
  let source: readonly RichListType[] = []
  let nested: readonly RichListType[] = []
  /** Depth in `nested` for every depth in `source`. */
  let depths = [0]
  let quote = false
  return blocks.map(block => {
    if (block.quote !== quote) {
      quote = block.quote
      source = nested = []
      depths = [0]
    }
    let shared = 0
    while (shared < block.list.length && source[shared] === block.list[shared]) shared++
    let list: readonly RichListType[] = nested.slice(0, depths[shared])
    depths = depths.slice(0, shared + 1)
    if (block.list.length > shared) {
      list = [...list, block.list[block.list.length - 1]!]
      while (depths.length <= block.list.length) depths.push(list.length)
    }
    source = block.list
    nested = list
    return { ...block, list }
  })
}

function renderRuns(runs: readonly RichRun[]): string {
  let out = ''
  let open: string[] = []
  const closeTo = (count: number) => {
    while (open.length > count) out += `</${open.pop()!.split(' ', 1)[0]}>`
  }
  for (const run of runs) {
    const tags: string[] = []
    if (run.href !== undefined) {
      tags.push(`a href="${escapeHtmlAttr(run.href)}"${isExternalHttpUrl(run.href) ? ' rel="noopener noreferrer"' : ''}`)
    }
    for (const [tag, mark] of MARK_ORDER) if (run.marks & mark) tags.push(tag)
    let shared = 0
    while (shared < open.length && open[shared] === tags[shared]) shared++
    closeTo(shared)
    for (const tag of tags.slice(shared)) out += `<${tag}>`
    open = tags
    out += escapeHtmlText(run.text).replaceAll('\n', '<br>')
  }
  closeTo(0)
  return out || '<br>'
}

/** Write blocks as HTML with only the allowed elements and attributes. */
export function renderRichText(blocks: readonly RichBlock[]): string {
  let out = ''
  let quote = false
  let lists: RichListType[] = []
  const closeLists = (depth: number) => {
    while (lists.length > depth) out += `</li></${lists.pop()!}>`
  }
  for (const block of nestLists(blocks)) {
    if (block.quote !== quote) {
      closeLists(0)
      out += block.quote ? '<blockquote>' : '</blockquote>'
      quote = block.quote
    }
    const content = renderRuns(block.runs)
    if (!block.list.length) {
      closeLists(0)
      out += `<p>${content}</p>`
      continue
    }
    let shared = 0
    while (shared < block.list.length && lists[shared] === block.list[shared]) shared++
    closeLists(shared)
    if (block.list.length > shared) {
      const type = block.list[shared]!
      out += `<${type}><li>`
      lists.push(type)
    } else {
      out += '</li><li>'
    }
    out += content
  }
  closeLists(0)
  return quote ? `${out}</blockquote>` : out
}

function isBlank(blocks: readonly RichBlock[]): boolean {
  return blocks.every(block => !blockText(block).trim())
}

/** The value of a document: empty when it shows no text. */
export function richTextValue(blocks: readonly RichBlock[]): string {
  return isBlank(blocks) ? '' : renderRichText(blocks)
}

/** Text of a document with one line for each block. */
export function richTextPlain(blocks: readonly RichBlock[]): string {
  return blocks.map(blockText).join('\n').replace(/\u00a0/g, ' ').trim()
}

/**
 * Reduce untrusted HTML (a stored value, or a paste from Word, Google Docs or the web) to the small rich-text allowlist.
 * It reads the text itself and never gives the input to a DOM parser, so it works the same in a browser and on a server.
 */
export function sanitizeRichTextHtml(raw: string): string {
  return raw ? richTextValue(parseRichText(raw)) : ''
}

/** Convert plain text (e.g. from clipboard) into safe `<p>` / `<br>` HTML. */
export function plainTextToRichTextHtml(text: string): string {
  const normalized = text.replace(/\r\n?/g, '\n')
  if (!normalized.trim()) return ''
  return normalized
    .split(/\n{2,}/)
    .map(part => part.trim())
    .filter(Boolean)
    .map(part => `<p>${escapeHtmlText(part).replace(/\n/g, '<br>')}</p>`)
    .join('')
}

/** Extract clean plain text from rich-text HTML for validation, word/char counting, and search. */
export function richTextToPlainText(html: string): string {
  return html ? richTextPlain(parseRichText(html)) : ''
}

/** Returns true when rich-text HTML has no visible text content. */
export function isRichTextEmpty(html: string): boolean {
  return richTextToPlainText(html).length === 0
}
