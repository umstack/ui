import { render, type JSX } from '@solidjs/web'
import { createSignal, flush } from 'solid-js'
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

function makeSolidMount<P extends object>(renderView: (props: () => P) => JSX.Element) {
  return async (initial: P) => {
    const container = document.createElement('div')
    document.body.append(container)
    const [box, setBox] = createSignal<{ value: P }>({ value: { ...initial } })
    const dispose = render(() => renderView(() => box().value), container)
    flush()
    await Promise.resolve()
    return {
      container,
      flush: async () => { flush(); await Promise.resolve() },
      update: async (next: Partial<P>) => {
        setBox(prev => ({ value: { ...prev.value, ...next } }))
        flush()
        await Promise.resolve()
      },
      destroy: async () => {
        dispose()
        container.remove()
      },
    }
  }
}

smallDisplayContract('Solid', {
  relativeTime: makeSolidMount(p => <RelativeTime {...p()} />),
  countdown: makeSolidMount(p => <Countdown {...p()} />),
  countUp: makeSolidMount(p => <CountUp {...p()} />),
  meter: makeSolidMount(p => <Meter {...p()} />),
  statusDot: makeSolidMount(p => <StatusDot {...p()} />),
  reactionBar: makeSolidMount(p => <ReactionBar {...p()} />),
  resultPage: makeSolidMount(p => (
    <ResultPage {...p()} actions={p().actionText ? <button type="button">{p().actionText}</button> : undefined} />
  )),
  errorPage: makeSolidMount(p => (
    <ErrorPage {...p()} actions={p().actionText ? <button type="button">{p().actionText}</button> : undefined} />
  )),
  settingsList: makeSolidMount(p =>
    p().wrapInForm ? <form><SettingsList {...p()} /></form> : <SettingsList {...p()} />),
  watermark: makeSolidMount(p => (
    <Watermark {...p()}>{p().contentText && <p>{p().contentText}</p>}</Watermark>
  )),
})
