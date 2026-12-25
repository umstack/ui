import { createApp, createSSRApp, defineComponent, h, nextTick, ref, type PropType } from 'vue'
import { renderToString } from 'vue/server-renderer'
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
