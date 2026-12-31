/** Characters allowed in each text before a comparison is refused. */
export const textDiffMaxLength = 1_000_000

/** Longer lines are marked as a whole instead of word by word. */
const maxWordLine = 5_000
/** Edits searched for the shortest result. Past this the result is still correct, only coarser. */
const maxLineEdits = 400
const maxWordEdits = 200
const maxAnchorDepth = 32
/** Pairs of removed and added lines compared by content. Larger blocks pair by position. */
const maxAlignment = 400
/** Share of common words that makes two lines versions of each other. */
const minSimilarity = 0.35
const stepsPerYield = 2_048

/** One aligned pair in a change. A missing side means the line was only added or only removed. */
export interface TextDiffPair {
  old: number | undefined
  new: number | undefined
}

export type TextDiffBlock =
  | { kind: 'equal'; old: number; new: number; count: number }
  | { kind: 'change'; pairs: TextDiffPair[] }

export interface ComparedTexts {
  status: 'compared'
  /** Blocks of neighbouring changed lines. */
  changes: number
  /** Lines of the old text that are missing or different in the new one. */
  removed: number
  /** Lines of the new text that are missing or different in the old one. */
  added: number
  oldLines: string[]
  newLines: string[]
  blocks: TextDiffBlock[]
}

export type TextDiff = ComparedTexts | { status: 'too-long'; limit: number }

export interface CompareTextsOptions {
  /** Characters allowed in each text. Defaults to 1,000,000. */
  maxLength?: number
}

/** A run of equal items: start in the old sequence, start in the new one, length. */
type Match = [old: number, new: number, count: number]
type Steps<T> = Generator<void, T, void>
interface Range { a0: number; a1: number; b0: number; b1: number; depth: number }

function finish<T>(steps: Steps<T>): T {
  for (;;) {
    const step = steps.next()
    if (step.done) return step.value
  }
}

/** Compares sequences of numbers. Yields often, so that a caller can pause between steps. */
function* matchSequences(a: ArrayLike<number>, b: ArrayLike<number>, anchorsFirst: boolean): Steps<Match[]> {
  const matches: Match[] = []
  const add = (old: number, next: number, count: number) => {
    const last = matches.at(-1)
    if (last && last[0] + last[2] === old && last[1] + last[2] === next) last[2] += count
    else if (count) matches.push([old, next, count])
  }
  // Last in, first out: work is pushed right to left, so matches come out in order.
  const work: (Range | Match)[] = [{ a0: 0, a1: a.length, b0: 0, b1: b.length, depth: 0 }]
  let steps = 0
  for (;;) {
    const item = work.pop()
    if (!item) return matches
    if (++steps % stepsPerYield === 0) yield
    if (Array.isArray(item)) {
      add(...item)
      continue
    }
    let { a0, a1, b0, b1 } = item
    const start = a0
    while (a0 < a1 && b0 < b1 && a[a0] === b[b0]) {
      a0++; b0++
      if (++steps % stepsPerYield === 0) yield
    }
    add(start, item.b0, a0 - start)
    const end = a1
    while (a0 < a1 && b0 < b1 && a[a1 - 1] === b[b1 - 1]) {
      a1--; b1--
      if (++steps % stepsPerYield === 0) yield
    }
    if (end > a1) work.push([a1, b1, end - a1])
    if (a0 === a1 || b0 === b1) continue

    const range: Range = { a0, a1, b0, b1, depth: item.depth + 1 }
    if (!anchorsFirst) {
      const shortest = yield* shortestEdit(a, b, range, anchorsFirst ? maxLineEdits : maxWordEdits)
      if (shortest) {
        work.push(...shortest)
        continue
      }
    }
    const anchors = item.depth < maxAnchorDepth ? yield* uniqueAnchors(a, b, range) : []
    if (anchors.length) {
      let right = a1, bottom = b1
      for (let index = anchors.length - 1; index >= 0; index--) {
        const [old, next] = anchors[index]!
        if (old + 1 < right && next + 1 < bottom) work.push({ a0: old + 1, a1: right, b0: next + 1, b1: bottom, depth: range.depth })
        work.push([old, next, 1])
        right = old; bottom = next
      }
      if (a0 < right && b0 < bottom) work.push({ a0, a1: right, b0, b1: bottom, depth: range.depth })
    } else if (anchorsFirst) {
      const shortest = yield* shortestEdit(a, b, range, anchorsFirst ? maxLineEdits : maxWordEdits)
      if (shortest) work.push(...shortest)
    }
  }
}

/** Items that occur once on each side, in an order both sides share (patience diff). */
function* uniqueAnchors(a: ArrayLike<number>, b: ArrayLike<number>, { a0, a1, b0, b1 }: Range): Steps<[number, number][]> {
  const seen = new Map<number, { old: number; new: number }>()
  for (let index = a0; index < a1; index++) {
    const entry = seen.get(a[index]!)
    if (entry) entry.old = -1
    else seen.set(a[index]!, { old: index, new: -2 })
    if (index % stepsPerYield === 0) yield
  }
  for (let index = b0; index < b1; index++) {
    const entry = seen.get(b[index]!)
    if (entry) entry.new = entry.new === -2 ? index : -1
    if (index % stepsPerYield === 0) yield
  }
  // Longest increasing run of new positions. The map keeps the old order.
  interface Link { old: number; new: number; previous: Link | undefined }
  const tails: Link[] = []
  let steps = 0
  for (const entry of seen.values()) {
    if (++steps % stepsPerYield === 0) yield
    if (entry.old < 0 || entry.new < 0) continue
    let low = 0, high = tails.length
    while (low < high) {
      const middle = (low + high) >> 1
      if (tails[middle]!.new < entry.new) low = middle + 1
      else high = middle
    }
    tails[low] = { ...entry, previous: tails[low - 1] }
  }
  const anchors: [number, number][] = []
  for (let link = tails.at(-1); link; link = link.previous) anchors.push([link.old, link.new])
  return anchors.reverse()
}

/** Myers' shortest edit script, last match first. Undefined when it needs more than maxEdits edits. */
function* shortestEdit(a: ArrayLike<number>, b: ArrayLike<number>, { a0, a1, b0, b1 }: Range, maxEdits: number): Steps<Match[] | undefined> {
  const n = a1 - a0, m = b1 - b0
  const limit = Math.min(n + m, maxEdits)
  if (Math.abs(n - m) > limit) return undefined
  const offset = limit + 1
  const furthest = new Int32Array(2 * limit + 3)
  const history: Int32Array[] = []
  let steps = 0
  for (let edits = 0; edits <= limit; edits++) {
    history.push(furthest.slice(offset - edits - 1, offset + edits + 2))
    for (let k = -edits; k <= edits; k += 2) {
      const down = k === -edits || (k !== edits && furthest[offset + k - 1]! < furthest[offset + k + 1]!)
      let x = down ? furthest[offset + k + 1]! : furthest[offset + k - 1]! + 1
      while (x < n && x - k < m && a[a0 + x] === b[b0 + x - k]) {
        x++
        if (++steps % stepsPerYield === 0) yield
      }
      if (++steps % stepsPerYield === 0) yield
      furthest[offset + k] = x
      if (k === n - m && x >= n) return backtrack(history, n, m, a0, b0)
    }
  }
  return undefined
}

function backtrack(history: Int32Array[], n: number, m: number, a0: number, b0: number): Match[] {
  const matches: Match[] = []
  let x = n, y = m
  for (let edits = history.length - 1; edits >= 0; edits--) {
    const furthest = history[edits]!
    const at = (k: number) => furthest[k + edits + 1]!
    const k = x - y
    const down = k === -edits || (k !== edits && at(k - 1) < at(k + 1))
    const previousX = edits === 0 ? 0 : at(down ? k + 1 : k - 1)
    const previousY = edits === 0 ? 0 : previousX - (down ? k + 1 : k - 1)
    const count = Math.min(x - previousX, y - previousY)
    if (count > 0) matches.push([a0 + x - count, b0 + y - count, count])
    x = previousX; y = previousY
  }
  return matches
}

function isAscii(text: string): boolean {
  for (let i = 0; i < text.length; i++) {
    if (text.charCodeAt(i) > 127) return false
  }
  return true
}

/** Equal text gets an equal number. A letter with a separate combining mark equals the single-character one. */
function createIds(): (text: string) => number {
  const ids = new Map<string, number>()
  return text => {
    const key = isAscii(text) ? text : text.normalize('NFC')
    let id = ids.get(key)
    if (id === undefined) ids.set(key, id = ids.size)
    return id
  }
}

/**
 * A word with its inner apostrophes (об'єкт, п’ять), a run of spaces, or one symbol.
 * Scripts written without spaces split into letters. Joined emoji stay whole.
 */
const tokenPattern = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}\p{Script=Lao}\p{Script=Khmer}\p{Script=Myanmar}]\p{M}*|[\p{L}\p{N}_][\p{L}\p{M}\p{N}_]*(?:['’ʼ`][\p{L}\p{N}][\p{L}\p{M}\p{N}_]*)*|\s+|\p{RI}{2}|[^](?:[\p{M}\p{Emoji_Modifier}]|\u200d[^])*/gu
const wordStart = /^[\p{L}\p{N}]/u

function tokenize(line: string): string[] { return line.match(tokenPattern) ?? [] }

/** Splits on every line ending. An empty text has no lines. */
function* splitLines(text: string): Steps<string[]> {
  const lines: string[] = []
  if (text === '') return lines
  const ending = /\r\n|\n|\r/g
  let start = 0
  for (let match = ending.exec(text); match; match = ending.exec(text)) {
    lines.push(text.slice(start, match.index))
    start = ending.lastIndex
    if (lines.length % stepsPerYield === 0) yield
  }
  lines.push(text.slice(start))
  return lines
}

function countWords(line: string): { words: Map<string, number>; total: number } {
  const words = new Map<string, number>()
  let total = 0
  if (line.length <= maxWordLine) {
    const normalized = isAscii(line) ? line : line.normalize('NFC')
    for (const token of tokenize(normalized)) {
      if (!wordStart.test(token)) continue
      words.set(token, (words.get(token) ?? 0) + 1)
      total++
    }
  }
  return { words, total }
}

/** Puts versions of the same line next to each other, and pairs the rest by position. */
function* alignLines(oldLines: string[], newLines: string[], a0: number, a1: number, b0: number, b1: number): Steps<TextDiffPair[]> {
  const n = a1 - a0, m = b1 - b0
  const pairs: TextDiffPair[] = []
  const pairByPosition = (a: number, aEnd: number, b: number, bEnd: number) => {
    while (a < aEnd || b < bEnd) pairs.push({ old: a < aEnd ? a++ : undefined, new: b < bEnd ? b++ : undefined })
  }
  if (n * m <= 1 || n * m > maxAlignment) {
    pairByPosition(a0, a1, b0, b1)
    return pairs
  }
  const oldWords = [], newWords = []
  for (let index = a0; index < a1; index++) { oldWords.push(countWords(oldLines[index]!)); yield }
  for (let index = b0; index < b1; index++) { newWords.push(countWords(newLines[index]!)); yield }
  const scoreStride = m + 1
  const score = new Float64Array((n + 1) * scoreStride)
  const similar = new Float64Array(n * m)
  for (let i = n - 1; i >= 0; i--) {
    const left = oldWords[i]!
    const scoreRow = i * scoreStride
    const nextScoreRow = scoreRow + scoreStride
    const simRow = i * m
    for (let j = m - 1; j >= 0; j--) {
      const right = newWords[j]!
      const totalWords = left.total + right.total
      let similarity = 0
      if (left.total > 0 && right.total > 0 && 2 * Math.min(left.total, right.total) / totalWords >= minSimilarity) {
        let common = 0
        const [smaller, larger] = left.words.size <= right.words.size ? [left.words, right.words] : [right.words, left.words]
        for (const [word, count] of smaller) {
          const otherCount = larger.get(word)
          if (otherCount !== undefined) common += Math.min(count, otherCount)
        }
        similarity = 2 * common / totalWords
      }
      const sim = similarity >= minSimilarity ? similarity : 0
      similar[simRow + j] = sim
      score[scoreRow + j] = Math.max(
        score[nextScoreRow + j]!,
        score[scoreRow + j + 1]!,
        sim && sim + score[nextScoreRow + j + 1]!,
      )
    }
    yield
  }
  let i = 0, j = 0, a = a0, b = b0
  while (i < n && j < m) {
    const sim = similar[i * m + j]!
    const scoreIndex = i * scoreStride + j
    if (sim && score[scoreIndex] === sim + score[scoreIndex + scoreStride + 1]!) {
      pairByPosition(a, a0 + i, b, b0 + j)
      pairs.push({ old: a0 + i, new: b0 + j })
      i++; j++
      a = a0 + i; b = b0 + j
    } else if (score[scoreIndex + scoreStride]! >= score[scoreIndex + 1]!) i++
    else j++
  }
  pairByPosition(a, a1, b, b1)
  return pairs
}

/** The steps of compareTexts(). Run them in slices to keep a page responsive. */
export function* compareTextsInSteps(before: string, after: string, options: CompareTextsOptions = {}): Steps<TextDiff> {
  const limit = options.maxLength ?? textDiffMaxLength
  if (before.length > limit || after.length > limit) return { status: 'too-long', limit }
  const oldLines = yield* splitLines(before)
  const newLines = yield* splitLines(after)
  const id = createIds()
  const a = new Int32Array(oldLines.length), b = new Int32Array(newLines.length)
  for (let index = 0; index < a.length; index++) {
    a[index] = id(oldLines[index]!)
    if (index % 256 === 0) yield
  }
  for (let index = 0; index < b.length; index++) {
    b[index] = id(newLines[index]!)
    if (index % 256 === 0) yield
  }
  const matches = yield* matchSequences(a, b, true)
  matches.push([a.length, b.length, 0])
  const diff: ComparedTexts = { status: 'compared', changes: 0, removed: 0, added: 0, oldLines, newLines, blocks: [] }
  let old = 0, next = 0
  for (const [oldStart, newStart, count] of matches) {
    if (old < oldStart || next < newStart) {
      diff.changes++
      diff.removed += oldStart - old
      diff.added += newStart - next
      diff.blocks.push({ kind: 'change', pairs: yield* alignLines(oldLines, newLines, old, oldStart, next, newStart) })
    }
    if (count) diff.blocks.push({ kind: 'equal', old: oldStart, new: newStart, count })
    old = oldStart + count
    next = newStart + count
    yield
  }
  return diff
}

/**
 * Compares two texts line by line. Line endings and the way a letter is encoded do not count as changes.
 * Runs to the end at once, so call it outside the page's main thread for long texts.
 */
export function compareTexts(before: string, after: string, options?: CompareTextsOptions): TextDiff {
  return finish(compareTextsInSteps(before, after, options))
}

export interface TextDiffPart {
  text: string
  changed: boolean
}

function joinRange(tokens: readonly string[], start: number, end: number): string {
  if (start >= end) return ''
  let text = ''
  for (let i = start; i < end; i++) text += tokens[i]!
  return text
}

function trimmedLength(tokens: readonly string[], start: number, end: number): number {
  let sum = 0
  for (let i = start; i < end; i++) sum += tokens[i]!.trim().length
  return sum
}

/** Marks the words that differ between two lines. Undefined when the lines have too little in common, or are too long. */
export function compareWords(before: string, after: string): { old: TextDiffPart[]; new: TextDiffPart[] } | undefined {
  if (before.length > maxWordLine || after.length > maxWordLine) return undefined
  const oldTokens = tokenize(before), newTokens = tokenize(after)
  const id = createIds()
  const a = new Int32Array(oldTokens.length)
  for (let i = 0; i < oldTokens.length; i++) a[i] = id(oldTokens[i]!)
  const b = new Int32Array(newTokens.length)
  for (let i = 0; i < newTokens.length; i++) b[i] = id(newTokens[i]!)
  const matches = finish(matchSequences(a, b, false))
  matches.push([oldTokens.length, newTokens.length, 0])
  const result = { old: [] as TextDiffPart[], new: [] as TextDiffPart[] }
  const add = (parts: TextDiffPart[], text: string, changed: boolean) => {
    const last = parts.at(-1)
    if (last?.changed === changed) last.text += text
    else if (text) parts.push({ text, changed })
  }
  let old = 0, next = 0, common = 0
  for (const [oldStart, newStart, count] of matches) {
    add(result.old, joinRange(oldTokens, old, oldStart), true)
    add(result.new, joinRange(newTokens, next, newStart), true)
    old = oldStart + count
    next = newStart + count
    if (count) {
      const oldText = joinRange(oldTokens, oldStart, old)
      const inside = oldStart > 0 && newStart > 0 && old < oldTokens.length && next < newTokens.length
      // A space between two changed words belongs to the change.
      const changed = inside && oldText.trim() === ''
      add(result.old, oldText, changed)
      add(result.new, joinRange(newTokens, newStart, next), changed)
      common += trimmedLength(oldTokens, oldStart, old)
    }
  }
  const total = trimmedLength(oldTokens, 0, oldTokens.length) + trimmedLength(newTokens, 0, newTokens.length)
  return total > 0 && 2 * common / total >= minSimilarity ? result : undefined
}
