import { flushSync, mount, tick, unmount } from 'svelte'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { i18nContract } from '../../core/test-support/i18n-contract.js'
import I18nComponentsHarness from './I18nComponentsHarness.svelte'
import I18nHarness from './I18nHarness.svelte'

i18nContract('Svelte', (host, initial) => {
  const app = mount(I18nHarness, { target: host, props: { initial } })
  const flush = async () => {
    flushSync()
    await tick()
  }
  return {
    async update(next) {
      app.update(next)
      await flush()
    },
    flush,
    destroy: () => unmount(app),
  }
})

describe('Svelte components localization and RTL overlays', () => {
  let host: HTMLDivElement | undefined
  let app: ReturnType<typeof mount> | undefined

  afterEach(() => {
    if (app) {
      unmount(app)
      app = undefined
    }
    host?.remove()
    host = undefined
  })

  it('localizes Modal, Alert, DatePicker, Pagination, InputOTP, NumberInput, and MoneyField in Ukrainian', async () => {
    host = document.createElement('div')
    document.body.append(host)
    const onNumberChange = vi.fn()
    app = mount(I18nComponentsHarness, { target: host, props: { mode: 'uk', onNumberChange } })
    flushSync()
    await tick()

    // Modal close label
    expect(host.querySelector<HTMLButtonElement>('.modal-close-btn')?.getAttribute('aria-label')).toBe('Закрити')

    // Alert dismiss label
    expect(host.querySelector<HTMLButtonElement>('.alert-close')?.getAttribute('aria-label')).toBe('Закрити сповіщення')

    // DatePicker Ukrainian labels, month title, and Monday-first weekdays
    const openCalendarBtn = host.querySelector<HTMLButtonElement>('.date-picker-selector-button')
    expect(openCalendarBtn?.getAttribute('aria-label')).toBe('Відкрити календар')
    expect(host.querySelector<HTMLButtonElement>('.date-picker-clear-btn')?.getAttribute('aria-label')).toBe('Очистити дату')
    openCalendarBtn?.click()
    flushSync()
    await tick()
    const monthTitle = host.querySelector('.date-picker-calendar-title')?.textContent?.toLowerCase() ?? ''
    expect(monthTitle).toContain('берез')
    expect(monthTitle).toContain('2026')
    const weekdays = Array.from(host.querySelectorAll('.date-picker-calendar-weekday')).map(el => el.textContent?.toLowerCase())
    expect(weekdays).toHaveLength(7)
    expect(weekdays[0]).toMatch(/^пн/)
    expect(weekdays[6]).toMatch(/^нд/)
    const navButtons = host.querySelectorAll<HTMLButtonElement>('.date-picker-calendar-nav-button')
    expect(navButtons[0]?.getAttribute('aria-label')).toBe('Попередній місяць')
    expect(navButtons[1]?.getAttribute('aria-label')).toBe('Наступний місяць')

    // Pagination labels
    const pagination = host.querySelector('nav.pagination')
    expect(pagination?.getAttribute('aria-label')).toBe('Посторінкова навігація')
    expect(pagination?.querySelector('[data-control="previous"]')?.getAttribute('aria-label')).toBe('Попередня сторінка')
    expect(pagination?.querySelector('[data-control="next"]')?.getAttribute('aria-label')).toBe('Наступна сторінка')
    expect(pagination?.querySelector('[data-control="1"]')?.getAttribute('aria-label')).toBe('Сторінка 1')

    // InputOTP labels
    const otp = host.querySelector('.input-otp')
    expect(otp?.getAttribute('aria-label')).toBe('Одноразовий код')
    const otpCells = otp?.querySelectorAll<HTMLInputElement>('.input-otp-cell') ?? []
    expect(otpCells[0]?.getAttribute('aria-label')).toBe('Цифра 1 із 4')
    expect(otpCells[3]?.getAttribute('aria-label')).toBe('Цифра 4 із 4')

    // NumberInput Ukrainian stepping ('1 234,5' + 1 -> '1235.5') and localized stepper labels
    const numWrapper = host.querySelector('.number-input-wrapper:not(.money-field)')!
    const numInput = numWrapper.querySelector<HTMLInputElement>('input.number-input')!
    const numSteppers = numWrapper.querySelectorAll<HTMLButtonElement>('.number-input-stepper')
    expect(numSteppers[0]?.getAttribute('aria-label')).toBe('Збільшити значення')
    expect(numSteppers[1]?.getAttribute('aria-label')).toBe('Зменшити значення')
    numSteppers[0]?.click()
    flushSync()
    await tick()
    expect(numInput.value).toBe('1235.5')
    expect(onNumberChange).toHaveBeenCalledWith('1235.5')

    // MoneyField Ukrainian labels and formatting
    const moneyRoot = host.querySelector('.money-field')!
    const moneyInput = moneyRoot.querySelector<HTMLInputElement>('input.money-field-input')!
    expect(moneyInput.getAttribute('aria-label')).toBe('Сума')
    expect(moneyInput.value).toContain(',50')
    expect(moneyRoot.querySelector('[data-money-step="1"]')?.getAttribute('aria-label')).toBe('Збільшити суму')
    expect(moneyRoot.querySelector('[data-money-step="-1"]')?.getAttribute('aria-label')).toBe('Зменшити суму')
  })

  it('steps Arabic-Indic digits in NumberInput under an Arabic locale', async () => {
    host = document.createElement('div')
    document.body.append(host)
    const onNumberChange = vi.fn()
    app = mount(I18nComponentsHarness, { target: host, props: { mode: 'ar-number', onNumberChange } })
    flushSync()
    await tick()

    const numInput = host.querySelector<HTMLInputElement>('input.number-input')!
    const incButton = host.querySelector<HTMLButtonElement>('.number-input-stepper')!
    incButton.click()
    flushSync()
    await tick()
    expect(numInput.value).toBe('13.5')
    expect(onNumberChange).toHaveBeenCalledWith('13.5')
  })

  it('propagates dir="rtl" to overlays under an RTL I18nProvider while allowing explicit dir override', async () => {
    host = document.createElement('div')
    document.body.append(host)
    app = mount(I18nComponentsHarness, { target: host, props: { mode: 'ar-overlays' } })
    flushSync()
    await tick()

    const modals = host.querySelectorAll<HTMLDialogElement>('dialog.modal')
    expect(modals[0]?.getAttribute('dir')).toBe('rtl')
    expect(modals[1]?.getAttribute('dir')).toBe('ltr')
    expect(host.querySelector('dialog.drawer')?.getAttribute('dir')).toBe('rtl')
    expect(host.querySelector('dialog.alert-dialog')?.getAttribute('dir')).toBe('rtl')
    expect(host.querySelector('.popover')?.getAttribute('dir')).toBe('rtl')
    expect(host.querySelector('.tooltip')?.getAttribute('dir')).toBe('rtl')
    expect(host.querySelector('.dropdown')?.getAttribute('dir')).toBe('rtl')
    expect(host.querySelector('.toast-region')?.getAttribute('dir')).toBe('rtl')
    expect(host.querySelector('.date-picker-popover')?.getAttribute('dir')).toBe('rtl')
  })
})
