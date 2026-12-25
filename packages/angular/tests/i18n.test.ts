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
import { UmCarousel, UmCarouselSlide } from '../dist/carousel.js'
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
