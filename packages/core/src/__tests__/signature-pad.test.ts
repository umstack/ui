import { describe, expect, it } from 'vitest'
import { formatSignature } from '../signature.js'
import { SignaturePadState } from '../signature-pad.js'

const typed = (name: string) => formatSignature({ kind: 'typed', name })
const dot = 'M1 1L1.1 1'
const drawn = formatSignature({ kind: 'drawn', path: dot })
const draw = (state: SignaturePadState) => {
  state.startStroke(1, 1)
  return state.endStroke()
}

describe('SignaturePadState', () => {
  it('undoes strokes, one typing session, a clear, and a switch between drawing and typing', () => {
    const state = new SignaturePadState('s')
    draw(state)
    draw(state)
    expect(state.view.path).toBe(dot + dot)
    state.input('O')
    state.input('Olena')
    expect(state.view).toMatchObject({ name: 'Olena', path: '', canUndo: true })
    state.finishTyping()
    expect(state.clear()).toBe('')
    expect(state.clear()).toBeUndefined()
    expect(state.undo()).toBe(typed('Olena'))
    expect(state.undo()).toBe(formatSignature({ kind: 'drawn', path: dot + dot }))
    expect(state.undo()).toBe(drawn)
    expect(state.undo()).toBe('')
    expect(state.undo()).toBeUndefined()
    expect(state.view.canUndo).toBe(false)
  })

  it('asks a controlled owner, and undoes only what it accepted', () => {
    const state = new SignaturePadState('s', { value: '' })
    expect(draw(state)).toBe(drawn)
    expect([state.value, state.view.canUndo]).toEqual(['', false])
    state.sync({ value: drawn })
    expect([state.value, state.view.canUndo]).toEqual([drawn, true])
    expect(state.undo()).toBe('')
    state.sync({ value: '' })
    expect(state.view.canUndo).toBe(false)
    state.sync({ value: typed('Someone else') })
    expect([state.view.text, state.view.canUndo]).toEqual(['Someone else', false])
  })

  it('keeps typed text while a controlled owner answers and restores a rejected name afterwards', () => {
    const state = new SignaturePadState('s', { value: '' })
    state.input('O')
    expect(state.view).toMatchObject({ text: 'O', name: '' })
    state.sync({ value: typed('O') })
    state.input('Ol')
    state.sync({ value: typed('Ol') })
    state.input('Ole')
    state.finishTyping()
    expect(state.view.text).toBe('Ol')
    expect(state.undo()).toBe('')
  })

  it('keeps a drawing when only spaces are typed, and drops a stroke when the pad is locked', () => {
    const state = new SignaturePadState('s', { defaultValue: drawn })
    expect(state.input('  ')).toBeUndefined()
    expect(state.value).toBe(drawn)
    state.startStroke(1, 1)
    state.sync({ defaultValue: drawn, readOnly: true })
    expect(state.endStroke()).toBeUndefined()
    expect([draw(state), state.input('A'), state.clear()]).toEqual([undefined, undefined, undefined])
  })
})
