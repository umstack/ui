import { FlowDiagramController } from '@umstack/core'
import type { FlowDiagramLabels, FlowDiagramOptions, FlowEdge, FlowNode } from '@umstack/core'
import { getElementI18n, observeElementI18n } from './um-locale.js'
import '@umstack/core/css/flow-diagram'

export type { FlowDiagramLabels, FlowDiagramOptions, FlowDiagramOrientation, FlowEdge, FlowNode, FlowNodeKind, FlowNodeStatus } from '@umstack/core'

function parseJson<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback
  try { return JSON.parse(raw) as T } catch { return fallback }
}

/** Approval-route flow diagram custom element (`<um-flow-diagram>`). */
export class UmFlowDiagram extends HTMLElement {
  static observedAttributes = [
    'nodes', 'edges', 'label', 'aria-labelledby', 'orientation',
    'selected-node-id', 'default-selected-node-id', 'show-summary', 'show-details', 'disabled',
  ]

  private _nodes: readonly FlowNode[] = []
  private _edges: readonly FlowEdge[] = []
  private _selectedNodeId: string | null | undefined
  private _labels: Partial<FlowDiagramLabels> | undefined
  private stopI18n: (() => void) | undefined
  private root: HTMLElement | undefined
  private controller: FlowDiagramController | undefined

  get nodes(): readonly FlowNode[] { return this._nodes }
  set nodes(value: readonly FlowNode[]) { this._nodes = Array.isArray(value) ? value : []; this.patch() }
  get edges(): readonly FlowEdge[] { return this._edges }
  set edges(value: readonly FlowEdge[]) { this._edges = Array.isArray(value) ? value : []; this.patch() }
  get selectedNodeId(): string | null | undefined { return this._selectedNodeId }
  set selectedNodeId(value: string | null | undefined) { this._selectedNodeId = value; this.patch() }
  get labels(): Partial<FlowDiagramLabels> | undefined { return this._labels }
  set labels(value: Partial<FlowDiagramLabels> | undefined) { this._labels = value; this.patch() }

  connectedCallback() {
    if (!this.root) {
      for (const name of ['nodes', 'edges', 'selectedNodeId', 'labels'] as const) {
        const own = Object.getOwnPropertyDescriptor(this, name)
        if (!own) continue
        delete this[name]
        Object.assign(this, { [name]: own.value })
      }
      this.root = document.createElement('section')
      this.root.className = 'flow-diagram'
      this.append(this.root)
      this.controller = new FlowDiagramController(this.root, () => this.options())
    }
    this.patch()
    this.controller!.connect()
    this.stopI18n?.()
    this.stopI18n = observeElementI18n(this, () => this.controller?.sync())
  }

  disconnectedCallback() {
    this.stopI18n?.()
    this.stopI18n = undefined
    this.controller?.disconnect()
  }

  attributeChangedCallback(name: string, old: string | null, value: string | null) {
    if (old === value) return
    if (name === 'nodes') this._nodes = parseJson<FlowNode[]>(value, [])
    else if (name === 'edges') this._edges = parseJson<FlowEdge[]>(value, [])
    else if (name === 'selected-node-id') this._selectedNodeId = value === null ? undefined : value
    this.patch()
  }

  private boolAttr(name: string, fallback: boolean): boolean {
    if (!this.hasAttribute(name)) return fallback
    return this.getAttribute(name) !== 'false'
  }

  private options(): FlowDiagramOptions {
    const orientation = this.getAttribute('orientation')
    return {
      nodes: this._nodes,
      edges: this._edges,
      label: this.getAttribute('label') ?? undefined,
      orientation: orientation === 'vertical' ? 'vertical' : 'horizontal',
      selectedNodeId: this._selectedNodeId,
      defaultSelectedNodeId: this.getAttribute('default-selected-node-id') ?? undefined,
      showSummary: this.boolAttr('show-summary', true),
      showDetails: this.boolAttr('show-details', true),
      disabled: this.hasAttribute('disabled'),
      labels: this._labels,
      i18n: getElementI18n(this),
      onSelect: (nodeId, node) => this.emit('um-select', { nodeId, node }),
      onNodeAction: node => this.emit('um-node-action', { node }),
    }
  }

  private emit(type: string, detail: unknown) {
    this.dispatchEvent(new CustomEvent(type, { detail, bubbles: true, composed: true }))
  }

  private patch() {
    if (!this.root) return
    for (const [target, source] of [['aria-label', 'label'], ['aria-labelledby', 'aria-labelledby']] as const) {
      const value = this.getAttribute(source)
      if (value === null) this.root.removeAttribute(target)
      else this.root.setAttribute(target, value)
    }
    this.controller?.sync()
  }
}
