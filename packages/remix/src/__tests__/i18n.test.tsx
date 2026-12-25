import { createRoot, ref } from '@remix-run/component'
import type { Handle } from '@remix-run/component'
import { renderToString } from '@remix-run/component/server'
import {
  i18nContract,
  SAMPLE_DATE,
  SAMPLE_LIST,
  SAMPLE_NUMBER,
  SAMPLE_SORT_WORDS,
  type I18nContractState,
} from '../../../core/test-support/i18n-contract.js'
import { Carousel, CarouselSlide } from '../carousel.js'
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
