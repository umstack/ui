import { describe, expect, it } from 'vitest'
import { MoneyFieldState } from '../money-field.js'
import type { MoneyFieldOptions } from '../money-field.js'

const spaces = (text: string) => text.replace(/[\u00a0\u202f]/g, ' ')
const field = (options: MoneyFieldOptions = {}) => new MoneyFieldState('price', { locale: 'uk-UA', currency: 'UAH', ...options })
const shown = (state: MoneyFieldState) => [spaces(state.view.text), state.value]

describe('MoneyFieldState', () => {
  it('leaves typed text alone until the edit ends', () => {
    const state = field({ defaultValue: '1000' })
    expect(shown(state)).toEqual(['1 000,00', '1000.00'])
    expect(state.input('1234.5')).toEqual({ value: '1234.50' })
    expect(shown(state)).toEqual(['1234.5', '1234.50'])
    state.commit()
    expect(shown(state)).toEqual(['1 234,50', '1234.50'])
  })

  it('reports an empty value for unreadable text, never the previous amount', () => {
    const state = field({ defaultValue: '12.34' })
    expect(state.input('12,345')).toEqual({ value: '' })
    state.commit()
    expect(shown(state)).toEqual(['12,345', ''])
    expect(state.view.customValidity).toBe('Enter no more than 2 decimal places for UAH.')
    expect(state.step(1)).toEqual({})
    expect(state.input('12,34')).toEqual({ value: '12.34' })
  })

  it('keeps the text when a controlled owner accepts an unreadable or partial edit', () => {
    let options: MoneyFieldOptions = { locale: 'uk-UA', currency: 'UAH', value: '12.34' }
    const state = new MoneyFieldState('price', options)
    for (const [text, value] of [['12,345', ''], ['12,5', '12.50']] as const) {
      expect(state.input(text)).toEqual({ value })
      state.sync(options = { ...options, value })
      expect(shown(state)).toEqual([text, value])
    }
    state.sync({ ...options, value: '7' })
    expect(shown(state)).toEqual(['7,00', '7.00'])
  })

  it('restores an amount that a controlled owner rejects', () => {
    const state = field({ value: '5' })
    expect(state.input('9')).toEqual({ value: '9.00' })
    state.commit()
    expect(shown(state)).toEqual(['5,00', '5.00'])
  })

  it('shows an owner value that the currency cannot hold and submits nothing', () => {
    const state = field({ value: '10.505' })
    expect([...shown(state), state.view.customValidity]).toEqual(['10,505', '', 'Enter no more than 2 decimal places for UAH.'])
    expect(shown(field({ value: 'ten' }))).toEqual(['ten', ''])
  })

  it('keeps the amount when the currency changes and never rounds it', () => {
    const state = field({ currency: undefined, defaultCurrency: 'UAH', currencies: ['UAH', 'JPY', 'KWD'], defaultValue: '1500.00' })
    expect(state.selectCurrency('JPY')).toEqual({ currency: 'JPY', value: '1500' })
    expect(shown(state)).toEqual(['1 500', '1500'])
    expect(state.selectCurrency('KWD')).toEqual({ currency: 'KWD', value: '1500.000' })
    state.input('10,505')
    // 10.505 must not turn into ten thousand yen.
    expect(state.selectCurrency('JPY')).toEqual({ currency: 'JPY', value: '' })
    expect([...shown(state), state.view.error]).toEqual(['10,505', '', 'Enter a whole amount for JPY.'])
    expect(state.selectCurrency('KWD')).toEqual({ currency: 'KWD', value: '10.505' })
    expect(shown(state)).toEqual(['10,505', '10.505'])
    expect(state.selectCurrency('EUR')).toEqual({})
  })

  it('switches to an offered currency named in the text and refuses others', () => {
    const state = field({ currency: undefined, currencies: ['UAH', 'EUR', 'JPY'] })
    expect(state.input('€1,234.50')).toEqual({ currency: 'EUR', value: '1234.50' })
    state.commit()
    expect([...shown(state), state.currency]).toEqual(['1 234,50', '1234.50', 'EUR'])
    expect(state.input('£5')).toEqual({ value: '' })
    expect(state.view.customValidity).toBe('Enter an amount in UAH, EUR, JPY.')
    // Choosing a currency overrides the one named in unfinished text.
    state.input('€5,55')
    state.commit()
    state.input('₴5,555')
    expect(state.selectCurrency('JPY')).toEqual({ currency: 'JPY' })
    expect(state.view.text).toBe('5,555')
  })

  it('does not submit an amount in a currency the owner refused', () => {
    const state = field({ currencies: ['UAH', 'USD'] })
    expect(state.input('$5')).toEqual({ currency: 'USD', value: '5.00' })
    state.commit()
    expect([...shown(state), state.view.customValidity]).toEqual(['$5', '', 'Enter an amount in UAH, USD.'])
  })

  it('checks limits and negative amounts without changing what was typed', () => {
    const problem = (text: string, options: MoneyFieldOptions) => {
      const state = field(options)
      state.input(text)
      state.commit()
      return [state.value, spaces(state.view.customValidity)]
    }
    expect(problem('-1', {})).toEqual(['-1.00', 'Enter an amount of zero or more.'])
    expect(problem('-1', { allowNegative: true })).toEqual(['-1.00', ''])
    expect(problem('-6', { min: '-5' })).toEqual(['-6.00', 'Enter -5,00 ₴ or more.'])
    expect(problem('1000,01', { max: '1000' })).toEqual(['1000.01', 'Enter 1 000,00 ₴ or less.'])
    expect(problem('0,1', { min: '0.10', max: '0.1' })).toEqual(['0.10', ''])
  })

  it('steps exactly within the limits', () => {
    const state = field({ defaultValue: '0.10', step: '0.2', max: '0.45' })
    expect([state.step(1), state.step(1), state.step(1)]).toEqual([{ value: '0.30' }, { value: '0.45' }, {}])
    expect([state.step(-1), state.step(-1), state.step(-1)]).toEqual([{ value: '0.25' }, { value: '0.05' }, { value: '0.00' }])
  })

  it('announces a step or currency change only after the owner accepts it', () => {
    const options = { locale: 'en-US', currency: 'USD', value: '5' }
    const state = new MoneyFieldState('price', options)
    state.step(1)
    state.sync(options)
    expect(state.view.status).toBe('')
    state.sync({ ...options, value: '6.00' })
    expect(state.view.status).toBe('6.00 US dollars')
  })

  it('ignores edits while locked', () => {
    for (const lock of [{ disabled: true }, { readOnly: true }]) {
      const state = field({ ...lock, defaultValue: '5', currencies: ['UAH', 'USD'] })
      expect([state.input('9'), state.step(1), state.selectCurrency('USD')]).toEqual([{}, {}, {}])
      expect(state.value).toBe('5.00')
    }
  })
})
