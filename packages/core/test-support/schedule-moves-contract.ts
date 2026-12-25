import { afterEach, beforeEach, expect, it, vi } from 'vitest'

interface ScheduleTestView {
  container: HTMLElement
  update: (props: never) => Promise<void>
  flush: () => Promise<void>
}

interface Answerable { waitUntil: (promise: PromiseLike<unknown>) => void }

export interface ScheduleMoveCase<Props extends object, Move extends Answerable> {
  /** Mounts the component with its usual data and these props. */
  setup: (props: Props) => Promise<void>
  view: () => ScheduleTestView
  /** Props with the answer to a move. */
  onMove: (listener: (move: Move) => void) => Props
  /** Props with the owner's data after a move. */
  accept: (move: Move) => Props
  /** Props with data that is new, but has nothing to do with the item. */
  refresh: () => Props
  /** Props without the item. */
  remove?: () => Props
  /** The button that moves the item. */
  control: string
  /** Keys that carry the item to its new place, or none when a click on the button moves it at once. */
  keys: string[]
  title: string
  /** The first and the new place in words. */
  from: string
  to: string
  returned?: string
  moved?: string
  moving?: string
}

/** What every schedule promises about a move, whatever its items are. */
export function scheduleMovesContract<Props extends object, Move extends Answerable>(test: ScheduleMoveCase<Props, Move>) {
  const { title, from, to, keys } = test
  const moved = test.moved ?? `${title} moved to ${to}.`
  const returned = test.returned ?? `${title} was not moved. It is back at ${from}.`
  const moving = test.moving ?? `Moving ${title} to ${to}…`

  beforeEach(() => { vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] }) })
  afterEach(() => { vi.useRealTimers() })

  const announced = () => {
    vi.advanceTimersByTime(100)
    const regions = [...document.querySelectorAll<HTMLElement>('[data-um-announcer]')]
    const text = regions.map(region => region.textContent).filter(Boolean).join(' | ')
    for (const region of regions) region.textContent = ''
    // Date ranges have thin spaces.
    return text.replace(/\u2009/g, ' ')
  }
  const control = () => test.view().container.querySelector<HTMLButtonElement>(test.control)!
  const item = () => {
    const stop = control().closest<HTMLElement>('[data-schedule-stop]')!
    return `${stop.dataset.scheduleStop} ${stop.textContent}`
  }
  const press = async (...pressed: string[]) => {
    for (const key of pressed) {
      document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }))
      await test.view().flush()
    }
  }
  const update = async (props: Props) => { await test.view().update(props as never); await test.view().flush() }
  const move = async () => {
    control().focus()
    if (keys.length) {
      await press('Enter', ...keys)
      announced()
      await press('Enter')
    } else {
      control().click()
      await test.view().flush()
    }
  }

  it('puts a refused move back and says so', async () => {
    const onMove = vi.fn()
    await test.setup(test.onMove(onMove))
    await move()
    expect(onMove).toHaveBeenCalledOnce()
    vi.advanceTimersByTime(150)
    expect(announced()).toBe(returned)
    expect(document.activeElement).toBe(control())
  })

  it('says where an accepted item went and keeps its focus', async () => {
    let accepted: Props | undefined
    await test.setup(test.onMove(change => { accepted = test.accept(change) }))
    await move()
    await update(accepted!)
    expect(announced()).toBe(moved)
    vi.advanceTimersByTime(150)
    expect(announced()).toBe('')
    expect(document.activeElement).toBe(control())
  })

  it('shows the item in its new place while the owner waits, then follows the data', async () => {
    let reject!: (error: Error) => void
    await test.setup(test.onMove(change => { change.waitUntil(new Promise((_, fail) => { reject = fail })) }))
    const before = item()
    await move()
    expect(item()).not.toBe(before)
    expect(announced()).toBe(moving)
    expect(test.view().container.querySelector('[data-pending]')).not.toBeNull()
    expect(document.activeElement).toBe(control())
    // Data that arrives before the answer does not end the wait.
    await update(test.refresh())
    expect(test.view().container.querySelector('[data-pending]')).not.toBeNull()
    reject(new Error('Offline'))
    for (let turn = 0; turn < 4; turn++) await test.view().flush()
    vi.advanceTimersByTime(150)
    expect(announced()).toBe(returned)
    expect(test.view().container.querySelector('[data-pending]')).toBeNull()
    expect(item()).toBe(before)
    expect(document.activeElement).toBe(control())
  })

  it('has one place in the tab order and keeps its elements when new data comes', async () => {
    await test.setup(test.onMove(vi.fn()))
    const stops = [...test.view().container.querySelectorAll<HTMLElement>('[data-schedule-part][tabindex="0"]')]
    expect(stops.length).toBeGreaterThan(0)
    expect(new Set(stops.map(button => button.closest('[data-schedule-stop]'))).size).toBe(1)
    const button = control()
    button.focus()
    await update(test.refresh())
    expect(control()).toBe(button)
    expect(document.activeElement).toBe(button)
  })

  if (!keys.length) return

  it('keeps a lifted item lifted when new data comes, and cancels with Escape', async () => {
    const onMove = vi.fn()
    await test.setup(test.onMove(onMove))
    control().focus()
    await press('Enter')
    expect(announced()).toContain(from)
    await press(...keys)
    expect(announced()).toBe(to)
    await update(test.refresh())
    expect(control().getAttribute('aria-pressed')).toBe('true')
    await press('Escape')
    expect(announced()).toMatch(/cancelled/)
    expect(control().getAttribute('aria-pressed')).toBe('false')
    await press('Enter', ...keys)
    await update(test.refresh())
    await press('Enter')
    expect(onMove).toHaveBeenCalledOnce()
  })

  it('ends the move when the item disappears', async () => {
    const onMove = vi.fn()
    await test.setup(test.onMove(onMove))
    control().focus()
    await press('Enter', ...keys)
    await update(test.remove!())
    expect(test.view().container.querySelector('[data-lifted]')).toBeNull()
    test.view().container.querySelector('section')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))
    await test.view().flush()
    expect(onMove).not.toHaveBeenCalled()
  })
}
