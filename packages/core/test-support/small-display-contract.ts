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

const announced = () => document.querySelector('[data-um-announcer="polite"]')?.textContent ?? ''
const press = (key: string, target: Element = document.activeElement!) =>
  target.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }))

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
      // A native title next to the tooltip would be read, and shown, a second time.
      expect(time?.hasAttribute('title')).toBe(false)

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

    it('RelativeTime follows the clock', async () => {
      vi.useFakeTimers()
      const start = Date.UTC(2026, 11, 25, 12)
      vi.setSystemTime(start)
      active = await mounts.relativeTime({ value: start - 60_000 })
      const text = () => active!.container.querySelector('time')!.textContent!.trim()
      expect(text()).toBe('1 minute ago')
      vi.advanceTimersByTime(31_000)
      await active.flush()
      expect(text()).toBe('2 minutes ago')
      await active.update({ value: start + 3_600_000 })
      expect(text()).toBe('in 1 hour')
    })

    it('RelativeTime without a tooltip, or without a date, is plain text and not a tab stop', async () => {
      const now = Date.UTC(2026, 11, 25, 12)
      active = await mounts.relativeTime({ value: now - 60_000, now, timeZone: 'UTC', disableTooltip: true })
      const time = () => active!.container.querySelector('time')!
      expect(time().hasAttribute('tabindex')).toBe(false)
      expect(time().title).toContain('2026')
      expect(active.container.querySelector('[role="tooltip"]')).toBeNull()

      await active.update({ value: 'nope', disableTooltip: false, invalidLabel: 'Немає дати' })
      expect(time().textContent!.trim()).toBe('Немає дати')
      expect(time().hasAttribute('tabindex')).toBe(false)
      expect(time().hasAttribute('datetime')).toBe(false)
      expect(active.container.querySelector('[role="tooltip"]')).toBeNull()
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

    it('Countdown stays silent until the end, says it once, and starts again for a new deadline', async () => {
      vi.useFakeTimers()
      const start = Date.UTC(2026, 11, 25, 12)
      vi.setSystemTime(start)
      const onComplete = vi.fn()
      active = await mounts.countdown({ target: start + 2000, labels: { completed: 'Finished' }, onComplete })
      const live = () => active!.container.querySelector('[aria-live="polite"]')!.textContent!.trim()
      vi.advanceTimersByTime(1000)
      await active.flush()
      expect(live()).toBe('')
      vi.advanceTimersByTime(1000)
      await active.flush()
      expect(live()).toBe('Finished')

      // Applications often pass a new labels object on every render.
      await active.update({ labels: { completed: 'Finished' } })
      await active.update({ labels: { completed: 'Finished' } })
      expect(onComplete).toHaveBeenCalledTimes(1)

      await active.update({ target: start + 5000 })
      expect(live()).toBe('')
      expect(active.container.querySelector('time')!.getAttribute('aria-label')).toBe('0 hours, 0 minutes, 3 seconds')
      vi.advanceTimersByTime(3000)
      await active.flush()
      expect(onComplete).toHaveBeenCalledTimes(2)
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
      // No spaces around the number: it often stands in a sentence or in brackets.
      expect(el?.textContent).toBe('$2,450')
      expect(onComplete).toHaveBeenCalledWith(2450)

      await active.update({ value: 5000 })
      expect(active.container.querySelector('.count-up')?.hasAttribute('data-animating')).toBe(false)
      expect(active.container.querySelector('.count-up')?.textContent?.trim()).toBe('$5,000')
    })

    it('CountUp gives screen readers only the final number while it moves', async () => {
      vi.useFakeTimers()
      mockReducedMotion(false)
      active = await mounts.countUp({ value: 1000, duration: 500, easing: 'linear' })
      vi.advanceTimersByTime(250)
      await active.flush()
      const root = active.container.querySelector('.count-up')!
      const moving = root.querySelector('[aria-hidden="true"]')!
      const readable = root.cloneNode(true) as Element
      readable.querySelector('[aria-hidden="true"]')!.remove()
      expect(root.hasAttribute('data-animating')).toBe(true)
      expect(Number(moving.textContent)).toBeGreaterThan(0)
      expect(Number(moving.textContent)).toBeLessThan(1000)
      expect(readable.textContent!.trim()).toBe('1,000')

      vi.advanceTimersByTime(500)
      await active.flush()
      expect(root.hasAttribute('data-animating')).toBe(false)
      expect(root.querySelector('[aria-hidden]')).toBeNull()
      expect(root.textContent!.trim()).toBe('1,000')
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

    it('ReactionBar moves the focus with the keyboard and keeps it in the bar', async () => {
      active = await mounts.reactionBar({
        reactions: [
          { id: 'like', emoji: '👍', label: 'Thumbs up', count: 2 },
          { id: 'heart', emoji: '❤️', label: 'Heart', count: 1, reacted: true },
        ],
        availableReactions: [{ id: 'heart', emoji: '❤️', label: 'Heart' }, { id: 'rocket', emoji: '🚀', label: 'Rocket' }],
      })
      const { container } = active
      const chips = () => [...container.querySelectorAll<HTMLButtonElement>('.reaction-chip')]
      const add = container.querySelector<HTMLButtonElement>('.reaction-bar-add')!
      container.dir = 'rtl'
      chips()[0]!.focus()
      press('ArrowLeft')
      expect(document.activeElement).toBe(chips()[1])
      press('End')
      expect(document.activeElement).toBe(add)
      press('Home')
      expect(document.activeElement).toBe(chips()[0])

      add.click()
      await active.flush()
      const picker = container.querySelector('.reaction-bar-picker')!
      const options = [...picker.querySelectorAll('button')]
      expect(add.getAttribute('aria-expanded')).toBe('true')
      expect(add.getAttribute('aria-controls')).toBe(picker.id)
      expect(document.activeElement).toBe(options[0])
      expect(options.map(option => option.getAttribute('aria-pressed'))).toEqual(['true', 'false'])
      press('ArrowLeft')
      expect(document.activeElement).toBe(options[1])
      press('Escape')
      await active.flush()
      expect((picker as HTMLElement).hidden).toBe(true)
      expect(document.activeElement).toBe(add)

      // The owner drops a reaction that nobody has any more.
      const heart = chips()[1]!
      heart.focus()
      await active.update({ reactions: [{ id: 'like', emoji: '👍', label: 'Thumbs up', count: 3 }] })
      expect(document.activeElement).toBe(chips()[0])
      // A new count keeps the element, and the focus with it.
      await active.update({ reactions: [{ id: 'like', emoji: '👍', label: 'Thumbs up', count: 4 }] })
      expect(document.activeElement).toBe(chips()[0])
      expect(chips()[0]!.getAttribute('aria-label')).toBe('Thumbs up, 4 reactions')
    })

    it('ReactionBar announces what the owner accepts, returns the focus, and tells who reacted', async () => {
      vi.useFakeTimers()
      const before: ReactionItem[] = [{ id: 'like', emoji: '👍', label: 'Like', count: 21, names: ['Olena'] }]
      const onReactionsChange = vi.fn()
      active = await mounts.reactionBar({
        reactions: before,
        availableReactions: [{ id: 'rocket', emoji: '🚀', label: 'Rocket' }],
        labels: { addedAnnouncement: item => `Додано: ${item.label}`, removedAnnouncement: item => `Прибрано: ${item.label}` },
        onReactionsChange,
      })
      const { container } = active
      const settle = async () => { vi.advanceTimersByTime(200); await active!.flush() }
      const chip = container.querySelector('.reaction-chip')!
      const people = container.querySelector('[role="tooltip"]')!
      expect(chip.getAttribute('aria-describedby')).toBe(people.id)
      expect(people.textContent).toBe('Olena and 20 more')
      ;(chip as HTMLElement).focus()
      press('Escape')
      expect(chip.parentElement!.hasAttribute('data-dismissed')).toBe(true)

      container.querySelector<HTMLButtonElement>('.reaction-bar-add')!.click()
      await active.flush()
      container.querySelector<HTMLButtonElement>('.reaction-picker-option')!.click()
      await active.flush()
      expect(document.activeElement).toBe(container.querySelector('.reaction-bar-add'))
      await settle()
      expect(announced()).toBe('')
      expect(container.querySelectorAll('.reaction-chip')).toHaveLength(1)

      await active.update({ reactions: onReactionsChange.mock.calls[0]![0] })
      await settle()
      expect(announced()).toBe('Додано: Rocket')
      // Saving failed, so the owner takes it back.
      await active.update({ reactions: before })
      await settle()
      expect(announced()).toBe('Прибрано: Rocket')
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

    it('ResultPage shows no empty row for missing actions and can take the focus', async () => {
      active = await mounts.resultPage({ status: 'success', title: 'Saved', focusTitle: true, headingLevel: 1 })
      // The stylesheet hides an empty or hidden row, which some adapters still render.
      expect(active.container.querySelector('.result-page-actions:not(:empty, [hidden])')).toBeNull()
      expect(document.activeElement).toBe(active.container.querySelector('h1'))
      expect(document.activeElement!.getAttribute('tabindex')).toBe('-1')
    })

    it('ErrorPage reports a restored connection only when it is offline', async () => {
      const onReconnect = vi.fn()
      active = await mounts.errorPage({ code: 'offline', onReconnect })
      expect(active.container.querySelector('h1')!.hasAttribute('tabindex')).toBe(false)
      window.dispatchEvent(new Event('online'))
      expect(onReconnect).toHaveBeenCalledTimes(1)
      await active.update({ code: '500' })
      window.dispatchEvent(new Event('online'))
      await active.update({ code: 'offline' })
      await active.destroy()
      window.dispatchEvent(new Event('online'))
      active = undefined
      expect(onReconnect).toHaveBeenCalledTimes(1)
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
      vi.useFakeTimers()
      form.reset()
      vi.advanceTimersByTime(1)
      await active.flush()
      expect(switches[0]!.checked).toBe(true)
      expect(active.container.querySelector('[data-item-id="alerts"] .settings-list-value')?.textContent).toBe('Enabled')
    })

    it('SettingsList names every switch, and its text works as a label', async () => {
      active = await mounts.settingsList({
        title: 'Сповіщення',
        headingLevel: 2,
        description: 'Про що писати',
        items: [
          { id: 'пошта', label: 'Листи', description: 'Раз на день', checkedValue: 'Увімкнено', uncheckedValue: 'Вимкнено' },
          { id: 'звук', label: 'Звук' },
          { id: 'план', label: 'План', value: 'Базовий', kind: 'value' },
        ],
      })
      const { container } = active
      const root = container.querySelector('.settings-list')!
      const byIds = (ids: string | null) => ids?.split(' ').map(id => document.getElementById(id)?.textContent?.trim())
      expect(byIds(root.getAttribute('aria-labelledby'))).toEqual(['Сповіщення'])
      expect(byIds(root.getAttribute('aria-describedby'))).toEqual(['Про що писати'])
      expect(container.querySelector('h2')!.textContent!.trim()).toBe('Сповіщення')

      const switches = [...container.querySelectorAll<HTMLInputElement>('[role="switch"]')]
      expect(switches.map(input => input.labels![0]!.textContent!.trim())).toEqual(['Листи', 'Звук'])
      expect(byIds(switches[0]!.getAttribute('aria-describedby'))).toEqual(['Раз на день', 'Вимкнено'])
      expect(switches[1]!.hasAttribute('aria-describedby')).toBe(false)
      switches[0]!.labels![0]!.click()
      await active.flush()
      expect(switches[0]!.checked).toBe(true)
      expect(byIds(switches[0]!.getAttribute('aria-describedby'))).toEqual(['Раз на день', 'Увімкнено'])
    })

    it('SettingsList keeps controlled values until the owner accepts, and submits the new ones', async () => {
      const items: SettingsListItem[] = [{ id: 'a', label: 'A', name: 'a' }, { id: 'b', label: 'B', name: 'b' }]
      let submitted: unknown
      const onValuesChange = vi.fn(() => { submitted = [...new FormData(active!.container.querySelector('form')!).keys()] })
      active = await mounts.settingsList({ items, values: { a: true, b: false }, onValuesChange, wrapInForm: true })
      const inputs = () => [...active!.container.querySelectorAll<HTMLInputElement>('[role="switch"]')]
      const [first, second] = inputs()
      second!.focus()
      second!.click()
      await active.flush()
      expect(onValuesChange).toHaveBeenCalledWith({ a: true, b: true })
      expect(second!.checked).toBe(false)
      expect(submitted).toEqual(['a'])

      await active.update({ values: { a: true, b: true } })
      expect([first!.checked, second!.checked]).toEqual([true, true])
      expect(document.activeElement).toBe(second)

      // Rows keep their elements, and the focus, when the owner changes the order.
      await active.update({ items: [items[1]!, items[0]!] })
      expect(inputs()).toEqual([second, first])

      vi.useFakeTimers()
      active.container.querySelector('form')!.reset()
      vi.advanceTimersByTime(1)
      await active.flush()
      expect([first!.checked, second!.checked]).toEqual([true, true])

      await active.update({ disabled: true })
      expect(inputs().every(input => input.disabled)).toBe(true)
    })

    it('SettingsList saves an uncontrolled change before it tells the owner', async () => {
      let submitted: unknown
      active = await mounts.settingsList({
        items: [{ id: 'a', label: 'A', name: 'a' }],
        onItemChange: () => { submitted = [...new FormData(active!.container.querySelector('form')!).keys()] },
        wrapInForm: true,
      })
      active.container.querySelector<HTMLInputElement>('[role="switch"]')!.click()
      expect(submitted).toEqual(['a'])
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

    it('Watermark puts a removed or hidden overlay back and keeps working', async () => {
      active = await mounts.watermark({ text: 'Draft', protect: true, contentText: 'Body' })
      const { container } = active
      const overlays = () => [...container.querySelectorAll<HTMLElement>('.watermark-overlay')]
      const image = () => overlays()[0]!.style.getPropertyValue('--watermark-image')
      const first = image()
      // Real observer timing: the repair runs after this task, like in a browser.
      overlays()[0]!.remove()
      await Promise.resolve()
      await active.flush()
      expect(overlays()).toHaveLength(1)

      const repaired = vi.spyOn(overlays()[0]!.style, 'setProperty')
      overlays()[0]!.style.display = 'none'
      for (let turn = 0; turn < 20; turn++) await Promise.resolve()
      await active.flush()
      expect(overlays()[0]!.style.display).toBe('')
      expect(image()).toBe(first)
      expect(repaired.mock.calls.length).toBeLessThan(10)

      await active.update({ text: 'Final' })
      expect(overlays()).toHaveLength(1)
      expect(image()).not.toBe(first)
      await active.update({ text: '' })
      expect(overlays()).toHaveLength(0)
      expect(container.textContent).toContain('Body')
      await active.update({ text: 'Again' })
      overlays()[0]!.remove()
      await Promise.resolve()
      await active.flush()
      expect(overlays()).toHaveLength(1)
    })
  })
}
