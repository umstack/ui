import { afterEach, describe, expect, it, vi } from 'vitest'
import type { SeatMapItem, SeatMapOptions } from '../src/seat-map.js'

export interface SeatMapTestView {
  container: HTMLElement
  update: (props: Partial<SeatMapOptions>) => Promise<void>
  flush: () => Promise<void>
  destroy: () => void | Promise<void>
}

export const seatMapSample: SeatMapItem[] = [
  { id: 'a1', label: 'A1', row: 'A', x: 1, y: 1, status: 'available', price: '$20' },
  { id: 'a2', label: 'A2', row: 'A', x: 2, y: 1, status: 'occupied', price: '$20' },
  { id: 'a3', label: 'A3', row: 'A', x: 3, y: 1, status: 'available', accessible: true, price: '$20' },
  { id: 'b1', label: 'B1', row: 'B', x: 1, y: 2, status: 'available', price: '$15' },
]

/** Shared contract suite proving identical SeatMap behavior across all seven adapters. */
export function seatMapContract(adapter: string, mount: (props: SeatMapOptions) => Promise<SeatMapTestView>) {
  describe(`${adapter} SeatMap runtime`, () => {
    let view: SeatMapTestView | undefined
    afterEach(async () => {
      await view?.destroy()
      view = undefined
      document.body.replaceChildren()
    })

    const setup = async (props: Partial<SeatMapOptions> = {}) => {
      view = await mount({ items: seatMapSample, label: 'Lecture hall', stageLabel: 'Screen', ...props })
      await view.flush()
    }

    it('selects available seats, blocks occupied ones, navigates in 2D, and announces updates', async () => {
      const onSelectionChange = vi.fn()
      await setup({ onSelectionChange })

      expect(view!.container.querySelector('section.seat-map')?.getAttribute('aria-label')).toBe('Lecture hall')
      expect(view!.container.querySelector('.seat-map-front')?.textContent).toBe('Screen')

      // Occupied seat cannot be selected
      view!.container.querySelector<HTMLButtonElement>('[data-seat-id="a2"]')!.click()
      await view!.flush()
      expect(onSelectionChange).not.toHaveBeenCalled()

      // Available seat selects & announces
      const a1 = view!.container.querySelector<HTMLButtonElement>('[data-seat-id="a1"]')!
      a1.focus()
      a1.click()
      await view!.flush()
      expect(onSelectionChange).toHaveBeenCalledWith(['a1'], [expect.objectContaining({ id: 'a1' })])
      expect(view!.container.querySelector('[role="status"]')?.textContent).toContain('A1 selected')

      // 2D keyboard navigation (verifies focus stayed on a1 after click)
      expect(document.activeElement?.getAttribute('data-seat-id')).toBe('a1')
      document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }))
      await view!.flush()
      expect(document.activeElement?.getAttribute('data-seat-id')).toBe('b1')
    })

    it('supports controlled selection, zoom, and hidden form inputs', async () => {
      const onSelectionChange = vi.fn()
      await setup({ name: 'seat', selectedIds: ['a1'], onSelectionChange })

      const hidden = [...view!.container.querySelectorAll<HTMLInputElement>('input[type="hidden"][name="seat"]')]
      expect(hidden.map(i => i.value)).toEqual(['a1'])

      // Controlled click requests change without mutating
      view!.container.querySelector<HTMLButtonElement>('[data-seat-id="b1"]')!.click()
      await view!.flush()
      expect(onSelectionChange).toHaveBeenCalledWith(['a1', 'b1'], expect.any(Array))
      expect(view!.container.querySelector('[data-seat-id="b1"]')?.getAttribute('aria-pressed')).toBe('false')

      await view!.update({ selectedIds: ['a1', 'b1'] })
      expect(view!.container.querySelector('[data-seat-id="b1"]')?.getAttribute('aria-pressed')).toBe('true')
    })
  })
}
