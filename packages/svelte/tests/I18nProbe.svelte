<script lang="ts">
  import {
    SAMPLE_DATE,
    SAMPLE_LIST,
    SAMPLE_NUMBER,
    SAMPLE_SORT_WORDS,
    type I18nContractState,
  } from '../../core/test-support/i18n-contract.js'
  import { Carousel, CarouselSlide } from '../src/carousel.js'
  import {
    useCollator,
    useDateFormatter,
    useFilter,
    useListFormatter,
    useLocale,
    useNumberFormatter,
    useRelativeTimeFormatter,
  } from '../src/i18n.js'

  let { prefix, carouselLabels }: { prefix: string; carouselLabels?: I18nContractState['carouselLabels'] } = $props()
  let hostEl: HTMLDivElement | undefined
  const localeInfo = useLocale(() => hostEl)
  const dateFmt = useDateFormatter({ dateStyle: 'medium', timeZone: 'UTC' })
  const numFmt = useNumberFormatter({ maximumFractionDigits: 2 })
  const listFmt = useListFormatter({ type: 'conjunction' })
  const relFmt = useRelativeTimeFormatter({ numeric: 'auto' })
  const collator = useCollator()
  const filter = useFilter()

  const key = (name: string) => (prefix ? `${prefix}-${name}` : name)
</script>

<div bind:this={hostEl} data-i18n={prefix || 'outer'}>
  <output data-i18n={key('locale')}>{localeInfo.locale}</output>
  <output data-i18n={key('direction')}>{localeInfo.direction}</output>
  <output data-i18n={key('date')}>{dateFmt.current.format(SAMPLE_DATE)}</output>
  <output data-i18n={key('number')}>{numFmt.current.format(SAMPLE_NUMBER)}</output>
  <output data-i18n={key('list')}>{listFmt.current.format(SAMPLE_LIST)}</output>
  <output data-i18n={key('relative')}>{relFmt.current.format(-1, 'day')}</output>
  <output data-i18n={key('sorted')}>{[...SAMPLE_SORT_WORDS].sort(collator.current.compare).join(',')}</output>
  <output data-i18n={key('filter')}>{String(filter.current.contains('Café', 'cafe'))}</output>
  <Carousel label="Photos" labels={carouselLabels}>
    <CarouselSlide>Slide 1</CarouselSlide>
    <CarouselSlide>Slide 2</CarouselSlide>
  </Carousel>
</div>
