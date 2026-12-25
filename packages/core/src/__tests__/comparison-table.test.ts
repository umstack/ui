import { afterEach, describe, expect, it, vi } from 'vitest'
import { buildComparisonModel, ComparisonTableController, normalizeComparisonCell } from '../comparison-table.js'
import type { ComparisonColumn, ComparisonRow, ComparisonTableOptions } from '../comparison-table.js'

const planColumns: ComparisonColumn[] = [
  { key: 'free', label: 'Базовий', price: '0 ₴', subtitle: 'Для невеликих команд', actionLabel: 'Обрати Базовий' },
  { key: 'pro', label: 'Професійний', price: '890 ₴/міс', badge: 'Популярний', highlighted: true, actionLabel: 'Обрати Професійний' },
  { key: 'enterprise', label: 'Корпоративний', price: 'Договірна', disabled: true, actionLabel: 'Звʼязатися' },
]

const planRows: ComparisonRow[] = [
  { key: 'sso', label: 'Єдиний вхід (SSO)', group: 'Безпека', values: { free: false, pro: true, enterprise: true } },
  { key: 'https', label: 'Шифрування TLS', group: 'Безпека', values: { free: true, pro: true, enterprise: true } },
  { key: 'seats', label: 'Кількість місць', group: 'Ліміти', values: { free: 'До 5', pro: 'До 50', enterprise: { label: 'Без обмежень', status: 'included', note: 'Окремий кластер' } } },
  { key: 'audit', label: 'Журнал аудиту', group: 'Безпека', values: { free: false, pro: { status: 'partial', label: '90 днів' }, enterprise: '3 роки' } },
]

afterEach(() => {
  document.body.replaceChildren()
})

describe('ComparisonTable model', () => {
  it('handles empty inputs, normalizes booleans/objects, and detects differing rows', () => {
    expect(buildComparisonModel([], []).totalRows).toBe(0)
    expect(normalizeComparisonCell(true)).toMatchObject({ status: 'included', text: 'Included', symbol: '✓' })
    expect(normalizeComparisonCell(false)).toMatchObject({ status: 'excluded', text: 'Not included', symbol: '−' })
    expect(normalizeComparisonCell(null)).toMatchObject({ status: 'neutral', text: '—' })

    const all = buildComparisonModel(planColumns, planRows)
    expect(all.totalRows).toBe(4)
    expect(all.differingRows).toBe(3)
    expect(all.visibleRows).toBe(4)
    expect(all.groups.map(g => g.name)).toEqual(['Безпека', 'Ліміти'])

    const diffs = buildComparisonModel(planColumns, planRows, { differencesOnly: true })
    expect(diffs.visibleRows).toBe(3)
    expect(diffs.groups.flatMap(g => g.rows.map(r => r.row.key))).not.toContain('https')
  })

  it('handles 1,500 comparison rows cleanly in O(R*C)', () => {
    const rows: ComparisonRow[] = Array.from({ length: 1500 }, (_, i) => ({
      key: `f-${i}`,
      label: `Feature ${i + 1}`,
      group: `Group ${Math.floor(i / 300) + 1}`,
      values: {
        free: i % 3 === 0,
        pro: i % 3 === 0 ? true : i % 2 === 0,
        enterprise: true,
      },
    }))
    const model = buildComparisonModel(planColumns, rows, { differencesOnly: true })
    expect(model.totalRows).toBe(1500)
    expect(model.visibleRows).toBe(1000)
    expect(model.groups).toHaveLength(5)
  })
})

describe('ComparisonTableController', () => {
  it('toggles differences only, collapses groups, and respects disabled plan actions', () => {
    const root = document.createElement('section')
    root.className = 'comparison-table'
    document.body.append(root)

    const onDiff = vi.fn()
    const onAction = vi.fn()
    const opts: ComparisonTableOptions = {
      columns: planColumns,
      rows: planRows,
      collapsibleGroups: true,
      onDifferencesOnlyChange: onDiff,
      onColumnAction: onAction,
    }
    const controller = new ComparisonTableController(root, () => opts)
    controller.connect()

    expect(root.querySelectorAll('tbody tr.comparison-table-row')).toHaveLength(4)

    root.querySelector<HTMLButtonElement>('[data-comparison-diff-toggle]')!.click()
    expect(onDiff).toHaveBeenCalledWith(true)
    expect(root.querySelectorAll('tbody tr.comparison-table-row')).toHaveLength(3)

    // Collapse group
    root.querySelector<HTMLButtonElement>('[data-comparison-group="Безпека"]')!.click()
    expect(root.querySelectorAll('tbody tr.comparison-table-row')).toHaveLength(1)

    // Action button works for enabled plan and ignores disabled plan
    root.querySelector<HTMLButtonElement>('[data-comparison-action="pro"]')!.click()
    expect(onAction).toHaveBeenCalledWith('pro', expect.objectContaining({ key: 'pro' }))
    root.querySelector<HTMLButtonElement>('[data-comparison-action="enterprise"]')!.click()
    expect(onAction).toHaveBeenCalledTimes(1)

    controller.disconnect()
  })
})
