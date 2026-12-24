import { describe, it, expect, beforeAll } from 'vitest'
import { UmInputOtp } from '../elements/um-input-otp.js'

beforeAll(() => {
  if (!customElements.get('um-input-otp')) {
    customElements.define('um-input-otp', UmInputOtp)
  }
})

describe('UmInputOtp', () => {
  it('renders 6 input cells by default', () => {
    const el = document.createElement('um-input-otp') as UmInputOtp
    document.body.appendChild(el)

    const wrapper = el.querySelector('.input-otp')
    expect(wrapper).toBeTruthy()
    const cells = el.querySelectorAll('.input-otp-cell')
    expect(cells.length).toBe(6)

    el.remove()
  })

  it('sets data-color', () => {
    const el = document.createElement('um-input-otp') as UmInputOtp
    el.setAttribute('color', 'success')
    document.body.appendChild(el)

    const wrapper = el.querySelector('.input-otp') as HTMLDivElement
    expect(wrapper.dataset.color).toBe('success')

    el.remove()
  })

  it('sets data-size', () => {
    const el = document.createElement('um-input-otp') as UmInputOtp
    el.setAttribute('size', 'sm')
    document.body.appendChild(el)

    const wrapper = el.querySelector('.input-otp') as HTMLDivElement
    expect(wrapper.dataset.size).toBe('sm')

    el.remove()
  })

  it('sets readonly state on all cells', () => {
    const el = document.createElement('um-input-otp') as UmInputOtp
    el.setAttribute('readonly', '')
    document.body.appendChild(el)

    const cells = el.querySelectorAll('.input-otp-cell') as NodeListOf<HTMLInputElement>
    cells.forEach((cell) => {
      expect(cell.readOnly).toBe(true)
    })

    el.remove()
  })

  it('cells have numeric input mode and first cell accepts full code length', () => {
    const el = document.createElement('um-input-otp') as UmInputOtp
    document.body.appendChild(el)

    const cells = Array.from(el.querySelectorAll<HTMLInputElement>('.input-otp-cell'))
    expect(cells[0]!.inputMode).toBe('numeric')
    expect(cells[0]!.maxLength).toBe(6)
    expect(cells.slice(1).every((cell) => cell.inputMode === 'numeric' && cell.maxLength === 1)).toBe(true)

    el.remove()
  })
})
