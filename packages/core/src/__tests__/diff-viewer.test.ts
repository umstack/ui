import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { DiffViewerController } from '../diff-viewer.js'
import type { DiffViewerOptions } from '../diff-viewer.js'

describe('DiffViewerController with long texts', () => {
  let controller: DiffViewerController
  let options: DiffViewerOptions
  const root = document.createElement('section')
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] })
    document.body.append(root)
  })
  afterEach(() => {
    controller.disconnect()
    vi.restoreAllMocks()
    vi.useRealTimers()
    document.body.replaceChildren()
    root.replaceChildren()
  })
  const connect = (next: DiffViewerOptions) => {
    options = next
    controller = new DiffViewerController(root, () => options)
    controller.connect()
  }
  const get = (name: string) => root.querySelector<HTMLElement>(`.diff-viewer-${name}`)!
  const numbers = () => [...root.querySelectorAll('tbody td.diff-viewer-number')].map(cell => cell.textContent)
  const text = (count: number, name: string) => Array.from({ length: count }, (_, index) => `${name} ${index}`).join('\n')

  it('keeps one bounded part in the page and finds changes in other parts', () => {
    connect({ oldText: `start\n${text(700, 'old')}\nsame\nend`, newText: `start\n${text(700, 'new')}\nsame\nEND`, defaultView: 'split' })
    expect(root.querySelectorAll('tbody tr')).toHaveLength(300)
    expect(get('part-text').textContent).toBe('Part 1 of 3')
    const [previous, next] = root.querySelectorAll<HTMLElement>('.diff-viewer-part')
    expect(previous!.getAttribute('aria-disabled')).toBe('true')
    next!.click()
    expect(get('status').textContent).toBe('Part 2 of 3')
    expect(numbers()[0]).toBe('301')
    get('next').click()
    get('next').click()
    expect(get('part-text').textContent).toBe('Part 3 of 3')
    expect(root.querySelector('[data-current]')!.textContent).toContain('END')
    // Switching the layout keeps the current change in the page.
    root.querySelectorAll<HTMLElement>('.diff-viewer-view')[1]!.click()
    expect(root.querySelector('[data-current]')!.textContent).toContain('end')
  })

  it('splits rows with very long lines into smaller parts', () => {
    const line = 'слово '.repeat(5_000)
    connect({ oldText: '', newText: [line, line, line].join('\n') })
    expect(get('part-text').textContent).toBe('Part 1 of 3')
    expect(root.querySelectorAll('tbody tr')).toHaveLength(1)
  })

  it('compares in slices, shows progress, and drops a comparison that is out of date', () => {
    // Every look at the clock takes longer than a slice.
    let now = 0
    vi.spyOn(performance, 'now').mockImplementation(() => now += 20)
    const compared = vi.fn()
    connect({ oldText: text(5_000, 'a'), newText: text(5_000, 'b'), onCompare: compared })
    expect(get('message').textContent).toBe('Comparing…')
    expect(get('region').getAttribute('aria-busy')).toBe('true')
    vi.advanceTimersByTime(3)
    options = { ...options, oldText: 'one', newText: 'two' }
    controller.sync()
    vi.runAllTimers()
    expect(compared).toHaveBeenCalledExactlyOnceWith({ status: 'compared', changes: 1, removed: 1, added: 1 })
    expect(get('region').hasAttribute('aria-busy')).toBe(false)
    expect(get('status').textContent).toBe('1 change: 1 line removed, 1 line added')
  })

  it('continues an unfinished comparison after a reconnect', () => {
    let now = 0
    vi.spyOn(performance, 'now').mockImplementation(() => now += 20)
    connect({ oldText: text(5_000, 'a'), newText: text(5_000, 'b') })
    controller.disconnect()
    vi.runAllTimers()
    expect(get('message').textContent).toBe('Comparing…')
    controller.connect()
    vi.runAllTimers()
    expect(root.querySelector('table')).not.toBeNull()
  })

  it('starts in one column when the viewer is narrow', () => {
    vi.spyOn(root, 'clientWidth', 'get').mockReturnValue(360)
    connect({ oldText: 'a', newText: 'b' })
    expect(root.querySelector('table')!.dataset.view).toBe('unified')
  })

  it('reads a change late in a long line, and repeats itself on a second press', () => {
    const start = 'слово '.repeat(120)
    connect({ oldText: `${start}десять днів`, newText: `${start}п’ять днів` })
    get('next').click()
    const first = get('status').textContent!
    expect(first).toContain('десять днів')
    expect(first).toContain('п’ять днів')
    expect(first.length).toBeLessThan(300)
    get('next').click()
    expect(get('status').textContent).not.toBe(first)
  })

  it('names changes that a voice would skip', () => {
    connect({ oldText: 'one two\n\nend', newText: 'one  two\n   \nend' })
    expect(root.querySelector('ins')!.textContent).toBe(' added: 2 spaces   end of added text ')
    expect(root.querySelectorAll('tbody tr')[1]!.textContent).toContain('Added line:    3 spaces')
  })

  it('keeps focus in the viewer when an update removes the focused button', () => {
    connect({ oldText: `a\n${text(20, 'x')}`, newText: `b\n${text(20, 'x')}` })
    get('fold').focus()
    options = { ...options, labels: { showUnchanged: count => `Показати ${count}` } }
    controller.sync()
    expect(document.activeElement!.textContent).toBe('Показати 17')
    get('next').focus()
    options = { ...options, newText: options.oldText }
    controller.sync()
    expect(document.activeElement).toBe(get('region'))
  })

  it('does not announce a result that is out of date', () => {
    connect({ oldText: 'a', newText: 'b' })
    options = { ...options, newText: 'a' }
    controller.sync()
    vi.advanceTimersByTime(900)
    vi.spyOn(performance, 'now').mockImplementation((now => () => now += 20)(0))
    options = { ...options, oldText: text(5_000, 'a'), newText: text(5_000, 'b') }
    controller.sync()
    vi.advanceTimersByTime(100)
    expect(get('status').textContent).toBe('')
  })
})
