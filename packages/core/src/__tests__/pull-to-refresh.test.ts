import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { deferred } from './support/deferred.js'
import { touchDrag } from './support/pointer.js'
import { PullToRefreshController, type PullToRefreshOptions } from '../pull-to-refresh.js'

let controller: PullToRefreshController

beforeEach(() => { vi.useFakeTimers() })
afterEach(() => {
  controller.disconnect()
  document.body.replaceChildren()
  document.documentElement.scrollTop = 0
  vi.useRealTimers()
})

function mount(initial: PullToRefreshOptions = {}) {
  document.body.innerHTML = '<div id="root"><div class="pull-to-refresh-content"><div id="inner"><p>Row</p></div></div></div>'
  const root = document.querySelector<HTMLElement>('#root')!
  let options = initial
  controller = new PullToRefreshController(root, () => options)
  controller.connect()
  return {
    content: root.querySelector<HTMLElement>('.pull-to-refresh-content')!,
    inner: document.querySelector<HTMLElement>('#inner')!,
    row: root.querySelector('p')!,
    button: root.querySelector<HTMLButtonElement>('.pull-to-refresh-button')!,
    status: () => root.querySelector('.pull-to-refresh-status')!.textContent,
    update(next: PullToRefreshOptions) { options = { ...options, ...next }; controller.sync() },
  }
}

const down = [[50, 10], [50, 40], [50, 200]] as const

describe('PullToRefreshController', () => {
  it('refreshes after a pull with one finger and says when it is done', async () => {
    const refresh = deferred()
    const onRefresh = vi.fn(() => refresh.promise)
    const { row, status } = mount({ onRefresh })
    // The browser must not scroll or reload the page with the same finger.
    expect(touchDrag(row, down)).toBe(true)
    expect(controller.currentState).toBe('refreshing')
    touchDrag(row, down)
    expect(onRefresh).toHaveBeenCalledOnce()
    await refresh.resolve()
    expect(controller.currentState).toBe('complete')
    expect(status()).toBe('Content updated')
    vi.advanceTimersByTime(1000)
    expect(controller.currentState).toBe('idle')
  })

  it.each([
    ['a short pull', [[50, 10], [50, 40]], 'touchend', 1],
    ['a swipe to the side', [[50, 10], [90, 20], [200, 200]], 'touchend', 1],
    ['scrolling up', [[50, 200], [50, 100]], 'touchend', 1],
    ['a pinch', down, 'touchend', 2],
    ['a pull that the system interrupted', down, 'touchcancel', 1],
  ] as const)('does nothing for %s', (_name, points, end, fingers) => {
    const onRefresh = vi.fn()
    const { row } = mount({ onRefresh })
    touchDrag(row, points, end, fingers)
    expect(onRefresh).not.toHaveBeenCalled()
    expect(controller.currentState).toBe('idle')
  })

  it('leaves the finger to a list that is not at its top, inside or around it', () => {
    const onRefresh = vi.fn()
    const { row, inner, content } = mount({ onRefresh })
    inner.scrollTop = 30
    expect(touchDrag(row, down)).toBe(false)
    inner.scrollTop = 0
    document.documentElement.scrollTop = 200
    expect(touchDrag(row, down)).toBe(false)
    expect(onRefresh).not.toHaveBeenCalled()

    // The content scrolls on its own, so the page around it does not matter.
    Object.defineProperties(content, { scrollHeight: { value: 900 }, clientHeight: { value: 300 } })
    touchDrag(row, down)
    expect(onRefresh).toHaveBeenCalledOnce()
  })

  it('offers a button that keeps focus while it works', async () => {
    const refresh = deferred()
    const onRefresh = vi.fn(() => refresh.promise)
    const { button } = mount({ onRefresh })
    button.focus()
    button.click()
    button.click()
    expect(onRefresh).toHaveBeenCalledOnce()
    expect(document.activeElement).toBe(button)
    expect(button.getAttribute('aria-disabled')).toBe('true')
  })

  it('says that a refresh failed instead of that it worked', async () => {
    const refresh = deferred()
    const { button, status } = mount({ onRefresh: () => refresh.promise, failedLabel: 'Не вдалося оновити' })
    button.click()
    await refresh.reject()
    expect(controller.currentState).toBe('failed')
    expect(status()).toBe('Не вдалося оновити')
  })

  it('follows a refreshing state that the owner controls', () => {
    const { button, status, update } = mount({ refreshing: false, onRefresh: () => update({ refreshing: true }) })
    button.click()
    expect(controller.currentState).toBe('refreshing')
    expect(status()).toBe('Refreshing…')
    update({ refreshing: false })
    expect(controller.currentState).toBe('complete')
    vi.advanceTimersByTime(1000)
    expect(controller.currentState).toBe('idle')
  })
})
