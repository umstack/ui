import { afterEach, describe, expect, it, vi } from 'vitest'
import { createSignal, flush, Show } from 'solid-js'
import { Portal, render } from '@solidjs/web'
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
import {
  I18nProvider,
  useCollator,
  useDateFormatter,
  useFilter,
  useListFormatter,
  useLocale,
  useNumberFormatter,
  useRelativeTimeFormatter,
} from '../src/i18n.js'
import { InputOTP } from '../src/input-otp.js'
import { Modal } from '../src/modal.js'
import { MoneyField } from '../src/money-field.js'
import { NumberInput } from '../src/number-input.js'
import { Pagination } from '../src/pagination.js'
import { Popover } from '../src/popover.js'
import { ToastRegion } from '../src/toast.js'

function Probe(props: { prefix: string; carouselLabels?: I18nContractState['carouselLabels'] }) {
  let el: HTMLDivElement | undefined
  const localeInfo = useLocale(() => el)
  const dateFmt = useDateFormatter({ dateStyle: 'medium', timeZone: 'UTC' })
  const numFmt = useNumberFormatter({ maximumFractionDigits: 2 })
  const listFmt = useListFormatter({ type: 'conjunction' })
  const relFmt = useRelativeTimeFormatter({ numeric: 'auto' })
  const collator = useCollator()
  const filter = useFilter()
  const key = (name: string) => (props.prefix ? `${props.prefix}-${name}` : name)

  return (
    <div ref={node => { el = node }} data-i18n={props.prefix || 'outer'}>
      <output data-i18n={key('locale')}>{localeInfo().locale}</output>
      <output data-i18n={key('direction')}>{localeInfo().direction}</output>
      <output data-i18n={key('date')}>{dateFmt().format(SAMPLE_DATE)}</output>
      <output data-i18n={key('number')}>{numFmt().format(SAMPLE_NUMBER)}</output>
      <output data-i18n={key('list')}>{listFmt().format(SAMPLE_LIST)}</output>
      <output data-i18n={key('relative')}>{relFmt().format(-1, 'day')}</output>
      <output data-i18n={key('sorted')}>{[...SAMPLE_SORT_WORDS].sort(collator().compare).join(',')}</output>
      <output data-i18n={key('filter')}>{String(filter().contains('Café', 'cafe'))}</output>
      <Carousel label="Photos" labels={props.carouselLabels}>
        <CarouselSlide>Slide 1</CarouselSlide>
        <CarouselSlide>Slide 2</CarouselSlide>
      </Carousel>
    </div>
  )
}

i18nContract('Solid', (host, initial) => {
  const [state, setState] = createSignal<I18nContractState>(initial)
  const dispose = render(() => {
    const content = () => (
      <>
        <Probe prefix="" carouselLabels={state().carouselLabels} />
        <Show when={state().nested}>
          {nested => (
            <I18nProvider
              locale={nested().locale}
              direction={nested().direction}
              locales={nested().locales}
              messages={nested().messages}
            >
              <Probe prefix="nested" />
            </I18nProvider>
          )}
        </Show>
      </>
    )
    return (
      <Show when={state().provider} fallback={content()}>
        {provider => (
          <I18nProvider
            locale={provider().locale}
            direction={provider().direction}
            locales={provider().locales}
            messages={provider().messages}
          >
            {content()}
          </I18nProvider>
        )}
      </Show>
    )
  }, host)

  const sync = async () => {
    flush()
    await Promise.resolve()
    flush()
  }

  return {
    async update(next) {
      setState(next)
      await sync()
    },
    flush: sync,
    destroy: dispose,
  }
})

describe('Solid connected components i18n', () => {
  let cleanups: (() => void)[] = []

  function mount(view: () => unknown) {
    const host = document.createElement('div')
    document.body.appendChild(host)
    const dispose = render(view as Parameters<typeof render>[0], host)
    flush()
    cleanups.push(() => {
      dispose()
      host.remove()
    })
    return host
  }

  afterEach(() => {
    while (cleanups.length) cleanups.pop()!()
    document.documentElement.removeAttribute('lang')
    document.documentElement.removeAttribute('dir')
  })

  it('localizes Modal, Alert, DatePicker, Pagination, InputOTP, and MoneyField in Ukrainian', () => {
    const host = mount(() => (
      <I18nProvider locale="uk" locales={[uk]}>
        <Modal>
          <p>Контент</p>
        </Modal>
        <Alert dismissible title="Увага">
          Повідомлення
        </Alert>
        <DatePicker defaultValue="2026-09-15" clearable />
        <Pagination total={10} defaultPage={5} showControls />
        <InputOTP length={4} />
        <MoneyField currency="UAH" defaultValue="1234.50" />
      </I18nProvider>
    ))

    // Modal
    expect(host.querySelector('.modal-close-btn')?.getAttribute('aria-label')).toBe('Закрити')

    // Alert
    expect(host.querySelector('.alert-close')?.getAttribute('aria-label')).toBe('Закрити сповіщення')

    // DatePicker
    expect(host.querySelector('.date-picker-clear-btn')?.getAttribute('aria-label')).toBe('Очистити дату')
    const openCalBtn = host.querySelector<HTMLButtonElement>('.date-picker-selector-button')!
    expect(openCalBtn.getAttribute('aria-label')).toBe('Відкрити календар')
    openCalBtn.click()
    flush()
    const navButtons = host.querySelectorAll('.date-picker-calendar-nav-button')
    expect(navButtons[0]?.getAttribute('aria-label')).toBe('Попередній місяць')
    expect(navButtons[1]?.getAttribute('aria-label')).toBe('Наступний місяць')
    expect(host.querySelector('.date-picker-calendar-title')?.textContent?.toLowerCase()).toContain('верес')
    expect(host.querySelector('.date-picker-calendar-weekday')?.textContent?.toLowerCase()).toContain('пн')

    // Pagination
    expect(host.querySelector('nav.pagination')?.getAttribute('aria-label')).toBe('Посторінкова навігація')
    expect(host.querySelector('[data-control="previous"]')?.getAttribute('aria-label')).toBe('Попередня сторінка')
    expect(host.querySelector('[data-control="next"]')?.getAttribute('aria-label')).toBe('Наступна сторінка')
    expect(host.querySelector('[data-control="5"]')?.getAttribute('aria-label')).toBe('Сторінка 5')

    // InputOTP
    expect(host.querySelector('.input-otp')?.getAttribute('aria-label')).toBe('Одноразовий код')
    const otpCells = host.querySelectorAll('.input-otp-cell')
    expect(otpCells[0]?.getAttribute('aria-label')).toBe('Цифра 1 із 4')
    expect(otpCells[3]?.getAttribute('aria-label')).toBe('Цифра 4 із 4')

    // MoneyField
    const moneyInput = host.querySelector<HTMLInputElement>('.money-field-input')!
    expect(moneyInput.getAttribute('aria-label')).toBe('Сума')
    expect(moneyInput.value).toContain(',50')
    expect(host.querySelector('[data-money-step="1"]')?.getAttribute('aria-label')).toBe('Збільшити суму')
    expect(host.querySelector('[data-money-step="-1"]')?.getAttribute('aria-label')).toBe('Зменшити суму')
  })

  it('steps localized numbers in NumberInput for Ukrainian and Arabic', () => {
    const onUkChange = vi.fn()
    const ukHost = mount(() => (
      <I18nProvider locale="uk" locales={[uk]}>
        <NumberInput value="1 234,5" onValueChange={onUkChange} />
      </I18nProvider>
    ))
    const ukSteppers = ukHost.querySelectorAll<HTMLButtonElement>('.number-input-stepper')
    expect(ukSteppers[0]?.getAttribute('aria-label')).toBe('Збільшити значення')
    expect(ukSteppers[1]?.getAttribute('aria-label')).toBe('Зменшити значення')
    ukSteppers[0]!.click()
    expect(onUkChange).toHaveBeenCalledWith('1235.5')

    const onArChange = vi.fn()
    const arHost = mount(() => (
      <I18nProvider locale="ar">
        <NumberInput value="١٢٫٥" onValueChange={onArChange} />
      </I18nProvider>
    ))
    const arIncrease = arHost.querySelector<HTMLButtonElement>('.number-input-stepper')!
    arIncrease.click()
    expect(onArChange).toHaveBeenCalledWith('13.5')
  })

  it('propagates dir="rtl" to portaled overlays inside I18nProvider locale="ar" and omits dir without provider', () => {
    const portalHost = document.createElement('div')
    document.body.appendChild(portalHost)
    cleanups.push(() => portalHost.remove())

    mount(() => (
      <I18nProvider locale="ar">
        <Portal mount={portalHost}>
          <Modal>
            <p>محتوى</p>
          </Modal>
          <Popover trigger="Open">
            <p>تفاصيل</p>
          </Popover>
          <ToastRegion />
        </Portal>
      </I18nProvider>
    ))

    expect(portalHost.querySelector('dialog.modal')?.getAttribute('dir')).toBe('rtl')
    expect(portalHost.querySelector('.popover')?.getAttribute('dir')).toBe('rtl')
    expect(portalHost.querySelector('.toast-region')?.getAttribute('dir')).toBe('rtl')

    const plainHost = mount(() => (
      <Modal>
        <p>Default English</p>
      </Modal>
    ))
    expect(plainHost.querySelector('dialog.modal')?.getAttribute('dir')).toBeNull()
    expect(plainHost.querySelector('.modal-close-btn')?.getAttribute('aria-label')).toBe('Close')
  })
})
