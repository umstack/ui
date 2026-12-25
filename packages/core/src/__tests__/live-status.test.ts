import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { LiveStatus } from '../live-status.js'

describe('LiveStatus', () => {
  let live: LiveStatus
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    live = new LiveStatus()
  })
  afterEach(() => { vi.useRealTimers() })
  /** What one render shows and reports. */
  const render = (newest: string) => {
    const shown = live.text(newest)
    live.say(newest)
    return shown
  }

  it('shows the first text at once and only the newest of those that follow', () => {
    let newest = ''
    const shown: string[] = []
    live.release = () => shown.push(render(newest))
    for (newest of ['5', '4', '3', '2']) shown.push(render(newest))
    expect(shown).toEqual(['5', '5', '5', '5'])
    vi.advanceTimersByTime(999)
    expect(shown).toHaveLength(4)
    vi.advanceTimersByTime(1)
    expect(shown.at(-1)).toBe('2')
    // The interval also runs after a text that waited.
    newest = '1'
    expect(render(newest)).toBe('2')
    vi.advanceTimersByTime(1000)
    expect(shown.at(-1)).toBe('1')
    vi.runAllTimers()
    expect(vi.getTimerCount()).toBe(0)
  })

  it('empties at once, drops what waited, and does not repeat a text that came back', () => {
    render('5')
    render('4')
    expect(render('')).toBe('')
    vi.runAllTimers()
    expect(live.current).toBe('')

    render('5')
    render('4')
    render('5')
    vi.runAllTimers()
    expect(live.current).toBe('5')
  })

  it('renders again for a newer text that was shown but never reported', () => {
    let shown = render('5')
    live.release = () => { shown = render('4') }
    expect(live.text('4')).toBe('5')
    vi.advanceTimersByTime(1000)
    expect(shown).toBe('4')
  })

  it('forgets everything after clear', () => {
    live.release = vi.fn()
    render('5')
    render('4')
    live.clear()
    expect([live.current, vi.getTimerCount()]).toEqual(['', 0])
    expect(live.release).not.toHaveBeenCalled()
  })
})
