import { createRoot, type RemixNode } from '@remix-run/component'
import { renderToString } from '@remix-run/component/server'
import { expect, it, vi } from 'vitest'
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

it('hydrates the server markup when the browser has another clock than the server', async () => {
  vi.useFakeTimers()
  const server = Date.UTC(2026, 11, 25, 12)
  vi.setSystemTime(server)
  const page = (
    <div>
      <RelativeTime value={server - 300_000} />
      <Countdown target={server + 60_000} />
      <CountUp value={1234} />
      <ReactionBar defaultReactions={[{ id: 'like', emoji: '👍', label: 'Like', count: 1 }]} />
      <SettingsList items={[{ id: 'a', label: 'Alerts', checked: true }]} />
    </div>
  )
  const container = document.createElement('div')
  container.innerHTML = await renderToString(page)
  const time = container.querySelector('time.relative-time')!
  const chip = container.querySelector('.reaction-chip')!
  const toggle = container.querySelector<HTMLInputElement>('[role="switch"]')!
  expect(time.textContent).toContain('Dec 25, 2026')
  expect(chip.getAttribute('aria-label')).toBe('Like, 1 reaction')
  expect(toggle.checked).toBe(true)

  vi.setSystemTime(server + 7_000)
  const root = createRoot(container)
  root.render(page)
  root.flush()
  await Promise.resolve()
  root.flush()
  // The browser takes over the same elements instead of building new ones.
  expect(container.querySelector('time.relative-time')).toBe(time)
  expect(container.querySelector('.reaction-chip')).toBe(chip)
  expect(container.querySelector('[role="switch"]')).toBe(toggle)
  expect(time.textContent).toBe('5 minutes ago')
  expect(container.querySelector('.countdown time')!.getAttribute('datetime')).toBe('PT0H0M53S')
  root.dispose()
  vi.useRealTimers()
})
