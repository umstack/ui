import { createRoot, ref } from '@remix-run/component'
import type { Handle, RemixNode } from '@remix-run/component'
import { renderToString } from '@remix-run/component/server'
import { afterEach, describe, expect, it } from 'vitest'
import { uk } from '@umstack/core/locales/uk'
import {
  i18nContract,
  SAMPLE_DATE,
  SAMPLE_LIST,
  SAMPLE_NUMBER,
  SAMPLE_SORT_WORDS,
  type I18nContractState,
} from '../../../core/test-support/i18n-contract.js'
import { Alert } from '../alert.js'
import { AlertDialog } from '../alert-dialog.js'
import { Autocomplete } from '../autocomplete.js'
import { Carousel, CarouselSlide } from '../carousel.js'
import { CommandPalette } from '../command-palette.js'
import { DatePicker } from '../date-picker.js'
import { Drawer } from '../drawer.js'
import { Dropdown } from '../dropdown.js'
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
} from '../i18n.js'
import { InputOTP } from '../input-otp.js'
import { Kanban } from '../kanban.js'
import { Modal } from '../modal.js'
import { MoneyField } from '../money-field.js'
import { NumberInput } from '../number-input.js'
import { Pagination } from '../pagination.js'
import { PhoneField } from '../phone-field.js'
import { Popover } from '../popover.js'
import { FeatureHint, ProductTour } from '../product-tour.js'
import { ToastRegion } from '../toast.js'
import { Tooltip } from '../tooltip.js'
import { TreeSelect } from '../tree-select.js'

interface ProbeProps {
  prefix: string
  carouselLabels?: I18nContractState['carouselLabels']
}

function Probe(handle: Handle<ProbeProps>) {
  let hostEl: HTMLDivElement | undefined
  const localeInfo = useLocale(handle, () => hostEl)
  const dateFmt = useDateFormatter(handle, { dateStyle: 'medium', timeZone: 'UTC' })
  const numFmt = useNumberFormatter(handle, { maximumFractionDigits: 2 })
  const listFmt = useListFormatter(handle, { type: 'conjunction' })
  const relFmt = useRelativeTimeFormatter(handle, { numeric: 'auto' })
  const collator = useCollator(handle)
  const filter = useFilter(handle)

  const bindHost = ref<HTMLDivElement>((node, signal) => {
    hostEl = node
    signal.addEventListener('abort', () => { hostEl = undefined }, { once: true })
  })

  return () => {
    const { prefix, carouselLabels } = handle.props
    const key = (name: string) => (prefix ? `${prefix}-${name}` : name)
    const info = localeInfo()
    return (
      <div data-i18n={prefix || 'outer'} mix={bindHost}>
        <output data-i18n={key('locale')}>{info.locale}</output>
        <output data-i18n={key('direction')}>{info.direction}</output>
        <output data-i18n={key('date')}>{dateFmt().format(SAMPLE_DATE)}</output>
        <output data-i18n={key('number')}>{numFmt().format(SAMPLE_NUMBER)}</output>
        <output data-i18n={key('list')}>{listFmt().format(SAMPLE_LIST)}</output>
        <output data-i18n={key('relative')}>{relFmt().format(-1, 'day')}</output>
        <output data-i18n={key('sorted')}>{[...SAMPLE_SORT_WORDS].sort(collator().compare).join(',')}</output>
        <output data-i18n={key('filter')}>{String(filter().contains('Café', 'cafe'))}</output>
        <Carousel label="Photos" labels={carouselLabels}>
          <CarouselSlide>Slide 1</CarouselSlide>
          <CarouselSlide>Slide 2</CarouselSlide>
        </Carousel>
      </div>
    )
  }
}

function Harness(handle: Handle<{ state: I18nContractState }>) {
  return () => {
    const { state } = handle.props
    const content = (
      <>
        <Probe prefix="" carouselLabels={state.carouselLabels} />
        {state.nested && (
          <I18nProvider {...state.nested}>
            <Probe prefix="nested" />
          </I18nProvider>
        )}
      </>
    )
    return state.provider ? <I18nProvider {...state.provider}>{content}</I18nProvider> : content
  }
}

function SsrProbe(handle: Handle) {
  const i18n = useI18n(handle)
  return () => {
    const ctx = i18n()
    return (
      <div>
        <span>{ctx.locale}</span>
        <span>{ctx.direction}</span>
        <span>{ctx.t('carousel.previous', 'Previous slide')}</span>
      </div>
    )
  }
}

i18nContract('Remix', (host, initial) => {
  const root = createRoot(host)
  root.render(<Harness state={initial} />)
  root.flush()
  const flush = async () => {
    await Promise.resolve()
    root.flush()
    await Promise.resolve()
    root.flush()
  }
  return {
    async update(next) {
      root.render(<Harness state={next} />)
      root.flush()
      await flush()
    },
    flush,
    destroy: () => root.dispose(),
  }
}, {
  renderSsr: config => renderToString(
    <I18nProvider {...config}>
      <SsrProbe />
    </I18nProvider>,
  ),
})

describe('Remix component localization', () => {
  let host: HTMLDivElement | undefined
  let root: ReturnType<typeof createRoot> | undefined

  function mount(node: RemixNode) {
    host = document.createElement('div')
    document.body.appendChild(host)
    root = createRoot(host)
    root.render(node)
    root.flush()
    return host
  }

  afterEach(() => {
    root?.dispose()
    root = undefined
    host?.remove()
    host = undefined
  })

  it('localizes Modal, Alert, DatePicker, Pagination, InputOTP, and MoneyField under Ukrainian provider', () => {
    const container = mount(
      <I18nProvider locale="uk" locales={[uk]}>
        <Modal aria-label="Dialog">Body</Modal>
        <Alert setup={{ dismissible: true }} title="Notice">Details</Alert>
        <DatePicker value="2026-09-15" />
        <Pagination total={5} showControls />
        <InputOTP length={4} />
        <MoneyField currency="UAH" defaultValue="1234.50" />
      </I18nProvider>,
    )

    expect(container.querySelector('.modal-close-btn')!.getAttribute('aria-label')).toBe(uk.messages['dialog.close'])
    expect(container.querySelector('.alert-close')!.getAttribute('aria-label')).toBe(uk.messages['alert.dismiss'])

    expect(container.querySelector('.date-picker-selector-button')!.getAttribute('aria-label')).toBe(uk.messages['date.openCalendar'])
    expect(container.querySelector('.date-picker-close-calendar')!.textContent).toBe(uk.messages['date.closeCalendar'])
    expect(container.querySelector('.calendar-nav-button')!.getAttribute('aria-label')).toBe(uk.messages['calendar.previousMonth'])

    expect(container.querySelector('nav.pagination')!.getAttribute('aria-label')).toBe(uk.messages['pagination.label'])
    expect(container.querySelector('[data-control="previous"]')!.getAttribute('aria-label')).toBe(uk.messages['pagination.previous'])
    expect(container.querySelector('[data-control="next"]')!.getAttribute('aria-label')).toBe(uk.messages['pagination.next'])

    expect(container.querySelector('.input-otp')!.getAttribute('aria-label')).toBe(uk.messages['inputOtp.label'])
    expect(container.querySelector('.input-otp-cell')!.getAttribute('aria-label')).toBe(
      uk.messages['inputOtp.digit'].replace('{index}', '1').replace('{length}', '4'),
    )

    const moneySteppers = container.querySelectorAll<HTMLButtonElement>('.money-field .number-input-stepper')
    expect(moneySteppers[0]!.getAttribute('aria-label')).toBe(uk.messages['moneyField.increase'])
    expect(moneySteppers[1]!.getAttribute('aria-label')).toBe(uk.messages['moneyField.decrease'])
    expect(container.querySelector<HTMLInputElement>('.money-field-input')!.value).toContain(',')
  })

  it('steps localized NumberInput values under uk and ar', () => {
    const ukContainer = mount(
      <I18nProvider locale="uk" locales={[uk]}>
        <NumberInput defaultValue="1 234,5" />
      </I18nProvider>,
    )
    const ukInput = ukContainer.querySelector<HTMLInputElement>('input.number-input')!
    const ukSteppers = ukContainer.querySelectorAll<HTMLButtonElement>('.number-input-stepper')
    expect(ukSteppers[0]!.getAttribute('aria-label')).toBe(uk.messages['numberInput.increase'])
    expect(ukSteppers[1]!.getAttribute('aria-label')).toBe(uk.messages['numberInput.decrease'])
    ukSteppers[0]!.click()
    expect(ukInput.value).toBe('1235.5')

    root?.dispose()
    host?.remove()

    const arContainer = mount(
      <I18nProvider locale="ar">
        <NumberInput defaultValue="١٢٫٥" />
      </I18nProvider>,
    )
    const arInput = arContainer.querySelector<HTMLInputElement>('input.number-input')!
    arContainer.querySelector<HTMLButtonElement>('.number-input-stepper')!.click()
    expect(arInput.value).toBe('13.5')
  })

  it('propagates dir="rtl" to overlays under an Arabic provider', () => {
    const container = mount(
      <I18nProvider locale="ar">
        <Modal aria-label="M">M</Modal>
        <Drawer aria-label="D">D</Drawer>
        <AlertDialog aria-label="A">A</AlertDialog>
        <Popover trigger="Open">P</Popover>
        <Tooltip content="Tip"><span>T</span></Tooltip>
        <Dropdown trigger="Menu"><div>Item</div></Dropdown>
        <ToastRegion />
        <CommandPalette items={[]} />
        <ProductTour steps={[]} />
        <FeatureHint target="body" content="Hint" />
        <DatePicker />
        <Autocomplete items={[{ value: 'a', label: 'A' }]} />
        <TreeSelect items={[{ value: 'a', label: 'A' }]} />
        <PhoneField />
        <Kanban columns={[{ value: 'todo', label: 'Todo', cards: [] }]} />
      </I18nProvider>,
    )

    const selectors = [
      'dialog.modal:not(.command-palette)',
      'dialog.drawer',
      'dialog.alert-dialog',
      '.popover',
      '.tooltip',
      '.dropdown:not(.kanban-menu)',
      '.toast-region',
      'dialog.command-palette',
      '.date-picker-popover',
      '.autocomplete-listbox',
      '.tree-select-popover',
      '.phone-field-popup',
      '.kanban-menu',
    ]
    for (const selector of selectors) {
      expect(container.querySelector(selector)?.getAttribute('dir'), selector).toBe('rtl')
    }
    const tours = container.querySelectorAll('.product-tour')
    expect(tours.length).toBe(2)
    for (const tour of tours) {
      expect(tour.getAttribute('dir')).toBe('rtl')
    }
  })
})
