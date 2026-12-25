import { createApp, h, nextTick, type VNode } from 'vue'
import { directionContract, type DirectionKind } from '../../core/test-support/direction-contract.js'
import Badge from '../src/Badge.vue'
import DateInput from '../src/DateInput.vue'
import InputOTP from '../src/InputOTP.vue'
import ScrollShadow from '../src/ScrollShadow.vue'
import Stat from '../src/Stat.vue'
import Tabs from '../src/Tabs.vue'

const views: Record<DirectionKind, () => VNode> = {
  'date-input': () => h(DateInput, { locale: 'he-IL', defaultValue: '2026-09-15' }),
  'arabic-date-input': () => h(DateInput, { locale: 'ar-EG', defaultValue: '2026-09-15' }),
  'input-otp': () => h(InputOTP, { length: 4 }),
  'scroll-shadow': () => h(ScrollShadow, { orientation: 'horizontal' }, () => h('p', 'Wide')),
  'signed-text': () => h('div', [h(Badge, { content: '99+' }), h(Stat, { label: 'Sales', value: '12', trend: '+12%' })]),
  tabs: () => h(Tabs),
}

directionContract('Vue', (host, kind) => {
  const app = createApp({ render: views[kind] })
  app.mount(host)
  return {
    flush: async () => { await nextTick(); await nextTick() },
    destroy: () => app.unmount(),
  }
}, { tabsKeyboard: false })
