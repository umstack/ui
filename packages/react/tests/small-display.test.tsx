import { act, StrictMode, type ReactNode } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import { afterEach, expect, it, vi } from 'vitest'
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

const testGlobal = globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }
const runAct = async (fn: () => void | Promise<void>) => {
  testGlobal.IS_REACT_ACT_ENVIRONMENT = true
  try {
    await act(fn)
  } finally {
    delete testGlobal.IS_REACT_ACT_ENVIRONMENT
  }
}

function makeMount<P>(render: (props: P) => ReactNode) {
  return async (initial: P) => {
    const container = document.createElement('div')
    document.body.append(container)
    const root = createRoot(container)
    let current = { ...initial }
    const draw = () => runAct(async () => { root.render(<StrictMode>{render(current)}</StrictMode>) })
    await draw()
    return {
      container,
      flush: () => runAct(async () => { await Promise.resolve() }),
      update: async (next: Partial<P>) => { current = { ...current, ...next }; await draw() },
      destroy: () => runAct(async () => { root.unmount(); container.remove() }),
    }
  }
}

smallDisplayContract('React', {
  relativeTime: makeMount(props => <RelativeTime {...props} />),
  countdown: makeMount(props => <Countdown {...props} />),
  countUp: makeMount(props => <CountUp {...props} />),
  meter: makeMount(props => <Meter {...props} />),
  statusDot: makeMount(props => <StatusDot {...props} />),
  reactionBar: makeMount(props => <ReactionBar {...props} />),
  resultPage: makeMount(({ actionText, ...props }) => (
    <ResultPage {...props} actions={actionText ? <button type="button">{actionText}</button> : undefined} />
  )),
  errorPage: makeMount(({ actionText, ...props }) => (
    <ErrorPage {...props} actions={actionText ? <button type="button">{actionText}</button> : undefined} />
  )),
  settingsList: makeMount(({ wrapInForm, ...props }) =>
    wrapInForm ? <form><SettingsList {...props} /></form> : <SettingsList {...props} />),
  watermark: makeMount(({ contentText, ...props }) => (
    <Watermark {...props}>{contentText && <p>{contentText}</p>}</Watermark>
  )),
})

afterEach(() => document.body.replaceChildren())

it('server-renders and hydrates all small-display components without warnings', async () => {
  const now = Date.UTC(2026, 11, 25, 12, 0, 0)
  const tree = (
    <div>
      <RelativeTime value={now - 300_000} now={now} locale="en" timeZone="UTC" />
      <Countdown target={now + 60_000} now={now} locale="en" />
      <CountUp value={1234} locale="en-US" disableAnimation />
      <Meter value={70} label="Storage" />
      <StatusDot status="online" label="Live" />
      <ReactionBar defaultReactions={[{ id: 'like', emoji: '👍', label: 'Like', count: 1 }]} />
      <ResultPage status="success" title="Saved" />
      <ErrorPage code="404" />
      <SettingsList items={[{ id: 'a', label: 'Alerts', checked: true }]} />
      <Watermark text="DRAFT"><p>Body</p></Watermark>
    </div>
  )
  const container = document.createElement('div')
  container.innerHTML = renderToString(tree)
  document.body.append(container)
  expect(container.querySelector('time.relative-time')?.textContent).toBe('5 minutes ago')
  expect(container.querySelector('meter.meter-native')).not.toBeNull()
  expect(container.querySelector('.status-dot-label')?.textContent).toBe('Live')

  const error = vi.spyOn(console, 'error').mockImplementation(() => {})
  let root!: ReturnType<typeof hydrateRoot>
  await runAct(async () => { root = hydrateRoot(container, tree) })
  expect(error).not.toHaveBeenCalled()
  error.mockRestore()
  await runAct(async () => { root.unmount() })
})
