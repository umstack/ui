import { inlineArrowStep } from './direction.js'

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
  incoming: string
  outgoing: string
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

const defaultLabels: FlowDiagramLabels = {
  diagram: 'Approval flow diagram',
  empty: 'No workflow steps',
  stage: index => `Stage ${index}`,
  statuses: {
    pending: 'Pending',
    active: 'In progress',
    approved: 'Approved',
    rejected: 'Rejected',
    skipped: 'Skipped',
  },
  incoming: 'From',
  outgoing: 'Next',
  details: 'Step details',
  cycleWarning: 'Route contains a loop; shown in stage order.',
  summary: counts => `${counts.approved} of ${counts.total} approved, ${counts.active} in progress`,
  selected: (label, status) => `${label}, ${status}`,
}

const STATUS_SYMBOL: Record<FlowNodeStatus, string> = {
  approved: '✓',
  active: '●',
  rejected: '✕',
  skipped: '↷',
  pending: '○',
}

/**
 * Compute topological stages for an approval DAG in O(V + E).
 * Handles empty graphs, disconnected components, duplicate IDs, dangling edges, and cycles safely.
 */
export function layoutFlowDiagram(
  rawNodes: readonly FlowNode[],
  rawEdges: readonly FlowEdge[] = [],
): FlowLayout {
  const nodes = new Map<string, FlowNode>()
  const order: string[] = []
  const counts: FlowStatusCounts = { total: 0, approved: 0, active: 0, rejected: 0, pending: 0, skipped: 0 }

  for (const node of rawNodes) {
    if (!node || typeof node.id !== 'string' || node.id.length === 0) continue
    if (nodes.has(node.id)) continue
    nodes.set(node.id, node)
    order.push(node.id)
    counts.total++
    const status: FlowNodeStatus = node.status ?? 'pending'
    counts[status]++
  }

  const incoming = new Map<string, FlowEdgeView[]>()
  const outgoing = new Map<string, FlowEdgeView[]>()
  const inDegree = new Map<string, number>()
  for (const id of order) {
    incoming.set(id, [])
    outgoing.set(id, [])
    inDegree.set(id, 0)
  }

  const edges: FlowEdgeView[] = []
  let edgeIndex = 0
  for (const edge of rawEdges) {
    if (!edge || !nodes.has(edge.from) || !nodes.has(edge.to)) continue
    const view: FlowEdgeView = {
      id: edge.id ?? `edge-${++edgeIndex}`,
      from: edge.from,
      to: edge.to,
      label: edge.label,
      condition: edge.condition,
      status: edge.status ?? 'default',
      isBackEdge: false,
    }
    edges.push(view)
    outgoing.get(edge.from)!.push(view)
    incoming.get(edge.to)!.push(view)
    inDegree.set(edge.to, (inDegree.get(edge.to) ?? 0) + 1)
  }

  // Kahn's topological layering
  const stageOf = new Map<string, number>()
  const queue: string[] = []
  let head = 0
  for (const id of order) {
    if ((inDegree.get(id) ?? 0) === 0) {
      stageOf.set(id, 0)
      queue.push(id)
    }
  }

  let processed = 0
  while (head < queue.length) {
    const id = queue[head++]!
    processed++
    const layer = stageOf.get(id) ?? 0
    for (const edge of outgoing.get(id)!) {
      const nextLayer = Math.max(stageOf.get(edge.to) ?? 0, layer + 1)
      stageOf.set(edge.to, nextLayer)
      const remaining = (inDegree.get(edge.to) ?? 1) - 1
      inDegree.set(edge.to, remaining)
      if (remaining === 0) queue.push(edge.to)
    }
  }

  const hasCycle = processed < order.length
  if (hasCycle) {
    let maxStage = -1
    for (const stage of stageOf.values()) {
      if (stage > maxStage) maxStage = stage
    }
    // Place remaining cyclic nodes deterministically in input order.
    let nextStage = maxStage + 1
    for (const id of order) {
      if (!stageOf.has(id)) {
        stageOf.set(id, nextStage)
        nextStage++
      }
    }
  }

  // Mark back-edges where target stage <= source stage
  for (const edge of edges) {
    const fromStage = stageOf.get(edge.from) ?? 0
    const toStage = stageOf.get(edge.to) ?? 0
    if (toStage <= fromStage) edge.isBackEdge = true
  }

  const stages: string[][] = []
  for (const id of order) {
    const index = stageOf.get(id) ?? 0
    while (stages.length <= index) stages.push([])
    stages[index]!.push(id)
  }

  return { nodes, order, stages, stageOf, incoming, outgoing, edges, counts, hasCycle }
}

/** Framework-independent controller rendering an accessible approval route flow diagram. */
export class FlowDiagramController {
  private readonly root: HTMLElement
  private readonly readOptions: () => FlowDiagramOptions
  private connected = false
  private abort: AbortController | undefined
  private layout: FlowLayout = layoutFlowDiagram([], [])
  private lastNodes: readonly FlowNode[] | undefined
  private lastEdges: readonly FlowEdge[] | undefined
  private internalSelected: string | null | undefined
  private activeId: string | undefined
  private announcement = ''

  private summaryEl: HTMLDivElement | undefined
  private stageEl: HTMLDivElement | undefined
  private detailsEl: HTMLDivElement | undefined
  private statusEl: HTMLParagraphElement | undefined
  private nodeButtons = new Map<string, HTMLButtonElement>()

  constructor(root: HTMLElement, readOptions: () => FlowDiagramOptions) {
    this.root = root
    this.readOptions = readOptions
  }

  connect() {
    if (this.connected) return
    this.connected = true
    this.abort = new AbortController()
    this.buildShell()
    this.sync()
  }

  disconnect() {
    if (!this.connected) return
    this.connected = false
    this.abort?.abort()
    this.abort = undefined
    this.nodeButtons.clear()
  }

  sync() {
    if (!this.connected) return
    const options = this.readOptions()
    if (options.nodes !== this.lastNodes || options.edges !== this.lastEdges) {
      this.lastNodes = options.nodes
      this.lastEdges = options.edges
      this.layout = layoutFlowDiagram(options.nodes ?? [], options.edges ?? [])
      if (this.internalSelected === undefined) {
        this.internalSelected = options.defaultSelectedNodeId ?? null
      }
    }
    this.render(options)
  }

  private labels(options: FlowDiagramOptions): FlowDiagramLabels {
    const partial = options.labels
    return {
      ...defaultLabels,
      ...partial,
      statuses: { ...defaultLabels.statuses, ...partial?.statuses },
    }
  }

  private currentSelected(options: FlowDiagramOptions): string | null {
    if (options.selectedNodeId !== undefined) return options.selectedNodeId
    return this.internalSelected ?? null
  }

  private buildShell() {
    const signal = this.abort!.signal
    this.root.replaceChildren()

    const summary = document.createElement('div')
    summary.className = 'flow-diagram-summary'

    const stage = document.createElement('div')
    stage.className = 'flow-diagram-stage'
    stage.addEventListener('click', event => this.onClick(event), { signal })
    stage.addEventListener('keydown', event => this.onKeyDown(event), { signal })

    const details = document.createElement('div')
    details.className = 'flow-diagram-details'
    details.addEventListener('click', event => this.onDetailsClick(event), { signal })

    const status = document.createElement('p')
    status.className = 'flow-diagram-status'
    status.setAttribute('role', 'status')
    status.setAttribute('aria-live', 'polite')

    this.summaryEl = summary
    this.stageEl = stage
    this.detailsEl = details
    this.statusEl = status
    this.root.append(summary, stage, details, status)
  }

  private announce(message: string) {
    this.announcement = message
    if (this.statusEl) this.statusEl.textContent = message
  }

  private selectNode(id: string) {
    const options = this.readOptions()
    const node = this.layout.nodes.get(id)
    if (!node || options.disabled || node.disabled) return
    this.activeId = id
    if (options.selectedNodeId === undefined) {
      this.internalSelected = id
    }
    const labels = this.labels(options)
    const statusText = labels.statuses[node.status ?? 'pending']
    this.announce(labels.selected(node.label, statusText))
    options.onSelect?.(id, node)
    options.onNodeAction?.(node)
    this.render(options)
    this.focusId(id)
  }

  private onClick(event: MouseEvent) {
    const target = event.target as HTMLElement | null
    const button = target?.closest<HTMLButtonElement>('[data-flow-node]')
    if (!button) return
    const id = button.dataset.flowNode
    if (id) this.selectNode(id)
  }

  private onDetailsClick(event: MouseEvent) {
    const target = event.target as HTMLElement | null
    const link = target?.closest<HTMLButtonElement>('[data-flow-jump]')
    if (!link) return
    const id = link.dataset.flowJump
    if (id && this.layout.nodes.has(id)) {
      this.selectNode(id)
    }
  }

  private onKeyDown(event: KeyboardEvent) {
    const target = event.target as HTMLElement | null
    const button = target?.closest<HTMLButtonElement>('[data-flow-node]')
    if (!button) return
    const id = button.dataset.flowNode
    if (!id) return
    const options = this.readOptions()
    const orientation = options.orientation ?? 'horizontal'
    const stageIdx = this.layout.stageOf.get(id)
    if (stageIdx === undefined) return
    const currentStage = this.layout.stages[stageIdx] ?? []
    const posInStage = currentStage.indexOf(id)

    const inlineStep = inlineArrowStep(event.key, this.root)
    const isForwardStage = orientation === 'horizontal' ? inlineStep === 1 : event.key === 'ArrowDown'
    const isBackwardStage = orientation === 'horizontal' ? inlineStep === -1 : event.key === 'ArrowUp'
    const isNextSibling = orientation === 'horizontal' ? event.key === 'ArrowDown' : inlineStep === 1
    const isPrevSibling = orientation === 'horizontal' ? event.key === 'ArrowUp' : inlineStep === -1

    if (isForwardStage) {
      event.preventDefault()
      const outgoing = this.layout.outgoing.get(id) ?? []
      const targetId = outgoing.find(edge => !edge.isBackEdge)?.to
        ?? this.layout.stages[stageIdx + 1]?.[Math.min(posInStage, (this.layout.stages[stageIdx + 1]?.length ?? 1) - 1)]
      if (targetId) this.moveFocus(targetId)
      return
    }
    if (isBackwardStage) {
      event.preventDefault()
      const incoming = this.layout.incoming.get(id) ?? []
      const sourceId = incoming.find(edge => !edge.isBackEdge)?.from
        ?? this.layout.stages[stageIdx - 1]?.[Math.min(posInStage, (this.layout.stages[stageIdx - 1]?.length ?? 1) - 1)]
      if (sourceId) this.moveFocus(sourceId)
      return
    }
    if (isNextSibling) {
      event.preventDefault()
      const next = currentStage[posInStage + 1]
      if (next) this.moveFocus(next)
      return
    }
    if (isPrevSibling) {
      event.preventDefault()
      const prev = currentStage[posInStage - 1]
      if (prev) this.moveFocus(prev)
      return
    }
    if (event.key === 'Home') {
      event.preventDefault()
      const first = this.layout.stages[0]?.[0]
      if (first) this.moveFocus(first)
      return
    }
    if (event.key === 'End') {
      event.preventDefault()
      const lastStage = this.layout.stages[this.layout.stages.length - 1]
      const last = lastStage?.[lastStage.length - 1]
      if (last) this.moveFocus(last)
    }
  }

  private moveFocus(id: string) {
    this.activeId = id
    for (const [key, btn] of this.nodeButtons) {
      btn.tabIndex = key === id ? 0 : -1
    }
    this.focusId(id)
  }

  private focusId(id: string) {
    const btn = this.nodeButtons.get(id)
    if (btn && document.activeElement !== btn) btn.focus()
  }

  private render(options: FlowDiagramOptions) {
    const labels = this.labels(options)
    const orientation = options.orientation ?? 'horizontal'
    const selectedId = this.currentSelected(options)
    const showSummary = options.showSummary ?? true
    const showDetails = options.showDetails ?? true

    this.root.dataset.orientation = orientation
    if (options.disabled) this.root.dataset.disabled = 'true'
    else delete this.root.dataset.disabled
    const ariaLabel = options.label ?? this.root.getAttribute('aria-label') ?? labels.diagram
    if (!this.root.hasAttribute('aria-labelledby')) {
      this.root.setAttribute('aria-label', ariaLabel)
    }

    const summaryEl = this.summaryEl!
    summaryEl.replaceChildren()
    summaryEl.hidden = !showSummary || this.layout.counts.total === 0
    if (!summaryEl.hidden) {
      const text = document.createElement('span')
      text.className = 'flow-diagram-summary-text'
      text.textContent = labels.summary(this.layout.counts)
      summaryEl.append(text)
      if (this.layout.hasCycle) {
        const warn = document.createElement('span')
        warn.className = 'flow-diagram-cycle-warning'
        warn.textContent = labels.cycleWarning
        summaryEl.append(warn)
      }
    }

    const stageEl = this.stageEl!
    stageEl.dataset.orientation = orientation
    const focusedId = (document.activeElement as HTMLElement | null)?.closest?.<HTMLElement>('[data-flow-node]')?.dataset.flowNode
    this.nodeButtons.clear()
    stageEl.replaceChildren()

    if (this.layout.order.length === 0) {
      const empty = document.createElement('p')
      empty.className = 'flow-diagram-empty'
      empty.textContent = labels.empty
      stageEl.append(empty)
      this.detailsEl!.hidden = true
      return
    }

    if (!this.activeId || !this.layout.nodes.has(this.activeId)) {
      this.activeId = (selectedId && this.layout.nodes.has(selectedId)) ? selectedId : this.layout.stages[0]?.[0]
    }

    const stagesList = document.createElement('ol')
    stagesList.className = 'flow-diagram-stages'
    stagesList.setAttribute('role', 'list')

    this.layout.stages.forEach((stageNodes, stageIndex) => {
      const stageLi = document.createElement('li')
      stageLi.className = 'flow-diagram-stage-col'
      stageLi.dataset.stage = String(stageIndex + 1)

      const stageHeading = document.createElement('span')
      stageHeading.className = 'flow-diagram-stage-label'
      stageHeading.textContent = labels.stage(stageIndex + 1)
      stageLi.append(stageHeading)

      const lane = document.createElement('div')
      lane.className = 'flow-diagram-lane'

      for (const id of stageNodes) {
        const node = this.layout.nodes.get(id)!
        const status: FlowNodeStatus = node.status ?? 'pending'
        const kind: FlowNodeKind = node.kind ?? 'step'
        const isDisabled = Boolean(options.disabled || node.disabled)
        const isSelected = selectedId === id

        const btn = document.createElement('button')
        btn.type = 'button'
        btn.className = 'flow-diagram-node'
        btn.dataset.flowNode = id
        btn.dataset.kind = kind
        btn.dataset.status = status
        if (isSelected) btn.dataset.selected = 'true'
        btn.disabled = isDisabled
        btn.tabIndex = id === this.activeId ? 0 : -1
        btn.setAttribute('aria-pressed', String(isSelected))
        if (status === 'active') btn.setAttribute('aria-current', 'step')

        const top = document.createElement('span')
        top.className = 'flow-diagram-node-top'

        const statusBadge = document.createElement('span')
        statusBadge.className = 'flow-diagram-badge'
        statusBadge.dataset.status = status
        statusBadge.textContent = `${STATUS_SYMBOL[status]} ${labels.statuses[status]}`
        top.append(statusBadge)

        if (node.timestamp) {
          const time = document.createElement('span')
          time.className = 'flow-diagram-time'
          time.textContent = node.timestamp
          top.append(time)
        }

        const labelEl = document.createElement('span')
        labelEl.className = 'flow-diagram-node-label'
        labelEl.textContent = node.label

        btn.append(top, labelEl)

        if (node.assignee || node.role) {
          const meta = document.createElement('span')
          meta.className = 'flow-diagram-node-meta'
          meta.textContent = [node.assignee, node.role].filter(Boolean).join(' · ')
          btn.append(meta)
        }

        const outgoing = this.layout.outgoing.get(id) ?? []
        if (outgoing.length > 0) {
          const edgeRow = document.createElement('span')
          edgeRow.className = 'flow-diagram-edges'
          for (const edge of outgoing) {
            const targetNode = this.layout.nodes.get(edge.to)
            if (!targetNode) continue
            const pill = document.createElement('span')
            pill.className = 'flow-diagram-edge-pill'
            pill.dataset.status = edge.status
            if (edge.isBackEdge) pill.dataset.backEdge = 'true'
            const prefix = edge.label ?? edge.condition
            pill.textContent = prefix ? `${prefix} → ${targetNode.label}` : `→ ${targetNode.label}`
            edgeRow.append(pill)
          }
          btn.append(edgeRow)
        }

        this.nodeButtons.set(id, btn)
        lane.append(btn)
      }

      stageLi.append(lane)
      stagesList.append(stageLi)
    })

    stageEl.append(stagesList)

    // Selected step details panel with clickable route links
    const detailsEl = this.detailsEl!
    detailsEl.replaceChildren()
    const selectedNode = selectedId ? this.layout.nodes.get(selectedId) : undefined
    detailsEl.hidden = !showDetails || !selectedNode
    if (showDetails && selectedNode) {
      const heading = document.createElement('div')
      heading.className = 'flow-diagram-details-header'
      const title = document.createElement('strong')
      title.textContent = selectedNode.label
      const statusText = document.createElement('span')
      statusText.className = 'flow-diagram-badge'
      const status: FlowNodeStatus = selectedNode.status ?? 'pending'
      statusText.dataset.status = status
      statusText.textContent = `${STATUS_SYMBOL[status]} ${labels.statuses[status]}`
      heading.append(title, statusText)
      detailsEl.append(heading)

      if (selectedNode.description) {
        const desc = document.createElement('p')
        desc.className = 'flow-diagram-details-desc'
        desc.textContent = selectedNode.description
        detailsEl.append(desc)
      }

      const outgoing = this.layout.outgoing.get(selectedNode.id) ?? []
      if (outgoing.length > 0) {
        const nav = document.createElement('div')
        nav.className = 'flow-diagram-details-links'
        const navLabel = document.createElement('span')
        navLabel.className = 'flow-diagram-details-label'
        navLabel.textContent = `${labels.outgoing}:`
        nav.append(navLabel)
        for (const edge of outgoing) {
          const targetNode = this.layout.nodes.get(edge.to)
          if (!targetNode) continue
          const jump = document.createElement('button')
          jump.type = 'button'
          jump.className = 'flow-diagram-jump'
          jump.dataset.flowJump = targetNode.id
          jump.textContent = edge.label ? `${edge.label}: ${targetNode.label}` : targetNode.label
          nav.append(jump)
        }
        detailsEl.append(nav)
      }
    }

    if (this.statusEl && this.statusEl.textContent !== this.announcement) {
      this.statusEl.textContent = this.announcement
    }
    if (focusedId && this.nodeButtons.has(focusedId)) {
      this.focusId(focusedId)
    }
  }
}
