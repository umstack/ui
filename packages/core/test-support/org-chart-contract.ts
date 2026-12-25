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

    const person = (value: string) => view!.container.querySelector<HTMLElement>(`[data-org-value="${value}"]`)
    const press = async (key: string, init: KeyboardEventInit = {}) => {
      const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init })
      document.activeElement!.dispatchEvent(event)
      await view!.flush()
      return event
    }

    it('keeps elements, typed text, caret, and focus when the owner renders new data', async () => {
      await setup({ searchable: true })
      const input = view!.container.querySelector<HTMLInputElement>('.org-chart-search-input')!
      input.focus()
      input.value = 'bond'
      input.setSelectionRange(1, 3)
      input.dispatchEvent(new Event('input', { bubbles: true }))
      await view!.flush()
      const [stage, tree, iryna] = [view!.container.querySelector('.org-chart-stage'), view!.container.querySelector('[role="tree"]'), person('fe')]
      expect(iryna).not.toBeNull()

      await view!.update({ items: structuredClone(orgChartSample) })
      expect(view!.container.querySelector('.org-chart-search-input')).toBe(input)
      expect([input.value, input.selectionStart, input.selectionEnd]).toEqual(['bond', 1, 3])
      expect(document.activeElement).toBe(input)
      expect(view!.container.querySelector('.org-chart-stage')).toBe(stage)
      expect(view!.container.querySelector('[role="tree"]')).toBe(tree)
      expect(person('fe')).toBe(iryna)
    })

    it('opens the first level of people who arrive after the first render', async () => {
      await setup({ items: [] })
      await view!.update({ items: orgChartSample })
      expect(person('ceo')?.getAttribute('aria-expanded')).toBe('true')
      expect(person('eng')).not.toBeNull()
    })

    it('closes and opens a branch while a search shows it, and shows the reports of a match', async () => {
      await setup({ searchable: true, defaultExpandedKeys: ['ceo'] })
      const input = view!.container.querySelector<HTMLInputElement>('.org-chart-search-input')!
      input.value = 'head of engineering'
      input.dispatchEvent(new Event('input', { bubbles: true }))
      await view!.flush()
      view!.container.querySelector<HTMLElement>('[data-org-toggle="eng"]')!.click()
      await view!.flush()
      expect(person('eng')?.getAttribute('aria-expanded')).toBe('true')
      expect(person('fe')).not.toBeNull()

      view!.container.querySelector<HTMLElement>('[data-org-toggle="ceo"]')!.click()
      await view!.flush()
      expect(person('ceo')?.getAttribute('aria-expanded')).toBe('false')
      expect(person('eng')).toBeNull()
    })

    it('describes each person, moves by letters, and leaves browser shortcuts alone', async () => {
      await setup()
      expect(person('eng')?.getAttribute('aria-label')).toBe('Taras Melnyk, Head of Engineering')
      expect([person('ops')?.getAttribute('aria-posinset'), person('ops')?.getAttribute('aria-setsize'), person('ops')?.getAttribute('aria-level')]).toEqual(['2', '2', '2'])
      person('ceo')!.focus()
      await press('n')
      expect(document.activeElement).toBe(person('ops'))
      const shortcut = await press('Home', { ctrlKey: true })
      expect(shortcut.defaultPrevented).toBe(false)
      expect(document.activeElement).toBe(person('ops'))
    })

    it('moves focus to the manager when the focused person leaves the chart', async () => {
      await setup({ defaultExpandedKeys: ['ceo', 'eng'] })
      person('fe')!.focus()
      person('fe')!.click()
      await view!.flush()
      const [ceo] = orgChartSample
      const [eng, ops] = ceo!.children!
      await view!.update({ items: [{ ...ceo!, children: [{ ...eng!, children: [eng!.children![1]!] }, ops!] }] })
      expect(document.activeElement).toBe(person('eng'))
      expect(person('eng')?.tabIndex).toBe(0)
    })

    it('says nothing about a change that the owner refused, and nothing changes for the chosen person', async () => {
      const onSelectionChange = vi.fn()
      await setup({ expandedKeys: ['ceo'], selectedKeys: ['ceo'], onSelectionChange })
      view!.container.querySelector<HTMLElement>('[data-org-toggle="eng"]')!.click()
      await view!.flush()
      expect(view!.container.querySelector('[role="status"]')?.textContent).toBe('')
      person('ceo')!.click()
      await view!.flush()
      expect(onSelectionChange).not.toHaveBeenCalled()
    })
  })
}
