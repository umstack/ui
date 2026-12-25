import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { CalendarOptions } from '../src/calendar.js'

export interface CalendarMultiContractProps extends CalendarOptions {
  label?: string
  onValuesChange?: (values: string[]) => void
}

export interface CalendarMultiHarness {
  update(props: CalendarMultiContractProps): void | Promise<void>
  flush(): void | Promise<void>
  destroy(): void | Promise<void>
}

/** Shared adapter contract for Calendar in `selectionMode="multiple"` (item 505). */
export function calendarMultiContract(
  adapter: string,
  mount: (host: HTMLElement, props: CalendarMultiContractProps) => CalendarMultiHarness | Promise<CalendarMultiHarness>,
  { controlled = true } = {},
) {
  describe(`${adapter} Calendar (multiple dates)`, () => {
    let host: HTMLElement
    let app: CalendarMultiHarness | undefined
    const start = async (props: CalendarMultiContractProps) => {
      app = await mount(host, props)
      await app.flush()
      return app
    }
    const settle = async () => {
      await app!.flush()
      await vi.advanceTimersByTimeAsync(0)
      await app!.flush()
    }
    const day = (iso: string) => host.querySelector<HTMLButtonElement>(`button[data-date="${iso}"]`)!
    const selected = () => [...host.querySelectorAll<HTMLElement>('button[data-date][data-selected="true"]')].map(el => el.dataset.date)

    beforeEach(() => {
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
      host = document.createElement('div')
      document.body.append(host)
    })
    afterEach(async () => {
      await app?.destroy()
      app = undefined
      document.body.replaceChildren()
      vi.useRealTimers()
    })

    it('toggles several separate dates, marks grid multiselectable, and blocks unavailable/out-of-range days', async () => {
      const onValuesChange = vi.fn()
      await start({
        label: 'Workshop days',
        locale: 'en-US',
        selectionMode: 'multiple',
        defaultValues: ['2026-09-15'],
        min: '2026-09-10',
        max: '2026-09-25',
        unavailableDates: ['2026-09-16'],
        onValuesChange,
      })
      expect(host.querySelector('[role="grid"]')?.getAttribute('aria-multiselectable')).toBe('true')
      expect(selected()).toEqual(['2026-09-15'])

      day('2026-09-16').click()
      day('2026-09-09').click()
      await settle()
      expect(onValuesChange).not.toHaveBeenCalled()

      day('2026-09-22').click()
      await settle()
      expect(onValuesChange).toHaveBeenLastCalledWith(['2026-09-15', '2026-09-22'])
      expect(selected()).toEqual(['2026-09-15', '2026-09-22'])

      day('2026-09-12').click()
      await settle()
      expect(onValuesChange).toHaveBeenLastCalledWith(['2026-09-12', '2026-09-15', '2026-09-22'])
      expect(selected()).toEqual(['2026-09-12', '2026-09-15', '2026-09-22'])

      // Deselecting removes only that date
      day('2026-09-15').click()
      await settle()
      expect(onValuesChange).toHaveBeenLastCalledWith(['2026-09-12', '2026-09-22'])
      expect(selected()).toEqual(['2026-09-12', '2026-09-22'])
    })

    it.runIf(controlled)('keeps controlled values until the owner updates them', async () => {
      const onValuesChange = vi.fn()
      const props: CalendarMultiContractProps = {
        label: 'Workshop days',
        locale: 'en-US',
        selectionMode: 'multiple',
        values: ['2026-09-15'],
        onValuesChange,
      }
      const view = await start(props)
      day('2026-09-18').click()
      await settle()
      expect(onValuesChange).toHaveBeenCalledExactlyOnceWith(['2026-09-15', '2026-09-18'])
      expect(selected()).toEqual(['2026-09-15'])
      await view.update({ ...props, values: ['2026-09-15', '2026-09-18'] })
      await settle()
      expect(selected()).toEqual(['2026-09-15', '2026-09-18'])
    })
  })
}
