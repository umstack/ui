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

describe('NaturalDateInputState texts', () => {
  const options = { locale: 'uk-UA', referenceDate: '2026-12-25' }

  it('treats the shown date as accepted again when an edit is undone', () => {
    const state = new NaturalDateInputState('ndi', { ...options, defaultValue: '2026-12-26' })
    const shown = state.view.text
    state.input(shown.slice(0, -1))
    state.input(shown)
    expect(state.view.pending).toBeUndefined()
    expect(state.view.customValidity).toBe('')
  })

  it('has nothing to confirm after typing and deleting in an empty field', () => {
    const state = new NaturalDateInputState('ndi', options)
    state.input('з')
    expect(state.hasDraft).toBe(true)
    state.input('')
    expect(state.hasDraft).toBe(false)
  })

  it('announces the interpretation and why it cannot be accepted', () => {
    const state = new NaturalDateInputState('ndi', { ...options, max: '2026-12-25' })
    state.input('завтра')
    expect(state.view.status).toContain('Interpreted as')
    expect(state.view.status).toContain('2026-12-25')
    state.input('завтр')
    expect(state.view.status).toBe('')
  })

  it('uses translated texts for every limit', () => {
    const labels = {
      beforeMin: (min: string) => `Не раніше ${min}`,
      afterMax: (max: string) => `Не пізніше ${max}`,
      unavailable: 'Недоступна',
    }
    const problem = (extra: object, text: string) => {
      const state = new NaturalDateInputState('ndi', { ...options, ...extra, labels })
      state.input(text)
      return state.view.pending?.problem
    }
    expect(problem({ min: '2026-12-27' }, 'завтра')).toBe('Не раніше 2026-12-27')
    expect(problem({ max: '2026-12-25' }, 'завтра')).toBe('Не пізніше 2026-12-25')
    expect(problem({ unavailableDates: ['2026-12-26'] }, 'завтра')).toBe('Недоступна')
    expect(problem({ isDateUnavailable: (iso: string) => iso === '2026-12-26' }, 'завтра')).toBe('Недоступна')
  })

  it('waits until the user leaves before it calls half-typed text an error', () => {
    const state = new NaturalDateInputState('ndi', { ...options, validationBehavior: 'aria' })
    state.input('завт')
    expect(state.view.error).toBe('')
    state.leave()
    expect(state.view.error).toContain('Could not understand')
    state.input('завтр')
    expect(state.view.error).toBe('')
  })

  it('shows the application error without blocking the form, like MoneyField', () => {
    const state = new NaturalDateInputState('ndi', { ...options, defaultValue: '2026-12-26', errorMessage: 'Taken' })
    expect(state.view.error).toBe('Taken')
    expect(state.view.customValidity).toBe('')
  })
})
