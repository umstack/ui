import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  CountdownController,
  computeCountdown,
  formatCountdown,
  formatCountdownDuration,
  initialCountdown,
  type CountdownOptions,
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

describe('countdown texts', () => {
  const now = Date.UTC(2026, 11, 25, 12, 0, 0)
  const label = (seconds: number, locale: string) => formatCountdown({ target: now + seconds * 1000, now, locale }).ariaLabel

  it('takes the plural form of the units from the language', () => {
    expect(label(21, 'uk')).toBe('0 годин, 0 хвилин, 21 секунда')
    expect(label(3 * 3600 + 62, 'uk')).toBe('3 години, 1 хвилина, 2 секунди')
    expect(label(21, 'en')).toBe('0 hours, 0 minutes, 21 seconds')
    expect(formatCountdown({ target: now + 125_000, now, locale: 'uk', variant: 'compact' }).text).toBe('00г 02х 05с')
  })

  it('counts a started minute when seconds are hidden, so 00:00 never shows before the end', () => {
    const text = (ms: number) => formatCountdown({ target: now + ms, now, showSeconds: false }).text
    expect([text(120_000), text(60_001), text(60_000), text(1)]).toEqual(['00:02', '00:02', '00:01', '00:01'])
  })

  it('starts from the deadline alone, so the server and the browser agree', () => {
    const view = initialCountdown({ target: now, labels: { ariaLabel: 'Enrollment closes' } })
    expect(view.text).toBe('--:--:--')
    expect(view.ariaLabel.replace(/\s+/g, ' ')).toBe('Enrollment closes: Dec 25, 2026, 12:00 PM UTC')
    expect(view.parts.completed).toBe(false)
    expect(initialCountdown({ target: now, now: now - 1000 }).text).toBe('00:00:01')
  })
})

describe('CountdownController', () => {
  const start = Date.UTC(2026, 11, 25, 12, 0, 0)

  function run(options: () => Omit<CountdownOptions, 'locale'>) {
    vi.useFakeTimers()
    vi.setSystemTime(start)
    const shown = { text: '', urgent: false, announcement: '' }
    const controller = new CountdownController({
      getOptions: options,
      onUpdate: (view, announcement) => Object.assign(shown, { text: view.text, urgent: view.urgent, announcement }),
    })
    controller.connect()
    return { controller, shown }
  }

  it('is silent while it runs and announces the end of each deadline once', () => {
    let target = start + 2000
    const onComplete = vi.fn()
    const { controller, shown } = run(() => ({ target, onComplete, labels: { ariaLabel: 'Quiz' } }))
    vi.advanceTimersByTime(1000)
    expect(shown.announcement).toBe('')
    vi.advanceTimersByTime(1000)
    expect(shown.announcement).toBe('Quiz: Time is up')

    target = start + 5000
    controller.sync()
    expect(shown).toMatchObject({ text: '00:00:03', announcement: '' })
    vi.advanceTimersByTime(3000)
    expect(onComplete).toHaveBeenCalledTimes(2)
    controller.disconnect()
  })

  it('does not announce a deadline that had already passed, but still reports it once after a reconnection', () => {
    const onComplete = vi.fn()
    const { controller, shown } = run(() => ({ target: start - 1000, onComplete }))
    controller.disconnect()
    controller.connect()
    controller.sync()
    expect(shown).toMatchObject({ text: 'Time is up', announcement: '' })
    expect(onComplete).toHaveBeenCalledTimes(1)
    controller.disconnect()
  })

  it('freezes the shown time while paused, also when the tab comes back', () => {
    let paused = false
    const onComplete = vi.fn()
    const { controller, shown } = run(() => ({ target: start + 3000, paused, onComplete }))
    vi.advanceTimersByTime(1000)
    paused = true
    controller.sync()
    vi.advanceTimersByTime(10_000)
    document.dispatchEvent(new Event('visibilitychange'))
    controller.sync()
    expect(shown.text).toBe('00:00:02')
    expect(onComplete).not.toHaveBeenCalled()
    controller.disconnect()
  })

  it('updates on time without seconds and at the urgency threshold', () => {
    const { controller, shown } = run(() => ({ target: start + 120_000, showSeconds: false, urgentThresholdMs: 90_000 }))
    vi.advanceTimersByTime(29_000)
    expect(shown).toMatchObject({ text: '00:02', urgent: false })
    vi.advanceTimersByTime(1000)
    expect(shown).toMatchObject({ text: '00:02', urgent: true })
    vi.advanceTimersByTime(30_000)
    expect(shown.text).toBe('00:01')
    vi.advanceTimersByTime(60_000)
    expect(shown.text).toBe('Time is up')
    controller.disconnect()
  })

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
