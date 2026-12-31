import { afterEach, describe, expect, it, vi } from 'vitest'
import { sortVirtualRows, VirtualTableController } from '../virtual-table.js'
import type { VirtualTableOptions } from '../virtual-table.js'
import { h } from '../view.js'

const rows = (count: number) => Array.from({ length: count }, (_, id) => ({ id, name: `Row ${id}`, score: count - id }))

describe('sortVirtualRows', () => {
  it('orders numbers, dates, and Ukrainian text, and puts empty values last in both directions', () => {
    const data = [{ v: 10 }, { v: null }, { v: 9 }, undefined, { v: Number.NaN }, { v: 9 }]
    expect(sortVirtualRows(data, { key: 'v', direction: 'asc' })).toEqual([2, 5, 0, 1, 3, 4])
    expect(sortVirtualRows(data, { key: 'v', direction: 'desc' })).toEqual([0, 2, 5, 1, 3, 4])
    expect(sortVirtualRows([{ v: 'Їжак' }, { v: 'Яна' }, { v: 'Іван' }], { key: 'v', direction: 'asc' }, 'uk')).toEqual([2, 0, 1])
    expect(sortVirtualRows([{ v: new Date(2) }, { v: new Date(1) }], { key: 'v', direction: 'asc' })).toEqual([1, 0])
  })
})

describe('VirtualTableController', () => {
  let controller: VirtualTableController | undefined
  afterEach(() => {
    controller?.disconnect()
    document.body.replaceChildren()
  })
  const start = (options: Partial<VirtualTableOptions>) => {
    const root = document.createElement('section')
    document.body.append(root)
    const current: { options: VirtualTableOptions } = {
      options: { columns: [{ key: 'name', label: 'Name' }, { key: 'score', label: 'Score', sortable: true }], rows: rows(10), ...options },
    }
    controller = new VirtualTableController(root, () => current.options)
    controller.connect()
    return { root, current, controller }
  }

  it('sorts a long list once, not on every scroll', () => {
    const data = rows(5000)
    const reads = vi.fn()
    for (const row of data) {
      const { score } = row
      Object.defineProperty(row, 'score', { get: () => { reads(); return score } })
    }
    const { root } = start({ rows: data, defaultSort: { key: 'score', direction: 'asc' } })
    expect(root.querySelector('[data-row-key]')?.getAttribute('data-row-key')).toBe('4999')
    reads.mockClear()
    const scroll = root.querySelector('.virtual-table-scroll')!
    scroll.scrollTop = 40_000
    scroll.dispatchEvent(new Event('scroll'))
    expect(root.querySelector('[data-row-key]')?.getAttribute('data-row-key')).toBe(String(4999 - 994))
    // Only the cells in the page.
    expect(reads.mock.calls.length).toBeLessThan(100)
  })

  it('writes only safe links, and content that is not text', () => {
    const { root } = start({
      columns: [
        { key: 'name', label: 'Name' },
        { key: 'link', label: 'Link', href: row => row.link as string },
        { key: 'chip', label: 'Chip', render: row => h('span', { class: 'chip' }, row.name as string) },
      ],
      rows: [{ id: 'a', name: '<b>A</b>', link: 'javascript:alert(1)' }, { id: 'b', name: 'B', link: '/b' }],
    })
    expect([...root.querySelectorAll('a')].map(link => link.getAttribute('href'))).toEqual(['/b'])
    expect(root.querySelector('.chip')!.textContent).toBe('<b>A</b>')
  })

  it('moves focus to the table when the focused row leaves the page', () => {
    const { root } = start({ rows: rows(500), rowActions: true })
    root.querySelector<HTMLElement>('.virtual-table-action')!.focus()
    const scroll = root.querySelector<HTMLElement>('.virtual-table-scroll')!
    scroll.scrollTop = 8000
    scroll.dispatchEvent(new Event('scroll'))
    expect(document.activeElement).toBe(scroll)
  })
})
