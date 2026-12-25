import { blockText, CARET_HOLDER, mergeRuns } from './text-editor-html.js'
import type { RichBlock, RichListType, RichRun } from './text-editor-html.js'

/** A caret position: a block, and an offset in its text where a line break counts as one character. */
export interface RichPoint {
  block: number
  offset: number
}

export interface RichRange {
  start: RichPoint
  end: RichPoint
}

export interface RichEdit {
  blocks: RichBlock[]
  range: RichRange
  /** For toggles: the format is now on. */
  applied: boolean
}

export const isCollapsed = ({ start, end }: RichRange): boolean => start.block === end.block && start.offset === end.offset

const caret = (block: number, offset: number): RichRange => ({ start: { block, offset }, end: { block, offset } })
const emptyBlock = (): RichBlock => ({ list: [], quote: false, runs: [] })
const textLength = (block: RichBlock | undefined): number => block ? blockText(block).length : 0

/** Keeps a range inside a document that may have changed since the range was read. */
export function clampRange(blocks: readonly RichBlock[], range: RichRange): RichRange {
  const clamp = (point: RichPoint): RichPoint => {
    const block = Math.max(0, Math.min(point.block, blocks.length - 1))
    return { block, offset: Math.max(0, Math.min(point.offset, textLength(blocks[block]))) }
  }
  return { start: clamp(range.start), end: clamp(range.end) }
}

function sliceRuns(runs: readonly RichRun[], from: number, to = Number.POSITIVE_INFINITY): RichRun[] {
  const result: RichRun[] = []
  let position = 0
  for (const run of runs) {
    const text = run.text.slice(Math.max(0, from - position), Math.max(0, to - position))
    if (text) result.push({ ...run, text })
    position += run.text.length
  }
  return result
}

/** Changes the runs of the selected part of every block in the range. */
function mapRange(blocks: readonly RichBlock[], range: RichRange, change: (run: RichRun) => RichRun): RichBlock[] {
  return blocks.map((block, index) => {
    if (index < range.start.block || index > range.end.block) return block
    const from = index === range.start.block ? range.start.offset : 0
    const to = index === range.end.block ? range.end.offset : textLength(block)
    return {
      ...block,
      runs: mergeRuns([...sliceRuns(block.runs, 0, from), ...sliceRuns(block.runs, from, to).map(change), ...sliceRuns(block.runs, to)]),
    }
  })
}

function selectedRuns(blocks: readonly RichBlock[], range: RichRange): RichRun[] {
  const runs: RichRun[] = []
  mapRange(blocks, range, run => {
    if (run.text !== '\n') runs.push(run)
    return run
  })
  return runs
}

/** Switches a format on for the selection, or off when all of it has the format already. */
export function toggleMark(blocks: readonly RichBlock[], range: RichRange, mark: number, caretMarks: number): RichEdit {
  if (isCollapsed(range)) {
    // Nothing is selected: the format waits for the next typed character, inside an invisible one.
    const { block: index, offset } = range.start
    const block = blocks[index] ?? emptyBlock()
    const before = sliceRuns(block.runs, 0, offset)
    const holder: RichRun = { text: CARET_HOLDER, marks: caretMarks ^ mark }
    const href = [...before].pop()?.href
    const after = sliceRuns(block.runs, offset)
    if (href !== undefined && after[0]?.href === href) holder.href = href
    const next = [...blocks]
    next[index] = { ...block, runs: [...before, holder, ...after] }
    return { blocks: next, range: caret(index, offset + 1), applied: (holder.marks & mark) !== 0 }
  }
  const runs = selectedRuns(blocks, range)
  const applied = !runs.length || !runs.every(run => run.marks & mark)
  return {
    blocks: mapRange(blocks, range, run => ({ ...run, marks: applied ? run.marks | mark : run.marks & ~mark })),
    range,
    applied,
  }
}

/** Turns the selected lines into list items, changes the list type, or turns the items back into paragraphs. */
export function toggleList(blocks: readonly RichBlock[], range: RichRange, type: RichListType): RichEdit {
  const source = blocks.length ? blocks : [emptyBlock()]
  let first = range.start.block
  let last = Math.min(range.end.block, source.length - 1)
  // A selection that only touches the start of its last line does not include that line.
  if (last > first && range.end.offset === 0) last--
  const typeOf = (index: number) => source[index]!.list.at(-1)
  let applied = false
  for (let index = first; index <= last; index++) if (typeOf(index) !== type) applied = true
  const other = typeOf(first)
  const depth = source[first]!.list.length
  const wholeList = applied && first === last && other !== undefined
  if (wholeList) {
    // With only a caret in a list of the other type, the whole list changes and does not split.
    const sameList = (index: number) => (source[index]?.list.length ?? 0) >= depth && source[index]!.list[depth - 1] === other
    while (first > 0 && sameList(first - 1)) first--
    while (sameList(last + 1)) last++
  }
  const next = source.map((block, index): RichBlock => {
    if (index < first || index > last) return block
    if (!applied) return { ...block, list: [] }
    if (!block.list.length) return { ...block, list: [type] }
    const list = [...block.list]
    list[(wholeList ? depth : list.length) - 1] = type
    return { ...block, list }
  })
  return { blocks: next, range, applied }
}

/** Removes formats, links and quotes from the selection, or from the line of the caret. Lists stay. */
export function clearFormats(blocks: readonly RichBlock[], range: RichRange): RichEdit {
  const line = isCollapsed(range)
    ? { start: { block: range.start.block, offset: 0 }, end: { block: range.start.block, offset: textLength(blocks[range.start.block]) } }
    : range
  const cleared = mapRange(blocks, line, run => ({ text: run.text, marks: 0 })).map((block, index) =>
    index < line.start.block || index > line.end.block ? block : { ...block, quote: false })
  return { blocks: cleared, range, applied: false }
}

export interface RichLink {
  href: string
  text: string
  range: RichRange
}

/** The link around the start of the range. */
export function linkAt(blocks: readonly RichBlock[], { start }: RichRange): RichLink | undefined {
  const block = blocks[start.block]
  if (!block) return
  let position = 0
  let link: { href: string; from: number; to: number } | undefined
  for (const run of block.runs) {
    const end = position + run.text.length
    if (link && link.href === run.href && link.to === position) link.to = end
    else {
      if (link && start.offset >= link.from && start.offset <= link.to) break
      link = run.href === undefined ? undefined : { href: run.href, from: position, to: end }
    }
    position = end
  }
  if (!link || start.offset < link.from || start.offset > link.to) return
  return {
    href: link.href,
    text: blockText(block).slice(link.from, link.to),
    range: { start: { block: start.block, offset: link.from }, end: { block: start.block, offset: link.to } },
  }
}

export function rangeText(blocks: readonly RichBlock[], range: RichRange): string {
  return blocks.slice(range.start.block, range.end.block + 1).map((block, index, all) =>
    blockText(block).slice(index === 0 ? range.start.offset : 0, index === all.length - 1 ? range.end.offset : undefined),
  ).join('\n')
}

/** Links the range. Other text replaces it, the same text keeps its formats. An undefined address removes the link. */
export function setLink(blocks: readonly RichBlock[], range: RichRange, href: string | undefined, text?: string): RichEdit {
  const change = (run: RichRun): RichRun => {
    const { href: _, ...plain } = run
    return href === undefined ? plain : { ...plain, href }
  }
  if (text === undefined || (!isCollapsed(range) && text === rangeText(blocks, range))) {
    const next = mapRange(blocks, range, change)
    return { blocks: next, range: { start: range.end, end: range.end }, applied: href !== undefined }
  }
  const marks = selectedRuns(blocks, range)[0]?.marks ?? 0
  const run: RichRun = { text, marks, ...(href === undefined ? {} : { href }) }
  return { ...insertBlocks(blocks, range, [{ list: [], quote: false, runs: [run] }]), applied: true }
}

export function deleteRange(blocks: readonly RichBlock[], range: RichRange): RichEdit {
  if (isCollapsed(range)) return { blocks: [...blocks], range, applied: false }
  const { start, end } = range
  const joined: RichBlock = {
    ...blocks[start.block]!,
    runs: mergeRuns([...sliceRuns(blocks[start.block]!.runs, 0, start.offset), ...sliceRuns(blocks[end.block]!.runs, end.offset)]),
  }
  return {
    blocks: [...blocks.slice(0, start.block), joined, ...blocks.slice(end.block + 1)],
    range: { start, end: start },
    applied: false,
  }
}

/** Replaces the range with other content and puts the caret after it. */
export function insertBlocks(blocks: readonly RichBlock[], range: RichRange, inserted: readonly RichBlock[]): RichEdit {
  const cleared = deleteRange(blocks.length ? blocks : [emptyBlock()], range)
  if (!inserted.length) return cleared
  const { block: index, offset } = cleared.range.start
  const target = cleared.blocks[index]!
  const before = sliceRuns(target.runs, 0, offset)
  const after = sliceRuns(target.runs, offset)
  const pasted = inserted.map((block): RichBlock => ({
    // Plain lines pasted into a list or a quote become part of it.
    list: block.list.length ? block.list : target.list,
    quote: block.quote || target.quote,
    runs: block.runs,
  }))
  const joinsStart = !inserted[0]!.list.length || (!before.length && !target.list.length)
  if (joinsStart && before.length) pasted[0] = { ...target, runs: mergeRuns([...before, ...pasted[0]!.runs]) }
  else if (before.length) pasted.unshift({ ...target, runs: before })
  const last = pasted.length - 1
  const end = textLength(pasted[last])
  if (after.length) pasted[last] = { ...pasted[last]!, runs: mergeRuns([...pasted[last]!.runs, ...after]) }
  return {
    blocks: [...cleared.blocks.slice(0, index), ...pasted, ...cleared.blocks.slice(index + 1)],
    range: caret(index + last, end),
    applied: true,
  }
}

/** Enter: starts a new line, and leaves a list or a quote from an empty one. */
export function splitBlock(blocks: readonly RichBlock[], range: RichRange): RichEdit {
  const cleared = deleteRange(blocks.length ? blocks : [emptyBlock()], range)
  const { block: index, offset } = cleared.range.start
  const block = cleared.blocks[index]!
  if (!textLength(block) && (block.list.length || block.quote)) return outdentBlock(cleared.blocks, index)
  const next = [...cleared.blocks]
  next.splice(index, 1, { ...block, runs: sliceRuns(block.runs, 0, offset) }, { ...block, runs: sliceRuns(block.runs, offset) })
  return { blocks: next, range: caret(index + 1, 0), applied: true }
}

/** Moves a line one list level out, then out of a quote. Undefined when it is a plain paragraph. */
export function outdentBlock(blocks: readonly RichBlock[], index: number): RichEdit {
  const next = [...blocks]
  const block = next[index]!
  next[index] = block.list.length ? { ...block, list: block.list.slice(0, -1) } : { ...block, quote: false }
  return { blocks: next, range: caret(index, 0), applied: false }
}

/** Moves the source range to another place in the document. */
export function moveRange(blocks: readonly RichBlock[], source: RichRange, target: RichPoint, content: readonly RichBlock[]): RichEdit | undefined {
  const after = (a: RichPoint, b: RichPoint) => a.block > b.block || (a.block === b.block && a.offset >= b.offset)
  const at = { start: target, end: target }
  if (after(target, source.end)) {
    const inserted = insertBlocks(blocks, at, content)
    const removed = deleteRange(inserted.blocks, source)
    const { block, offset } = inserted.range.start
    const sameBlock = block === source.end.block
    return {
      ...removed,
      range: caret(
        block - (source.end.block - source.start.block),
        sameBlock ? source.start.offset + offset - source.end.offset : offset,
      ),
      applied: true,
    }
  }
  // Dropped inside itself, the text stays where it is.
  return after(source.start, target) ? insertBlocks(deleteRange(blocks, source).blocks, at, content) : undefined
}

export function copyRange(blocks: readonly RichBlock[], { start, end }: RichRange): RichBlock[] {
  return blocks.slice(start.block, end.block + 1).map((block, index, all) => ({
    ...block,
    runs: sliceRuns(block.runs, index === 0 ? start.offset : 0, index === all.length - 1 ? end.offset : undefined),
  }))
}
