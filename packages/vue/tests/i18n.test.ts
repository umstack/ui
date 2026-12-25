import { Teleport, createApp, createSSRApp, defineComponent, h, nextTick, ref, type App, type PropType } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { uk } from '@umstack/core/locales/uk'
import {
  i18nContract,
  SAMPLE_DATE,
  SAMPLE_LIST,
  SAMPLE_NUMBER,
  SAMPLE_SORT_WORDS,
  type I18nContractState,
} from '../../core/test-support/i18n-contract.js'
import { Alert } from '../src/alert.js'
import { Carousel, CarouselSlide } from '../src/carousel.js'
import { DatePicker } from '../src/date-picker.js'
import { InputOTP } from '../src/input-otp.js'
import { Modal } from '../src/modal.js'
import { MoneyField } from '../src/money-field.js'
import { NumberInput } from '../src/number-input.js'
import { Pagination } from '../src/pagination.js'
import { Popover } from '../src/popover.js'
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

const Probe = defineComponent({
  props: {
    prefix: { type: String, required: true },
    carouselLabels: { type: Object as PropType<I18nContractState['carouselLabels']>, default: undefined },
  },
  setup(props) {
    const localeInfo = useLocale()
    const dateFmt = useDateFormatter({ dateStyle: 'medium', timeZone: 'UTC' })
    const numFmt = useNumberFormatter({ maximumFractionDigits: 2 })
    const listFmt = useListFormatter({ type: 'conjunction' })
    const relFmt = useRelativeTimeFormatter({ numeric: 'auto' })
    const collator = useCollator()
    const filter = useFilter()
    const key = (name: string) => (props.prefix ? `${props.prefix}-${name}` : name)

    return () => h('div', { 'data-i18n': props.prefix || 'outer' }, [
      h('output', { 'data-i18n': key('locale') }, localeInfo.value.locale),
      h('output', { 'data-i18n': key('direction') }, localeInfo.value.direction),
      h('output', { 'data-i18n': key('date') }, dateFmt.value.format(SAMPLE_DATE)),
      h('output', { 'data-i18n': key('number') }, numFmt.value.format(SAMPLE_NUMBER)),
      h('output', { 'data-i18n': key('list') }, listFmt.value.format(SAMPLE_LIST)),
      h('output', { 'data-i18n': key('relative') }, relFmt.value.format(-1, 'day')),
      h('output', { 'data-i18n': key('sorted') }, [...SAMPLE_SORT_WORDS].sort(collator.value.compare).join(',')),
      h('output', { 'data-i18n': key('filter') }, String(filter.value.contains('Café', 'cafe'))),
      h(Carousel, { label: 'Photos', labels: props.carouselLabels }, {
        default: () => [
          h(CarouselSlide, null, { default: () => 'Slide 1' }),
          h(CarouselSlide, null, { default: () => 'Slide 2' }),
        ],
      }),
    ])
  },
})

const SsrProbe = defineComponent({
  setup() {
    const i18n = useI18n()
    return () => h('div', `${i18n.value.locale}|${i18n.value.direction}|${i18n.value.t('carousel.previous', 'Previous slide')}`)
  },
})

i18nContract('Vue', async (host, initial) => {
  const state = ref<I18nContractState>(initial)
  const app = createApp({
    setup() {
      return () => {
        const current = state.value
        const children = [
          h(Probe, { prefix: '', carouselLabels: current.carouselLabels }),
          current.nested ? h(I18nProvider, current.nested, { default: () => h(Probe, { prefix: 'nested' }) }) : null,
        ]
        return current.provider ? h(I18nProvider, current.provider, { default: () => children }) : h('div', children)
      }
    },
  })
  app.mount(host)
  return {
    async update(next) {
      state.value = next
      await nextTick()
      await nextTick()
    },
    async flush() {
      await nextTick()
      await nextTick()
    },
    destroy: () => app.unmount(),
  }
}, {
  renderSsr: async config => {
    const app = createSSRApp({
      setup() {
        return () => h(I18nProvider, config, { default: () => h(SsrProbe) })
      },
    })
    return renderToString(app)
  },
})

describe('Vue component localization integration', () => {
  const mounted: App[] = []
  const dialogProto = HTMLDialogElement.prototype
  const originalShowModal = Object.getOwnPropertyDescriptor(dialogProto, 'showModal')
  const originalClose = Object.getOwnPropertyDescriptor(dialogProto, 'close')

  beforeEach(() => {
    Object.defineProperty(dialogProto, 'showModal', {
      configurable: true,
      value(this: HTMLDialogElement) { this.open = true },
    })
    Object.defineProperty(dialogProto, 'close', {
      configurable: true,
      value(this: HTMLDialogElement, returnValue = this.returnValue) {
        this.open = false
        this.returnValue = returnValue
        queueMicrotask(() => this.dispatchEvent(new Event('close')))
      },
    })
  })

  function mount(render: () => ReturnType<typeof h>) {
    const host = document.createElement('div')
    document.body.append(host)
    const app = createApp({ render })
    app.mount(host)
    mounted.push(app)
    return host
  }

  afterEach(() => {
    while (mounted.length) mounted.pop()?.unmount()
    document.body.replaceChildren()
    if (originalShowModal) Object.defineProperty(dialogProto, 'showModal', originalShowModal)
    else Reflect.deleteProperty(dialogProto, 'showModal')
    if (originalClose) Object.defineProperty(dialogProto, 'close', originalClose)
    else Reflect.deleteProperty(dialogProto, 'close')
  })

  it('localizes Modal, Alert, DatePicker, Pagination, InputOTP, and MoneyField in Ukrainian', async () => {
    const host = mount(() =>
      h(I18nProvider, { locale: 'uk', locales: uk }, {
        default: () => [
          h(Modal, { open: true, ariaLabel: 'Налаштування' }, { default: () => 'Вміст' }),
          h(Alert, { dismissible: true }, { default: () => 'Повідомлення' }),
          h(DatePicker, { defaultValue: '2026-09-15', clearable: true }),
          h(Pagination, { total: 5, page: 2, showControls: true }),
          h(InputOTP, { length: 4 }),
          h(MoneyField, { currency: 'UAH', currencies: ['UAH', 'USD'] }),
        ],
      }),
    )
    await nextTick()

    expect(host.querySelector('.modal-close-btn')?.getAttribute('aria-label')).toBe('Закрити')
    expect(host.querySelector('.alert-close')?.getAttribute('aria-label')).toBe('Закрити сповіщення')

    expect(host.querySelector('.date-picker-clear-btn')?.getAttribute('aria-label')).toBe('Очистити дату')
    const openCalendarBtn = host.querySelector<HTMLButtonElement>('.date-picker-selector-button')!
    expect(openCalendarBtn.getAttribute('aria-label')).toBe('Відкрити календар')
    openCalendarBtn.click()
    await nextTick()
    const navButtons = host.querySelectorAll('.date-picker-calendar-nav-button')
    expect(navButtons[0]?.getAttribute('aria-label')).toBe('Попередній місяць')
    expect(navButtons[1]?.getAttribute('aria-label')).toBe('Наступний місяць')
    expect(host.querySelector('.date-picker-calendar-title')?.textContent?.toLowerCase()).toContain('верес')

    const pagination = host.querySelector('nav.pagination')!
    expect(pagination.getAttribute('aria-label')).toBe('Посторінкова навігація')
    expect(pagination.querySelector('[data-control="previous"]')?.getAttribute('aria-label')).toBe('Попередня сторінка')
    expect(pagination.querySelector('[data-control="next"]')?.getAttribute('aria-label')).toBe('Наступна сторінка')
    expect(pagination.querySelector('[data-control="1"]')?.getAttribute('aria-label')).toBe('Сторінка 1')

    expect(host.querySelector('.input-otp')?.getAttribute('aria-label')).toBe('Одноразовий код')
    const otpCells = host.querySelectorAll('.input-otp-cell')
    expect(otpCells[0]?.getAttribute('aria-label')).toBe('Цифра 1 із 4')
    expect(otpCells[3]?.getAttribute('aria-label')).toBe('Цифра 4 із 4')

    expect(host.querySelector('.money-field-input')?.getAttribute('aria-label')).toBe('Сума')
    expect(host.querySelector('.money-field-select')?.getAttribute('aria-label')).toBe('Валюта')
    expect(host.querySelector('[data-money-step="1"]')?.getAttribute('aria-label')).toBe('Збільшити суму')
    expect(host.querySelector('[data-money-step="-1"]')?.getAttribute('aria-label')).toBe('Зменшити суму')
  })

  it('steps localized numbers in NumberInput for Ukrainian and Arabic locales', async () => {
    const ukValue = ref('1 234,5')
    const arValue = ref('١٢٫٥')
    const host = mount(() =>
      h('div', [
        h(I18nProvider, { locale: 'uk', locales: uk }, {
          default: () => h(NumberInput, {
            modelValue: ukValue.value,
            step: 0.5,
            'onUpdate:modelValue': (next: string) => { ukValue.value = next },
          }),
        }),
        h(I18nProvider, { locale: 'ar-EG' }, {
          default: () => h(NumberInput, {
            modelValue: arValue.value,
            step: 0.5,
            'onUpdate:modelValue': (next: string) => { arValue.value = next },
          }),
        }),
      ]),
    )
    await nextTick()

    const wrappers = host.querySelectorAll('.number-input-wrapper')
    const ukSteppers = wrappers[0]!.querySelectorAll<HTMLButtonElement>('.number-input-stepper')
    expect(ukSteppers[0]?.getAttribute('aria-label')).toBe('Збільшити значення')
    expect(ukSteppers[1]?.getAttribute('aria-label')).toBe('Зменшити значення')
    ukSteppers[0]!.click()
    await nextTick()
    expect(ukValue.value).toBe('1235')

    const arSteppers = wrappers[1]!.querySelectorAll<HTMLButtonElement>('.number-input-stepper')
    arSteppers[0]!.click()
    await nextTick()
    expect(arValue.value).toBe('13')
  })

  it('propagates dir="rtl" to Teleport-to-body overlays inside an RTL I18nProvider', async () => {
    const host = mount(() =>
      h('div', [
        h(I18nProvider, { locale: 'ar' }, {
          default: () => h(Teleport, { to: 'body' }, [
            h(Modal, { open: true, ariaLabel: 'حوار' }, { default: () => 'محتوى' }),
            h(Popover, { defaultOpen: true }, { default: () => 'تفاصيل' }),
          ]),
        }),
        h(Modal, { open: true, ariaLabel: 'Default modal' }, { default: () => 'English' }),
      ]),
    )
    await nextTick()

    const teleportedModal = Array.from(document.body.querySelectorAll('dialog.modal')).find(
      el => !host.contains(el),
    )
    const teleportedPopover = Array.from(document.body.querySelectorAll('.popover')).find(
      el => !host.contains(el),
    )
    expect(teleportedModal?.getAttribute('dir')).toBe('rtl')
    expect(teleportedPopover?.getAttribute('dir')).toBe('rtl')

    const bareModal = host.querySelector('dialog.modal')
    expect(bareModal?.hasAttribute('dir')).toBe(false)
  })
})
