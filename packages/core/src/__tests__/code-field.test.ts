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
    const outdented = indentCodeSelection(indented.value, indented.selectionStart, indented.selectionEnd, 2, true)
    expect(outdented.value).toBe('a\nb')
  })
})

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
    expect(view.lines.length).toBe(200)
    expect(view.lines[1]!.severity).toBe('error')
    expect(view.lines[1]!.diagnosticCount).toBe(2)
    expect(view.lines[4]!.severity).toBe('info')
    expect(view.errorCount).toBe(1)
    expect(view.warningCount).toBe(1)
    expect(view.invalid).toBe(true)

    expect(state.nextDiagnostic(1)?.line).toBe(2)
    expect(state.nextDiagnostic(1)?.column).toBe(10)
    expect(state.nextDiagnostic(1)?.line).toBe(5)
    expect(state.nextDiagnostic(-1)?.column).toBe(10)
  })
})
