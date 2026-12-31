import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { CarouselLabels } from '../src/carousel.js'
import type { I18nConfig } from '../src/i18n/context.js'
import { de } from '../src/locales/de.js'
import { pl } from '../src/locales/pl.js'
import { uk } from '../src/locales/uk.js'

export interface I18nContractState {
  /** When undefined, renders without any localization provider. */
  provider?: I18nConfig
  /** Optional nested provider rendered inside the outer provider. */
  nested?: I18nConfig
  /** Optional text props passed directly to the outer Carousel to test priority. */
  carouselLabels?: Partial<CarouselLabels>
}

export interface I18nContractHarness {
  update(next: I18nContractState): void | Promise<void>
  flush(): void | Promise<void>
  destroy(): void | Promise<void>
}

export interface I18nContractOptions {
  /** Render two server requests concurrently in different languages to prove zero shared global state. */
  renderSsr?: (config: I18nConfig) => string | Promise<string>
}

export const SAMPLE_DATE = new Date(Date.UTC(2026, 8, 15))
export const SAMPLE_NUMBER = 12345.67
export const SAMPLE_LIST = ['A', 'B', 'C']
export const SAMPLE_SORT_WORDS = ['їжак', 'іскра', 'єнот', 'абетка']

/**
 * Shared cross-adapter contract for localization across all seven adapters:
 * provider, nesting, live runtime changes, no-provider page/browser fallback,
 * message priority (prop > app > built-in > English), cached formatters, cleanup, and SSR isolation.
 */
export function i18nContract(
  name: string,
  mount: (host: HTMLElement, initial: I18nContractState) => I18nContractHarness | Promise<I18nContractHarness>,
  options: I18nContractOptions = {},
) {
  describe(`${name} localization contract`, () => {
    let host: HTMLElement
    let app: I18nContractHarness | undefined

    const text = (key: string) => host.querySelector(`[data-i18n="${key}"]`)?.textContent?.trim()
    const carouselPrev = (scope: ParentNode = host) =>
      scope.querySelector('.carousel-previous')?.getAttribute('aria-label')
    const carouselNext = (scope: ParentNode = host) =>
      scope.querySelector('.carousel-next')?.getAttribute('aria-label')

    const start = async (initial: I18nContractState) => {
      app = await mount(host, initial)
      await app.flush()
    }

    beforeEach(() => {
      vi.stubGlobal('ResizeObserver', class {
        observe() {}
        unobserve() {}
        disconnect() {}
      })
      host = document.createElement('div')
      document.body.append(host)
    })

    afterEach(async () => {
      await app?.destroy()
      app = undefined
      document.documentElement.removeAttribute('lang')
      document.documentElement.removeAttribute('dir')
      document.body.replaceChildren()
      vi.restoreAllMocks()
      vi.unstubAllGlobals()
    })

    it('provides locale, direction, built-in Ukrainian/Polish/German translations, and Arabic RTL fallback', async () => {
      await start({ provider: { locale: 'uk-UA', locales: [uk, pl, de] } })

      expect(text('locale')).toBe('uk-UA')
      expect(text('direction')).toBe('ltr')
      expect(carouselPrev()).toBe('Попередній слайд')
      expect(carouselNext()).toBe('Наступний слайд')
      expect(text('date')).toBe(new Intl.DateTimeFormat('uk-UA', { dateStyle: 'medium', timeZone: 'UTC' }).format(SAMPLE_DATE))
      expect(text('number')).toBe(new Intl.NumberFormat('uk-UA', { maximumFractionDigits: 2 }).format(SAMPLE_NUMBER))
      expect(text('list')).toBe(new Intl.ListFormat('uk-UA', { type: 'conjunction' }).format(SAMPLE_LIST))
      expect(text('relative')).toBe(new Intl.RelativeTimeFormat('uk-UA', { numeric: 'auto' }).format(-1, 'day'))
      expect(text('sorted')).toBe('абетка,єнот,іскра,їжак')
      expect(text('filter')).toBe('true')

      // Live change to Arabic: direction flips to rtl, formats follow ar-EG, texts fall back to English
      await app!.update({ provider: { locale: 'ar-EG', locales: [uk, pl, de] } })
      expect(text('locale')).toBe('ar-EG')
      expect(text('direction')).toBe('rtl')
      expect(host.querySelector('[data-um-locale], um-locale')?.getAttribute('dir')).toBe('rtl')
      expect(carouselPrev()).toBe('Previous slide')
      expect(text('number')).toBe(new Intl.NumberFormat('ar-EG', { maximumFractionDigits: 2 }).format(SAMPLE_NUMBER))

      // Live change to German and Polish
      await app!.update({ provider: { locale: 'de-DE', locales: [uk, pl, de] } })
      expect(carouselPrev()).toBe('Vorherige Folie')
      await app!.update({ provider: { locale: 'pl-PL', locales: [uk, pl, de] } })
      expect(carouselPrev()).toBe('Poprzedni slajd')
    })

    it('supports nested providers with independent locale and direction without leaking parent overrides', async () => {
      await start({
        provider: {
          locale: 'uk',
          locales: [uk, de],
          messages: { 'carousel.previous': 'Назад у каруселі' },
        },
        nested: { locale: 'de' },
      })

      expect(text('locale')).toBe('uk')
      expect(carouselPrev(host.querySelector('[data-i18n="outer"]')!)).toBe('Назад у каруселі')

      const nestedScope = host.querySelector('[data-i18n="nested"]')!
      expect(text('nested-locale')).toBe('de')
      expect(text('nested-direction')).toBe('ltr')
      expect(carouselPrev(nestedScope)).toBe('Vorherige Folie')

      // Nest Arabic RTL inside Ukrainian LTR
      await app!.update({
        provider: { locale: 'uk', locales: [uk, de] },
        nested: { locale: 'ar' },
      })
      expect(text('direction')).toBe('ltr')
      expect(text('nested-direction')).toBe('rtl')
    })

    it('enforces priority: component text prop > app messages > built-in language > English', async () => {
      await start({
        provider: {
          locale: 'uk',
          locales: [uk],
          messages: {
            'carousel.previous': 'App Prev',
            'carousel.next': 'App Next',
          },
        },
        carouselLabels: { previous: 'Prop Prev' },
      })

      // Prop wins over app override
      expect(carouselPrev()).toBe('Prop Prev')
      // App override wins over built-in Ukrainian
      expect(carouselNext()).toBe('App Next')
      // Built-in Ukrainian wins over English when neither prop nor app override is set
      expect(host.querySelector('.carousel')?.getAttribute('aria-roledescription')).toBe('карусель')
    })

    it('works without a provider using nearest lang on the page and browser fallback, and cleans up on unmount', async () => {
      host.lang = 'uk-UA'
      await start({})
      expect(text('locale')).toBe('uk-UA')
      expect(text('direction')).toBe('ltr')
      // Without loaded uk pack, texts stay English while locale & formats follow page lang
      expect(carouselPrev()).toBe('Previous slide')

      // Change nearest lang to Arabic dynamically
      host.lang = 'ar-SA'
      await Promise.resolve()
      await app!.flush()
      expect(text('locale')).toBe('ar-SA')
      expect(text('direction')).toBe('rtl')

      // Clean up and verify changing document lang afterward does not throw
      await app!.destroy()
      app = undefined
      host.removeAttribute('lang')
      document.documentElement.lang = 'de'
      await Promise.resolve()
      expect(host.innerHTML).toBe('')
    })

    if (options.renderSsr) {
      it('isolates concurrent server rendering requests in different languages with zero global leaks', async () => {
        const [ukHtml, deHtml, arHtml] = await Promise.all([
          options.renderSsr!({ locale: 'uk', locales: [uk] }),
          options.renderSsr!({ locale: 'de', locales: [de] }),
          options.renderSsr!({ locale: 'ar' }),
        ])
        expect(ukHtml).toContain('uk')
        expect(ukHtml).toContain('Попередній слайд')
        expect(ukHtml).not.toContain('Vorherige Folie')

        expect(deHtml).toContain('de')
        expect(deHtml).toContain('Vorherige Folie')
        expect(deHtml).not.toContain('Попередній слайд')

        expect(arHtml).toContain('ar')
        expect(arHtml).toContain('rtl')
        expect(arHtml).toContain('Previous slide')
      })
    }
  })
}
