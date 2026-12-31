import { describe, expect, it } from 'vitest'
import {
  CodeFieldState,
  codeOffsetToPosition,
  codePositionToOffset,
  countCodeLines,
  indentCodeSelection,
} from '../code-field.js'

describe('code-field pure helpers', () => {
  it('counts lines accurately for empty, single, and multi-line text', () => {
    expect(countCodeLines('')).toBe(1)
    expect(countCodeLines('const a = 1')).toBe(1)
    expect(countCodeLines('a\nb\nc')).toBe(3)
    expect(countCodeLines('a\n')).toBe(2)
  })

  it('converts offsets and 1-based line/column positions in both directions', () => {
    const src = 'const назва = "Привіт"\nconst x = 1\nreturn x'
    const pos = codeOffsetToPosition(src, 25)
    expect(pos).toEqual({ line: 2, column: 3 })
    expect(codePositionToOffset(src, 2, 3)).toBe(25)
    expect(codePositionToOffset(src, 99, 99)).toBe(src.length)
  })

  it('indents and outdents single caret and multi-line selections', () => {
    expect(indentCodeSelection('abc', 0, 0, 2, false)).toEqual({
      value: '  abc',
      selectionStart: 2,
      selectionEnd: 2,
    })
    const indented = indentCodeSelection('a\nb', 0, 3, 2, false)
    expect(indented.value).toBe('  a\n  b')
    // The line after the selection is not part of it.
    expect(indentCodeSelection('a\nb', 0, 2, 2, false).value).toBe('  a\nb')
    const outdented = indentCodeSelection(indented.value, indented.selectionStart, indented.selectionEnd, 2, true)
    expect(outdented.value).toBe('a\nb')
  })
})

const press = (state: CodeFieldState, step: 1 | -1) => {
  const found = state.nextDiagnostic(step)
  if (found) state.jumpTo(found)
  return found
}

describe('CodeFieldState', () => {
  it('ranks diagnostic severities per line, cycles with nextDiagnostic, and handles large files', () => {
    const bigCode = Array.from({ length: 200 }, (_, i) => `line ${i + 1}`).join('\n')
    const state = new CodeFieldState('cf-1', {
      defaultValue: bigCode,
      language: 'json',
      diagnostics: [
        { line: 2, column: 4, message: 'Unused key', severity: 'warning' },
        { line: 2, column: 10, message: 'Unexpected token', severity: 'error' },
        { line: 5, message: 'Note', severity: 'info' },
      ],
    })
    const view = state.view
    expect(view.lineCount).toBe(200)
    expect(view.lineNumbers.split('\n').at(-1)).toBe('200')
    expect(view.markers).toEqual([
      { line: 2, severity: 'error', sign: '×', count: 2 },
      { line: 5, severity: 'info', sign: 'i', count: 1 },
    ])
    expect(view.errorCount).toBe(1)
    expect(view.warningCount).toBe(1)
    expect(view.invalid).toBe(true)

    expect(press(state, 1)?.line).toBe(2)
    expect(press(state, 1)?.column).toBe(10)
    expect(press(state, 1)?.line).toBe(5)
    expect(press(state, -1)?.column).toBe(10)
  })
  it('goes to the next problem after the caret, and never past the end of a shorter text', () => {
    const state = new CodeFieldState('cf', {
      defaultValue: 'a\nb\nc\nd',
      diagnostics: [{ line: 4, message: 'Fourth' }, { line: 2, message: 'Second' }, { line: 90, message: 'Gone' }],
    })
    state.setCursor(4)
    expect(press(state, 1)?.message).toBe('Fourth')
    expect(state.view.markers.map(marker => marker.line)).toEqual([4, 2])
    // Both problems end up at the same place, and still each gets its turn.
    expect(press(state, 1)?.message).toBe('Gone')
    expect(state.view.status).toBe('Moved to line 4, column 1. Gone')
    state.setCursor(4)
    expect(press(state, -1)?.message).toBe('Second')
  })

  it('announces the problems of a line once, when the caret comes to it', () => {
    const state = new CodeFieldState('cf', {
      defaultValue: 'один\nдва',
      diagnostics: [{ line: 2, column: 1, message: 'Зайва кома' }],
    })
    state.setCursor(5)
    expect(state.view.status).toContain('Зайва кома')
    state.setCursor(0)
    expect(state.view.status).toBe('')
  })

  it('keeps a text with 5,000 long lines and as many problems small enough to render on each key press', () => {
    const line = 'x'.repeat(400)
    const state = new CodeFieldState('cf', {
      defaultValue: Array.from({ length: 5000 }, () => line).join('\n'),
      diagnostics: Array.from({ length: 5000 }, (_, index) => ({ line: index + 1, message: 'Bad' })),
    })
    const { view } = state
    expect(view.lineCount).toBe(5000)
    expect(typeof view.lineNumbers).toBe('string')
    expect(view.diagnostics).toHaveLength(100)
    expect(view.moreDiagnostics).toContain('4900')
    expect(view.errorCount).toBe(5000)
  })

  it('reads a value with Windows line ends as the textarea shows it, and shows an error message without blocking', () => {
    const state = new CodeFieldState('cf', { value: 'a\r\nb', required: true, errorMessage: 'Server refused it' })
    expect(state.value).toBe('a\nb')
    expect(state.view.error).toBe('Server refused it')
    expect(state.validationMessage).toBe('')
  })
})
