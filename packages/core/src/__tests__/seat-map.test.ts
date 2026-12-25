import { afterEach, describe, expect, it, vi } from 'vitest'
import { findNearestSeat, indexSeatMap, SeatMapController } from '../seat-map.js'
import type { SeatMapItem, SeatMapOptions } from '../seat-map.js'

const hallSeats: SeatMapItem[] = [
  { id: 'a1', label: 'A1', row: 'A', x: 1, y: 1, status: 'available', price: '450 ₴' },
  { id: 'a2', label: 'A2', row: 'A', x: 2, y: 1, status: 'occupied', price: '450 ₴' },
  { id: 'a3', label: 'A3', row: 'A', x: 3, y: 1, status: 'available', accessible: true, price: '450 ₴' },
  { id: 'b1', label: 'B1', row: 'B', x: 1, y: 2, status: 'available', price: '350 ₴' },
  { id: 'b2', label: 'B2', row: 'B', x: 2, y: 2, status: 'reserved', price: '350 ₴' },
  { id: 'b3', label: 'B3', row: 'B', x: 3, y: 2, status: 'available', price: '350 ₴' },
]

afterEach(() => {
  vi.useRealTimers()
  document.body.replaceChildren()
})

describe('SeatMap spatial model', () => {
  it('indexes 1,200 seats cleanly and finds nearest neighbors in 2D', () => {
    const bigVenue: SeatMapItem[] = []
    for (let r = 1; r <= 30; r++) {
      for (let c = 1; c <= 40; c++) {
        bigVenue.push({ id: `r${r}-c${c}`, label: `${r}-${c}`, x: c, y: r, status: 'available' })
      }
    }
    const index = indexSeatMap(bigVenue)
    expect(index.list).toHaveLength(1200)
    expect(index.maxX).toBe(41)
    expect(index.maxY).toBe(31)

    expect(findNearestSeat(hallSeats, 'a1', 'right')?.id).toBe('a2')
    expect(findNearestSeat(hallSeats, 'a1', 'down')?.id).toBe('b1')
    expect(findNearestSeat(hallSeats, 'b3', 'left')?.id).toBe('b2')
    expect(findNearestSeat(hallSeats, 'b3', 'up')?.id).toBe('a3')
  })
})

describe('SeatMapController', () => {
  it('supports selection limits, RTL keyboard movement, zoom, and native form submit/reset', () => {
    vi.useFakeTimers()
    const form = document.createElement('form')
    const root = document.createElement('section')
    root.className = 'seat-map'
    root.dir = 'rtl'
    root.style.direction = 'rtl'
    form.append(root)
    document.body.append(form)

    const onSelectionChange = vi.fn()
    const opts: SeatMapOptions = {
      items: hallSeats,
      name: 'seats',
      defaultSelectedIds: ['a1'],
      maxSelected: 2,
      onSelectionChange,
    }
    const controller = new SeatMapController(root, () => opts)
    controller.connect()

    // Initial form value
    expect(new FormData(form).getAll('seats')).toEqual(['a1'])

    // Clicking occupied seat does nothing
    root.querySelector<HTMLButtonElement>('[data-seat-id="a2"]')!.click()
    expect(onSelectionChange).not.toHaveBeenCalled()

    // Selecting second seat succeeds & updates FormData immediately
    root.querySelector<HTMLButtonElement>('[data-seat-id="a3"]')!.click()
    expect(onSelectionChange).toHaveBeenCalledWith(['a1', 'a3'], expect.any(Array))
    expect(new FormData(form).getAll('seats')).toEqual(['a1', 'a3'])

    // Third seat blocked by maxSelected=2
    root.querySelector<HTMLButtonElement>('[data-seat-id="b1"]')!.click()
    expect(onSelectionChange).toHaveBeenCalledTimes(1)
    expect(root.querySelector('[role="status"]')?.textContent).toContain('Maximum of 2')

    // RTL keyboard navigation: ArrowLeft is forward (+1 -> right in coordinate grid)
    const a1 = root.querySelector<HTMLButtonElement>('[data-seat-id="a1"]')!
    a1.focus()
    a1.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }))
    expect(document.activeElement?.getAttribute('data-seat-id')).toBe('a2')

    // Native form reset restores defaultSelectedIds
    form.reset()
    vi.runAllTimers()
    expect(new FormData(form).getAll('seats')).toEqual(['a1'])

    // A reset that a later listener cancels changes nothing
    root.querySelector<HTMLButtonElement>('[data-seat-id="a3"]')!.click()
    form.addEventListener('reset', event => event.preventDefault(), { once: true })
    form.reset()
    vi.runAllTimers()
    expect(new FormData(form).getAll('seats')).toEqual(['a1', 'a3'])

    // Zoom controls
    root.querySelector<HTMLButtonElement>('[data-seat-zoom="in"]')!.click()
    expect(root.querySelector('[data-seat-zoom="reset"]')?.textContent).toBe('120%')

    controller.disconnect()
  })
})
