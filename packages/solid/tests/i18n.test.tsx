import { createSignal, flush, Show } from 'solid-js'
import { render } from '@solidjs/web'
import {
  i18nContract,
  SAMPLE_DATE,
  SAMPLE_LIST,
  SAMPLE_NUMBER,
  SAMPLE_SORT_WORDS,
  type I18nContractState,
} from '../../core/test-support/i18n-contract.js'
import { Carousel, CarouselSlide } from '../src/carousel.js'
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
