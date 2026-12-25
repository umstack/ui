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

    const seat = (id: string) => view!.container.querySelector<HTMLButtonElement>(`[data-seat-id="${id}"]`)!
    const values = () => [...view!.container.querySelectorAll<HTMLInputElement>('input[type="hidden"][name="seat"]')].map(input => input.value)
    const press = async (key: string, init: KeyboardEventInit = {}) => {
      const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init })
      document.activeElement!.dispatchEvent(event)
      await view!.flush()
      return event
    }

    it('drops a chosen seat that someone else took, and tells the owner once', async () => {
      const onSelectionChange = vi.fn()
      await setup({ name: 'seat', defaultSelectedIds: ['a1', 'b1'], onSelectionChange })
      const taken = seatMapSample.map((item): SeatMapItem => item.id === 'a1' ? { ...item, status: 'occupied' } : item)
      await view!.update({ items: taken })
      await view!.flush()
      expect(values()).toEqual(['b1'])
      expect(seat('a1').getAttribute('aria-pressed')).toBe('false')
      expect(seat('a1').getAttribute('aria-label')).toContain('Occupied')
      expect(onSelectionChange).toHaveBeenCalledTimes(1)
      expect(onSelectionChange).toHaveBeenCalledWith(['b1'], [expect.objectContaining({ id: 'b1' })])
      expect(view!.container.querySelector('[role="status"]')?.textContent).toContain('A1 is no longer available')
      await view!.update({ items: [...taken] })
      await view!.flush()
      expect(onSelectionChange).toHaveBeenCalledTimes(1)
    })

    it('keeps seats and focus on new data, and leaves browser zoom alone', async () => {
      await setup()
      const b1 = seat('b1')
      b1.focus()
      await view!.update({ items: seatMapSample.map(item => ({ ...item })) })
      expect(seat('b1')).toBe(b1)
      expect(document.activeElement).toBe(b1)
      expect((await press('+', { ctrlKey: true })).defaultPrevented).toBe(false)
      expect(view!.container.querySelector('[data-seat-zoom="reset"]')?.textContent).toBe('100%')
      expect((await press('+')).defaultPrevented).toBe(true)
      expect(view!.container.querySelector('[data-seat-zoom="reset"]')?.textContent).toBe('120%')
      expect(document.activeElement).toBe(b1)
    })

    it('shows the limit to everyone, and every state without color', async () => {
      await setup({ maxSelected: 1, defaultSelectedIds: ['a1'], items: [...seatMapSample, { id: 'x', label: 'X', x: 5, y: 1, status: 'disabled' }] })
      seat('b1').click()
      await view!.flush()
      expect(seat('b1').getAttribute('aria-pressed')).toBe('false')
      expect(view!.container.querySelector('.seat-map-limit')?.textContent).toBe('Maximum of 1 selections reached.')
      const mark = (id: string) => seat(id).querySelector('.seat-map-item-mark')?.textContent
      expect(['a1', 'a2', 'a3', 'b1', 'x'].map(mark)).toEqual(['✓', '×', '♿', undefined, '⊘'])
      expect(view!.container.querySelector('.seat-map-legend [data-status="disabled"]')).not.toBeNull()
    })

    it('stops a form without a required choice and leads to the map', async () => {
      await setup({ required: true, name: 'seat' })
      const field = view!.container.querySelector<HTMLInputElement>('.seat-map-validity')!
      expect(field.checkValidity()).toBe(false)
      expect(field.validationMessage).toBe('Choose at least one place.')
      await view!.flush()
      expect(view!.container.querySelector('[role="alert"]')?.textContent).toBe('Choose at least one place.')
      field.focus()
      expect(document.activeElement).toBe(seat('a1'))

      seat('a1').click()
      await view!.flush()
      expect(field.checkValidity()).toBe(true)
      expect(view!.container.querySelector('[role="alert"]')?.textContent).toBe('')
    })

    it('keeps focus in the map after the choice is cleared', async () => {
      await setup({ defaultSelectedIds: ['a1'] })
      const clear = view!.container.querySelector<HTMLElement>('[data-seat-clear]')!
      clear.focus()
      clear.click()
      await view!.flush()
      expect(view!.container.querySelector('[data-seat-clear]')).toBeNull()
      expect((document.activeElement as HTMLElement).dataset.seatId).toBe('a1')
    })
  })
}
