import { afterEach, describe, expect, it, vi } from 'vitest'
import { FlowDiagramController, layoutFlowDiagram } from '../flow-diagram.js'
import type { FlowDiagramOptions, FlowEdge, FlowNode } from '../flow-diagram.js'

const approvalNodes: FlowNode[] = [
  { id: 'draft', label: 'Заявка створена', kind: 'start', status: 'approved', assignee: 'Олена Коваленко', timestamp: '10:00' },
  { id: 'dept', label: 'Керівник відділу', kind: 'step', status: 'approved', assignee: 'Тарас Мельник', timestamp: '10:25' },
  { id: 'legal', label: 'Юридичний відділ', kind: 'parallel', status: 'active', assignee: 'Ірина Бондар', description: 'Перевірка умов договору' },
  { id: 'finance', label: 'Фінансовий контроль', kind: 'parallel', status: 'approved', assignee: 'Максим Савченко', timestamp: '11:05' },
  { id: 'cfo', label: 'Підпис CFO', kind: 'end', status: 'pending', assignee: 'Наталія Ткаченко' },
]

const approvalEdges: FlowEdge[] = [
  { from: 'draft', to: 'dept', label: 'Надіслано' },
  { from: 'dept', to: 'legal', condition: 'Договір > 50 000 ₴' },
  { from: 'dept', to: 'finance' },
  { from: 'legal', to: 'cfo', label: 'Погоджено' },
  { from: 'finance', to: 'cfo', label: 'Бюджет підтверджено' },
]

afterEach(() => {
  document.body.replaceChildren()
})

describe('FlowDiagram layout', () => {
  it('layers parallel approval branches into the same stage', () => {
    const layout = layoutFlowDiagram(approvalNodes, approvalEdges)
    expect(layout.hasCycle).toBe(false)
    expect(layout.stages).toEqual([
      ['draft'],
      ['dept'],
      ['legal', 'finance'],
      ['cfo'],
    ])
    expect(layout.counts).toEqual({ total: 5, approved: 3, active: 1, rejected: 0, pending: 1, skipped: 0 })
  })

  it('handles empty graphs, dangling edges, duplicate ids, and cycles safely', () => {
    expect(layoutFlowDiagram([], []).stages).toEqual([])

    const cyclic = layoutFlowDiagram(
      [
        { id: 'a', label: 'Draft' },
        { id: 'b', label: 'Review' },
        { id: 'b', label: 'Duplicate ignored' },
        { id: '', label: 'Empty ignored' },
      ],
      [
        { from: 'a', to: 'b' },
        { from: 'b', to: 'a', label: 'Rework' },
        { from: 'a', to: 'missing' },
      ],
    )
    expect(cyclic.order).toEqual(['a', 'b'])
    expect(cyclic.hasCycle).toBe(true)
    expect(cyclic.edges.some(edge => edge.isBackEdge)).toBe(true)
  })

  it('lays out 1,000+ workflow nodes cleanly in O(V+E)', () => {
    const nodes: FlowNode[] = Array.from({ length: 1000 }, (_, i) => ({
      id: `step-${i}`,
      label: `Step ${i + 1}`,
      status: i < 500 ? 'approved' : i === 500 ? 'active' : 'pending',
    }))
    const edges: FlowEdge[] = []
    for (let i = 0; i < 999; i++) {
      edges.push({ from: `step-${i}`, to: `step-${i + 1}` })
    }
    const layout = layoutFlowDiagram(nodes, edges)
    expect(layout.stages).toHaveLength(1000)
    expect(layout.counts.approved).toBe(500)
    expect(layout.counts.active).toBe(1)
    expect(layout.counts.pending).toBe(499)
  })
})

describe('FlowDiagramController', () => {
  it('supports RTL arrow navigation across stages and parallel branches', () => {
    const root = document.createElement('section')
    root.className = 'flow-diagram'
    root.dir = 'rtl'
    root.style.direction = 'rtl'
    document.body.append(root)

    const onSelect = vi.fn()
    const opts: FlowDiagramOptions = { nodes: approvalNodes, edges: approvalEdges, onSelect }
    const controller = new FlowDiagramController(root, () => opts)
    controller.connect()

    const draft = root.querySelector<HTMLButtonElement>('[data-flow-node="draft"]')!
    draft.focus()
    // RTL forward is ArrowLeft -> moves to 'dept'
    draft.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }))
    expect(document.activeElement?.getAttribute('data-flow-node')).toBe('dept')

    // Next forward -> 'legal' (first parallel branch)
    document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }))
    expect(document.activeElement?.getAttribute('data-flow-node')).toBe('legal')

    // ArrowDown moves to parallel sibling 'finance'
    document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }))
    expect(document.activeElement?.getAttribute('data-flow-node')).toBe('finance')

    // Clicking selects and opens details panel with clickable jump links
    ;(document.activeElement as HTMLButtonElement).click()
    expect(onSelect).toHaveBeenCalledWith('finance', expect.objectContaining({ id: 'finance' }))
    const jump = root.querySelector<HTMLButtonElement>('[data-flow-jump="cfo"]')!
    expect(jump).not.toBeNull()
    jump.click()
    expect(onSelect).toHaveBeenLastCalledWith('cfo', expect.objectContaining({ id: 'cfo' }))

    controller.disconnect()
  })
})
