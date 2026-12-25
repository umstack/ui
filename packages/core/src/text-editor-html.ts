const ALLOWED_TAGS: Readonly<Record<string, string>> = {
  p: 'p',
  div: 'p',
  br: 'br',
  strong: 'strong',
  b: 'strong',
  em: 'em',
  i: 'em',
  u: 'u',
  s: 's',
  strike: 's',
  del: 's',
  code: 'code',
  ul: 'ul',
  ol: 'ol',
  li: 'li',
  a: 'a',
  blockquote: 'blockquote',
}

const DROPPED_SUBTREE_TAGS: Readonly<Record<string, true>> = {
  script: true,
  style: true,
  iframe: true,
  object: true,
  embed: true,
  noscript: true,
  template: true,
  svg: true,
  math: true,
  head: true,
  title: true,
  textarea: true,
  select: true,
  option: true,
}

const HEADING_TAGS: Readonly<Record<string, true>> = {
  h1: true,
  h2: true,
  h3: true,
  h4: true,
  h5: true,
  h6: true,
}

const BLOCK_TAGS: Readonly<Record<string, true>> = {
  p: true,
  ul: true,
  ol: true,
  li: true,
  blockquote: true,
}

const VOID_TAGS: Readonly<Record<string, true>> = {
  br: true,
  hr: true,
  img: true,
  input: true,
  meta: true,
  link: true,
  area: true,
  base: true,
  col: true,
  source: true,
  track: true,
  wbr: true,
}

const HTML_ENTITIES: Readonly<Record<string, string>> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: '\u00a0',
}

/** Decode common HTML entities so URL checks and text extraction cannot be bypassed by entity encoding. */
export function decodeHtmlEntities(value: string): string {
  return value.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, body: string) => {
    const lower = body.toLowerCase()
    if (lower.startsWith('#x')) {
      const code = Number.parseInt(lower.slice(2), 16)
      return Number.isFinite(code) && code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : ''
    }
    if (lower.startsWith('#')) {
      const code = Number.parseInt(lower.slice(1), 10)
      return Number.isFinite(code) && code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : ''
    }
    return HTML_ENTITIES[lower] ?? match
  })
}

export function escapeHtmlText(value: string): string {
  return value.replace(/[&<>]/g, ch => ch === '&' ? '&amp;' : ch === '<' ? '&lt;' : '&gt;')
}

export function escapeHtmlAttr(value: string): string {
  return value.replace(/[&<>"]/g, ch => ch === '&' ? '&amp;' : ch === '<' ? '&lt;' : ch === '>' ? '&gt;' : '&quot;')
}

/**
 * Validate a link URL against an explicit allowlist of safe schemes and relative targets.
 * Rejects `javascript:`, `vbscript:`, `data:`, `blob:`, protocol-relative `//`, and control-character obfuscation.
 */
export function sanitizeEditorUrl(raw: string | undefined | null): string | undefined {
  if (!raw) return undefined
  const decoded = decodeHtmlEntities(raw).replace(/[\u0000-\u001f\u007f]+/g, '').trim()
  if (!decoded) return undefined
  // Reject protocol-relative URLs so untrusted paste cannot smuggle external hosts silently.
  if (decoded.startsWith('//')) return undefined
  if (decoded.startsWith('/') || decoded.startsWith('#') || decoded.startsWith('?')) return decoded
  const schemeMatch = /^([a-z][a-z0-9+.-]*):/i.exec(decoded)
  if (!schemeMatch) {
    // Allow plain domain-like or relative paths only when they contain no colon before the first slash/query/hash.
    if (/^[^:/?#]+(?:\/|$|[?#])/.test(decoded)) return decoded
    return undefined
  }
  const scheme = schemeMatch[1]!.toLowerCase()
  if (scheme === 'http' || scheme === 'https' || scheme === 'mailto' || scheme === 'tel') return decoded
  return undefined
}

export function isExternalHttpUrl(url: string): boolean {
  return /^https?:/i.test(url)
}

interface SanitizedNode {
  kind: 'element' | 'text'
  tag?: string
  href?: string
  text?: string
  children?: SanitizedNode[]
}

function readHrefAttribute(rawAttrs: string): string | undefined {
  const attrPattern = /([a-zA-Z_:][-a-zA-Z0-9_:.]*)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g
  let match: RegExpExecArray | null
  while ((match = attrPattern.exec(rawAttrs)) !== null) {
    if (match[1]!.toLowerCase() === 'href') {
      const value = match[2] ?? match[3] ?? match[4] ?? ''
      return sanitizeEditorUrl(value)
    }
  }
  return undefined
}

function parseToSanitizedTree(raw: string): SanitizedNode[] {
  // Strip HTML comments and doctype/processing instructions up front.
  const cleaned = raw
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<!\[CDATA\[[\s\S]*?\]\]>/gi, '')
    .replace(/<![^>]*>/g, '')
    .replace(/<\?[\s\S]*?\?>/g, '')

  const root: SanitizedNode = { kind: 'element', tag: 'root', children: [] }
  const stack: Array<{ node: SanitizedNode; sourceTag: string; heading?: boolean }> = [{ node: root, sourceTag: 'root' }]
  let dropDepth = 0
  let dropTag = ''

  const tokenPattern = /<(\/?)([a-zA-Z][a-zA-Z0-9:-]*)([^>]*)>|([^<]+)/g
  let match: RegExpExecArray | null

  while ((match = tokenPattern.exec(cleaned)) !== null) {
    const [, slash, rawTag, rawAttrs, textPart] = match
    if (textPart !== undefined) {
      if (dropDepth > 0) continue
      const decoded = decodeHtmlEntities(textPart)
      if (!decoded) continue
      stack[stack.length - 1]!.node.children!.push({ kind: 'text', text: decoded })
      continue
    }

    const tag = rawTag!.toLowerCase()
    const isClose = slash === '/'
    const isSelfClosing = !isClose && (/\/\s*$/.test(rawAttrs ?? '') || VOID_TAGS[tag] === true)

    if (dropDepth > 0) {
      if (tag === dropTag) {
        if (isClose) {
          dropDepth--
          if (dropDepth === 0) dropTag = ''
        } else if (!isSelfClosing) {
          dropDepth++
        }
      }
      continue
    }

    if (!isClose && DROPPED_SUBTREE_TAGS[tag]) {
      if (!isSelfClosing) {
        dropDepth = 1
        dropTag = tag
      }
      continue
    }

    if (isClose) {
      for (let i = stack.length - 1; i >= 1; i--) {
        if (stack[i]!.sourceTag === tag) {
          stack.length = i
          break
        }
      }
      continue
    }

    // Open tag
    if (HEADING_TAGS[tag]) {
      // Convert headings to <p><strong>...</strong></p> so small text editor keeps clean semantic markup.
      const pNode: SanitizedNode = { kind: 'element', tag: 'p', children: [] }
      const strongNode: SanitizedNode = { kind: 'element', tag: 'strong', children: [] }
      pNode.children!.push(strongNode)
      stack[stack.length - 1]!.node.children!.push(pNode)
      if (!isSelfClosing) stack.push({ node: strongNode, sourceTag: tag, heading: true })
      continue
    }

    const mapped = ALLOWED_TAGS[tag]
    if (!mapped) {
      // Unlisted container tags (span, font, section, table, etc.) are unwrapped while keeping safe children.
      continue
    }

    if (mapped === 'br') {
      stack[stack.length - 1]!.node.children!.push({ kind: 'element', tag: 'br' })
      continue
    }

    if (mapped === 'a') {
      const href = readHrefAttribute(rawAttrs ?? '')
      if (!href) {
        // Unsafe or missing URL: unwrap <a> so visible text survives without a dangerous link.
        continue
      }
      // Prevent nested <a> inside <a>.
      if (stack.some(entry => entry.node.tag === 'a')) continue
      const linkNode: SanitizedNode = { kind: 'element', tag: 'a', href, children: [] }
      stack[stack.length - 1]!.node.children!.push(linkNode)
      if (!isSelfClosing) stack.push({ node: linkNode, sourceTag: tag })
      continue
    }

    // Close open <p> when starting another block or list.
    if (BLOCK_TAGS[mapped] && stack[stack.length - 1]!.node.tag === 'p' && mapped !== 'li') {
      stack.pop()
    }
    // Auto-close sibling <li> when a new <li> opens inside the same list.
    if (mapped === 'li' && stack[stack.length - 1]!.node.tag === 'li') {
      stack.pop()
    }

    const el: SanitizedNode = { kind: 'element', tag: mapped, children: [] }
    stack[stack.length - 1]!.node.children!.push(el)
    if (!isSelfClosing) stack.push({ node: el, sourceTag: tag })
  }

  return root.children!
}

function serializeNodes(nodes: readonly SanitizedNode[]): string {
  let out = ''
  for (const node of nodes) {
    if (node.kind === 'text') {
      out += escapeHtmlText(node.text ?? '')
      continue
    }
    const tag = node.tag!
    if (tag === 'br') {
      out += '<br>'
      continue
    }
    const inner = serializeNodes(node.children ?? [])
    // Strip empty formatting or empty links.
    if ((tag === 'strong' || tag === 'em' || tag === 'u' || tag === 's' || tag === 'code' || tag === 'a') && !inner) {
      continue
    }
    if ((tag === 'ul' || tag === 'ol') && !inner.trim()) continue
    if (tag === 'a') {
      const href = node.href!
      const rel = isExternalHttpUrl(href) ? ' rel="noopener noreferrer"' : ''
      out += `<a href="${escapeHtmlAttr(href)}"${rel}>${inner}</a>`
      continue
    }
    out += `<${tag}>${inner}</${tag}>`
  }
  return out
}

function normalizeTopLevel(nodes: readonly SanitizedNode[]): SanitizedNode[] {
  const result: SanitizedNode[] = []
  let inlineBuffer: SanitizedNode[] = []

  const flushInline = () => {
    if (!inlineBuffer.length) return
    const hasMeaningful = inlineBuffer.some(node =>
      node.kind === 'element' || Boolean(node.text?.trim()),
    )
    if (hasMeaningful) {
      result.push({ kind: 'element', tag: 'p', children: inlineBuffer })
    }
    inlineBuffer = []
  }

  for (const node of nodes) {
    if (node.kind === 'element' && node.tag && BLOCK_TAGS[node.tag]) {
      flushInline()
      if (node.tag === 'li') {
        // Orphan <li> outside a list -> wrap in <ul>.
        const prev = result[result.length - 1]
        if (prev?.kind === 'element' && prev.tag === 'ul') {
          prev.children!.push(node)
        } else {
          result.push({ kind: 'element', tag: 'ul', children: [node] })
        }
      } else if (node.tag === 'ul' || node.tag === 'ol') {
        // Ensure direct children of lists are <li> elements.
        const listItems: SanitizedNode[] = []
        for (const child of node.children ?? []) {
          if (child.kind === 'element' && child.tag === 'li') {
            listItems.push(child)
          } else if (child.kind === 'element' || child.text?.trim()) {
            listItems.push({ kind: 'element', tag: 'li', children: [child] })
          }
        }
        if (listItems.length) result.push({ kind: 'element', tag: node.tag, children: listItems })
      } else {
        result.push(node)
      }
    } else {
      inlineBuffer.push(node)
    }
  }
  flushInline()
  return result
}

/**
 * Sanitize untrusted HTML (e.g. pasted from Word, Google Docs, or the web) to the small rich-text allowlist.
 * Works identically in browsers, jsdom, and Node SSR without touching `innerHTML` on untrusted input.
 */
export function sanitizeRichTextHtml(raw: string): string {
  if (!raw || !raw.trim()) return ''
  const tree = parseToSanitizedTree(raw)
  const normalized = normalizeTopLevel(tree)
  const html = serializeNodes(normalized).trim()
  return isRichTextEmpty(html) ? '' : html
}

/** Convert plain text (e.g. from clipboard) into safe `<p>` / `<br>` HTML. */
export function plainTextToRichTextHtml(text: string): string {
  const normalized = text.replace(/\r\n?/g, '\n')
  if (!normalized.trim()) return ''
  const paragraphs = normalized.split(/\n{2,}/)
  return paragraphs
    .map(part => part.trim())
    .filter(Boolean)
    .map(part => `<p>${escapeHtmlText(part).replace(/\n/g, '<br>')}</p>`)
    .join('')
}

/** Extract clean plain text from rich-text HTML for validation, word/char counting, and search. */
export function richTextToPlainText(html: string): string {
  if (!html) return ''
  const withBreaks = html
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|li|blockquote|h[1-6])>/gi, '\n')
    .replace(/<[^>]+>/g, '')
  return decodeHtmlEntities(withBreaks)
    .replace(/\u00a0/g, ' ')
    .replace(/\n+$/g, '')
    .trim()
}

/** Returns true when rich-text HTML has no visible text content. */
export function isRichTextEmpty(html: string): boolean {
  return richTextToPlainText(html).length === 0
}
