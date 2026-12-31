import { afterEach, describe, expect, it, vi } from 'vitest'
import { computeMeter } from '../meter.js'
import { resolveStatusDot } from '../status-dot.js'
import {
  ReactionBarState,
  addReactionOption,
  defaultReactionBarLabels,
  toggleReactionItem,
  type ReactionItem,
} from '../reaction-bar.js'
import { resolveErrorPage, resolveResultPage } from '../result-page.js'
import {
  SettingsListState,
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
    // Boundaries as in Chrome, Firefox, and Safari: 60 is still low, 85 is still the middle.
    const statuses = (optimum: number) => [60, 85].map(value => computeMeter({ value, low: 60, high: 85, optimum }).status)
    expect(statuses(20)).toEqual(['optimum', 'suboptimum'])
    expect(statuses(95)).toEqual(['suboptimum', 'optimum'])
    expect(statuses(70)).toEqual(['optimum', 'optimum'])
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

describe('ReactionBar helpers and state', () => {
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

  it('announces a change only after the owner accepts it, and again when saving fails', () => {
    const options = { reactions: sample }
    const state = new ReactionBarState('bar', options)
    const change = state.toggle('like')!
    expect(change).toMatchObject({ type: 'toggle', item: { id: 'like', count: 4, reacted: true } })
    expect(state.view.chips[0]).toMatchObject({ pressed: false, count: '3' })
    expect(state.takeAnnouncement()).toBe('')

    state.sync({ reactions: change.reactions })
    expect(state.view.chips[0]).toMatchObject({ pressed: true, count: '4' })
    expect(state.takeAnnouncement()).toBe('Added Thumbs up, 4 reactions')
    expect(state.takeAnnouncement()).toBe('')

    state.sync(options)
    expect(state.takeAnnouncement()).toBe('Removed Thumbs up, 3 reactions')
    expect(state.takeAnnouncement()).toBe('')
  })

  it('announces the last removal when the owner drops the empty reaction', () => {
    const state = new ReactionBarState('bar', { reactions: sample })
    state.toggle('heart')
    state.sync({ reactions: [sample[0]!] })
    expect(state.takeAnnouncement()).toBe('Removed Heart, 0 reactions')
  })

  it('names the people behind a reaction and counts the rest', () => {
    const people = (item: Partial<ReactionItem>) =>
      new ReactionBarState('bar', { reactions: [{ ...sample[0]!, ...item }] }).view.chips[0]!.people
    expect(people({})).toBe('')
    expect(people({ names: ['Olena', 'Ivan'], count: 2 })).toBe('Olena and Ivan')
    expect(people({ names: ['Olena'], count: 5, reacted: true })).toBe('You, Olena, and 3 more')
  })

  it('keeps English words with English plural forms for every locale', () => {
    // Ukrainian rules call 21 singular.
    expect(defaultReactionBarLabels('uk').itemLabel({ ...sample[0]!, count: 21 })).toBe('Thumbs up, 21 reactions')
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

describe('SettingsList helpers and state', () => {
  const items: SettingsListItem[] = [
    { id: 'email', label: 'Email alerts', description: 'Daily digest', checkedValue: 'Daily', uncheckedValue: 'Off', checked: true, name: 'email' },
    { id: 'readonly', label: 'Audit log', value: 'Required', checked: true, readOnly: true, name: 'audit' },
    { id: 'plan', label: 'Plan', value: 'Enterprise', kind: 'value' },
  ]

  it('resolves values, display labels, reset, and readOnly guards', () => {
    expect(resolveSettingsValues(items)).toEqual({ email: true, readonly: true })
    expect(resolveSettingsDisplayValue(items[0]!, false)).toBe('Off')
    expect(toggleSettingsItem(items, { email: true, readonly: true }, 'readonly').changed).toBe(false)

    const state = new SettingsListState('list', { items })
    expect(state.toggle('readonly')).toBeUndefined()
    expect(state.toggle('email')).toEqual({ id: 'email', checked: false, values: { email: false, readonly: true } })
    expect(state.view.rows[0]).toMatchObject({ checked: false, value: 'Off' })
    state.reset()
    expect(state.view.rows[0]).toMatchObject({ checked: true, value: 'Daily' })
  })

  it('waits for the owner of a controlled list', () => {
    const state = new SettingsListState('list', { items, values: { email: true } })
    expect(state.toggle('email')?.values).toEqual({ email: false, readonly: true })
    expect(state.view.rows[0]!.checked).toBe(true)
    state.sync({ items, values: { email: false } })
    expect(state.view.rows[0]!.checked).toBe(false)
  })

  it('gives rows with Ukrainian ids different element ids', () => {
    const state = new SettingsListState('list', { items: [{ id: 'звук', label: 'A' }, { id: 'світ', label: 'B' }] })
    const ids = state.view.rows.flatMap(row => [row.inputId, row.descriptionId, row.valueId])
    expect(new Set(ids).size).toBe(6)
    expect(ids.every(id => !/\s/.test(id))).toBe(true)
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

  it('keeps the picture valid for broken text and gives turned text its room', () => {
    const parse = (text: string) => new DOMParser().parseFromString(buildWatermarkTile({ text }).svg, 'image/svg+xml')
    // Half of an emoji, as left behind by cutting a string at a fixed length.
    expect(parse('Іван\ud83d').querySelector('parsererror')).toBeNull()
    expect(parse('a\u0001b').querySelector('parsererror')).toBeNull()
    expect(parse('a\u0001b').querySelector('tspan')!.textContent).toBe('ab')
    expect([...normalizeWatermarkLines('Ї'.repeat(5000))[0]!]).toHaveLength(120)

    const size = (rotate: number) => { const { width, height } = buildWatermarkTile({ text: 'CONFIDENTIAL REPORT', rotate }); return [width, height] }
    expect(size(150)).toEqual(size(30))
    expect(buildWatermarkTile({ text: 'x', color: 'red;display:none' }).styleVars['--watermark-color']).toBeUndefined()
  })

  function mountOverlay(styles: Record<string, string>) {
    const host = document.createElement('div')
    const overlay = document.createElement('div')
    overlay.className = 'watermark-overlay'
    overlay.setAttribute('aria-hidden', 'true')
    for (const [name, value] of Object.entries(styles)) overlay.style.setProperty(name, value)
    host.append(overlay)
    document.body.append(host)
    return { host, overlay }
  }

  it('repairs a removed, hidden, or restyled overlay once per change and stops on cleanup', async () => {
    vi.useFakeTimers()
    const styles = buildWatermarkTile({ text: 'Draft' }).styleVars
    const { host, overlay } = mountOverlay(styles)
    const setProperty = vi.spyOn(overlay.style, 'setProperty')
    const stop = observeWatermarkProtection(host, () => overlay, () => styles)

    overlay.remove()
    await vi.advanceTimersByTimeAsync(0)
    expect(overlay.parentNode).toBe(host)

    overlay.style.display = 'none'
    overlay.hidden = true
    overlay.className = 'gone'
    await vi.advanceTimersByTimeAsync(0)
    expect([overlay.style.display, overlay.hidden, overlay.className]).toEqual(['', false, 'watermark-overlay'])
    expect(overlay.style.getPropertyValue('--watermark-size')).toBe(styles['--watermark-size'])
    // The repair writes the same attributes that are observed. It must not answer itself.
    expect(setProperty).toHaveBeenCalledTimes(Object.keys(styles).length)
    await vi.advanceTimersByTimeAsync(5000)
    expect(setProperty).toHaveBeenCalledTimes(Object.keys(styles).length)

    stop()
    overlay.remove()
    await vi.advanceTimersByTimeAsync(5000)
    expect(overlay.isConnected).toBe(false)
    vi.useRealTimers()
  })

  it('leaves the owner\'s own style updates alone', async () => {
    let styles = buildWatermarkTile({ text: 'Draft' }).styleVars
    const { host, overlay } = mountOverlay(styles)
    const stop = observeWatermarkProtection(host, () => overlay, () => styles)
    styles = buildWatermarkTile({ text: 'Final' }).styleVars
    overlay.style.setProperty('--watermark-image', styles['--watermark-image']!)
    overlay.style.setProperty('--watermark-size', styles['--watermark-size']!)
    const setProperty = vi.spyOn(overlay.style, 'setProperty')
    await Promise.resolve()
    expect(setProperty).not.toHaveBeenCalled()
    stop()
  })

  it('does not freeze the page when another script removes the overlay every time', async () => {
    vi.useFakeTimers()
    const { host, overlay } = mountOverlay({})
    let removals = 0
    const enemy = new MutationObserver(() => {
      if (!overlay.isConnected || removals === 500) return
      removals += 1
      overlay.remove()
    })
    enemy.observe(host, { childList: true })
    const stop = observeWatermarkProtection(host, () => overlay, () => ({}))
    overlay.remove()
    await vi.advanceTimersByTimeAsync(0)
    expect(removals).toBeLessThanOrEqual(10)

    // It keeps trying at a slow pace, and wins once the other script gives up.
    enemy.disconnect()
    await vi.advanceTimersByTimeAsync(1000)
    expect(overlay.parentNode).toBe(host)
    stop()
    vi.useRealTimers()
  })
})
