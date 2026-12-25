import { act, StrictMode, useRef } from 'react'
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
import { Carousel, CarouselSlide } from '../src/carousel.js'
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
