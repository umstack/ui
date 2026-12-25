import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  RelativeTimeController,
  formatRelativeTime,
  initialRelativeTime,
  parseTimestamp,
  selectRelativeTimeUnit,
} from '../relative-time.js'

afterEach(() => {
  vi.useRealTimers()
})

describe('parseTimestamp', () => {
  it('parses Date, epoch numbers, and ISO strings while rejecting invalid inputs', () => {
    expect(parseTimestamp(new Date('2026-12-25T12:00:00Z'))?.toISOString()).toBe('2026-12-25T12:00:00.000Z')
    expect(parseTimestamp(Date.UTC(2026, 11, 25, 12, 0, 0))?.toISOString()).toBe('2026-12-25T12:00:00.000Z')
    expect(parseTimestamp(' 2026-12-25T12:00:00Z ')?.toISOString()).toBe('2026-12-25T12:00:00.000Z')

    expect(parseTimestamp('')).toBeNull()
    expect(parseTimestamp('   ')).toBeNull()
    expect(parseTimestamp('not-a-date')).toBeNull()
    expect(parseTimestamp(Number.NaN)).toBeNull()
    expect(parseTimestamp(Number.POSITIVE_INFINITY)).toBeNull()
    expect(parseTimestamp(new Date('invalid'))).toBeNull()
    expect(parseTimestamp(null)).toBeNull()
    expect(parseTimestamp(undefined)).toBeNull()
  })
})

describe('formatRelativeTime and selectRelativeTimeUnit', () => {
  const base = Date.UTC(2026, 11, 25, 12, 0, 0)

  it('formats past, present, and future timestamps in English', () => {
    const fiveMinAgo = formatRelativeTime(base - 5 * 60_000, { now: base, locale: 'en', timeZone: 'UTC' })
    expect(fiveMinAgo.valid).toBe(true)
    expect(fiveMinAgo.relative).toBe('5 minutes ago')
    expect(fiveMinAgo.iso).toBe('2026-12-25T11:55:00.000Z')
    expect(fiveMinAgo.exact).toContain('2026')

    const nowSnap = formatRelativeTime(base, { now: base, locale: 'en', numeric: 'auto' })
    expect(nowSnap.relative).toBe('now')

    const inTwoHours = formatRelativeTime(base + 2 * 3_600_000, { now: base, locale: 'en' })
    expect(inTwoHours.relative).toBe('in 2 hours')

    const yesterday = formatRelativeTime(base - 24 * 3_600_000, { now: base, locale: 'en', numeric: 'auto' })
    expect(yesterday.relative).toBe('yesterday')

    const alwaysYesterday = formatRelativeTime(base - 24 * 3_600_000, { now: base, locale: 'en', numeric: 'always' })
    expect(alwaysYesterday.relative).toBe('1 day ago')
  })

  it('formats Ukrainian plural forms via Intl.RelativeTimeFormat directly', () => {
    const oneMin = formatRelativeTime(base - 60_000, { now: base, locale: 'uk', numeric: 'always' })
    const twoMin = formatRelativeTime(base - 2 * 60_000, { now: base, locale: 'uk', numeric: 'always' })
    const fiveMin = formatRelativeTime(base - 5 * 60_000, { now: base, locale: 'uk', numeric: 'always' })
    expect(oneMin.relative).toBe('1 хвилину тому')
    expect(twoMin.relative).toBe('2 хвилини тому')
    expect(fiveMin.relative).toBe('5 хвилин тому')

    const inThreeDays = formatRelativeTime(base + 3 * 86_400_000, { now: base, locale: 'uk', numeric: 'always' })
    expect(inThreeDays.relative).toBe('через 3 дні')
  })

  it('handles month-ends, leap years, and time zones accurately', () => {
    const jan31 = new Date('2026-01-31T10:00:00Z')
    const feb28 = new Date('2026-02-28T10:00:00Z')
    const monthEnd = selectRelativeTimeUnit(jan31.getTime() - feb28.getTime(), jan31, feb28)
    expect(monthEnd.unit).toBe('month')
    expect(monthEnd.value).toBe(-1)

    const kyiv = formatRelativeTime('2026-12-25T22:30:00Z', { now: '2026-12-25T22:35:00Z', locale: 'en-GB', timeZone: 'Europe/Kyiv' })
    const ny = formatRelativeTime('2026-12-25T22:30:00Z', { now: '2026-12-25T22:35:00Z', locale: 'en-GB', timeZone: 'America/New_York' })
    expect(kyiv.exact).toContain('26')
    expect(ny.exact).toContain('25')
    expect(kyiv.exact).not.toBe(ny.exact)
  })

  it('handles invalid input and invalid locale/timeZone gracefully', () => {
    const invalid = formatRelativeTime('not-valid', { invalidLabel: 'Unknown date' })
    expect(invalid).toEqual({ valid: false, iso: '', relative: 'Unknown date', exact: 'Unknown date', nextUpdateMs: null })

    const fallback = formatRelativeTime(base - 120_000, { now: base, locale: 'invalid_locale!!!', timeZone: 'Mars/Olympus' })
    expect(fallback.valid).toBe(true)
    expect(fallback.relative).toContain('2')
  })
})

describe('calendar words', () => {
  const relative = (value: string, now: string, timeZone = 'UTC', locale = 'en') =>
    formatRelativeTime(value, { now, locale, timeZone }).relative

  it('says yesterday, last month, and last year only when the calendar agrees', () => {
    // 22.5 hours earlier, but still the same day.
    expect(relative('2026-12-25T00:30:00Z', '2026-12-25T23:00:00Z')).toBe('1 day ago')
    expect(relative('2026-12-24T00:30:00Z', '2026-12-25T00:15:00Z')).toBe('yesterday')
    expect(relative('2026-12-23T20:00:00Z', '2026-12-25T10:00:00Z', 'UTC', 'uk')).toBe('позавчора')
    expect(relative('2026-12-01T10:00:00Z', '2026-12-28T10:00:00Z')).toBe('1 month ago')
    expect(relative('2026-11-20T10:00:00Z', '2026-12-28T10:00:00Z')).toBe('last month')
    expect(relative('2026-01-10T10:00:00Z', '2026-12-20T10:00:00Z')).toBe('1 year ago')
  })

  it('reads the calendar in the displayed time zone', () => {
    // 23:30 on the 24th in London is already the 25th in Kyiv.
    expect(relative('2026-12-24T23:30:00Z', '2026-12-25T21:45:00Z', 'Europe/London')).toBe('yesterday')
    expect(relative('2026-12-24T23:30:00Z', '2026-12-25T21:45:00Z', 'Europe/Kyiv')).toBe('1 day ago')
  })
})

describe('initialRelativeTime', () => {
  it('depends on neither the clock nor the time zone, so the server and the browser agree', () => {
    const value = '2026-12-25T22:30:00Z'
    const first = initialRelativeTime(value)
    expect(first).toMatchObject({ valid: true, iso: '2026-12-25T22:30:00.000Z', nextUpdateMs: null })
    expect(first.relative.replace(/\s+/g, ' ')).toBe('Dec 25, 2026, 10:30 PM UTC')
    expect(initialRelativeTime(value, { timeZone: 'Europe/Kyiv' }).relative).toContain('Dec 26, 2026')
    expect(initialRelativeTime(value, { now: '2026-12-25T22:35:00Z' }).relative).toBe('5 minutes ago')
    expect(initialRelativeTime('nope').relative).toBe('Invalid date')
  })

  it('keeps the language when the time zone is unknown', () => {
    expect(initialRelativeTime('2026-12-25T10:30:00Z', { locale: 'uk', timeZone: 'Mars/Olympus' }).exact).toContain('груд')
  })
})

describe('RelativeTimeController', () => {
  const start = Date.UTC(2026, 11, 25, 12, 0, 0)
  const SECOND = 1000
  const MINUTE = 60 * SECOND
  const HOUR = 60 * MINUTE

  it.each([
    ['past minutes', -60 * SECOND, 5 * SECOND, 40],
    ['past hours', -HOUR, MINUTE, 60],
    ['future seconds', 40 * SECOND, SECOND, 60],
    ['future minutes', 5 * MINUTE, 5 * SECOND, 70],
    ['future hours', 3 * HOUR, MINUTE, 200],
    ['minutes to hours', -44 * MINUTE, 10 * SECOND, 20],
    ['hours to days', -21 * HOUR, 5 * MINUTE, 40],
    ['months', -40 * 24 * HOUR, 12 * HOUR, 60],
  ])('never shows a text that is out of date: %s', (_name, offset, step, steps) => {
    vi.useFakeTimers()
    vi.setSystemTime(start)
    const value = start + offset
    const options = { value, locale: 'en', timeZone: 'UTC' }
    let shown = ''
    const controller = new RelativeTimeController({ getOptions: () => options, onUpdate: next => { shown = next.relative } })
    controller.connect()
    const stale: string[] = []
    for (let index = 0; index < steps; index++) {
      vi.advanceTimersByTime(step)
      // On the exact boundary both texts are right.
      const right = [0, 2].map(late => formatRelativeTime(value, { ...options, now: Date.now() - late }).relative)
      // Month lengths differ, so months are checked once an hour.
      if (!right.includes(shown)) stale.push(`${(Date.now() - start) / SECOND}s: ${shown} instead of ${right[0]}`)
    }
    controller.disconnect()
    expect(stale).toEqual([])
  })

  it('does not wake up a text that is not live', () => {
    const onUpdate = vi.fn()
    const controller = new RelativeTimeController({ getOptions: () => ({ value: start, live: false }), onUpdate })
    controller.connect()
    document.dispatchEvent(new Event('visibilitychange'))
    expect(onUpdate).toHaveBeenCalledTimes(1)
    controller.disconnect()
  })

  it('ticks on boundaries, resyncs on visibilitychange, and cleans up on disconnect', () => {
    vi.useFakeTimers()
    const start = Date.UTC(2026, 11, 25, 12, 0, 0)
    vi.setSystemTime(start)
    const target = start - 40_000 // 40s ago -> will cross into 1 minute ago after 5s

    const snapshots: string[] = []
    const controller = new RelativeTimeController({
      getOptions: () => ({ value: target, locale: 'en', numeric: 'always' }),
      onUpdate: snap => snapshots.push(snap.relative),
    })

    controller.connect()
    expect(snapshots.at(-1)).toBe('40 seconds ago')

    vi.advanceTimersByTime(6_000)
    expect(snapshots.at(-1)).toBe('1 minute ago')

    // Simulate device sleep: jump clock forward 10 minutes and fire visibilitychange.
    vi.setSystemTime(start + 10 * 60_000)
    Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'visible' })
    document.dispatchEvent(new Event('visibilitychange'))
    expect(snapshots.at(-1)).toBe('11 minutes ago')

    const countBeforeDisconnect = snapshots.length
    controller.disconnect()
    vi.advanceTimersByTime(120_000)
    expect(snapshots.length).toBe(countBeforeDisconnect)
  })
})
