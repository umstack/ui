import { afterEach, describe, expect, it, vi } from 'vitest'
import type { FlowDiagramOptions, FlowEdge, FlowNode } from '../src/flow-diagram.js'

export interface FlowDiagramTestView {
  container: HTMLElement
  update: (props: Partial<FlowDiagramOptions>) => Promise<void>
  flush: () => Promise<void>
  destroy: () => void | Promise<void>
}

export const flowDiagramSampleNodes: FlowNode[] = [
  { id: 'submit', label: 'Request submitted', kind: 'start', status: 'approved', assignee: 'Olena Kovalenko' },
  { id: 'manager', label: 'Manager review', kind: 'step', status: 'approved', assignee: 'Taras Melnyk' },
  { id: 'legal', label: 'Legal check', kind: 'parallel', status: 'active', assignee: 'Iryna Bondar', description: 'Verify contract clauses' },
  { id: 'finance', label: 'Finance check', kind: 'parallel', status: 'pending', assignee: 'Maksym Savchenko' },
  { id: 'final', label: 'Final sign-off', kind: 'end', status: 'pending', disabled: true },
]

export const flowDiagramSampleEdges: FlowEdge[] = [
  { from: 'submit', to: 'manager' },
  { from: 'manager', to: 'legal', label: 'Contract' },
  { from: 'manager', to: 'finance', label: 'Budget' },
  { from: 'legal', to: 'final' },
  { from: 'finance', to: 'final' },
]

/** Shared contract suite proving identical FlowDiagram behavior across all seven adapters. */
export function flowDiagramContract(adapter: string, mount: (props: FlowDiagramOptions) => Promise<FlowDiagramTestView>) {
  describe(`${adapter} FlowDiagram runtime`, () => {
    let view: FlowDiagramTestView | undefined
    afterEach(async () => {
      await view?.destroy()
      view = undefined
      document.body.replaceChildren()
    })

    const setup = async (props: Partial<FlowDiagramOptions> = {}) => {
      view = await mount({
        nodes: flowDiagramSampleNodes,
        edges: flowDiagramSampleEdges,
        label: 'Purchase approval',
        ...props,
      })
      await view.flush()
    }

    it('renders named stages, status text without color-only cues, and active step', async () => {
      await setup()
      const section = view!.container.querySelector('section.flow-diagram')!
      expect(section.getAttribute('aria-label')).toBe('Purchase approval')
      expect(view!.container.querySelectorAll('.flow-diagram-stage-col')).toHaveLength(4)
      const legal = view!.container.querySelector<HTMLButtonElement>('[data-flow-node="legal"]')!
      expect(legal.getAttribute('aria-current')).toBe('step')
      expect(legal.textContent).toContain('In progress')
      expect(view!.container.querySelector('.flow-diagram-summary-text')?.textContent).toContain('2 of 5 approved')
    })

    it('navigates stages and parallel branches by keyboard and selects nodes', async () => {
      const onSelect = vi.fn()
      await setup({ onSelect })

      const submit = view!.container.querySelector<HTMLButtonElement>('[data-flow-node="submit"]')!
      submit.focus()
      submit.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }))
      await view!.flush()
      expect(document.activeElement?.getAttribute('data-flow-node')).toBe('manager')

      document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }))
      await view!.flush()
      expect(document.activeElement?.getAttribute('data-flow-node')).toBe('legal')

      document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }))
      await view!.flush()
      expect(document.activeElement?.getAttribute('data-flow-node')).toBe('finance')

      ;(document.activeElement as HTMLButtonElement).click()
      await view!.flush()
      expect(onSelect).toHaveBeenCalledWith('finance', expect.objectContaining({ id: 'finance' }))
      expect(view!.container.querySelector('[role="status"]')?.textContent).toContain('Finance check')
    })

    it('respects controlled selectedNodeId and disabled nodes', async () => {
      const onSelect = vi.fn()
      await setup({ selectedNodeId: 'legal', onSelect })
      expect(view!.container.querySelector('.flow-diagram-details')?.textContent).toContain('Verify contract clauses')

      // Disabled node ignores click
      view!.container.querySelector<HTMLButtonElement>('[data-flow-node="final"]')!.click()
      await view!.flush()
      expect(onSelect).not.toHaveBeenCalled()

      // Controlled selection emits request without mutating until owner updates
      view!.container.querySelector<HTMLButtonElement>('[data-flow-node="manager"]')!.click()
      await view!.flush()
      expect(onSelect).toHaveBeenCalledWith('manager', expect.objectContaining({ id: 'manager' }))
      expect(view!.container.querySelector('[data-flow-node="legal"]')?.getAttribute('aria-pressed')).toBe('true')

      await view!.update({ selectedNodeId: 'manager' })
      expect(view!.container.querySelector('[data-flow-node="manager"]')?.getAttribute('aria-pressed')).toBe('true')
    })
  })
}
