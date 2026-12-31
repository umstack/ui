import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Announcer } from '../announcer.js'

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  document.body.replaceChildren()
  vi.useRealTimers()
})

describe('Announcer rate limiting', () => {
  it('speaks the first polite message after the standard delay and rate-limits rapid follow-ups', () => {
    const announcer = new Announcer({ minInterval: 1000 })
    announcer.announce('10 results')
    const region = document.querySelector<HTMLElement>('[data-um-announcer="polite"]')!
    expect(region.textContent).toBe('')

    vi.advanceTimersByTime(99)
    expect(region.textContent).toBe('')
    vi.advanceTimersByTime(1)
    expect(region.textContent).toBe('10 results')

    // Rapid updates during the 1000ms cooldown coalesce into one trailing message.
    vi.advanceTimersByTime(200)
    announcer.announce('9 results')
    expect(region.textContent).toBe('')
    vi.advanceTimersByTime(300)
    announcer.announce('8 results')
    vi.advanceTimersByTime(500 + 99)
    expect(region.textContent).toBe('')
    vi.advanceTimersByTime(1)
    expect(region.textContent).toBe('8 results')

    announcer.dispose()
  })

  it('works with timer-only fake timers (without faking Date)', () => {
    vi.useRealTimers()
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    const announcer = new Announcer({ delay: 50, minInterval: 400 })
    announcer.announce('First')
    vi.advanceTimersByTime(50)
    const region = document.querySelector<HTMLElement>('[data-um-announcer="polite"]')!
    expect(region.textContent).toBe('First')
    announcer.announce('Second')
    announcer.announce('Third')
    vi.advanceTimersByTime(400 + 49)
    expect(region.textContent).toBe('')
    vi.advanceTimersByTime(1)
    expect(region.textContent).toBe('Third')
    announcer.dispose()
  })

  it('speaks immediately after the minimum interval has already elapsed', () => {
    const announcer = new Announcer({ delay: 50, minInterval: 500 })
    announcer.announce('Step 1')
    vi.advanceTimersByTime(50)
    const region = document.querySelector<HTMLElement>('[data-um-announcer="polite"]')!
    expect(region.textContent).toBe('Step 1')

    vi.advanceTimersByTime(600)
    announcer.announce('Step 2')
    vi.advanceTimersByTime(49)
    expect(region.textContent).toBe('')
    vi.advanceTimersByTime(1)
    expect(region.textContent).toBe('Step 2')

    announcer.dispose()
  })

  it('keeps assertive announcements unthrottled by default and separate from polite throttling', () => {
    const announcer = new Announcer({ minInterval: 1500 })
    announcer.announce('Loading results', 'polite')
    vi.advanceTimersByTime(100)

    announcer.announce('Could not save draft. Try again.', 'assertive')
    vi.advanceTimersByTime(100)
    expect(document.querySelector('[data-um-announcer="assertive"]')?.textContent)
      .toBe('Could not save draft. Try again.')

    announcer.announce('Connection lost. Reconnect to save.', 'assertive')
    vi.advanceTimersByTime(100)
    expect(document.querySelector('[data-um-announcer="assertive"]')?.textContent)
      .toBe('Connection lost. Reconnect to save.')

    announcer.dispose()
  })

  it('supports assertiveMinInterval and per-call immediate override', () => {
    const announcer = new Announcer({ delay: 50, minInterval: 1000, assertiveMinInterval: 400 })
    announcer.announce('First alert', 'assertive')
    vi.advanceTimersByTime(50)
    const region = document.querySelector<HTMLElement>('[data-um-announcer="assertive"]')!
    expect(region.textContent).toBe('First alert')

    announcer.announce('Second alert', 'assertive')
    vi.advanceTimersByTime(400 + 49)
    expect(region.textContent).toBe('')
    vi.advanceTimersByTime(1)
    expect(region.textContent).toBe('Second alert')

    announcer.announce('Urgent alert', 'assertive', { immediate: true })
    vi.advanceTimersByTime(50)
    expect(region.textContent).toBe('Urgent alert')

    announcer.dispose()
  })

  it('ignores empty or whitespace-only messages and supports clear() without disposing', () => {
    const announcer = new Announcer({ minInterval: 1000 })
    announcer.announce('   ')
    expect(document.querySelector('[data-um-announcer]')).toBeNull()

    announcer.announce('Saved')
    announcer.clear('polite')
    vi.runAllTimers()
    expect(document.querySelector('[data-um-announcer="polite"]')?.textContent).toBe('')

    announcer.announce('Saved again')
    vi.advanceTimersByTime(100)
    expect(document.querySelector('[data-um-announcer="polite"]')?.textContent).toBe('Saved again')

    announcer.dispose()
  })

  it('does not speak a waiting message after an empty one', () => {
    const announcer = new Announcer({ minInterval: 1000 })
    announcer.announce('3 matches')
    announcer.announce('')
    vi.runAllTimers()
    const region = document.querySelector<HTMLElement>('[data-um-announcer="polite"]')!
    expect(region.textContent).toBe('')

    announcer.announce('2 matches')
    vi.advanceTimersByTime(100)
    announcer.announce('1 match')
    announcer.announce('')
    vi.runAllTimers()
    expect(region.textContent).toBe('')
    announcer.dispose()
  })

  it('empties the region in a newly opened dialog before it writes the held message', () => {
    const announcer = new Announcer({ minInterval: 1000 })
    announcer.announce('First')
    vi.advanceTimersByTime(100)
    announcer.announce('Last')
    const dialog = document.createElement('dialog')
    dialog.open = true
    const button = document.createElement('button')
    dialog.append(button)
    document.body.append(dialog)
    button.focus()

    const region = document.querySelector<HTMLElement>('[data-um-announcer="polite"]')!
    vi.advanceTimersByTime(1000)
    expect(region.parentElement).toBe(dialog)
    expect(region.textContent).toBe('')
    vi.advanceTimersByTime(100)
    expect(region.textContent).toBe('Last')
    announcer.dispose()
  })

  it('normalizes invalid or negative timing options safely', () => {
    const announcer = new Announcer({ delay: -10, minInterval: Number.NaN })
    announcer.announce('Ready')
    vi.advanceTimersByTime(100)
    expect(document.querySelector('[data-um-announcer="polite"]')?.textContent).toBe('Ready')
    announcer.dispose()
  })
})
