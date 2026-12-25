import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { TimeZonePickerOptions } from '../src/time-zone-picker.js'
import { runCatalogPickerContract } from './catalog-picker-contract.js'
import type { CatalogPickerContractProps, CatalogPickerMount } from './catalog-picker-contract.js'
import { mockPopover } from './popover.js'

export type TimeZonePickerContractProps = CatalogPickerContractProps<TimeZonePickerOptions>
export type TimeZonePickerMount = CatalogPickerMount<TimeZonePickerOptions>

const fixedTimestamp = Date.UTC(2026, 0, 15, 12, 0)

export function timeZonePickerContract(
  adapter: string,
  mount: (host: HTMLElement, initial: TimeZonePickerContractProps) => TimeZonePickerMount | Promise<TimeZonePickerMount>,
  options: { controlled?: boolean } = {},
): void {
  runCatalogPickerContract(adapter, {
    componentName: 'TimeZonePicker',
    initialValue: 'UTC',
    pickValue: 'Europe/Kyiv',
    searchQuery: 'kyiv',
    expectedLabelFragment: 'Kyiv',
    extraProps: {
      timeZones: ['America/New_York', 'UTC', 'Europe/Kyiv', 'Asia/Tokyo'],
      now: fixedTimestamp,
      hour12: false,
      locale: 'en-GB',
    },
    unlisted: ['Mars/Olympus', 'Mars/Olympus'],
    wrongLayoutQuery: 'лншм',
    controlled: options.controlled,
  }, mount)

  describe(`${adapter} TimeZonePicker clock`, () => {
    let view: TimeZonePickerMount | undefined
    let restorePopover: () => void

    beforeEach(() => { restorePopover = mockPopover() })
    afterEach(async () => {
      await view?.destroy()
      view = undefined
      restorePopover()
      vi.useRealTimers()
      document.body.replaceChildren()
    })

    it('changes only the time every minute: not the search, the active row, the scroll place, the focus or the status', async () => {
      vi.useFakeTimers({ toFake: ['Date'], now: Date.UTC(2026, 0, 15, 12, 0, 30) })
      const realTimeout = globalThis.setTimeout
      const timers: { run: () => void; delay: number }[] = []
      const timeout = vi.spyOn(globalThis, 'setTimeout').mockImplementation(((run: () => void, delay = 0) => {
        // Only the clock of the picker waits this long. Everything else is the framework at work.
        if (delay < 1000) return realTimeout(run, delay)
        timers.push({ run, delay })
        return 0
      }) as typeof setTimeout)
      try {
        const host = document.createElement('div')
        document.body.append(host)
        view = await mount(host, { label: 'Zone', timeZones: ['America/New_York', 'Europe/Kyiv', 'Europe/Warsaw', 'Asia/Tokyo'], defaultValue: 'Asia/Tokyo', hour12: false, locale: 'en-GB' })
        await view.flush()
        const part = <T extends HTMLElement>(name: string) => host.querySelector<T>(`.catalog-picker-${name}`)!
        const code = (node: Element) => node.querySelector('.catalog-picker-code')!.textContent
        expect(code(part('trigger'))).toBe('21:00')
        part('trigger').click()
        await view.flush()
        const search = part<HTMLInputElement>('search')
        search.value = 'europe'
        search.dispatchEvent(new Event('input', { bubbles: true }))
        search.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }))
        await view.flush()
        const rows = [...host.querySelectorAll<HTMLElement>('.catalog-picker-option')]
        const scroll = vi.fn()
        for (const row of rows) row.scrollIntoView = scroll
        const state = () => [search.value, search.getAttribute('aria-activedescendant'), part('status').textContent, document.activeElement === search]
        const before = state()
        expect(rows.map(code)).toEqual(['13:00', '14:00'])

        const next = timers.at(-1)!
        expect(next.delay).toBe(30_000)
        vi.setSystemTime(Date.UTC(2026, 0, 15, 12, 1))
        next.run()
        await view.flush()
        const after = [...host.querySelectorAll<HTMLElement>('.catalog-picker-option')]
        expect(after.map(code)).toEqual(['13:01', '14:01'])
        expect(code(part('trigger'))).toBe('21:01')
        expect(after.every((row, index) => row === rows[index])).toBe(true)
        expect(state()).toEqual(before)
        expect(scroll).not.toHaveBeenCalled()
      } finally {
        timeout.mockRestore()
      }
    })
  })
}
