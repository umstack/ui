import { supportsCustomHighlights, type BrowserFeatureEnv } from './browser-features.js'
import { foldSearchText } from './search-text.js'

export interface SearchMatchOffset {
  start: number
  end: number
}

export interface SearchHighlightOptions {
  /** Match each whitespace-separated word independently (default: true). */
  matchWords?: boolean
  /** Require exact letter case (default: false). */
  caseSensitive?: boolean
  /** Locale for case folding. */
  locale?: string
  /** Skip matching inside elements matching this selector. */
  ignoreSelector?: string
  /** Maximum number of highlighted ranges (default: 500). */
  maxMatches?: number
}

export interface SearchHighlightControllerOptions extends SearchHighlightOptions {
  /** Registered CSS.highlights name (default: 'um-search'). */
  highlightName?: string
  /** Force the DOM <mark> fallback even when CSS.highlights is supported. */
  forceFallback?: boolean
  /** Injectable environment for testing native vs fallback behavior. */
  env?: BrowserFeatureEnv
}

export interface SearchHighlightResult {
  readonly mode: 'native' | 'fallback'
  readonly count: number
  readonly query: string
}

interface HighlightRegistryLike {
  get(name: string): unknown
  set(name: string, value: unknown): unknown
  delete(name: string): boolean
}

type HighlightCtorLike = new (...ranges: Range[]) => unknown

const sharedNativeRanges = new Map<string, Set<Range>>()
const skippedTags = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEMPLATE', 'TEXTAREA', 'INPUT', 'SELECT'])

/**
 * Builds a character-level folded string together with the original UTF-16
 * start/end index for every folded code unit, preserving Ukrainian apostrophe
 * and diacritic folding from `foldSearchText`.
 */
function buildFoldedMap(text: string, caseSensitive: boolean, locale?: string): { folded: string; starts: number[]; ends: number[] } {
  let folded = ''
  const starts: number[] = []
  const ends: number[] = []

  // Step over Unicode code points (or base + combining marks) so indices map back accurately.
  let index = 0
  while (index < text.length) {
    const code = text.codePointAt(index)!
    let end = index + (code > 0xffff ? 2 : 1)
    // Include trailing combining marks with their base character so decomposed Ukrainian letters stay intact.
    while (end < text.length) {
      const nextChar = text[end]!
      if (!/\p{Mark}/u.test(nextChar)) break
      end++
    }
    const cluster = text.slice(index, end)
    const piece = caseSensitive ? cluster : foldSearchText(cluster, locale)
    for (let i = 0; i < piece.length; i++) {
      folded += piece[i]
      starts.push(index)
      ends.push(end)
    }
    index = end
  }
  return { folded, starts, ends }
}

/**
 * Finds non-overlapping UTF-16 match offsets in `text` for `query`.
 * Supports case-insensitive and Ukrainian-aware folding (`ґ`/`г`, apostrophes, diacritics).
 */
export function findSearchMatchOffsets(
  text: string,
  query: string,
  options: SearchHighlightOptions = {},
): SearchMatchOffset[] {
  const trimmed = query.trim()
  if (!text || !trimmed) return []
  const caseSensitive = Boolean(options.caseSensitive)
  const matchWords = options.matchWords !== false
  const maxMatches = options.maxMatches ?? 500
  if (maxMatches <= 0) return []

  const rawTerms = matchWords ? trimmed.split(/\s+/).filter(Boolean) : [trimmed]
  const terms = [...new Set(rawTerms.map(term => (caseSensitive ? term : foldSearchText(term, options.locale))).filter(Boolean))]
  if (!terms.length) return []

  const { folded, starts, ends } = buildFoldedMap(text, caseSensitive, options.locale)
  if (!folded) return []

  const raw: SearchMatchOffset[] = []
  for (const term of terms) {
    let from = 0
    while (from < folded.length) {
      const hit = folded.indexOf(term, from)
      if (hit === -1) break
      const origStart = starts[hit]!
      const origEnd = ends[hit + term.length - 1]!
      if (origEnd > origStart) raw.push({ start: origStart, end: origEnd })
      from = hit + term.length
      if (raw.length >= maxMatches * 4) break
    }
  }
  if (!raw.length) return []

  raw.sort((a, b) => a.start - b.start || b.end - a.end)
  const merged: SearchMatchOffset[] = []
  for (const item of raw) {
    const previous = merged.at(-1)
    if (previous && item.start <= previous.end) {
      if (item.end > previous.end) previous.end = item.end
    } else {
      merged.push({ ...item })
      if (merged.length >= maxMatches) break
    }
  }
  return merged
}

function collectTextNodes(root: Node, ignoreSelector?: string): Text[] {
  const doc = root.ownerDocument ?? (root.nodeType === 9 ? (root as Document) : null)
  if (!doc) return []
  const nodes: Text[] = []
  const walker = doc.createTreeWalker(root, 4 /* NodeFilter.SHOW_TEXT */)
  let current = walker.nextNode()
  while (current) {
    const parent = current.parentElement
    if (
      parent
      && !skippedTags.has(parent.tagName)
      && !parent.closest('[hidden]')
      && (!ignoreSelector || !parent.closest(ignoreSelector))
      && current.nodeValue
    ) {
      nodes.push(current as Text)
    }
    current = walker.nextNode()
  }
  return nodes
}

/** Finds DOM Range objects for all matches under `root` without mutating the DOM. */
export function findSearchRanges(
  root: Node,
  query: string,
  options: SearchHighlightOptions = {},
): Range[] {
  const doc = root.ownerDocument ?? (root.nodeType === 9 ? (root as Document) : null)
  if (!doc || !query.trim()) return []
  const maxMatches = options.maxMatches ?? 500
  const ranges: Range[] = []
  for (const node of collectTextNodes(root, options.ignoreSelector)) {
    const remaining = maxMatches - ranges.length
    if (remaining <= 0) break
    const offsets = findSearchMatchOffsets(node.data, query, { ...options, maxMatches: remaining })
    for (const offset of offsets) {
      const range = doc.createRange()
      range.setStart(node, offset.start)
      range.setEnd(node, offset.end)
      ranges.push(range)
    }
  }
  return ranges
}

interface SplitText {
  readonly node: Text
  readonly text: string
  /** What stays in `node` while its matches are marked. */
  readonly rest: string
  readonly added: ChildNode[]
}

/**
 * Highlights search terms inside `root` using the CSS Custom Highlight API
 * (zero extra DOM nodes) when supported, and falls back to `<mark>` elements
 * that are removed on clear or dispose.
 *
 * A match lies within one text node: `<b>de</b>sign` is not found by "design". Call `update` again
 * after the content changes. The fallback never moves, merges or removes the text nodes it finds,
 * because a framework may still hold them.
 */
export class SearchHighlightController {
  private readonly highlightName: string
  private readonly options: SearchHighlightControllerOptions
  private activeRanges: Range[] = []
  private splitTexts: SplitText[] = []
  private lastQuery = ''
  private lastCount = 0

  constructor(private readonly root: Element, options: SearchHighlightControllerOptions = {}) {
    this.options = options
    this.highlightName = options.highlightName ?? 'um-search'
  }

  get mode(): 'native' | 'fallback' {
    return !this.options.forceFallback && supportsCustomHighlights(this.options.env)
      ? 'native'
      : 'fallback'
  }

  get count(): number {
    return this.lastCount
  }

  get query(): string {
    return this.lastQuery
  }

  update(query: string): SearchHighlightResult {
    this.clear()
    this.lastQuery = query
    const mode = this.mode
    if (!query.trim()) {
      this.lastCount = 0
      return { mode, count: 0, query }
    }
    if (mode === 'native') {
      const ranges = findSearchRanges(this.root, query, this.options)
      this.registerNativeRanges(ranges)
      this.activeRanges = ranges
      this.lastCount = ranges.length
      return { mode, count: ranges.length, query }
    }
    const count = this.applyFallbackMarks(query)
    this.lastCount = count
    return { mode, count, query }
  }

  clear(): void {
    if (this.activeRanges.length > 0) {
      this.unregisterNativeRanges(this.activeRanges)
      this.activeRanges = []
    }
    for (const { node, text, rest, added } of this.splitTexts) {
      for (const child of added) child.remove()
      // Different text means that its owner updated the node after it was marked.
      if (node.data === rest) node.data = text
    }
    this.splitTexts = []
    this.lastCount = 0
  }

  dispose(): void {
    this.clear()
    this.lastQuery = ''
  }

  private registry(): { highlights: HighlightRegistryLike; HighlightCtor: HighlightCtorLike } | null {
    const env = this.options.env
    const highlights = (env && 'cssHighlights' in env
      ? env.cssHighlights
      : (typeof CSS !== 'undefined' ? (CSS as { highlights?: unknown }).highlights : undefined)) as HighlightRegistryLike | undefined
    const HighlightCtor = (env && 'Highlight' in env
      ? env.Highlight
      : (globalThis as { Highlight?: unknown }).Highlight) as HighlightCtorLike | undefined
    if (!highlights || typeof HighlightCtor !== 'function') return null
    return { highlights, HighlightCtor }
  }

  private registerNativeRanges(ranges: Range[]): void {
    if (!ranges.length) return
    const api = this.registry()
    if (!api) return
    let bucket = sharedNativeRanges.get(this.highlightName)
    if (!bucket) {
      bucket = new Set()
      sharedNativeRanges.set(this.highlightName, bucket)
    }
    for (const range of ranges) bucket.add(range)
    api.highlights.set(this.highlightName, new api.HighlightCtor(...bucket))
  }

  private unregisterNativeRanges(ranges: Range[]): void {
    const bucket = sharedNativeRanges.get(this.highlightName)
    if (!bucket) return
    for (const range of ranges) bucket.delete(range)
    const api = this.registry()
    if (bucket.size === 0) {
      sharedNativeRanges.delete(this.highlightName)
      api?.highlights.delete(this.highlightName)
    } else if (api) {
      api.highlights.set(this.highlightName, new api.HighlightCtor(...bucket))
    }
  }

  private applyFallbackMarks(query: string): number {
    const doc = this.root.ownerDocument
    const maxMatches = this.options.maxMatches ?? 500
    const nodes = collectTextNodes(this.root, this.options.ignoreSelector)
    let count = 0
    for (const node of nodes) {
      const remaining = maxMatches - count
      if (remaining <= 0) break
      const offsets = findSearchMatchOffsets(node.data, query, { ...this.options, maxMatches: remaining })
      if (!offsets.length) continue
      const text = node.data
      const added: ChildNode[] = []
      // Split from end to start so earlier offsets in the same text node stay valid.
      for (const { start, end } of offsets.reverse()) {
        const match = node.splitText(start)
        if (end - start < match.data.length) added.push(match.splitText(end - start))
        const mark = doc.createElement('mark')
        mark.className = 'um-search-mark'
        mark.dataset.umHighlight = this.highlightName
        match.replaceWith(mark)
        mark.append(match)
        added.push(mark)
        count++
      }
      this.splitTexts.push({ node, text, rest: node.data, added })
    }
    return count
  }
}
