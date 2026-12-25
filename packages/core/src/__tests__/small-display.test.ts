import { afterEach, describe, expect, it, vi } from 'vitest'
import { computeMeter } from '../meter.js'
import { resolveStatusDot } from '../status-dot.js'
import {
  ReactionBarController,
  addReactionOption,
  toggleReactionItem,
  type ReactionItem,
} from '../reaction-bar.js'
import { resolveErrorPage, resolveResultPage } from '../result-page.js'
import {
  SettingsListController,
  resolveSettingsDisplayValue,
  resolveSettingsValues,
  toggleSettingsItem,
  type SettingsListItem,
} from '../settings-list.js'
import {
  buildWatermarkTile,
  escapeSvgText,
  normalizeWatermarkLines,
  observeWatermarkProtection,
} from '../watermark.js'

afterEach(() => {
  document.body.replaceChildren()
  document.documentElement.removeAttribute('dir')
})

describe('computeMeter', () => {
  it('evaluates HTML <meter> optimum regions and automatic semantic colors', () => {
    // Low storage usage is optimum (optimum = 20, low = 60, high = 85)
    expect(computeMeter({ value: 40, min: 0, max: 100, low: 60, high: 85, optimum: 20 })).toMatchObject({
      status: 'optimum',
      color: 'success',
      percent: 40,
    })
    expect(computeMeter({ value: 75, min: 0, max: 100, low: 60, high: 85, optimum: 20 })).toMatchObject({
      status: 'suboptimum',
      color: 'warning',
      percent: 75,
    })
    expect(computeMeter({ value: 92, min: 0, max: 100, low: 60, high: 85, optimum: 20 })).toMatchObject({
      status: 'even-less-good',
      color: 'danger',
      percent: 92,
    })

    // Explicit color wins over threshold color; clamps out-of-range and NaN values safely.
    expect(computeMeter({ value: 150, min: 0, max: 100, color: 'secondary' })).toMatchObject({
      value: 100,
      percent: 100,
      color: 'secondary',
    })
    expect(computeMeter({ value: Number.NaN, min: 10, max: 10 })).toMatchObject({
      value: 10,
      percent: 0,
    })
    const formatted = computeMeter({
      value: 72,
      min: 0,
      max: 100,
      locale: 'en-US',
      formatOptions: { style: 'unit', unit: 'gigabyte' },
    })
    expect(formatted.formattedValue).toContain('72')
  })
})

describe('resolveStatusDot', () => {
  it('always pairs a non-empty label and distinct non-color shape with every status', () => {
    const online = resolveStatusDot({ status: 'online', pulse: true })
    expect(online).toMatchObject({ status: 'online', tone: 'success', shape: 'solid', label: 'Online', pulse: true })

    // Missing or whitespace label falls back to default text (never color-only).
    expect(resolveStatusDot({ status: 'busy', label: '   ' }).label).toBe('Busy')
    expect(resolveStatusDot({ status: 'offline' }).shape).toBe('ring')
    expect(resolveStatusDot({ status: 'warning' }).shape).toBe('triangle')
    expect(resolveStatusDot({ status: 'danger', disableAnimation: true, pulse: true }).pulse).toBe(false)
    expect(resolveStatusDot({ status: 'info', live: true })).toMatchObject({ ariaLive: 'polite', role: 'status' })
  })
})

describe('ReactionBar helpers and controller', () => {
  const sample: ReactionItem[] = [
    { id: 'like', emoji: '👍', label: 'Thumbs up', count: 3, reacted: false },
    { id: 'heart', emoji: '❤️', label: 'Heart', count: 1, reacted: true },
  ]

  it('toggles and adds reactions immutably with zero floor and disabled guard', () => {
    const toggled = toggleReactionItem(sample, 'heart')
    expect(toggled.item).toMatchObject({ id: 'heart', count: 0, reacted: false })
    expect(sample[1]!.count).toBe(1)

    const added = addReactionOption(sample, { id: 'fire', emoji: '🔥', label: 'Fire' })
    expect(added.added).toBe(true)
    expect(added.next).toHaveLength(3)
    expect(added.item).toMatchObject({ id: 'fire', count: 1, reacted: true })
  })

  it('supports keyboard RTL navigation, add-picker Escape focus return, and announcements', () => {
    const wrapper = document.createElement('div')
    wrapper.dir = 'rtl'
    const root = document.createElement('div')
    wrapper.append(root)
    document.body.append(wrapper)

    const onToggle = vi.fn()
    const onAdd = vi.fn()
    const controller = new ReactionBarController(root, () => ({
      defaultReactions: sample,
      availableReactions: [{ id: 'party', emoji: '🎉', label: 'Celebrate' }],
      onToggle,
      onAdd,
    }))
    controller.connect()

    const chips = root.querySelectorAll<HTMLButtonElement>('.reaction-chip')
    expect(chips).toHaveLength(2)
    expect(chips[0]!.getAttribute('aria-pressed')).toBe('false')
    expect(chips[1]!.getAttribute('aria-pressed')).toBe('true')

    // RTL: ArrowLeft advances forward to the next button.
    chips[0]!.focus()
    chips[0]!.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }))
    expect(document.activeElement).toBe(chips[1])

    // Toggle chip and check announcement.
    chips[0]!.click()
    expect(onToggle).toHaveBeenCalledTimes(1)
    expect(chips[0]!.getAttribute('aria-pressed')).toBe('true')
    expect(root.querySelector('.reaction-bar-live')?.textContent).toContain('Added Thumbs up')

    // Open picker, press Escape -> closes and restores focus to add button.
    const addBtn = root.querySelector<HTMLButtonElement>('.reaction-bar-add')!
    addBtn.click()
    expect(addBtn.getAttribute('aria-expanded')).toBe('true')
    const pickerOption = root.querySelector<HTMLButtonElement>('.reaction-picker-option')!
    expect(document.activeElement).toBe(pickerOption)
    pickerOption.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    expect(addBtn.getAttribute('aria-expanded')).toBe('false')
    expect(document.activeElement).toBe(addBtn)

    // Re-open and add reaction.
    addBtn.click()
    root.querySelector<HTMLButtonElement>('.reaction-picker-option')!.click()
    expect(onAdd).toHaveBeenCalledTimes(1)
    expect(root.querySelectorAll('.reaction-chip')).toHaveLength(3)

    controller.disconnect()
    expect(root.children).toHaveLength(0)
  })
})

describe('ResultPage and ErrorPage resolvers', () => {
  it('resolves result statuses and error presets (403, 404, 500, offline) with custom overrides', () => {
    expect(resolveResultPage({ status: 'success', title: 'Payment received', live: true })).toMatchObject({
      status: 'success',
      tone: 'success',
      title: 'Payment received',
      headingLevel: 2,
      role: 'status',
    })
    expect(resolveResultPage({ status: 'waiting' })).toMatchObject({ status: 'waiting', title: 'Waiting' })

    for (const code of ['403', '404', '500', 'offline'] as const) {
      const view = resolveErrorPage({ code, referenceId: 'ERR-42' })
      expect(view.title.length).toBeGreaterThan(0)
      expect(view.description?.length).toBeGreaterThan(0)
      expect(view.details).toContain('ERR-42')
      expect(view.headingLevel).toBe(1)
    }

    const uk404 = resolveErrorPage({
      code: '404',
      labels: { '404': { title: 'Сторінку не знайдено', description: 'Перевірте адресу.' } },
    })
    expect(uk404.title).toBe('Сторінку не знайдено')
    expect(uk404.description).toBe('Перевірте адресу.')
  })
})

describe('SettingsList helpers and controller', () => {
  const items: SettingsListItem[] = [
    { id: 'email', label: 'Email alerts', description: 'Daily digest', checkedValue: 'Daily', uncheckedValue: 'Off', checked: true, name: 'email' },
    { id: 'readonly', label: 'Audit log', value: 'Required', checked: true, readOnly: true, name: 'audit' },
    { id: 'plan', label: 'Plan', value: 'Enterprise', kind: 'value' },
  ]

  it('resolves values, display labels, and respects form submission, reset, and readOnly guards', async () => {
    expect(resolveSettingsValues(items)).toEqual({ email: true, readonly: true })
    expect(resolveSettingsDisplayValue(items[0]!, false)).toBe('Off')
    expect(toggleSettingsItem(items, { email: true, readonly: true }, 'readonly').changed).toBe(false)

    const form = document.createElement('form')
    const root = document.createElement('section')
    form.append(root)
    document.body.append(form)

    const onItemChange = vi.fn()
    const controller = new SettingsListController(root, () => ({
      title: 'Preferences',
      items,
      onItemChange,
    }))
    controller.connect()

    const switches = root.querySelectorAll<HTMLInputElement>('input[role="switch"]')
    expect(switches).toHaveLength(2)
    expect(new FormData(form).get('email')).toBe('on')
    expect(new FormData(form).get('audit')).toBe('on')

    // Read-only switch ignores click and preserves FormData value.
    switches[1]!.click()
    expect(switches[1]!.checked).toBe(true)
    expect(new FormData(form).get('audit')).toBe('on')

    // Toggle editable switch.
    switches[0]!.click()
    expect(switches[0]!.checked).toBe(false)
    expect(onItemChange).toHaveBeenCalledWith('email', false, { email: false, readonly: true })
    expect(root.querySelector('[data-item-id="email"] .settings-list-value')?.textContent).toBe('Off')

    // Native form reset restores initial default.
    form.reset()
    await Promise.resolve()
    expect(switches[0]!.checked).toBe(true)
    expect(root.querySelector('[data-item-id="email"] .settings-list-value')?.textContent).toBe('Daily')

    controller.disconnect()
  })
})

describe('Watermark helpers and tamper protection', () => {
  it('escapes untrusted text, splits multiline content, and builds SVG tile variables', () => {
    expect(escapeSvgText('<script>&"x\'</script>')).toBe('&lt;script&gt;&amp;&quot;x&#39;&lt;/script&gt;')
    expect(normalizeWatermarkLines('Line 1\n\n  Line 2  ')).toEqual(['Line 1', 'Line 2'])
    expect(buildWatermarkTile({ text: '   ' }).isEmpty).toBe(true)

    const tile = buildWatermarkTile({
      text: ['Конфіденційно', 'user@example.com <admin>'],
      opacity: 0.2,
      color: '#ff0000',
    })
    expect(tile.isEmpty).toBe(false)
    expect(tile.svg).not.toContain('<admin>')
    expect(tile.svg).toContain('&lt;admin&gt;')
    expect(tile.styleVars['--watermark-opacity']).toBe('0.2')
    expect(tile.styleVars['--watermark-color']).toBe('#ff0000')
  })

  it('restores removed watermark overlay when protection is active and cleans up on disconnect', async () => {
    const host = document.createElement('div')
    const overlay = document.createElement('div')
    host.append(overlay)
    document.body.append(host)

    const restore = vi.fn(() => {
      if (!host.contains(overlay)) host.append(overlay)
    })
    const stop = observeWatermarkProtection(host, () => overlay, restore)
    overlay.remove()
    await Promise.resolve()
    expect(restore).toHaveBeenCalled()
    expect(host.contains(overlay)).toBe(true)

    stop()
    restore.mockClear()
    overlay.remove()
    await Promise.resolve()
    expect(restore).not.toHaveBeenCalled()
  })
})
