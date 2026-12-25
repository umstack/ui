import { afterEach, describe, expect, it, vi } from 'vitest'
import type { OrgChartNode, OrgChartOptions } from '../src/org-chart.js'

export interface OrgChartTestView {
  container: HTMLElement
  update: (props: Partial<OrgChartOptions>) => Promise<void>
  flush: () => Promise<void>
  destroy: () => void | Promise<void>
}

export const orgChartSample: OrgChartNode[] = [
  {
    value: 'ceo',
    label: 'Olena Kovalenko',
    title: 'Director',
    department: 'Leadership',
    children: [
      {
        value: 'eng',
        label: 'Taras Melnyk',
        title: 'Head of Engineering',
        children: [
          { value: 'fe', label: 'Iryna Bondar', title: 'Frontend Lead' },
          { value: 'be', label: 'Maksym Savchenko', title: 'Backend Lead', disabled: true },
        ],
      },
      { value: 'ops', label: 'Nataliia Tkachenko', title: 'Operations Lead' },
    ],
  },
]

/** Shared contract suite proving identical OrgChart behavior across all seven adapters. */
export function orgChartContract(adapter: string, mount: (props: OrgChartOptions) => Promise<OrgChartTestView>) {
  describe(`${adapter} OrgChart runtime`, () => {
    let view: OrgChartTestView | undefined
    afterEach(async () => {
      await view?.destroy()
      view = undefined
      document.body.replaceChildren()
    })

    const setup = async (props: Partial<OrgChartOptions> = {}) => {
      view = await mount({ items: orgChartSample, label: 'University team', ...props })
      await view.flush()
    }

    it('renders semantic tree roles, expands/collapses branches, and announces state', async () => {
      const onExpandedChange = vi.fn()
      await setup({ defaultExpandedKeys: ['ceo'], onExpandedChange })

      const tree = view!.container.querySelector('[role="tree"]')!
      expect(tree.getAttribute('aria-label')).toBe('University team')
      expect(view!.container.querySelector('[data-org-value="fe"]')).toBeNull()

      const toggle = view!.container.querySelector<HTMLButtonElement>('[data-org-toggle="eng"]')!
      toggle.click()
      await view!.flush()

      expect(onExpandedChange).toHaveBeenCalledWith(['ceo', 'eng'])
      expect(view!.container.querySelector('[data-org-value="fe"]')).not.toBeNull()
      expect(view!.container.querySelector('[role="status"]')?.textContent).toContain('Taras Melnyk expanded')
    })

    it('supports keyboard navigation, selection, and disabled guards', async () => {
      const onSelectionChange = vi.fn()
      const onAction = vi.fn()
      await setup({ defaultExpandedKeys: ['ceo', 'eng'], onSelectionChange, onAction })

      const ceo = view!.container.querySelector<HTMLElement>('[data-org-value="ceo"]')!
      ceo.focus()
      ceo.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }))
      await view!.flush()
      expect(document.activeElement?.getAttribute('data-org-value')).toBe('eng')

      document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))
      await view!.flush()
      expect(onSelectionChange).toHaveBeenCalledWith(['eng'])
      expect(onAction).toHaveBeenCalledWith(expect.objectContaining({ value: 'eng' }))

      // Disabled node cannot be selected
      const disabled = view!.container.querySelector<HTMLElement>('[data-org-value="be"]')!
      disabled.click()
      await view!.flush()
      expect(onSelectionChange).toHaveBeenCalledTimes(1)
    })

    it('supports controlled selection and search filtering', async () => {
      const onSelectionChange = vi.fn()
      await setup({ searchable: true, selectedKeys: ['ceo'], defaultExpandedKeys: ['ceo'], onSelectionChange })

      const input = view!.container.querySelector<HTMLInputElement>('.org-chart-search-input')!
      input.value = 'Frontend'
      input.dispatchEvent(new Event('input', { bubbles: true }))
      await view!.flush()
      expect(view!.container.querySelector('[data-org-value="fe"]')?.getAttribute('data-matched')).toBe('true')
      expect(view!.container.querySelector('[data-org-value="ops"]')).toBeNull()

      view!.container.querySelector<HTMLElement>('[data-org-value="fe"]')!.click()
      await view!.flush()
      expect(onSelectionChange).toHaveBeenCalledWith(['fe'])
      // Still controlled by owner
      expect(view!.container.querySelector('[data-org-value="ceo"]')?.getAttribute('aria-selected')).toBe('true')
      await view!.update({ selectedKeys: ['fe'] })
      expect(view!.container.querySelector('[data-org-value="fe"]')?.getAttribute('aria-selected')).toBe('true')
    })
  })
}
