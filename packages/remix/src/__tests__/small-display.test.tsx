import { createRoot, type RemixNode } from '@remix-run/component'
import { smallDisplayContract } from '../../../core/test-support/small-display-contract.js'
import { CountUp } from '../count-up.js'
import { Countdown } from '../countdown.js'
import { Meter } from '../meter.js'
import { ReactionBar } from '../reaction-bar.js'
import { RelativeTime } from '../relative-time.js'
import { ErrorPage, ResultPage } from '../result-page.js'
import { SettingsList } from '../settings-list.js'
import { StatusDot } from '../status-dot.js'
import { Watermark } from '../watermark.js'

function makeRemixMount<P>(renderView: (props: P) => RemixNode) {
  return async (initial: P) => {
    const container = document.createElement('div')
    document.body.append(container)
    const root = createRoot(container)
    let current = { ...initial }
    const draw = () => {
      root.render(renderView(current))
      root.flush()
    }
    const flush = async () => { await Promise.resolve(); root.flush(); await Promise.resolve() }
    draw()
    await flush()
    return {
      container,
      flush,
      update: async (next: Partial<P>) => {
        current = { ...current, ...next }
        draw()
        await flush()
      },
      destroy: () => {
        root.dispose()
        container.remove()
      },
    }
  }
}

smallDisplayContract('Remix', {
  relativeTime: makeRemixMount(props => <RelativeTime {...props} />),
  countdown: makeRemixMount(props => <Countdown {...props} />),
  countUp: makeRemixMount(props => <CountUp {...props} />),
  meter: makeRemixMount(props => <Meter {...props} />),
  statusDot: makeRemixMount(props => <StatusDot {...props} />),
  reactionBar: makeRemixMount(props => <ReactionBar {...props} />),
  resultPage: makeRemixMount(({ actionText, ...props }) => (
    <ResultPage {...props} actions={actionText ? <button type="button">{actionText}</button> : undefined} />
  )),
  errorPage: makeRemixMount(({ actionText, ...props }) => (
    <ErrorPage {...props} actions={actionText ? <button type="button">{actionText}</button> : undefined} />
  )),
  settingsList: makeRemixMount(({ wrapInForm, ...props }) =>
    wrapInForm ? <form><SettingsList {...props} /></form> : <SettingsList {...props} />),
  watermark: makeRemixMount(({ contentText, ...props }) => (
    <Watermark {...props}>{contentText && <p>{contentText}</p>}</Watermark>
  )),
})
