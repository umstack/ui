import { act, StrictMode, useRef } from 'react'
import { createPortal } from 'react-dom'
import { createRoot, hydrateRoot } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import {
  i18nContract,
  SAMPLE_DATE,
  SAMPLE_LIST,
  SAMPLE_NUMBER,
  SAMPLE_SORT_WORDS,
  type I18nContractState,
} from '../../core/test-support/i18n-contract.js'
import { uk } from '../../core/src/locales/uk.js'
import { Alert } from '../src/alert.js'
import { Carousel, CarouselSlide } from '../src/carousel.js'
import { DatePicker } from '../src/date-picker.js'
import { InputOTP } from '../src/input-otp.js'
import { Modal } from '../src/modal.js'
import { MoneyField } from '../src/money-field.js'
import { NumberInput } from '../src/number-input.js'
import { Pagination } from '../src/pagination.js'
import {
  I18nProvider,
  useCollator,
  useDateFormatter,
  useFilter,
  useI18n,
  useListFormatter,
  useLocale,
  useNumberFormatter,
  useRelativeTimeFormatter,
} from '../src/i18n.js'

const testGlobal = globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }
const runAct = async (fn: () => void | Promise<void>) => {
  testGlobal.IS_REACT_ACT_ENVIRONMENT = true
  try {
    await act(fn)
  } finally {
    delete testGlobal.IS_REACT_ACT_ENVIRONMENT
  }
}

function Probe({
  prefix,
  carouselLabels,
}: {
  prefix: string
  carouselLabels?: I18nContractState['carouselLabels']
}) {
  const ref = useRef<HTMLDivElement>(null)
  const localeInfo = useLocale(ref)
  const dateFmt = useDateFormatter({ dateStyle: 'medium', timeZone: 'UTC' })
  const numFmt = useNumberFormatter({ maximumFractionDigits: 2 })
  const listFmt = useListFormatter({ type: 'conjunction' })
  const relFmt = useRelativeTimeFormatter({ numeric: 'auto' })
  const collator = useCollator()
  const filter = useFilter()
  const key = (name: string) => (prefix ? `${prefix}-${name}` : name)

  return (
    <div ref={ref} data-i18n={prefix || 'outer'}>
      <output data-i18n={key('locale')}>{localeInfo.locale}</output>
      <output data-i18n={key('direction')}>{localeInfo.direction}</output>
      <output data-i18n={key('date')}>{dateFmt.format(SAMPLE_DATE)}</output>
      <output data-i18n={key('number')}>{numFmt.format(SAMPLE_NUMBER)}</output>
      <output data-i18n={key('list')}>{listFmt.format(SAMPLE_LIST)}</output>
      <output data-i18n={key('relative')}>{relFmt.format(-1, 'day')}</output>
      <output data-i18n={key('sorted')}>{[...SAMPLE_SORT_WORDS].sort(collator.compare).join(',')}</output>
      <output data-i18n={key('filter')}>{String(filter.contains('Café', 'cafe'))}</output>
      <Carousel label="Photos" labels={carouselLabels}>
        <CarouselSlide>Slide 1</CarouselSlide>
        <CarouselSlide>Slide 2</CarouselSlide>
      </Carousel>
    </div>
  )
}

function Harness({ state }: { state: I18nContractState }) {
  const inner = (
    <>
      <Probe prefix="" carouselLabels={state.carouselLabels} />
      {state.nested && (
        <I18nProvider {...state.nested}>
          <Probe prefix="nested" />
        </I18nProvider>
      )}
    </>
  )
  return state.provider ? <I18nProvider {...state.provider}>{inner}</I18nProvider> : inner
}

function SsrProbe() {
  const i18n = useI18n()
  return (
    <div>
      <span>{i18n.locale}</span>
      <span>{i18n.direction}</span>
      <span>{i18n.t('carousel.previous', 'Previous slide')}</span>
    </div>
  )
}

i18nContract('React', async (host, initial) => {
  const root = createRoot(host)
  const renderState = (state: I18nContractState) =>
    runAct(async () => {
      root.render(
        <StrictMode>
          <Harness state={state} />
        </StrictMode>,
      )
    })
  await renderState(initial)
  return {
    update: renderState,
    flush: () => runAct(async () => { await Promise.resolve() }),
    destroy: () => runAct(async () => { root.unmount() }),
  }
}, {
  renderSsr: async config => {
    await Promise.resolve()
    return renderToString(
      <I18nProvider {...config}>
        <SsrProbe />
      </I18nProvider>,
    )
  },
})

describe('React i18n hydration and caching', () => {
  it('hydrates without mismatch when no provider is present even if browser language differs from en', async () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    const host = document.createElement('div')
    document.body.append(host)
    try {
      const serverHtml = renderToString(<SsrProbe />)
      expect(serverHtml).toContain('en')

      host.innerHTML = serverHtml
      vi.stubGlobal('navigator', { ...navigator, language: 'uk-UA', languages: ['uk-UA'] })
      let root!: ReturnType<typeof hydrateRoot>
      await runAct(async () => {
        root = hydrateRoot(host, <SsrProbe />)
      })
      expect(errorSpy).not.toHaveBeenCalled()
      expect(host.textContent).toContain('uk-UA')
      await runAct(async () => { root.unmount() })
    } finally {
      errorSpy.mockRestore()
      vi.unstubAllGlobals()
      host.remove()
    }
  })

  it('returns cached formatter instances across re-renders', async () => {
    const seen: Intl.NumberFormat[] = []
    function CacheProbe({ tick }: { tick: number }) {
      const fmt = useNumberFormatter({ maximumFractionDigits: 2 })
      seen.push(fmt)
      return <span>{tick}</span>
    }
    const host = document.createElement('div')
    document.body.append(host)
    const root = createRoot(host)
    try {
      await runAct(async () => {
        root.render(<I18nProvider locale="uk" locales={[uk]}><CacheProbe tick={1} /></I18nProvider>)
      })
      await runAct(async () => {
        root.render(<I18nProvider locale="uk" locales={[uk]}><CacheProbe tick={2} /></I18nProvider>)
      })
      expect(seen.length).toBeGreaterThanOrEqual(2)
      expect(seen[0]).toBe(seen.at(-1))
    } finally {
      await runAct(async () => { root.unmount() })
      host.remove()
    }
  })
})

describe('React components localization and portaled RTL overlays', () => {
  it('localizes Modal, Alert, DatePicker, Pagination, InputOTP, NumberInput, and MoneyField in Ukrainian', async () => {
    const host = document.createElement('div')
    document.body.append(host)
    const root = createRoot(host)
    const onNumberChange = vi.fn()
    try {
      await runAct(async () => {
        root.render(
          <I18nProvider locale="uk" locales={[uk]}>
            <Modal aria-label="Вікно">
              <p>Вміст</p>
            </Modal>
            <Alert dismissible title="Увага">Деталі</Alert>
            <DatePicker defaultValue="2026-03-15" clearable />
            <Pagination total={5} showControls />
            <InputOTP length={4} />
            <NumberInput defaultValue="1 234,5" step={1} onValueChange={onNumberChange} />
            <MoneyField currency="UAH" defaultValue="1234.50" />
          </I18nProvider>,
        )
      })

      // Modal close label
      const modalClose = host.querySelector<HTMLButtonElement>('.modal-close-btn')
      expect(modalClose?.getAttribute('aria-label')).toBe('Закрити')

      // Alert dismiss label
      const alertClose = host.querySelector<HTMLButtonElement>('.alert-close')
      expect(alertClose?.getAttribute('aria-label')).toBe('Закрити сповіщення')

      // DatePicker Ukrainian labels, month title, and Monday-first weekdays
      const openCalendarBtn = host.querySelector<HTMLButtonElement>('.date-picker-selector-button')
      expect(openCalendarBtn?.getAttribute('aria-label')).toBe('Відкрити календар')
      expect(host.querySelector<HTMLButtonElement>('.date-picker-clear-btn')?.getAttribute('aria-label')).toBe('Очистити дату')
      await runAct(async () => {
        openCalendarBtn?.click()
      })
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
      await runAct(async () => {
        numSteppers[0]?.click()
      })
      expect(numInput.value).toBe('1235.5')
      expect(onNumberChange).toHaveBeenCalledWith('1235.5')

      // MoneyField Ukrainian labels and formatting
      const moneyRoot = host.querySelector('.money-field')!
      const moneyInput = moneyRoot.querySelector<HTMLInputElement>('input.money-field-input')!
      expect(moneyInput.getAttribute('aria-label')).toBe('Сума')
      expect(moneyInput.value).toContain(',50')
      expect(moneyRoot.querySelector('[data-money-step="1"]')?.getAttribute('aria-label')).toBe('Збільшити суму')
      expect(moneyRoot.querySelector('[data-money-step="-1"]')?.getAttribute('aria-label')).toBe('Зменшити суму')
    } finally {
      await runAct(async () => { root.unmount() })
      host.remove()
    }
  })

  it('steps Arabic-Indic digits in NumberInput under an Arabic locale', async () => {
    const host = document.createElement('div')
    document.body.append(host)
    const root = createRoot(host)
    const onNumberChange = vi.fn()
    try {
      await runAct(async () => {
        root.render(
          <I18nProvider locale="ar">
            <NumberInput defaultValue="١٢٫٥" step={1} onValueChange={onNumberChange} />
          </I18nProvider>,
        )
      })
      const numInput = host.querySelector<HTMLInputElement>('input.number-input')!
      const incButton = host.querySelector<HTMLButtonElement>('.number-input-stepper')!
      await runAct(async () => {
        incButton.click()
      })
      expect(numInput.value).toBe('13.5')
      expect(onNumberChange).toHaveBeenCalledWith('13.5')
    } finally {
      await runAct(async () => { root.unmount() })
      host.remove()
    }
  })

  it('sets dir="rtl" on portaled overlays inside an RTL I18nProvider while allowing explicit dir override', async () => {
    const host = document.createElement('div')
    document.body.append(host)
    const root = createRoot(host)
    function PortalHarness() {
      return (
        <I18nProvider locale="ar">
          {createPortal(
            <>
              <Modal id="portaled-rtl-modal" aria-label="RTL modal"><p>مرحبا</p></Modal>
              <Modal id="portaled-ltr-modal" dir="ltr" aria-label="LTR modal"><p>Hello</p></Modal>
            </>,
            document.body,
          )}
        </I18nProvider>
      )
    }
    try {
      await runAct(async () => {
        root.render(<PortalHarness />)
      })
      const rtlModal = document.getElementById('portaled-rtl-modal')
      const ltrModal = document.getElementById('portaled-ltr-modal')
      expect(rtlModal?.parentElement).toBe(document.body)
      expect(rtlModal?.getAttribute('dir')).toBe('rtl')
      expect(ltrModal?.getAttribute('dir')).toBe('ltr')
    } finally {
      await runAct(async () => { root.unmount() })
      host.remove()
    }
  })
})
