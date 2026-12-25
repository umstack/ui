import '../register.js'
import { describe, expect, it } from 'vitest'
import {
  i18nContract,
  SAMPLE_DATE,
  SAMPLE_LIST,
  SAMPLE_NUMBER,
  SAMPLE_SORT_WORDS,
  type I18nContractState,
} from '../../../core/test-support/i18n-contract.js'
import {
  createFilter,
  getCollator,
  getDateFormatter,
  getElementI18n,
  getListFormatter,
  getNumberFormatter,
  getRelativeTimeFormatter,
  observeElementI18n,
  type UmLocale,
} from '../elements/um-locale.js'
import type { UmCarousel } from '../elements/um-carousel.js'

function createCarousel(labels?: I18nContractState['carouselLabels']): UmCarousel {
  const carousel = document.createElement('um-carousel') as UmCarousel
  carousel.setAttribute('label', 'Photos')
  if (labels) carousel.labels = labels
  for (const label of ['Slide 1', 'Slide 2']) {
    const slide = document.createElement('um-carousel-slide')
    slide.textContent = label
    carousel.append(slide)
  }
  return carousel
}

function createProbe(prefix: string) {
  const wrap = document.createElement('div')
  wrap.dataset.i18n = prefix === '' ? 'outer' : 'nested'
  const out = (name: string) => {
    const el = document.createElement('output')
    el.dataset.i18n = prefix ? `${prefix}-${name}` : name
    return el
  }
  const localeEl = out('locale')
  const dirEl = out('direction')
  const dateEl = out('date')
  const numberEl = out('number')
  const listEl = out('list')
  const relativeEl = out('relative')
  const sortedEl = out('sorted')
  const filterEl = out('filter')
  wrap.append(localeEl, dirEl, dateEl, numberEl, listEl, relativeEl, sortedEl, filterEl)

  const sync = () => {
    const ctx = getElementI18n(wrap)
    localeEl.textContent = ctx.locale
    dirEl.textContent = ctx.direction
    dateEl.textContent = getDateFormatter(ctx.locale, { dateStyle: 'medium', timeZone: 'UTC' }).format(SAMPLE_DATE)
    numberEl.textContent = getNumberFormatter(ctx.locale, { maximumFractionDigits: 2 }).format(SAMPLE_NUMBER)
    listEl.textContent = getListFormatter(ctx.locale, { type: 'conjunction' }).format(SAMPLE_LIST)
    relativeEl.textContent = getRelativeTimeFormatter(ctx.locale, { numeric: 'auto' }).format(-1, 'day')
    sortedEl.textContent = [...SAMPLE_SORT_WORDS].sort(getCollator(ctx.locale).compare).join(',')
    filterEl.textContent = String(createFilter(ctx.locale).contains('Café', 'cafe'))
  }

  return { wrap, sync }
}

function applyLocaleElement(el: UmLocale, config?: I18nContractState['provider']) {
  if (!config) return
  if (config.locale !== undefined) el.setAttribute('lang', config.locale)
  else el.removeAttribute('lang')
  if (config.direction !== undefined) el.setAttribute('dir', config.direction)
  else el.removeAttribute('dir')
  el.locales = config.locales
  el.messages = config.messages
}

i18nContract('Web', async (host, initial) => {
  let cleanups: (() => void)[] = []
  let outerProvider: UmLocale | undefined
  let nestedProvider: UmLocale | undefined
  let outerCarousel: UmCarousel | undefined
  let outerProbe: ReturnType<typeof createProbe> | undefined
  let nestedProbe: ReturnType<typeof createProbe> | undefined

  const renderTree = (state: I18nContractState) => {
    for (const stop of cleanups) stop()
    cleanups = []
    host.replaceChildren()
    outerProvider = undefined
    nestedProvider = undefined

    const outer = createProbe('')
    outerProbe = outer
    outerCarousel = createCarousel(state.carouselLabels)
    outer.wrap.append(outerCarousel)

    let container: HTMLElement = host
    if (state.provider) {
      outerProvider = document.createElement('um-locale') as UmLocale
      applyLocaleElement(outerProvider, state.provider)
      host.append(outerProvider)
      container = outerProvider
    }
    container.append(outer.wrap)
    outer.sync()
    cleanups.push(observeElementI18n(outer.wrap, () => outer.sync()))

    if (state.nested) {
      nestedProvider = document.createElement('um-locale') as UmLocale
      applyLocaleElement(nestedProvider, state.nested)
      const nested = createProbe('nested')
      nestedProbe = nested
      nested.wrap.append(createCarousel())
      nestedProvider.append(nested.wrap)
      container.append(nestedProvider)
      nested.sync()
      cleanups.push(observeElementI18n(nested.wrap, () => nested.sync()))
    }
  }

  renderTree(initial)

  return {
    async update(next) {
      if (Boolean(next.provider) === Boolean(outerProvider) && Boolean(next.nested) === Boolean(nestedProvider)) {
        if (outerProvider && next.provider) applyLocaleElement(outerProvider, next.provider)
        if (nestedProvider && next.nested) applyLocaleElement(nestedProvider, next.nested)
        if (outerCarousel && 'carouselLabels' in next) outerCarousel.labels = next.carouselLabels
        outerProbe?.sync()
        nestedProbe?.sync()
      } else {
        renderTree(next)
      }
      await Promise.resolve()
    },
    async flush() {
      await Promise.resolve()
      await Promise.resolve()
    },
    destroy() {
      for (const stop of cleanups) stop()
      cleanups = []
      host.replaceChildren()
    },
  }
})

describe('um-locale specifics', () => {
  it('supports isolated contexts in parallel without global state', () => {
    const a = document.createElement('um-locale') as UmLocale
    const b = document.createElement('um-locale') as UmLocale
    a.setAttribute('lang', 'uk')
    b.setAttribute('lang', 'ar')
    document.body.append(a, b)
    expect(a.locale).toBe('uk')
    expect(a.direction).toBe('ltr')
    expect(b.locale).toBe('ar')
    expect(b.direction).toBe('rtl')
    a.remove()
    b.remove()
  })

  it('localizes connected components and updates live on lang change', async () => {
    const { uk } = await import('@umstack/core/locales/uk')
    const provider = document.createElement('um-locale') as UmLocale
    provider.setAttribute('lang', 'uk')
    provider.locales = [uk]

    const alert = document.createElement('um-alert')
    alert.setAttribute('dismissible', '')
    const pagination = document.createElement('um-pagination')
    pagination.setAttribute('total', '5')
    pagination.setAttribute('page', '2')
    pagination.setAttribute('show-controls', '')
    const dialog = document.createElement('um-modal')
    const numberInput = document.createElement('um-number-input')
    numberInput.setAttribute('value', '1,5')
    numberInput.setAttribute('step', '0.5')

    provider.append(alert, pagination, dialog, numberInput)
    document.body.append(provider)

    expect(alert.querySelector('button')?.getAttribute('aria-label')).toBe(uk.messages['alert.dismiss'])
    expect(pagination.querySelector('nav')?.getAttribute('aria-label')).toBe(uk.messages['pagination.label'])
    expect(dialog.querySelector('dialog')?.getAttribute('dir')).toBe('ltr')
    expect(dialog.querySelector('.modal-close-btn')?.getAttribute('aria-label')).toBe(uk.messages['dialog.close'])
    expect(numberInput.querySelector('.number-input-stepper')?.getAttribute('aria-label')).toBe(uk.messages['numberInput.increase'])

    // Step localized comma decimal under uk locale
    const incBtn = numberInput.querySelector<HTMLButtonElement>('.number-input-stepper')!
    incBtn.click()
    expect(numberInput.querySelector<HTMLInputElement>('input')?.value).toBe('2')

    // Switch live to Arabic RTL and check overlay dir propagation
    provider.setAttribute('lang', 'ar')
    await Promise.resolve()
    expect(dialog.querySelector('dialog')?.getAttribute('dir')).toBe('rtl')

    provider.remove()
  })
})
