import { afterEach, describe, expect, it, vi } from 'vitest'
import type { DurationFieldOptions } from '../src/duration-field.js'
import type { I18nConfig } from '../src/i18n/context.js'
import { definePartialLocale } from '../src/i18n/context.js'
import { pl } from '../src/locales/pl.js'
import { uk } from '../src/locales/uk.js'
import type { RepeatRuleOptions } from '../src/repeat-rule.js'
import type { SeatMapOptions } from '../src/seat-map.js'
import { seatMapSample } from './seat-map-contract.js'

/** A language that the library does not have. An application adds it the same way. */
const ar = definePartialLocale('ar', {
  'seatMap.clearSelection': 'إلغاء التحديد',
  'seatMap.selectedCount': 'المحدد: {count}',
  'durationField.hours': 'الساعات',
  'repeatRule.frequency': 'التكرار',
  'repeatRule.everyWeeks': {
    zero: 'كل أسبوع', one: 'كل أسبوع', two: 'كل أسبوعين', few: 'كل {count} أسابيع', many: 'كل {count} أسبوعاً', other: 'كل {count} أسبوع',
  },
  'repeatRule.onWeekdays': '{every}: {days}',
})

/** Props for one page inside a provider: a view, a field and a form part that builds sentences. */
export const localizedPage = {
  seatMap: { items: seatMapSample, label: 'Hall', name: 'seat' } satisfies SeatMapOptions & { name: string },
  durationField: { defaultValue: 'PT1H30M' } satisfies DurationFieldOptions,
  repeatRule: { defaultValue: 'FREQ=WEEKLY;INTERVAL=2;BYDAY=MO', startDate: '2026-09-14' } satisfies RepeatRuleOptions,
}

export interface LocalizedPageHarness {
  update(config: I18nConfig): void | Promise<void>
  flush(): void | Promise<void>
  destroy(): void | Promise<void>
}

export interface LocalizedPageAdapter {
  mount(host: HTMLElement, config: I18nConfig): LocalizedPageHarness | Promise<LocalizedPageHarness>
  /** Markup of the page from the server renderer of the framework. */
  renderServer?(config: I18nConfig): string | Promise<string>
  /** Angular writes its server markup through a document. The others run without the globals of a browser. */
  serverHasDocument?: boolean
  /** The seat map of Solid is an empty element on a server, in every language. */
  emptyViewOnServer?: boolean
  /** Starts the framework on a host that holds the markup of the server. */
  hydrate?(host: HTMLElement, config: I18nConfig): LocalizedPageHarness | Promise<LocalizedPageHarness>
}

const locales = [uk, pl, ar]

/** One page in one language: first from the server, then in the browser, then after the reader picks another one. */
export function localizedPageContract(adapter: string, { mount, renderServer, serverHasDocument, emptyViewOnServer, hydrate }: LocalizedPageAdapter) {
  describe(`${adapter} page in the language of the reader`, () => {
    let app: LocalizedPageHarness | undefined
    let host: HTMLElement

    const start = async (create: () => LocalizedPageHarness | Promise<LocalizedPageHarness>) => {
      app = await create()
      await app.flush()
      return app
    }
    const newHost = () => {
      host = document.createElement('div')
      document.body.append(host)
      return host
    }
    const get = <T extends HTMLElement = HTMLElement>(selector: string) => host.querySelector<T>(selector)!
    const seat = () => get<HTMLButtonElement>('[data-seat-id="b1"]')
    const hours = () => get<HTMLInputElement>('[data-duration-part="hours"]')
    const interval = () => get<HTMLInputElement>('[data-rr-field="interval"]')
    const summary = () => get('.repeat-rule-summary').textContent?.trim()
    const enter = async (input: HTMLInputElement, value: string) => {
      input.value = value
      for (const type of ['input', 'change']) input.dispatchEvent(new Event(type, { bubbles: true }))
      await app!.flush()
    }
    const expectTexts = (texts: { hours: string; frequency: string; selected: string; summary: string }) => {
      expect(hours().getAttribute('aria-label')).toBe(texts.hours)
      expect(get('[data-rr-field="freq"]').closest('label')?.textContent).toContain(texts.frequency)
      expect(get('.seat-map').textContent).toContain(texts.selected)
      expect(summary()).toBe(texts.summary)
    }

    afterEach(async () => {
      await app?.destroy()
      app = undefined
      document.body.replaceChildren()
      vi.restoreAllMocks()
      vi.unstubAllGlobals()
    })

    it('changes every text with the language and keeps what the reader has entered', async () => {
      const page = await start(() => mount(newHost(), { locale: 'uk', locales }))
      seat().click()
      await page.flush()
      await enter(hours(), '4')
      await enter(interval(), '5')
      const elements = [seat(), hours(), interval()]
      hours().focus()
      expectTexts({ hours: 'Години', frequency: 'Частота', selected: 'Обрано: 1', summary: 'Кожні 5 тижнів у понеділок' })

      const steps = [
        { locale: 'pl', hours: 'Godziny', frequency: 'Częstotliwość', selected: 'Wybrano: 1', summary: 'Co 5 tygodni: poniedziałek' },
        { locale: 'ar', hours: 'الساعات', frequency: 'التكرار', selected: 'المحدد: 1', summary: 'كل 5 أسابيع: الاثنين' },
        { locale: 'en', hours: 'Hours', frequency: 'Frequency', selected: '1 selected', summary: 'Every 5 weeks on Monday' },
      ]
      for (const { locale, ...texts } of steps) {
        await page.update({ locale, locales })
        await page.flush()
        expectTexts(texts)
        ;[seat(), hours(), interval()].forEach((element, index) => expect(element).toBe(elements[index]))
        expect(seat().getAttribute('aria-pressed')).toBe('true')
        expect(host.querySelector<HTMLInputElement>('input[name="seat"]')?.value).toBe('b1')
        expect(hours().value).toBe('4')
        expect(interval().value).toBe('5')
        expect(document.activeElement).toBe(elements[1])
      }
    })

    if (renderServer) {
      it('sends the page in its language, and the browser goes on with the same page', async () => {
        const config: I18nConfig = { locale: 'pl', locales }
        if (!serverHasDocument) for (const name of ['document', 'window', 'HTMLElement', 'Element', 'Node']) vi.stubGlobal(name, undefined)
        const html = await renderServer(config)
        vi.unstubAllGlobals()
        // The browser of this reader asks for another language than the page has.
        vi.stubGlobal('navigator', { ...navigator, language: 'uk-UA', languages: ['uk-UA'] })
        newHost().innerHTML = html
        const texts = { hours: 'Godziny', frequency: 'Częstotliwość', selected: 'Wybrano: 0', summary: 'Co 2 tygodnie: poniedziałek' }
        expectTexts({ ...texts, selected: emptyViewOnServer ? '' : texts.selected })
        expect(get('[lang]').lang).toBe('pl')
        if (!hydrate) return

        const problems = [vi.spyOn(console, 'error').mockImplementation(() => {}), vi.spyOn(console, 'warn').mockImplementation(() => {})]
        const elements = [seat(), hours(), interval()]
        const page = await start(() => hydrate(host, config))
        expect(problems.flatMap(problem => problem.mock.calls)).toEqual([])
        ;[seat(), hours(), interval()].forEach((element, index) => expect(element).toBe(elements[index]))
        expectTexts(texts)

        await page.update({ locale: 'uk', locales })
        await page.flush()
        expect(hours()).toBe(elements[1])
        expect(summary()).toBe('Кожні 2 тижні у понеділок')
      })
    }
  })
}
