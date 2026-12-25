import { createRawSnippet, flushSync, mount, tick, unmount } from 'svelte'
import { directionContract, type DirectionKind } from '../../core/test-support/direction-contract.js'
import Badge from '../src/Badge.svelte'
import DateInput from '../src/DateInput.svelte'
import InputOTP from '../src/InputOTP.svelte'
import ScrollShadow from '../src/ScrollShadow.svelte'
import Stat from '../src/Stat.svelte'
import Tabs from '../src/Tabs.svelte'

const views: Record<DirectionKind, (target: HTMLElement) => Record<string, unknown>> = {
  'date-input': target => mount(DateInput, { target, props: { locale: 'he-IL', defaultValue: '2026-09-15' } }),
  'arabic-date-input': target => mount(DateInput, { target, props: { locale: 'ar-EG', defaultValue: '2026-09-15' } }),
  'input-otp': target => mount(InputOTP, { target, props: { length: 4 } }),
  'scroll-shadow': target => mount(ScrollShadow, {
    target,
    props: { orientation: 'horizontal', children: createRawSnippet(() => ({ render: () => '<p>Wide</p>' })) },
  }),
  'signed-text': target => ({
    badge: mount(Badge, { target, props: { content: '99+' } }),
    stat: mount(Stat, { target, props: { label: 'Sales', value: '12', trend: '+12%' } }),
  }),
  tabs: target => mount(Tabs, { target }),
}

directionContract('Svelte', (host, kind) => {
  const app = views[kind](host)
  return {
    flush: async () => { flushSync(); await tick(); flushSync() },
    destroy: async () => {
      const mounted = kind === 'signed-text' ? Object.values(app) as Record<string, unknown>[] : [app]
      for (const view of mounted) await unmount(view)
    },
  }
}, { tabsKeyboard: false })
