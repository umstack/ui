import { describe, expect, it } from 'vitest'
import { DurationFieldState } from '../duration-field.js'
import { parseDurationText, parseIsoDuration } from '../duration.js'

describe('duration text', () => {
  it('reads whole minutes from seconds and weeks, and nothing it would have to round', () => {
    expect(parseIsoDuration('PT3600S')).toBe(60)
    expect(parseIsoDuration('PT1H0M0S')).toBe(60)
    expect(parseIsoDuration('P1W')).toBe(10080)
    for (const text of ['PT90S', 'PT1H30M15S', 'P1M', 'P1Y', 'P', 'P1DT', 'PT1.5H', `PT${Number.MAX_SAFE_INTEGER}H`]) {
      expect(parseIsoDuration(text), text).toBeUndefined()
    }
  })

  it('reads clock and unit text only when it is complete', () => {
    expect(parseDurationText('1:03')).toBe(63)
    for (const text of ['1:3', '1:60', '1:', 'h', '999999999999999999:00', '1.5 h']) expect(parseDurationText(text), text).toBeUndefined()
    expect(parseDurationText('2 години 5 хвилин')).toBe(125)
    expect(parseDurationText('1 год. 30 хв.')).toBe(90)
  })
})

describe('DurationFieldState', () => {
  const texts = (state: DurationFieldState) => [state.view.hoursText, state.view.minutesPartText]

  it('leaves the hours alone while minutes above 59 are typed and corrected', () => {
    const state = new DurationFieldState('df', { defaultValue: 'PT1H' })
    for (const text of ['9', '90', '9', '']) {
      state.inputPart('minutes', text)
      expect(texts(state)).toEqual(['1', text])
    }
    expect(state.minutes).toBe(60)
    state.inputPart('minutes', '90')
    expect(state.value).toBe('PT2H30M')
    state.commit()
    expect(texts(state)).toEqual(['2', '30'])
  })

  it('keeps the typed text while a controlled owner accepts every change', () => {
    let options = { value: 'PT1H' }
    const state = new DurationFieldState('df', options)
    const type = (part: 'hours' | 'minutes', text: string) => {
      const change = state.inputPart(part, text)
      if (change.changed) state.sync(options = { ...options, value: change.value })
      return change
    }
    type('minutes', '')
    expect(texts(state)).toEqual(['1', ''])
    type('minutes', '5')
    expect(texts(state)).toEqual(['1', '5'])
    expect(type('hours', 'x')).toMatchObject({ changed: true, value: '', minutes: null })
    expect(texts(state)).toEqual(['x', '5'])
    state.showValidation()
    expect(state.view.error).toBe('Enter a valid duration.')
    // A value the person did not ask for replaces the text.
    state.sync({ value: 'PT3H' })
    expect(texts(state)).toEqual(['3', '00'])
  })

  it('takes a pasted or typed clock time as the whole duration', () => {
    const state = new DurationFieldState('df', { defaultValue: 'PT5H' })
    for (const text of ['1', '1:', '1:3']) state.inputPart('hours', text)
    expect(state.minutes).toBeNull()
    expect(state.inputPart('hours', '1:30')).toMatchObject({ value: 'PT1H30M', minutes: 90 })
    expect(texts(state)).toEqual(['1:30', '00'])
    state.commit()
    expect(texts(state)).toEqual(['1', '30'])
  })

  it('reports a stored value it cannot show instead of an empty field', () => {
    for (const locked of [{}, { readOnly: true }]) {
      const { view } = new DurationFieldState('df', { defaultValue: 'PT1H30M15S', clearable: true, ...locked })
      expect(view.error).toContain('PT1H30M15S')
      expect(!!view.customValidity).toBe(!('readOnly' in locked))
      expect([view.value, view.minutesText]).toEqual(['', ''])
    }
    const state = new DurationFieldState('df', { defaultValue: 'PT90S' })
    state.inputPart('minutes', '2')
    expect([state.view.error, state.value]).toEqual(['', 'PT2M'])
  })

  it('rejects a duration too long to count exactly', () => {
    const state = new DurationFieldState('df')
    state.inputPart('hours', String(Number.MAX_SAFE_INTEGER))
    state.showValidation()
    expect([state.value, state.minutes, state.view.error]).toEqual(['', null, 'Enter a valid duration.'])
  })

  it('steps from an empty field to the minimum and never to a forbidden zero', () => {
    const empty = new DurationFieldState('df', { min: 'PT15M', max: 'PT1H', step: 5 })
    expect(empty.stepPart('minutes', 1).minutes).toBe(15)
    expect(empty.stepPart('hours', 1).minutes).toBe(60)
    const positive = new DurationFieldState('df', { defaultMinutes: 15, step: 15, allowZero: false })
    expect(positive.stepPart('minutes', -1)).toMatchObject({ changed: false, minutes: 15 })
    expect(positive.stepTotal(-60).minutes).toBe(15)
    expect(new DurationFieldState('df', { allowZero: false, step: 5 }).stepPart('minutes', -1).minutes).toBe(5)
  })

  it('announces that it was cleared, not the name of the button', () => {
    const state = new DurationFieldState('df', { defaultMinutes: 5 })
    state.clear()
    expect(state.view.status).toBe('Duration cleared.')
  })
})
