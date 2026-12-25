import { afterEach, describe, expect, it, vi } from 'vitest'
import type { ComparisonColumn, ComparisonRow, ComparisonTableOptions } from '../src/comparison-table.js'

export interface ComparisonTableTestView {
  container: HTMLElement
  update: (props: Partial<ComparisonTableOptions>) => Promise<void>
  flush: () => Promise<void>
  destroy: () => void | Promise<void>
}

export const comparisonColumnsSample: ComparisonColumn[] = [
  { key: 'starter', label: 'Starter', price: '$0', actionLabel: 'Choose Starter' },
  { key: 'team', label: 'Team', price: '$29', badge: 'Popular', highlighted: true, actionLabel: 'Choose Team' },
]

export const comparisonRowsSample: ComparisonRow[] = [
  { key: 'ssl', label: 'TLS Encryption', group: 'Security', values: { starter: true, team: true } },
  { key: 'sso', label: 'SAML SSO', group: 'Security', values: { starter: false, team: true } },
  { key: 'seats', label: 'Seats', group: 'Usage', values: { starter: '5', team: '50' } },
]

/** Shared contract suite proving identical ComparisonTable behavior across all seven adapters. */
export function comparisonTableContract(adapter: string, mount: (props: ComparisonTableOptions) => Promise<ComparisonTableTestView>) {
  describe(`${adapter} ComparisonTable runtime`, () => {
    let view: ComparisonTableTestView | undefined
    afterEach(async () => {
      await view?.destroy()
      view = undefined
      document.body.replaceChildren()
    })

    const setup = async (props: Partial<ComparisonTableOptions> = {}) => {
      view = await mount({
        columns: comparisonColumnsSample,
        rows: comparisonRowsSample,
        label: 'Plan comparison',
        ...props,
      })
      await view.flush()
    }

    it('renders semantic table headers, highlights chosen column, and shows accessible boolean text', async () => {
      await setup()
      const table = view!.container.querySelector('table')!
      expect(table.getAttribute('aria-label')).toBe('Plan comparison')
      expect(view!.container.querySelector('th[data-column-key="team"]')?.getAttribute('data-highlighted')).toBe('true')
      expect(view!.container.querySelector('tr[data-row-key="sso"]')?.textContent).toContain('Not included')
      expect(view!.container.querySelector('tr[data-row-key="sso"]')?.textContent).toContain('Included')
    })

    it('filters to differences only (uncontrolled and controlled) and fires column actions', async () => {
      const onDifferencesOnlyChange = vi.fn()
      const onColumnAction = vi.fn()
      await setup({ onDifferencesOnlyChange, onColumnAction })

      expect(view!.container.querySelectorAll('tr.comparison-table-row')).toHaveLength(3)
      const toggle = view!.container.querySelector<HTMLButtonElement>('[data-comparison-diff-toggle]')!
      toggle.click()
      await view!.flush()

      expect(onDifferencesOnlyChange).toHaveBeenCalledWith(true)
      expect(view!.container.querySelectorAll('tr.comparison-table-row')).toHaveLength(2)
      expect(view!.container.querySelector('[role="status"]')?.textContent).toContain('Showing differences only')

      // Controlled differencesOnly
      await view!.update({ differencesOnly: false })
      expect(view!.container.querySelectorAll('tr.comparison-table-row')).toHaveLength(3)
      toggle.click()
      await view!.flush()
      expect(onDifferencesOnlyChange).toHaveBeenLastCalledWith(true)
      expect(view!.container.querySelectorAll('tr.comparison-table-row')).toHaveLength(3)

      // Column CTA button
      view!.container.querySelector<HTMLButtonElement>('[data-comparison-action="team"]')!.click()
      await view!.flush()
      expect(onColumnAction).toHaveBeenCalledWith('team', expect.objectContaining({ key: 'team' }))
    })

    it('names headers for every cell, reads out missing values, and says what a symbol means', async () => {
      await setup({ rows: [{ key: 'logs', label: 'Audit log', group: 'Security', values: { team: { status: 'partial', label: '90 days' } } }] })
      const column = view!.container.querySelector<HTMLTableCellElement>('th[data-column-key="team"]')!
      expect([column.scope, column.abbr]).toEqual(['col', 'Team'])
      expect(view!.container.querySelector<HTMLTableCellElement>('tr[data-row-key="logs"] th')?.scope).toBe('row')
      const group = view!.container.querySelector('tr[data-row-key="logs"]')!.closest('tbody')!.querySelector('th')!
      expect([group.scope, group.textContent]).toEqual(['rowgroup', 'Security'])
      const [starter, team] = view!.container.querySelectorAll('tr[data-row-key="logs"] td')
      expect(starter!.querySelector('[aria-hidden="true"]')?.textContent).toBe('—')
      expect(starter!.textContent).toContain('Not specified')
      expect(team!.textContent).toContain('(Partial)')
      expect(view!.container.querySelector('.comparison-table-wrapper')?.getAttribute('tabindex')).toBe('0')
    })

    it('does not call two ways to write the same value a difference', async () => {
      await setup({ differencesOnly: true, rows: [
        { key: 'same', label: 'Same', values: { starter: true, team: { status: 'included' } } },
        { key: 'other', label: 'Other', values: { starter: true, team: { status: 'included', note: 'Up to 5' } } },
      ] })
      expect([...view!.container.querySelectorAll<HTMLElement>('tr.comparison-table-row')].map(row => row.dataset.rowKey)).toEqual(['other'])
    })

    it('keeps the table, its rows, and focus when values change', async () => {
      await setup({ collapsibleGroups: true })
      const toggle = view!.container.querySelector<HTMLElement>('[data-comparison-group="Usage"]')!
      toggle.focus()
      const wrapper = view!.container.querySelector('.comparison-table-wrapper')!
      const table = view!.container.querySelector('table')!
      const seats = view!.container.querySelector('tr[data-row-key="seats"]')!
      await view!.update({ rows: [...comparisonRowsSample.slice(0, 2), { key: 'seats', label: 'Seats', group: 'Usage', values: { starter: '5', team: '80' } }] })
      expect(view!.container.querySelector('.comparison-table-wrapper')).toBe(wrapper)
      expect(view!.container.querySelector('table')).toBe(table)
      expect(view!.container.querySelector('tr[data-row-key="seats"]')).toBe(seats)
      expect(seats.textContent).toContain('80')
      expect(document.activeElement).toBe(toggle)
    })

    it('does not announce a filter that the owner refused', async () => {
      await setup({ differencesOnly: false })
      view!.container.querySelector<HTMLElement>('[data-comparison-diff-toggle]')!.click()
      await view!.flush()
      expect(view!.container.querySelector('[role="status"]')?.textContent).toBe('')
    })
  })
}
