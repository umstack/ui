import { describe, expect, it } from 'vitest'
import { NaturalDateInputState } from '../natural-date-input.js'

describe('NaturalDateInputState', () => {
  it('shows a visible interpretation before accepting and only commits on accept', () => {
    const state = new NaturalDateInputState('ndi', {
      locale: 'uk-UA',
      referenceDate: '2026-12-25',
    })
    state.input('завтра')
    expect(state.value).toBe('')
    expect(state.view.pending?.iso).toBe('2026-12-26')
    expect(state.view.pending?.canAccept).toBe(true)

    const result = state.accept()
    expect(result).toEqual({ accepted: true, value: '2026-12-26' })
    expect(state.value).toBe('2026-12-26')
    expect(state.view.pending).toBeUndefined()
    expect(state.view.text).toContain('2026')
  })

  it('blocks acceptance when the interpreted date violates min, max, or unavailableDates', () => {
    const state = new NaturalDateInputState('ndi', {
      locale: 'en-US',
      referenceDate: '2026-12-25',
      min: '2026-12-27',
      unavailableDates: ['2026-12-28'],
    })
    state.input('tomorrow')
    expect(state.view.pending?.iso).toBe('2026-12-26')
    expect(state.view.pending?.canAccept).toBe(false)
    expect(state.view.pending?.problem).toContain('2026-12-27')
    expect(state.accept()).toEqual({ accepted: false })
    expect(state.value).toBe('')

    state.input('2026-12-28')
    expect(state.view.pending?.canAccept).toBe(false)
    expect(state.view.pending?.problem).toContain('unavailable')
  })

  it('cancels unaccepted drafts without mutating the committed value and respects controlled owners', () => {
    const state = new NaturalDateInputState('ndi', {
      locale: 'en-US',
      referenceDate: '2026-12-25',
      value: '2026-01-15',
    })
    state.input('tomorrow')
    expect(state.view.pending?.iso).toBe('2026-12-26')
    state.cancel()
    expect(state.view.pending).toBeUndefined()
    expect(state.value).toBe('2026-01-15')

    state.input('tomorrow')
    const requested = state.accept()
    expect(requested).toEqual({ accepted: true, value: '2026-12-26' })
    // Controlled owner has not updated value yet.
    expect(state.value).toBe('2026-01-15')
    state.sync({ locale: 'en-US', referenceDate: '2026-12-25', value: '2026-12-26' })
    expect(state.value).toBe('2026-12-26')
    expect(state.view.pending).toBeUndefined()
  })
})
