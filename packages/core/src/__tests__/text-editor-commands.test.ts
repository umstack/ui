import { describe, expect, it } from 'vitest'
import {
  clearFormats,
  copyRange,
  deleteRange,
  insertBlocks,
  linkAt,
  moveRange,
  outdentBlock,
  setLink,
  splitBlock,
  toggleList,
  toggleMark,
  type RichRange,
} from '../text-editor-commands.js'
import { parseRichText, renderRichText, richTextMarks } from '../text-editor-html.js'

const range = (startBlock: number, startOffset: number, endBlock = startBlock, endOffset = startOffset): RichRange => ({
  start: { block: startBlock, offset: startOffset },
  end: { block: endBlock, offset: endOffset },
})
const html = (edit: { blocks: Parameters<typeof renderRichText>[0] }) => renderRichText(edit.blocks)
const { strong } = richTextMarks

describe('text editor commands', () => {
  it('formats a selection over several paragraphs without splitting them, and takes it back', () => {
    const doc = parseRichText('<p>Перший абзац</p><p>Другий</p><p>Третій абзац</p>')
    const selection = range(0, 7, 2, 6)
    const bold = toggleMark(doc, selection, strong, 0)
    expect(html(bold)).toBe('<p>Перший <strong>абзац</strong></p><p><strong>Другий</strong></p><p><strong>Третій</strong> абзац</p>')
    expect(bold.applied).toBe(true)
    const plain = toggleMark(bold.blocks, selection, strong, strong)
    expect(html(plain)).toBe('<p>Перший абзац</p><p>Другий</p><p>Третій абзац</p>')
    expect(plain.applied).toBe(false)
  })

  it('removes bold from one word of a bold sentence only', () => {
    const doc = parseRichText('<p><strong>один два три</strong></p>')
    expect(html(toggleMark(doc, range(0, 5, 0, 8), strong, strong))).toBe('<p><strong>один </strong>два<strong> три</strong></p>')
  })

  it('makes all selected lines list items, skips a line the selection only touches, and takes them out again', () => {
    const doc = parseRichText('<p>a</p><p>b</p><p>c</p>')
    const list = toggleList(doc, range(0, 0, 2, 0), 'ul')
    expect(html(list)).toBe('<ul><li>a</li><li>b</li></ul><p>c</p>')
    expect(html(toggleList(list.blocks, range(1, 0), 'ul'))).toBe('<ul><li>a</li></ul><p>b</p><p>c</p>')
    expect(html(toggleList([], range(0, 0), 'ol'))).toBe('<ol><li><br></li></ol>')
  })

  it('changes the type of the whole list around the caret and keeps nested lists', () => {
    const doc = parseRichText('<ul><li>a<ul><li>b</li></ul></li><li>c</li></ul><p>d</p>')
    expect(html(toggleList(doc, range(2, 0), 'ol'))).toBe('<ol><li>a<ul><li>b</li></ul></li><li>c</li></ol><p>d</p>')
    expect(html(toggleList(doc, range(1, 0), 'ol'))).toBe('<ul><li>a<ol><li>b</li></ol></li><li>c</li></ul><p>d</p>')
  })

  it('leaves a nested list one level at a time on Enter in an empty item', () => {
    let edit = splitBlock(parseRichText('<ul><li>a<ul><li>b</li></ul></li></ul>'), range(1, 1))
    expect(html(edit)).toBe('<ul><li>a<ul><li>b</li><li><br></li></ul></li></ul>')
    edit = splitBlock(edit.blocks, edit.range)
    expect(html(edit)).toBe('<ul><li>a<ul><li>b</li></ul></li><li><br></li></ul>')
    edit = splitBlock(edit.blocks, edit.range)
    expect(html(edit)).toBe('<ul><li>a<ul><li>b</li></ul></li></ul><p><br></p>')
    expect(edit.range).toEqual(range(2, 0))
  })

  it('splits a formatted line at the caret, also when text is selected', () => {
    const doc = parseRichText('<p>Добрий <strong>день усім</strong></p>')
    const edit = splitBlock(doc, range(0, 7, 0, 12))
    expect(html(edit)).toBe('<p>Добрий </p><p><strong>усім</strong></p>')
    expect(edit.range).toEqual(range(1, 0))
  })

  it('takes a line out of its list and out of a quote', () => {
    expect(html(outdentBlock(parseRichText('<ol><li>a</li></ol>'), 0))).toBe('<p>a</p>')
    expect(html(outdentBlock(parseRichText('<blockquote><p>a</p></blockquote>'), 0))).toBe('<p>a</p>')
  })

  it('pastes a line inside a line, and several lines around the caret', () => {
    const doc = parseRichText('<ul><li>початок кінець</li></ul>')
    const inline = insertBlocks(doc, range(0, 8), parseRichText('<b>X</b>'))
    expect(html(inline)).toBe('<ul><li>початок <strong>X</strong>кінець</li></ul>')
    expect(inline.range).toEqual(range(0, 9))
    const lines = insertBlocks(parseRichText('<p>початок кінець</p>'), range(0, 8), parseRichText('<p>X</p><ol><li>Y</li></ol><p>Z</p>'))
    expect(html(lines)).toBe('<p>початок X</p><ol><li>Y</li></ol><p>Zкінець</p>')
    expect(lines.range).toEqual(range(2, 1))
    expect(html(insertBlocks([], range(0, 0), parseRichText('<ul><li>Y</li></ul>')))).toBe('<ul><li>Y</li></ul>')
  })

  it('joins the ends of a deleted selection over different blocks', () => {
    expect(html(deleteRange(parseRichText('<p>abc</p><p>x</p><ul><li>def</li></ul>'), range(0, 1, 2, 2)))).toBe('<p>af</p>')
  })

  it('moves dragged text forwards, backwards, and not into itself', () => {
    const doc = parseRichText('<p>один два</p><p>три</p>')
    const source = range(0, 5, 0, 8)
    const forward = moveRange(doc, source, { block: 1, offset: 3 }, copyRange(doc, source))!
    expect(html(forward)).toBe('<p>один </p><p>тридва</p>')
    expect(forward.range).toEqual(range(1, 6))
    const back = moveRange(doc, source, { block: 0, offset: 0 }, copyRange(doc, source))!
    expect(html(back)).toBe('<p>дваодин </p><p>три</p>')
    expect(moveRange(doc, source, { block: 0, offset: 6 }, copyRange(doc, source))).toBeUndefined()
  })

  it('links a selection without losing its formats, and finds, edits and removes the link', () => {
    const doc = parseRichText('<p>Дивіться <strong>розклад</strong> тут</p>')
    const linked = setLink(doc, range(0, 9, 0, 20), '/schedule')
    expect(html(linked)).toBe('<p>Дивіться <a href="/schedule"><strong>розклад</strong> тут</a></p>')
    const link = linkAt(linked.blocks, range(0, 12))!
    expect(link).toMatchObject({ href: '/schedule', text: 'розклад тут', range: range(0, 9, 0, 20) })
    expect(html(setLink(linked.blocks, link.range, '/new', 'новий'))).toBe('<p>Дивіться <a href="/new"><strong>новий</strong></a></p>')
    expect(html(setLink(linked.blocks, link.range, undefined))).toBe('<p>Дивіться <strong>розклад</strong> тут</p>')
    expect(linkAt(linked.blocks, range(0, 3))).toBeUndefined()
  })

  it('clears formats of the selection only, and of the line with a caret', () => {
    const doc = parseRichText('<p><strong>a</strong></p><p><em><a href="/x">bc</a></em></p>')
    expect(html(clearFormats(doc, range(1, 1, 1, 2)))).toBe('<p><strong>a</strong></p><p><a href="/x"><em>b</em></a>c</p>')
    expect(html(clearFormats(doc, range(0, 0)))).toBe('<p>a</p><p><a href="/x"><em>bc</em></a></p>')
  })
})
