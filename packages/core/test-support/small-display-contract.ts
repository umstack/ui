import { afterEach, describe, expect, it, vi } from 'vitest'
import type { CountdownOptions } from '../src/countdown.js'
import type { CountUpOptions } from '../src/count-up.js'
import type { MeterOptions } from '../src/meter.js'
import type { ReactionBarOptions, ReactionItem } from '../src/reaction-bar.js'
import type { RelativeTimeOptions } from '../src/relative-time.js'
import type { ErrorPageOptions, ResultPageOptions } from '../src/result-page.js'
import type { SettingsListItem, SettingsListOptions } from '../src/settings-list.js'
import type { StatusDotOptions } from '../src/status-dot.js'
import type { WatermarkOptions } from '../src/watermark.js'

export interface MountedContract<P> {
  container: HTMLElement
  update(next: Partial<P>): Promise<void> | void
  flush(): Promise<void> | void
  destroy(): Promise<void> | void
}

export type MountContract<P> = (props: P) => Promise<MountedContract<P>> | MountedContract<P>

export interface SmallDisplayAdapters {
  relativeTime: MountContract<RelativeTimeOptions>
  countdown: MountContract<CountdownOptions>
  countUp: MountContract<CountUpOptions>
  meter: MountContract<MeterOptions>
  statusDot: MountContract<StatusDotOptions>
  reactionBar: MountContract<ReactionBarOptions>
  resultPage: MountContract<ResultPageOptions & { actionText?: string }>
  errorPage: MountContract<ErrorPageOptions & { actionText?: string }>
  settingsList: MountContract<SettingsListOptions & { wrapInForm?: boolean }>
  watermark: MountContract<WatermarkOptions & { contentText?: string }>
}

function mockReducedMotion(matches: boolean) {
  vi.spyOn(window, 'matchMedia').mockImplementation(query => ({
    matches: query.includes('prefers-reduced-motion') ? matches : false,
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  }) as unknown as MediaQueryList)
}

/**
 * Shared cross-adapter behavior contract for all ten small-display items:
 * RelativeTime (550), Countdown (551), CountUp (552), Meter (553), StatusDot (554),
 * ReactionBar (561), ResultPage (563), ErrorPage (564), SettingsList (566), Watermark (567).
 */
export function smallDisplayContract(adapter: string, mounts: SmallDisplayAdapters) {
  let active: MountedContract<any> | undefined

  afterEach(async () => {
    await active?.destroy()
    active = undefined
    document.body.replaceChildren()
    vi.useRealTimers()
    vi.restoreAllMocks()
  })

  describe(`${adapter} small-display contract`, () => {
    it('RelativeTime renders native <time>, exact tooltip on focus, Escape dismiss, and updates', async () => {
      const now = Date.UTC(2026, 11, 25, 12, 0, 0)
      active = await mounts.relativeTime({
        value: now - 5 * 60_000,
        now,
        locale: 'en',
        timeZone: 'UTC',
      })
      const time = active.container.querySelector('time.relative-time')
      const tip = active.container.querySelector('.relative-time-tooltip')
      const wrapper = active.container.querySelector('.relative-time-wrapper')
      expect(time).not.toBeNull()
      expect(time?.textContent?.trim()).toBe('5 minutes ago')
      expect(time?.getAttribute('datetime')).toBe('2026-12-25T11:55:00.000Z')
      expect(time?.getAttribute('tabindex')).toBe('0')
      expect(tip?.getAttribute('role')).toBe('tooltip')
      expect(tip?.textContent).toContain('2026')
      expect(time?.getAttribute('aria-describedby')).toBe(tip?.id)

      // Escape dismisses tooltip while focused; blur clears dismissed state.
      ;(time as HTMLElement).focus()
      time!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
      await active.flush()
      expect(wrapper?.hasAttribute('data-dismissed')).toBe(true)
      ;(time as HTMLElement).blur()
      await active.flush()
      expect(wrapper?.hasAttribute('data-dismissed')).toBe(false)

      // Ukrainian locale update.
      await active.update({ locale: 'uk', numeric: 'always' })
      expect(active.container.querySelector('time.relative-time')?.textContent?.trim()).toBe('5 хвилин тому')
    })

    it('Countdown ticks with fake timers, marks urgency, and fires onComplete once', async () => {
      vi.useFakeTimers()
      const start = Date.UTC(2026, 11, 25, 12, 0, 0)
      vi.setSystemTime(start)
      const onComplete = vi.fn()
      active = await mounts.countdown({
        target: start + 2_000,
        locale: 'en',
        urgentThresholdMs: 5_000,
        labels: { completed: 'Finished', completedAnnouncement: 'Deadline reached' },
        onComplete,
      })

      const root = active.container.querySelector('.countdown')
      const time = active.container.querySelector('time.countdown-time')
      expect(root?.hasAttribute('data-urgent')).toBe(true)
      expect(time?.getAttribute('datetime')).toBe('PT0H0M2S')
      expect(time?.textContent).toContain('02')

      vi.advanceTimersByTime(2_100)
      await active.flush()
      expect(onComplete).toHaveBeenCalledTimes(1)
      expect(active.container.querySelector('.countdown')?.hasAttribute('data-completed')).toBe(true)
      expect(active.container.textContent).toContain('Finished')
    })

    it('CountUp stays still when prefers-reduced-motion is active and formats updates cleanly', async () => {
      mockReducedMotion(true)
      const onComplete = vi.fn()
      active = await mounts.countUp({
        value: 2450,
        from: 0,
        duration: 800,
        locale: 'en-US',
        prefix: '$',
        onComplete,
      })
      const el = active.container.querySelector('.count-up')
      expect(el?.hasAttribute('data-animating')).toBe(false)
      expect(el?.textContent?.trim()).toBe('$2,450')
      expect(onComplete).toHaveBeenCalledWith(2450)

      await active.update({ value: 5000 })
      expect(active.container.querySelector('.count-up')?.hasAttribute('data-animating')).toBe(false)
      expect(active.container.querySelector('.count-up')?.textContent?.trim()).toBe('$5,000')
    })

    it('Meter renders native <meter> with optimum/suboptimum/danger color semantics', async () => {
      active = await mounts.meter({
        value: 92,
        min: 0,
        max: 100,
        low: 60,
        high: 85,
        optimum: 20,
        label: 'Storage used',
        valueLabel: '92 GB / 100 GB',
      })
      const nativeMeter = active.container.querySelector<HTMLMeterElement>('meter.meter-native')
      const root = active.container.querySelector<HTMLElement>('.meter')
      expect(nativeMeter).not.toBeNull()
      expect(nativeMeter?.value).toBe(92)
      expect(nativeMeter?.max).toBe(100)
      expect(root?.dataset.status).toBe('even-less-good')
      expect(root?.dataset.color).toBe('danger')
      expect(active.container.textContent).toContain('Storage used')
      expect(active.container.textContent).toContain('92 GB / 100 GB')

      await active.update({ value: 30, valueLabel: '30 GB / 100 GB' })
      expect(active.container.querySelector<HTMLElement>('.meter')?.dataset.color).toBe('success')
    })

    it('StatusDot renders a non-color shape and visible text even without an explicit label', async () => {
      active = await mounts.statusDot({ status: 'busy', live: true })
      const root = active.container.querySelector<HTMLElement>('.status-dot')
      expect(root?.dataset.shape).toBe('bar')
      expect(root?.dataset.tone).toBe('danger')
      expect(root?.getAttribute('role')).toBe('status')
      expect(root?.getAttribute('aria-live')).toBe('polite')
      expect(root?.querySelector('.status-dot-label')?.textContent?.trim()).toBe('Busy')

      await active.update({ status: 'online', label: 'Available now' })
      expect(active.container.querySelector('.status-dot-label')?.textContent?.trim()).toBe('Available now')
      expect(active.container.querySelector<HTMLElement>('.status-dot')?.dataset.shape).toBe('solid')
    })

    it('ReactionBar supports toggle, add-reaction picker, keyboard Escape, and controlled rejection', async () => {
      const initial: ReactionItem[] = [
        { id: 'like', emoji: '👍', label: 'Thumbs up', count: 2, reacted: false },
      ]
      const onToggle = vi.fn()
      const onAdd = vi.fn()
      active = await mounts.reactionBar({
        defaultReactions: initial,
        availableReactions: [{ id: 'rocket', emoji: '🚀', label: 'Rocket' }],
        onToggle,
        onAdd,
      })

      const chip = active.container.querySelector<HTMLButtonElement>('.reaction-chip')!
      expect(chip.getAttribute('aria-pressed')).toBe('false')
      chip.click()
      await active.flush()
      expect(onToggle).toHaveBeenCalledTimes(1)
      expect(chip.getAttribute('aria-pressed')).toBe('true')
      expect(chip.querySelector('.reaction-chip-count')?.textContent).toBe('3')

      // Add a new reaction via picker.
      const addBtn = active.container.querySelector<HTMLButtonElement>('.reaction-bar-add')!
      addBtn.click()
      await active.flush()
      const option = active.container.querySelector<HTMLButtonElement>('.reaction-picker-option')!
      option.click()
      await active.flush()
      expect(onAdd).toHaveBeenCalledTimes(1)
      expect(active.container.querySelectorAll('.reaction-chip')).toHaveLength(2)

      // Controlled mode: state stays pinned unless owner updates prop.
      await active.update({ reactions: initial })
      const controlledChip = active.container.querySelector<HTMLButtonElement>('.reaction-chip')!
      controlledChip.click()
      await active.flush()
      expect(controlledChip.getAttribute('aria-pressed')).toBe('false')
    })

    it('ResultPage and ErrorPage render status semantics, headings, presets, and actions', async () => {
      active = await mounts.resultPage({
        status: 'success',
        title: 'Enrollment complete',
        description: 'You are registered for the course.',
        actionText: 'Go to dashboard',
        live: true,
      })
      const section = active.container.querySelector<HTMLElement>('.result-page')
      expect(section?.dataset.status).toBe('success')
      expect(section?.getAttribute('role')).toBe('status')
      expect(section?.querySelector('h2.result-page-title')?.textContent?.trim()).toBe('Enrollment complete')
      expect(section?.textContent).toContain('Go to dashboard')
      await active.destroy()

      active = await mounts.errorPage({
        code: 'offline',
        referenceId: 'NET-7',
        actionText: 'Retry',
      })
      const errSection = active.container.querySelector<HTMLElement>('.result-page')
      expect(errSection?.querySelector('h1.result-page-title')?.textContent?.trim()).toBe('No connection')
      expect(errSection?.querySelector('.result-page-code')?.textContent?.trim()).toBe('Offline')
      expect(errSection?.querySelector('.result-page-details')?.textContent).toContain('NET-7')
      expect(errSection?.textContent).toContain('Retry')
    })

    it('SettingsList renders values + native switches, submits FormData, guards readOnly, and resets', async () => {
      const items: SettingsListItem[] = [
        { id: 'alerts', label: 'Email alerts', checkedValue: 'Enabled', uncheckedValue: 'Muted', checked: true, name: 'alerts' },
        { id: 'locked', label: 'Encryption', value: 'AES-256', checked: true, readOnly: true, name: 'enc' },
      ]
      const onItemChange = vi.fn()
      active = await mounts.settingsList({
        title: 'Security',
        items,
        onItemChange,
        wrapInForm: true,
      })

      const form = active.container.querySelector('form')!
      const switches = active.container.querySelectorAll<HTMLInputElement>('input[role="switch"]')
      expect(switches).toHaveLength(2)
      expect(new FormData(form).get('alerts')).toBe('on')
      expect(new FormData(form).get('enc')).toBe('on')

      // Toggle editable row.
      switches[0]!.click()
      await active.flush()
      expect(onItemChange).toHaveBeenCalledWith('alerts', false, { alerts: false, locked: true })
      expect(switches[0]!.checked).toBe(false)
      expect(active.container.querySelector('[data-item-id="alerts"] .settings-list-value')?.textContent).toBe('Muted')

      // Read-only row stays checked.
      switches[1]!.click()
      await active.flush()
      expect(switches[1]!.checked).toBe(true)

      // Form reset restores default.
      form.reset()
      await active.flush()
      expect(switches[0]!.checked).toBe(true)
    })

    it('Watermark renders non-interactive aria-hidden overlay over content and supports fullPage', async () => {
      active = await mounts.watermark({
        text: ['CONFIDENTIAL', 'ID-42'],
        opacity: 0.18,
        contentText: 'Protected document',
      })
      const wrapper = active.container.querySelector<HTMLElement>('.watermark')
      const overlay = active.container.querySelector<HTMLElement>('.watermark-overlay')
      expect(wrapper?.textContent).toContain('Protected document')
      expect(overlay?.getAttribute('aria-hidden')).toBe('true')
      expect(overlay?.style.getPropertyValue('--watermark-image')).toContain('data:image/svg+xml')
      expect(overlay?.style.getPropertyValue('--watermark-opacity')).toBe('0.18')

      await active.update({ fullPage: true })
      expect(active.container.querySelector<HTMLElement>('.watermark')?.hasAttribute('data-full-page')).toBe(true)
    })
  })
}
