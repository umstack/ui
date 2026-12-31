import { act, StrictMode, useState, type ReactNode } from 'react'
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

it('hydrates without a mismatch when the browser has another clock and time zone than the server', async () => {
  vi.useFakeTimers()
  const server = Date.UTC(2026, 11, 25, 12)
  vi.setSystemTime(server)
  const tree = (
    <div>
      <RelativeTime value={server - 300_000} />
      <Countdown target={server + 60_000} />
      <CountUp value={1234} />
      <Meter value={70} label="Storage" />
      <StatusDot status="online" label="Live" />
      <ReactionBar defaultReactions={[{ id: 'like', emoji: '👍', label: 'Like', count: 1 }]} />
      <ResultPage status="success" title="Saved" />
      <ErrorPage code="404" />
      <SettingsList items={[{ id: 'a', label: 'Alerts', checked: true }]} />
      <Watermark text="DRAFT" protect><p>Body</p></Watermark>
    </div>
  )
  const container = document.createElement('div')
  container.innerHTML = renderToString(tree)
  document.body.append(container)
  const time = () => container.querySelector('time.relative-time')!.textContent
  // The server does not know the reader's clock, so it writes the date itself.
  expect(time()).toContain('Dec 25, 2026')
  expect(container.querySelector('.reaction-chip')!.getAttribute('aria-label')).toBe('Like, 1 reaction')
  expect(container.querySelector('[role="switch"]')!.hasAttribute('checked')).toBe(true)

  vi.setSystemTime(server + 7_000)
  const error = vi.spyOn(console, 'error').mockImplementation(() => {})
  let root!: ReturnType<typeof hydrateRoot>
  await runAct(async () => { root = hydrateRoot(container, tree) })
  expect(error).not.toHaveBeenCalled()
  expect(time()).toBe('5 minutes ago')
  expect(container.querySelector('.countdown time')!.getAttribute('datetime')).toBe('PT0H0M53S')
  error.mockRestore()
  await runAct(async () => { root.unmount() })
  vi.useRealTimers()
})

it('Countdown reports the end once in Strict Mode with new labels on every render', async () => {
  vi.useFakeTimers()
  const start = Date.UTC(2026, 11, 25, 12)
  vi.setSystemTime(start)
  const onComplete = vi.fn()
  function Page() {
    const [ends, setEnds] = useState(0)
    return (
      <Countdown target={start + 1000} labels={{ completed: `Finished ${ends}` }}
        onComplete={() => { onComplete(); setEnds(count => count + 1) }} />
    )
  }
  const container = document.createElement('div')
  const root = createRoot(container)
  await runAct(async () => { root.render(<StrictMode><Page /></StrictMode>) })
  await runAct(async () => { vi.advanceTimersByTime(5000) })
  expect(onComplete).toHaveBeenCalledTimes(1)
  await runAct(async () => { root.unmount() })
  vi.useRealTimers()
})
