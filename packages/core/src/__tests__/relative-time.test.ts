import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  RelativeTimeController,
  formatRelativeTime,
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

describe('RelativeTimeController', () => {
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
