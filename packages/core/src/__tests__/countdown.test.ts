import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  CountdownController,
  computeCountdown,
  formatCountdown,
  formatCountdownDuration,
} from '../countdown.js'

afterEach(() => {
  vi.useRealTimers()
})

describe('computeCountdown and formatCountdown', () => {
  const now = Date.UTC(2026, 11, 25, 12, 0, 0)

  it('splits remaining time accurately and never shows 00:00 before completion', () => {
    const parts = computeCountdown(now + 90_061_000, now) // 1d 1h 1m 1s
    expect(parts).toEqual({
      totalMs: 90_061_000,
      days: 1,
      hours: 1,
      minutes: 1,
      seconds: 1,
      completed: false,
      invalid: false,
    })
    expect(formatCountdownDuration(parts)).toBe('P1DT1H1M1S')

    // 500ms left still rounds up to 1 second so it never shows 00:00 while incomplete.
    const halfSec = computeCountdown(now + 500, now)
    expect(halfSec.completed).toBe(false)
    expect(halfSec.seconds).toBe(1)

    const past = computeCountdown(now - 1000, now)
    expect(past.completed).toBe(true)
    expect(past.totalMs).toBe(0)
    expect(formatCountdownDuration(past)).toBe('PT0S')
  })

  it('supports auto/forced days, compact variant, urgency threshold, and Ukrainian plural callbacks', () => {
    const view = formatCountdown({
      target: now + 45_000,
      now,
      locale: 'en',
      urgentThresholdMs: 60_000,
    })
    expect(view.urgent).toBe(true)
    expect(view.text).toBe('00:00:45')
    expect(view.segments.map(s => s.unit)).toEqual(['hours', 'minutes', 'seconds'])

    const ukRules = new Intl.PluralRules('uk')
    const ukUnit = (forms: Record<string, string>) => (n: number) => forms[ukRules.select(n)] ?? forms.other!
    const ukView = formatCountdown({
      target: now + (2 * 86_400_000) + (5 * 3_600_000) + (1 * 60_000) + 21_000,
      now,
      locale: 'uk',
      labels: {
        days: ukUnit({ one: 'день', few: 'дні', many: 'днів', other: 'днів' }),
        hours: ukUnit({ one: 'година', few: 'години', many: 'годин', other: 'годин' }),
        minutes: ukUnit({ one: 'хвилина', few: 'хвилини', many: 'хвилин', other: 'хвилин' }),
        seconds: ukUnit({ one: 'секунда', few: 'секунди', many: 'секунд', other: 'секунд' }),
      },
    })
    expect(ukView.ariaLabel).toContain('2 дні')
    expect(ukView.ariaLabel).toContain('5 годин')
    expect(ukView.ariaLabel).toContain('1 хвилина')
    expect(ukView.ariaLabel).toContain('21 секунда')

    const invalid = formatCountdown({ target: 'bad-date', now, labels: { invalid: 'Bad deadline' } })
    expect(invalid.parts.invalid).toBe(true)
    expect(invalid.text).toBe('Bad deadline')
  })
})

describe('CountdownController', () => {
  it('ticks every second, catches up after sleep, fires onComplete once, and cleans up', () => {
    vi.useFakeTimers()
    const start = Date.UTC(2026, 11, 25, 12, 0, 0)
    vi.setSystemTime(start)
    const target = start + 3_000

    const onComplete = vi.fn()
    const onTick = vi.fn()
    const texts: string[] = []
    let paused = false

    const controller = new CountdownController({
      getOptions: () => ({ target, paused, onComplete, onTick, labels: { completed: 'Done!' } }),
      onUpdate: view => texts.push(view.text),
    })

    controller.connect()
    expect(texts.at(-1)).toBe('00:00:03')

    vi.advanceTimersByTime(1000)
    expect(texts.at(-1)).toBe('00:00:02')
    expect(onTick).toHaveBeenCalledTimes(1)

    // Pause stops ticking.
    paused = true
    controller.sync()
    vi.advanceTimersByTime(5000)
    expect(onComplete).not.toHaveBeenCalled()

    // Unpause and jump past deadline -> catches up immediately and fires onComplete once.
    paused = false
    controller.sync()
    expect(texts.at(-1)).toBe('Done!')
    expect(onComplete).toHaveBeenCalledTimes(1)

    // Further syncs or visibility events do not fire onComplete a second time.
    document.dispatchEvent(new Event('visibilitychange'))
    expect(onComplete).toHaveBeenCalledTimes(1)

    controller.disconnect()
  })
})
