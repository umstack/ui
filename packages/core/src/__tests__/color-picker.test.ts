import { describe, expect, it } from 'vitest'
import { ColorPickerState } from '../color-picker.js'

const brand = { value: '#006FEE', label: 'Brand blue' }

describe('ColorPickerState', () => {
  it('keeps the typed text while it is valid, invalid, and until the edit is finished', () => {
    const state = new ColorPickerState('c', { defaultValue: '#000' })
    expect(state.input('#f0')).toBeUndefined()
    expect(state.view).toMatchObject({ text: '#f0', value: '', error: '', customValidity: 'Enter a color such as #006fee.' })
    expect(state.input('#F00')).toBe('#ff0000')
    expect(state.view).toMatchObject({ text: '#F00', value: '#ff0000', customValidity: '' })
    state.commit()
    expect(state.view.text).toBe('#ff0000')
    state.input('redd')
    state.commit()
    state.showValidation()
    expect(state.view).toMatchObject({ text: 'redd', value: '', error: 'Enter a color such as #006fee.', describedBy: 'c-error' })
    // The last readable color stays visible next to the text that needs correcting.
    expect(state.view.paint).toBe('#ff0000')
  })

  it('asks a controlled owner, keeps the text it accepts, and restores a rejected color', () => {
    const state = new ColorPickerState('c', { value: '#000000' })
    expect(state.input('#fff')).toBe('#ffffff')
    expect(state.value).toBe('#000000')
    state.sync({ value: '#ffffff' })
    expect(state.view).toMatchObject({ text: '#fff', value: '#ffffff' })
    expect(state.input('red')).toBe('#ff0000')
    state.commit()
    expect(state.view).toMatchObject({ text: '#ffffff', value: '#ffffff' })
  })

  it('does not lose newer typing when an owner accepts an earlier color late', () => {
    const state = new ColorPickerState('c', { value: '' })
    state.input('#fff')
    state.input('#ffff0')
    state.sync({ value: '#ffffff' })
    expect(state.view.text).toBe('#ffff0')
    state.sync({ value: '#00ff00' })
    expect(state.view.text).toBe('#00ff00')
  })

  it('keeps opacity while the hue changes and refuses transparency unless enabled', () => {
    const state = new ColorPickerState('c', { defaultValue: '#ff000080', alpha: true })
    expect(state.view).toMatchObject({ nativeValue: '#ff0000', opacity: 50, opacityText: '50%' })
    expect(state.pick('#00ff00')).toBe('#00ff0080')
    expect(state.setOpacity(100)).toBe('#00ff00')
    const opaque = new ColorPickerState('c', { defaultValue: '#ff0000', swatches: ['#00f8', 'blue'] })
    expect(opaque.setOpacity(50)).toBeUndefined()
    expect(opaque.input('#ff000080')).toBeUndefined()
    expect(opaque.view.customValidity).toBe('Enter a color without transparency.')
    expect(opaque.view.swatches.map(swatch => swatch.value)).toEqual(['#0000ff'])
  })

  it('shows an unreadable owner value as an error and never submits it', () => {
    const state = new ColorPickerState('c', { value: 'corporate', validationBehavior: 'aria' })
    expect(state.view).toMatchObject({ text: 'corporate', value: '', paint: undefined, error: 'Enter a color such as #006fee.', customValidity: '' })
  })

  it('names the color by swatch and announces it only after the owner accepts', () => {
    const state = new ColorPickerState('c', { value: '', label: 'Accent', alpha: true, swatches: [brand, '#ff000080'] })
    expect(state.view.nativeLabel).toBe('Accent: Choose color, No color')
    expect(state.view.swatches.map(swatch => swatch.label)).toEqual(['Brand blue', '#ff0000, Opacity 50%'])
    const requested = state.select('#006fee')
    state.announce()
    expect(state.view.status).toBe('')
    state.sync({ value: requested, label: 'Accent', swatches: [brand] })
    expect(state.view.status).toBe('Brand blue, #006fee')
    expect(state.view.nativeLabel).toBe('Accent: Choose color, Brand blue, #006fee')
  })

  it('ignores every edit while disabled or read-only', () => {
    for (const lock of [{ disabled: true }, { readOnly: true }]) {
      const state = new ColorPickerState('c', { defaultValue: '#ff0000', alpha: true, ...lock })
      expect([state.input('blue'), state.pick('#0000ff'), state.select('blue'), state.setOpacity(10)]).toEqual(Array(4).fill(undefined))
      expect(state.view).toMatchObject({ text: '#ff0000', value: '#ff0000', locked: true, opacityLocked: true })
    }
  })
})
