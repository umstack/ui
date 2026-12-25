import { createApp, defineComponent, h, nextTick, reactive, type Component } from 'vue'
import { smallDisplayContract } from '../../core/test-support/small-display-contract.js'
import { CountUp } from '../src/count-up.js'
import { Countdown } from '../src/countdown.js'
import { Meter } from '../src/meter.js'
import { ReactionBar } from '../src/reaction-bar.js'
import { RelativeTime } from '../src/relative-time.js'
import { ErrorPage, ResultPage } from '../src/result-page.js'
import { SettingsList } from '../src/settings-list.js'
import { StatusDot } from '../src/status-dot.js'
import { Watermark } from '../src/watermark.js'

function makeVueMount<P extends Record<string, any>>(
  component: Component,
  renderProps: (state: P) => { props: Record<string, any>; slots?: Record<string, () => any>; wrapInForm?: boolean },
) {
  return async (initial: P) => {
    const container = document.createElement('div')
    document.body.append(container)
    const state = reactive({ ...initial }) as P
    const app = createApp(defineComponent({
      setup() {
        return () => {
          const { props, slots, wrapInForm } = renderProps(state)
          const node = h(component, props, slots)
          return wrapInForm ? h('form', {}, [node]) : node
        }
      },
    }))
    app.mount(container)
    await nextTick()
    return {
      container,
      flush: async () => { await nextTick(); await Promise.resolve() },
      update: async (next: Partial<P>) => { Object.assign(state, next); await nextTick() },
      destroy: async () => { app.unmount(); container.remove(); await nextTick() },
    }
  }
}

smallDisplayContract('Vue', {
  relativeTime: makeVueMount(RelativeTime, s => ({ props: { ...s } })),
  countdown: makeVueMount(Countdown, ({ onTick, onComplete, ...rest }) => ({
    props: { ...rest, onTick, onComplete },
  })),
  countUp: makeVueMount(CountUp, ({ onComplete, ...rest }) => ({
    props: { ...rest, onComplete },
  })),
  meter: makeVueMount(Meter, s => ({ props: { ...s } })),
  statusDot: makeVueMount(StatusDot, s => ({ props: { ...s } })),
  reactionBar: makeVueMount(ReactionBar, ({ onToggle, onAdd, onReactionsChange, ...rest }) => ({
    props: { ...rest, onToggle, onAdd, onReactionsChange },
  })),
  resultPage: makeVueMount(ResultPage, ({ actionText, ...rest }) => ({
    props: rest,
    slots: actionText ? { actions: () => h('button', { type: 'button' }, actionText) } : undefined,
  })),
  errorPage: makeVueMount(ErrorPage, ({ actionText, ...rest }) => ({
    props: rest,
    slots: actionText ? { actions: () => h('button', { type: 'button' }, actionText) } : undefined,
  })),
  settingsList: makeVueMount(SettingsList, ({ wrapInForm, onItemChange, onValuesChange, ...rest }) => ({
    props: { ...rest, onItemChange, onValuesChange },
    wrapInForm,
  })),
  watermark: makeVueMount(Watermark, ({ contentText, ...rest }) => ({
    props: rest,
    slots: contentText ? { default: () => h('p', {}, contentText) } : undefined,
  })),
})
