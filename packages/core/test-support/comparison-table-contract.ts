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
  })
}
