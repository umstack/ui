import type { I18nContextValue } from './i18n/context.js'
import { labelTable } from './i18n/labels.js'
import { inlineArrowStep } from './direction.js'
import { view } from './element-view.js'
import type { ViewContent, ViewElement } from './element-view.js'
import { eventElement, isPlainKey, ViewController } from './element-view-controller.js'

export type FlowNodeStatus = 'pending' | 'active' | 'approved' | 'rejected' | 'skipped'
export type FlowNodeKind = 'start' | 'step' | 'decision' | 'parallel' | 'end'
export type FlowDiagramOrientation = 'horizontal' | 'vertical'

export interface FlowNode {
  id: string
  label: string
  kind?: FlowNodeKind
  status?: FlowNodeStatus
  assignee?: string
  role?: string
  timestamp?: string
  description?: string
  disabled?: boolean
}

export interface FlowEdge {
  id?: string
  from: string
  to: string
  label?: string
  condition?: string
  status?: 'default' | 'active' | 'approved' | 'rejected' | 'skipped'
}

export interface FlowDiagramLabels {
  diagram: string
  empty: string
  stage: (index: number) => string
  statuses: Record<FlowNodeStatus, string>
  /** Before the steps that lead to the selected one. */
  incoming: string
  /** Before the steps that follow. */
  outgoing: string
  /** Before a step that the route goes back to. */
  returnsTo: string
  details: string
  cycleWarning: string
  summary: (counts: FlowStatusCounts) => string
  selected: (label: string, status: string) => string
}

export interface FlowStatusCounts {
  total: number
  approved: number
  active: number
  rejected: number
  pending: number
  skipped: number
}

export interface FlowDiagramOptions {
  nodes: readonly FlowNode[]
  edges?: readonly FlowEdge[]
  label?: string
  orientation?: FlowDiagramOrientation
  selectedNodeId?: string | null
  defaultSelectedNodeId?: string | null
  showSummary?: boolean
  showDetails?: boolean
  disabled?: boolean
  labels?: Partial<FlowDiagramLabels>
  /** Language of the texts. Adapters pass the one from the nearest provider. */
  i18n?: I18nContextValue
  /** Called with `null` when the selected step is pressed again. */
  onSelect?: (nodeId: string | null, node: FlowNode | null) => void
  onNodeAction?: (node: FlowNode) => void
}

export interface FlowEdgeView {
  id: string
  from: string
  to: string
  label?: string
  condition?: string
  status: 'default' | 'active' | 'approved' | 'rejected' | 'skipped'
  /** The route returns to an earlier step, for example for rework. */
  isBackEdge: boolean
}

export interface FlowLayout {
  nodes: Map<string, FlowNode>
  order: string[]
  stages: string[][]
  stageOf: Map<string, number>
  incoming: Map<string, FlowEdgeView[]>
  outgoing: Map<string, FlowEdgeView[]>
  edges: FlowEdgeView[]
  counts: FlowStatusCounts
  hasCycle: boolean
}

const flowDiagramLabels = /* @__PURE__ */ labelTable<FlowDiagramLabels>(({ t }) => ({
  diagram: t('flowDiagram.diagram', 'Approval flow diagram'),
  empty: t('flowDiagram.empty', 'No workflow steps'),
  stage: index => t('flowDiagram.stage', 'Stage {index}', { index }),
  statuses: {
    pending: t('flowDiagram.statusPending', 'Pending'),
    active: t('flowDiagram.statusActive', 'In progress'),
    approved: t('flowDiagram.statusApproved', 'Approved'),
    rejected: t('flowDiagram.statusRejected', 'Rejected'),
    skipped: t('flowDiagram.statusSkipped', 'Skipped'),
  },
  incoming: t('flowDiagram.incoming', 'From'),
  outgoing: t('flowDiagram.outgoing', 'Next'),
  returnsTo: t('flowDiagram.returnsTo', 'Returns to'),
  details: t('flowDiagram.details', 'Step details'),
  cycleWarning: t('flowDiagram.cycleWarning', 'This route can return to an earlier step.'),
  summary: ({ approved, total, active }) => t('flowDiagram.summary', '{approved} of {total} approved, {active} in progress', { approved, total, active }),
  selected: (label, status) => t('flowDiagram.selected', '{label}, {status}', { label, status }),
}))

const STATUS_SYMBOL: Record<FlowNodeStatus, string> = {
  approved: '✓',
  active: '●',
  rejected: '✕',
  skipped: '↷',
  pending: '○',
}

const statusOf = ({ status }: FlowNode): FlowNodeStatus => status && Object.hasOwn(STATUS_SYMBOL, status) ? status : 'pending'

/** Marks the edges that close a loop, starting from the steps that nothing leads to. */
function markBackEdges(order: readonly string[], incoming: FlowLayout['incoming'], outgoing: FlowLayout['outgoing']): void {
  const state = new Map<string, 'open' | 'done'>()
  const starts = [...order.filter(id => !incoming.get(id)!.length), ...order]
  for (const start of starts) {
    if (state.has(start)) continue
    state.set(start, 'open')
    // An own stack, because a long route would overflow the call stack.
    const stack = [{ id: start, next: 0 }]
    while (stack.length) {
      const step = stack.at(-1)!
      const edge = outgoing.get(step.id)![step.next++]
      if (!edge) {
        state.set(step.id, 'done')
        stack.pop()
      } else if (state.get(edge.to) === 'open') edge.isBackEdge = true
      else if (!state.has(edge.to)) {
        state.set(edge.to, 'open')
        stack.push({ id: edge.to, next: 0 })
      }
    }
  }
}

/**
 * Puts every step into a stage after all the steps that lead to it, in O(V + E). Steps that can run at the same time
 * share a stage. Edges that close a loop do not move steps. Repeated ids and edges to unknown steps are left out.
 */
export function layoutFlowDiagram(
  rawNodes: readonly FlowNode[],
  rawEdges: readonly FlowEdge[] = [],
): FlowLayout {
  const nodes = new Map<string, FlowNode>()
  const incoming = new Map<string, FlowEdgeView[]>()
  const outgoing = new Map<string, FlowEdgeView[]>()
  const counts: FlowStatusCounts = { total: 0, approved: 0, active: 0, rejected: 0, pending: 0, skipped: 0 }
  for (const node of rawNodes) {
    if (!node?.id || nodes.has(node.id)) continue
    nodes.set(node.id, node)
    incoming.set(node.id, [])
    outgoing.set(node.id, [])
    counts.total++
    counts[statusOf(node)]++
  }
  const order = [...nodes.keys()]

  const edges: FlowEdgeView[] = []
  for (const edge of rawEdges) {
    if (!edge || !nodes.has(edge.from) || !nodes.has(edge.to)) continue
    const edgeView: FlowEdgeView = {
      id: edge.id ?? `edge-${edges.length + 1}`,
      from: edge.from,
      to: edge.to,
      label: edge.label,
      condition: edge.condition,
      status: edge.status ?? 'default',
      isBackEdge: false,
    }
    edges.push(edgeView)
    outgoing.get(edge.from)!.push(edgeView)
    incoming.get(edge.to)!.push(edgeView)
  }
  markBackEdges(order, incoming, outgoing)

  const stageOf = new Map(order.map(id => [id, 0]))
  const waiting = new Map(order.map(id => [id, incoming.get(id)!.filter(edge => !edge.isBackEdge).length]))
  const ready = order.filter(id => !waiting.get(id))
  // `ready` grows while the loop runs.
  for (const id of ready) {
    for (const { to, isBackEdge } of outgoing.get(id)!) {
      if (isBackEdge) continue
      stageOf.set(to, Math.max(stageOf.get(to)!, stageOf.get(id)! + 1))
      waiting.set(to, waiting.get(to)! - 1)
      if (!waiting.get(to)) ready.push(to)
    }
  }

  const stages: string[][] = []
  for (const id of order) (stages[stageOf.get(id)!] ??= []).push(id)
  return { nodes, order, stages, stageOf, incoming, outgoing, edges, counts, hasCycle: edges.some(edge => edge.isBackEdge) }
}

/** Renders and manages an approval route inside the element of an adapter. */
export class FlowDiagramController extends ViewController<FlowDiagramOptions> {
  private layout: FlowLayout = layoutFlowDiagram([])
  private nodes: readonly FlowNode[] | undefined
  private edges: readonly FlowEdge[] | undefined
  private ownSelected: string | null | undefined
  private active: string | undefined

  private get labels(): FlowDiagramLabels {
    const { labels, i18n } = this.options
    const base = flowDiagramLabels(undefined, i18n)
    return { ...base, ...labels, statuses: { ...base.statuses, ...labels?.statuses } }
  }
  private get selected(): string | null {
    const { selectedNodeId } = this.options
    return (selectedNodeId === undefined ? this.ownSelected : selectedNodeId) ?? null
  }

  protected listen(root: HTMLElement, signal: AbortSignal) {
    root.addEventListener('click', event => this.click(event), { signal })
    root.addEventListener('keydown', event => this.keydown(event), { signal })
  }

  /** The owner may have changed the route in place. */
  override sync(): void {
    this.nodes = undefined
    super.sync()
  }

  protected override prepare() {
    const { nodes, edges, defaultSelectedNodeId } = this.options
    if (nodes !== this.nodes || edges !== this.edges) {
      this.nodes = nodes
      this.edges = edges
      this.layout = layoutFlowDiagram(nodes ?? [], edges ?? [])
    }
    if (this.ownSelected === undefined) this.ownSelected = defaultSelectedNodeId ?? null
    if (this.active === undefined || !this.layout.nodes.has(this.active)) {
      const { selected } = this
      this.active = selected !== null && this.layout.nodes.has(selected) ? selected : this.layout.stages[0]?.[0]
    }
  }

  protected override fallbackFocus(): HTMLElement | null {
    return this.active === undefined ? null : this.find('data-flow-node', this.active)
  }

  private focus(id: string | undefined) {
    if (id === undefined) return
    this.active = id
    this.render()
    this.find('data-flow-node', id)?.focus()
  }

  private press(id: string) {
    const { options, labels } = this
    const node = this.layout.nodes.get(id)
    if (!node || options.disabled || node.disabled) return
    const next = this.selected === id ? null : id
    if (options.selectedNodeId === undefined) this.ownSelected = next
    this.announceOnce(() => this.selected === next, next === null ? '' : labels.selected(node.label, labels.statuses[statusOf(node)]))
    options.onSelect?.(next, next === null ? null : node)
    options.onNodeAction?.(node)
    this.render()
  }

  private click(event: MouseEvent) {
    const jump = eventElement(event, 'data-flow-jump')?.dataset.flowJump
    const id = jump ?? eventElement(event, 'data-flow-node')?.dataset.flowNode
    if (id === undefined) return
    this.focus(id)
    if (jump === undefined || this.selected !== id) this.press(id)
  }

  private keydown(event: KeyboardEvent) {
    const id = eventElement(event, 'data-flow-node')?.dataset.flowNode
    const stage = id === undefined ? undefined : this.layout.stageOf.get(id)
    if (id === undefined || stage === undefined || !isPlainKey(event)) return
    const { stages, incoming, outgoing } = this.layout
    const inline = inlineArrowStep(event.key, this.root!)
    const block = event.key === 'ArrowDown' ? 1 : event.key === 'ArrowUp' ? -1 : 0
    const horizontal = (this.options.orientation ?? 'horizontal') === 'horizontal'
    const along = horizontal ? inline : block
    const across = horizontal ? block : inline
    const position = stages[stage]!.indexOf(id)
    const beside = (other: readonly string[] | undefined) => other?.[Math.min(position, other.length - 1)]

    if (along === 1) this.focus(outgoing.get(id)!.find(edge => !edge.isBackEdge)?.to ?? beside(stages[stage + 1]))
    else if (along === -1) this.focus(incoming.get(id)!.find(edge => !edge.isBackEdge)?.from ?? beside(stages[stage - 1]))
    else if (across) this.focus(stages[stage]![position + across])
    else if (event.key === 'Home') this.focus(stages[0]?.[0])
    else if (event.key === 'End') this.focus(stages.at(-1)?.at(-1))
    else return
    event.preventDefault()
  }

  protected override rootAttributes() {
    const { options } = this
    return {
      ...this.rootName(options.label, this.labels.diagram),
      'data-orientation': options.orientation ?? 'horizontal',
      'data-disabled': options.disabled ? 'true' : undefined,
    }
  }

  protected content(): ViewContent {
    const { options, labels, layout, selected } = this
    const { showSummary = true, showDetails = true, orientation = 'horizontal' } = options
    const selectedNode = selected === null ? undefined : layout.nodes.get(selected)
    return [
      showSummary && layout.order.length > 0 && view('div', { class: 'flow-diagram-summary' },
        view('span', { class: 'flow-diagram-summary-text' }, labels.summary(layout.counts)),
        layout.hasCycle && view('span', { class: 'flow-diagram-cycle-warning' }, labels.cycleWarning)),
      view('div', { class: 'flow-diagram-stage', 'data-orientation': orientation },
        layout.order.length
          ? view('ol', { class: 'flow-diagram-stages', role: 'list' }, layout.stages.map((ids, index) =>
            view('li', { key: String(index), class: 'flow-diagram-stage-col', 'data-stage': index + 1 },
              view('span', { class: 'flow-diagram-stage-label' }, labels.stage(index + 1)),
              view('div', { class: 'flow-diagram-lane' }, ids.map(id => this.step(layout.nodes.get(id)!, labels))))))
          : view('p', { class: 'flow-diagram-empty' }, labels.empty)),
      showDetails && selectedNode && this.details(selectedNode, labels),
      view('p', { class: 'flow-diagram-status', role: 'status', 'aria-live': 'polite' }, this.status),
    ]
  }

  private badge(node: FlowNode, labels: FlowDiagramLabels): ViewElement {
    const status = statusOf(node)
    return view('span', { class: 'flow-diagram-badge', 'data-status': status },
      view('span', { 'aria-hidden': 'true' }, STATUS_SYMBOL[status]), ` ${labels.statuses[status]}`)
  }

  private step(node: FlowNode, labels: FlowDiagramLabels): ViewElement {
    const status = statusOf(node)
    const outgoing = this.layout.outgoing.get(node.id)!
    const meta = [node.assignee, node.role].filter(Boolean).join(' · ')
    return view('button', {
      key: node.id,
      type: 'button',
      class: 'flow-diagram-node',
      tabindex: node.id === this.active ? 0 : -1,
      'aria-pressed': this.selected === node.id,
      // Stays focusable, so its text is not lost for keyboard and screen reader users.
      'aria-disabled': this.options.disabled || node.disabled ? 'true' : undefined,
      'aria-current': status === 'active' ? 'step' : undefined,
      'data-flow-node': node.id,
      'data-kind': node.kind ?? 'step',
      'data-status': status,
      'data-selected': this.selected === node.id,
    },
    view('span', { class: 'flow-diagram-node-top' },
      this.badge(node, labels),
      node.timestamp && view('span', { class: 'flow-diagram-time' }, node.timestamp)),
    view('span', { class: 'flow-diagram-node-label' }, node.label),
    meta && view('span', { class: 'flow-diagram-node-meta' }, meta),
    outgoing.length > 0 && view('span', { class: 'flow-diagram-edges' }, outgoing.map(edge => {
      const reason = [edge.label, edge.condition].filter(Boolean).join(' · ')
      return view('span', { class: 'flow-diagram-edge-pill', 'data-status': edge.status, 'data-back-edge': edge.isBackEdge },
        reason && `${reason} `,
        view('span', { 'aria-hidden': 'true' }, edge.isBackEdge ? '↩ ' : '→ '),
        view('span', { class: 'flow-diagram-sr' }, `${edge.isBackEdge ? labels.returnsTo : labels.outgoing}: `),
        this.layout.nodes.get(edge.to)!.label)
    })))
  }

  private details(node: FlowNode, labels: FlowDiagramLabels): ViewElement {
    const links = (key: string, title: string, edges: readonly FlowEdgeView[], end: 'from' | 'to') =>
      edges.length > 0 && view('div', { key, class: 'flow-diagram-details-links' },
        view('span', { class: 'flow-diagram-details-label' }, `${title}:`),
        edges.map(edge => {
          const reason = [edge.label, edge.condition].filter(Boolean).join(' · ')
          const { label } = this.layout.nodes.get(edge[end])!
          return view('button', { key: edge.id, type: 'button', class: 'flow-diagram-jump', 'data-flow-jump': edge[end] }, reason ? `${reason}: ${label}` : label)
        }))
    const outgoing = this.layout.outgoing.get(node.id)!
    return view('div', { class: 'flow-diagram-details', role: 'group', 'aria-label': `${labels.details}: ${node.label}` },
      view('div', { class: 'flow-diagram-details-header' }, view('strong', {}, node.label), this.badge(node, labels)),
      node.description && view('p', { class: 'flow-diagram-details-desc' }, node.description),
      links('from', labels.incoming, this.layout.incoming.get(node.id)!, 'from'),
      links('next', labels.outgoing, outgoing.filter(edge => !edge.isBackEdge), 'to'),
      links('back', labels.returnsTo, outgoing.filter(edge => edge.isBackEdge), 'to'))
  }
}
