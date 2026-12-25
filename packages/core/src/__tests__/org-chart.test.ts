import { afterEach, describe, expect, it, vi } from 'vitest'
import { filterOrgChart, flattenVisibleOrgChart, indexOrgChart, OrgChartController } from '../org-chart.js'
import type { OrgChartNode, OrgChartOptions } from '../org-chart.js'

const sampleOrg: OrgChartNode[] = [
  {
    value: 'rector',
    label: 'Олена Коваленко',
    title: 'Ректор',
    department: 'Ректорат',
    children: [
      {
        value: 'dean-cs',
        label: 'Тарас Мельник',
        title: 'Декан',
        department: 'Факультет інформатики',
        children: [
          { value: 'lead-ai', label: 'Ірина Бондар', title: 'Завідувач кафедри ШІ' },
          { value: 'lead-se', label: 'Максим Савченко', title: 'Завідувач кафедри ПЗ', disabled: true },
        ],
      },
      {
        value: 'dean-math',
        label: 'Наталія Ткаченко',
        title: 'Декан',
        department: 'Математичний факультет',
      },
    ],
  },
]

function buildLargeOrg(branching: number, depth: number): OrgChartNode[] {
  let id = 0
  const make = (level: number): OrgChartNode => {
    const key = `node-${++id}`
    const node: OrgChartNode = { value: key, label: `Member ${id}`, title: `Role L${level}` }
    if (level < depth) {
      node.children = Array.from({ length: branching }, () => make(level + 1))
    }
    return node
  }
  return [make(1)]
}

afterEach(() => {
  document.body.replaceChildren()
})

describe('OrgChart model', () => {
  it('handles empty, single, and duplicate-key inputs safely', () => {
    const empty = indexOrgChart([])
    expect(empty.roots).toEqual([])
    expect(empty.allKeys).toEqual([])

    const single = indexOrgChart([{ value: 'ceo', label: 'Ada' }])
    expect(single.roots).toEqual(['ceo'])
    expect(single.branchKeys).toEqual([])
    expect(single.entries.get('ceo')?.subtreeSize).toBe(0)

    const withDupes = indexOrgChart([
      { value: '', label: 'Invalid empty' },
      { value: 'a', label: 'First A', children: [{ value: 'a', label: 'Cycle dupe' }, { value: 'b', label: 'Child B' }] },
      { value: 'a', label: 'Second A' },
    ])
    expect(withDupes.allKeys).toEqual(['a', 'b'])
    expect(withDupes.entries.get('a')?.children).toEqual(['b'])
    expect(withDupes.entries.get('a')?.subtreeSize).toBe(1)
  })

  it('searches Ukrainian text and reveals ancestor paths', () => {
    const index = indexOrgChart(sampleOrg)
    const result = filterOrgChart(index, 'кафедри ші')
    expect([...result.matched]).toEqual(['lead-ai'])
    expect([...result.ancestorsToExpand]).toEqual(['dean-cs', 'rector'])
    expect([...result.revealed].sort()).toEqual(['dean-cs', 'lead-ai', 'rector'])
  })

  it('indexes and flattens 1,000+ nodes cleanly', () => {
    // 1 + 4 + 16 + 64 + 256 + 1024 = 1365 nodes
    const large = buildLargeOrg(4, 6)
    const index = indexOrgChart(large)
    expect(index.allKeys.length).toBe(1365)
    expect(index.entries.get('node-1')?.subtreeSize).toBe(1364)

    // Only root expanded -> 1 + 4 = 5 visible
    expect(flattenVisibleOrgChart(index, new Set(['node-1']))).toHaveLength(5)
    // All branches expanded -> all 1365 visible
    expect(flattenVisibleOrgChart(index, new Set(index.branchKeys))).toHaveLength(1365)
  })
})

describe('OrgChartController', () => {
  it('supports RTL horizontal arrow keys and blocks unsafe avatar URLs', () => {
    const root = document.createElement('section')
    root.className = 'org-chart'
    root.dir = 'rtl'
    root.style.direction = 'rtl'
    document.body.append(root)

    let opts: OrgChartOptions = {
      items: [
        {
          value: 'root',
          label: 'Leader',
          avatar: 'javascript:alert(1)',
          children: [{ value: 'child', label: 'Report' }],
        },
      ],
      defaultExpandedKeys: [],
    }
    const controller = new OrgChartController(root, () => opts)
    controller.connect()

    // Unsafe avatar URL must fall back to initials, never render <img src="javascript:...">
    expect(root.querySelector('img')).toBeNull()
    expect(root.querySelector('.org-chart-avatar')?.textContent).toBe('LE')

    const rootItem = root.querySelector<HTMLElement>('[data-org-value="root"]')!
    rootItem.focus()
    // In RTL, ArrowLeft is forward (+1) -> expands the collapsed branch
    rootItem.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }))
    expect(root.querySelector('[data-org-value="child"]')).not.toBeNull()

    // Another ArrowLeft moves focus to first child
    root.querySelector<HTMLElement>('[data-org-value="root"]')!.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }),
    )
    expect(document.activeElement?.getAttribute('data-org-value')).toBe('child')

    // ArrowRight in RTL is backward (-1) -> returns to parent
    document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }))
    expect(document.activeElement?.getAttribute('data-org-value')).toBe('root')

    controller.disconnect()
  })

  it('shows initials when a photo cannot be loaded, and tries a new address again', () => {
    const root = document.createElement('section')
    document.body.append(root)
    const items = (avatar: string): OrgChartNode[] => [{ value: 'ceo', label: 'Ada Lovelace', avatar }]
    let options: OrgChartOptions = { items: items('/missing.png') }
    const controller = new OrgChartController(root, () => options)
    controller.connect()
    root.querySelector('img')!.dispatchEvent(new Event('error'))
    expect(root.querySelector('img')).toBeNull()
    expect(root.querySelector('[role="treeitem"]')!.textContent).toContain('AL')

    options = { items: items('/new.png') }
    controller.sync()
    expect(root.querySelector('img')!.getAttribute('src')).toBe('/new.png')
    controller.disconnect()
  })

  it('respects controlled selection and expansion', () => {
    const root = document.createElement('section')
    root.className = 'org-chart'
    document.body.append(root)

    const onExpandedChange = vi.fn()
    const onSelectionChange = vi.fn()
    let opts: OrgChartOptions = {
      items: sampleOrg,
      expandedKeys: ['rector'],
      selectedKeys: ['rector'],
      onExpandedChange,
      onSelectionChange,
    }
    const controller = new OrgChartController(root, () => opts)
    controller.connect()

    // Controlled expandedKeys: clicking toggle emits request but does not mutate until owner updates
    root.querySelector<HTMLButtonElement>('[data-org-toggle="dean-cs"]')!.click()
    expect(onExpandedChange).toHaveBeenCalledWith(['rector', 'dean-cs'])
    expect(root.querySelector('[data-org-value="lead-ai"]')).toBeNull()

    opts = { ...opts, expandedKeys: ['rector', 'dean-cs'] }
    controller.sync()
    expect(root.querySelector('[data-org-value="lead-ai"]')).not.toBeNull()

    // Controlled selectedKeys: clicking emits selection request
    root.querySelector<HTMLElement>('[data-org-value="dean-math"]')!.click()
    expect(onSelectionChange).toHaveBeenCalledWith(['dean-math'])
    expect(root.querySelector('[data-org-value="rector"]')?.getAttribute('aria-selected')).toBe('true')

    controller.disconnect()
  })
})
