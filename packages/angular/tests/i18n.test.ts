import '@angular/compiler'
import {
  Component,
  computed,
  createComponent,
  createEnvironmentInjector,
  provideZonelessChangeDetection,
  runInInjectionContext,
  signal,
} from '@angular/core'
import { createApplication } from '@angular/platform-browser'
import { describe, expect, it } from 'vitest'
import {
  i18nContract,
  SAMPLE_DATE,
  SAMPLE_LIST,
  SAMPLE_NUMBER,
  SAMPLE_SORT_WORDS,
  type I18nContractState,
} from '../../core/test-support/i18n-contract.js'
import { de } from '../../core/src/locales/de.js'
import { uk } from '../../core/src/locales/uk.js'
import { UmAlert } from '../dist/alert.js'
import { UmAutocomplete } from '../dist/autocomplete.js'
import { UmCarousel, UmCarouselSlide } from '../dist/carousel.js'
import { UmDatePicker } from '../dist/date-picker.js'
import { UmDrawer } from '../dist/drawer.js'
import { UmDropdown } from '../dist/dropdown.js'
import { UmInputOtp } from '../dist/input-otp.js'
import { UmModal } from '../dist/modal.js'
import { UmMoneyField } from '../dist/money-field.js'
import { UmNumberInput } from '../dist/number-input.js'
import { UmPagination } from '../dist/pagination.js'
import { UmPopover } from '../dist/popover.js'
import { UmToastRegion } from '../dist/toast.js'
import { UmTooltip } from '../dist/tooltip.js'
import {
  injectCollator,
  injectDateFormatter,
  injectFilter,
  injectI18n,
  injectListFormatter,
  injectLocale,
  injectNumberFormatter,
  injectRelativeTimeFormatter,
  provideUmI18n,
  UmI18nProvider,
} from '../dist/i18n.js'

class ProbeComponent {
  prefix = ''
  carouselLabels: I18nContractState['carouselLabels'] = undefined

  readonly localeInfo = injectLocale()
  readonly dateFmt = injectDateFormatter({ dateStyle: 'medium', timeZone: 'UTC' })
  readonly numFmt = injectNumberFormatter({ maximumFractionDigits: 2 })
  readonly listFmt = injectListFormatter({ type: 'conjunction' })
  readonly relFmt = injectRelativeTimeFormatter({ numeric: 'auto' })
  readonly collator = injectCollator()
  readonly filter = injectFilter()

  readonly dateText = computed(() => this.dateFmt().format(SAMPLE_DATE))
  readonly numberText = computed(() => this.numFmt().format(SAMPLE_NUMBER))
  readonly listText = computed(() => this.listFmt().format(SAMPLE_LIST))
  readonly relativeText = computed(() => this.relFmt().format(-1, 'day'))
  readonly sortedText = computed(() => [...SAMPLE_SORT_WORDS].sort(this.collator().compare).join(','))
  readonly filterText = computed(() => String(this.filter().contains('Café', 'cafe')))
  readonly key = (name: string) => (this.prefix ? `${this.prefix}-${name}` : name)
}

Component({
  selector: 'test-i18n-probe',
  standalone: true,
  imports: [UmCarousel, UmCarouselSlide],
  inputs: ['prefix', 'carouselLabels'],
  template: `
    <div [attr.data-i18n]="prefix || 'outer'">
      <output [attr.data-i18n]="key('locale')">{{ localeInfo().locale }}</output>
      <output [attr.data-i18n]="key('direction')">{{ localeInfo().direction }}</output>
      <output [attr.data-i18n]="key('date')">{{ dateText() }}</output>
      <output [attr.data-i18n]="key('number')">{{ numberText() }}</output>
      <output [attr.data-i18n]="key('list')">{{ listText() }}</output>
      <output [attr.data-i18n]="key('relative')">{{ relativeText() }}</output>
      <output [attr.data-i18n]="key('sorted')">{{ sortedText() }}</output>
      <output [attr.data-i18n]="key('filter')">{{ filterText() }}</output>
      <um-carousel label="Photos" [labels]="carouselLabels">
        <um-carousel-slide>Slide 1</um-carousel-slide>
        <um-carousel-slide>Slide 2</um-carousel-slide>
      </um-carousel>
    </div>
  `,
})(ProbeComponent)

class HarnessComponent {
  readonly state = signal<I18nContractState>({})
}

Component({
  standalone: true,
  imports: [UmI18nProvider, ProbeComponent],
  template: `
    @if (state().provider; as provider) {
      <um-i18n-provider
        [locale]="provider.locale"
        [direction]="provider.direction"
        [locales]="provider.locales"
        [messages]="provider.messages"
      >
        <test-i18n-probe prefix="" [carouselLabels]="state().carouselLabels" />
        @if (state().nested; as nested) {
          <um-i18n-provider
            [locale]="nested.locale"
            [direction]="nested.direction"
            [locales]="nested.locales"
            [messages]="nested.messages"
          >
            <test-i18n-probe prefix="nested" />
          </um-i18n-provider>
        }
      </um-i18n-provider>
    } @else {
      <test-i18n-probe prefix="" [carouselLabels]="state().carouselLabels" />
    }
  `,
})(HarnessComponent)

i18nContract('Angular', async (host, initial) => {
  const app = await createApplication({ providers: [provideZonelessChangeDetection()] })
  const ref = createComponent(HarnessComponent, { environmentInjector: app.injector, hostElement: host })
  ref.instance.state.set(initial)
  app.attachView(ref.hostView)
  const flush = async () => {
    app.tick()
    await Promise.resolve()
    app.tick()
  }
  await flush()
  return {
    async update(next) {
      ref.instance.state.set(next)
      await flush()
    },
    flush,
    destroy() {
      app.detachView(ref.hostView)
      ref.destroy()
      app.destroy()
      host.replaceChildren()
    },
  }
})

describe('Angular DI provider isolation (SSR-equivalent injectors)', () => {
  it('isolates concurrent environment injectors in different languages with zero global leaks', async () => {
    const app = await createApplication({ providers: [provideZonelessChangeDetection()] })
    const ukInj = createEnvironmentInjector([provideUmI18n({ locale: 'uk', locales: [uk] })], app.injector)
    const deInj = createEnvironmentInjector([provideUmI18n({ locale: 'de', locales: [de] })], app.injector)
    try {
      const ukCtx = runInInjectionContext(ukInj, () => injectI18n())
      const deCtx = runInInjectionContext(deInj, () => injectI18n())
      expect(ukCtx().locale).toBe('uk')
      expect(ukCtx().t('carousel.previous', 'Previous slide')).toBe('Попередній слайд')
      expect(deCtx().locale).toBe('de')
      expect(deCtx().t('carousel.previous', 'Previous slide')).toBe('Vorherige Folie')
    } finally {
      ukInj.destroy()
      deInj.destroy()
      app.destroy()
    }
  })
})

describe('Angular connected component localization & overlay RTL', () => {
  it('localizes Modal, Alert, DatePicker, Pagination, InputOtp, NumberInput, and MoneyField under provideUmI18n(uk)', async () => {
    class UkSuiteComponent {
      readonly numVal = signal('1 234,5')
    }
    Component({
      selector: 'test-uk-suite',
      standalone: true,
      imports: [
        UmModal,
        UmAlert,
        UmDatePicker,
        UmPagination,
        UmInputOtp,
        UmNumberInput,
        UmMoneyField,
      ],
      template: `
        <um-mdl><p>Body</p></um-mdl>
        <um-alert [dismissible]="true">Heads up</um-alert>
        <um-date-picker defaultValue="2025-05-15" [clearable]="true" />
        <um-pagination [total]="5" [showControls]="true" />
        <um-input-otp [length]="4" />
        <um-number-input [(value)]="numVal" [step]="1" />
        <um-money-field [currencies]="['USD', 'UAH']" defaultCurrency="UAH" defaultValue="100" />
      `,
    })(UkSuiteComponent)

    const host = document.createElement('div')
    document.body.appendChild(host)
    const app = await createApplication({
      providers: [
        provideZonelessChangeDetection(),
        provideUmI18n({ locale: 'uk', locales: [uk] }),
      ],
    })
    const ref = createComponent(UkSuiteComponent, { environmentInjector: app.injector, hostElement: host })
    app.attachView(ref.hostView)
    const flush = async () => {
      app.tick()
      await Promise.resolve()
      app.tick()
    }
    try {
      await flush()

      // Modal close button
      expect(host.querySelector('.modal-close-btn')?.getAttribute('aria-label')).toBe('Закрити')
      // Alert dismiss button
      expect(host.querySelector('.alert-close')?.getAttribute('aria-label')).toBe('Закрити сповіщення')

      // DatePicker button + opened calendar
      const openBtn = host.querySelector<HTMLButtonElement>('.date-picker-selector-button')!
      expect(openBtn.getAttribute('aria-label')).toBe('Відкрити календар')
      expect(host.querySelector('.date-picker-clear-btn')?.getAttribute('aria-label')).toBe('Очистити дату')
      openBtn.click()
      await flush()
      const dpNavButtons = host.querySelectorAll('.date-picker-calendar-nav-button')
      expect(dpNavButtons[0]?.getAttribute('aria-label')).toBe('Попередній місяць')
      expect(dpNavButtons[1]?.getAttribute('aria-label')).toBe('Наступний місяць')
      // Month title for 2025-05 under uk should include Ukrainian May ("трав" / "Травень")
      const monthTitle = host.querySelector('.date-picker-calendar-title')?.textContent?.toLowerCase() ?? ''
      expect(monthTitle).toContain('трав')

      // Pagination
      expect(host.querySelector('nav.pagination')?.getAttribute('aria-label')).toBe('Посторінкова навігація')
      expect(host.querySelector('[data-control="previous"]')?.getAttribute('aria-label')).toBe('Попередня сторінка')
      expect(host.querySelector('[data-control="next"]')?.getAttribute('aria-label')).toBe('Наступна сторінка')
      expect(host.querySelector('[data-control="1"]')?.getAttribute('aria-label')).toBe('Сторінка 1')

      // InputOtp
      expect(host.querySelector('.input-otp')?.getAttribute('aria-label')).toBe('Одноразовий код')
      const otpCells = host.querySelectorAll('.input-otp-cell')
      expect(otpCells[0]?.getAttribute('aria-label')).toBe('Цифра 1 із 4')

      // NumberInput labels & stepping '1 234,5' under uk
      const steppers = host.querySelectorAll<HTMLButtonElement>('.number-input-wrapper:not(.money-field) .number-input-stepper')
      expect(steppers[0]?.getAttribute('aria-label')).toBe('Збільшити значення')
      expect(steppers[1]?.getAttribute('aria-label')).toBe('Зменшити значення')
      steppers[0]!.click()
      await flush()
      expect(ref.instance.numVal()).toBe('1235.5')

      // MoneyField
      expect(host.querySelector('.money-field-select')?.getAttribute('aria-label')).toBe('Валюта')
      const moneySteppers = host.querySelectorAll('.money-field .number-input-stepper')
      expect(moneySteppers[0]?.getAttribute('aria-label')).toBe('Збільшити суму')
      expect(moneySteppers[1]?.getAttribute('aria-label')).toBe('Зменшити суму')
    } finally {
      app.detachView(ref.hostView)
      ref.destroy()
      app.destroy()
      host.remove()
    }
  })

  it('propagates dir="rtl" to overlays and steps Arabic-Indic numerals under locale="ar"', async () => {
    class ArSuiteComponent {
      readonly locale = signal<'ar' | 'uk'>('ar')
      readonly numVal = signal('١٢٫٥')
      readonly locales = [uk]
    }
    Component({
      selector: 'test-ar-suite',
      standalone: true,
      imports: [
        UmI18nProvider,
        UmModal,
        UmDrawer,
        UmPopover,
        UmTooltip,
        UmDropdown,
        UmToastRegion,
        UmDatePicker,
        UmAutocomplete,
        UmNumberInput,
      ],
      template: `
        <um-i18n-provider [locale]="locale()" [locales]="locales">
          <um-mdl><p>Modal</p></um-mdl>
          <um-drw><p>Drawer</p></um-drw>
          <um-popover trigger="Open"><p>Popover</p></um-popover>
          <um-tooltip content="Tip"><button type="button">Hover</button></um-tooltip>
          <um-dropdown trigger="Menu"><div>Item</div></um-dropdown>
          <um-toast-region />
          <um-date-picker />
          <um-autocomplete />
          <um-number-input [(value)]="numVal" [step]="1" />
        </um-i18n-provider>
      `,
    })(ArSuiteComponent)

    const host = document.createElement('div')
    document.body.appendChild(host)
    const app = await createApplication({ providers: [provideZonelessChangeDetection()] })
    const ref = createComponent(ArSuiteComponent, { environmentInjector: app.injector, hostElement: host })
    app.attachView(ref.hostView)
    const flush = async () => {
      app.tick()
      await Promise.resolve()
      app.tick()
    }
    try {
      await flush()

      expect(host.querySelector('dialog.modal')?.getAttribute('dir')).toBe('rtl')
      expect(host.querySelector('dialog.drawer')?.getAttribute('dir')).toBe('rtl')
      expect(host.querySelector('.popover')?.getAttribute('dir')).toBe('rtl')
      expect(host.querySelector('.tooltip')?.getAttribute('dir')).toBe('rtl')
      expect(host.querySelector('.dropdown')?.getAttribute('dir')).toBe('rtl')
      expect(host.querySelector('.toast-region')?.getAttribute('dir')).toBe('rtl')
      expect(host.querySelector('.date-picker-popover')?.getAttribute('dir')).toBe('rtl')
      expect(host.querySelector('.autocomplete-listbox')?.getAttribute('dir')).toBe('rtl')

      // Stepping '١٢٫٥' (12.5) by +1 under ar -> '13.5'
      const incBtn = host.querySelector<HTMLButtonElement>('.number-input-stepper')!
      incBtn.click()
      await flush()
      expect(ref.instance.numVal()).toBe('13.5')

      // Live locale change from ar -> uk updates overlay dir and labels
      ref.instance.locale.set('uk')
      await flush()
      expect(host.querySelector('dialog.modal')?.getAttribute('dir')).toBe('ltr')
      expect(host.querySelector('.modal-close-btn')?.getAttribute('aria-label')).toBe('Закрити')
    } finally {
      app.detachView(ref.hostView)
      ref.destroy()
      app.destroy()
      host.remove()
    }
  })
})
