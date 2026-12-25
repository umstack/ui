import '@umstack/core/css/flow-diagram'
import {
  afterRenderEffect, ChangeDetectionStrategy, Component, computed, DestroyRef, ElementRef,
  inject, input, output, untracked, viewChild,
} from '@angular/core'
import type { AfterViewInit } from '@angular/core'
import { cls, FlowDiagramController } from '@umstack/core'
import type { FlowDiagramLabels, FlowDiagramOptions, FlowDiagramOrientation, FlowEdge, FlowNode } from '@umstack/core'
import { injectServerView } from './server-view.js'
import { injectI18n } from './i18n.js'

export type { FlowDiagramLabels, FlowDiagramOptions, FlowDiagramOrientation, FlowEdge, FlowNode, FlowNodeKind, FlowNodeStatus } from '@umstack/core'

@Component({
  selector: 'um-flow-diagram',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `<section #rootEl [class]="cls('flow-diagram', class())" [attr.aria-label]="label() ?? null"></section>`,
})
export class UmFlowDiagram implements AfterViewInit {
  readonly nodes = input<readonly FlowNode[]>([])
  readonly edges = input<readonly FlowEdge[] | undefined>(undefined)
  readonly label = input<string | undefined>(undefined)
  readonly orientation = input<FlowDiagramOrientation | undefined>(undefined)
  readonly selectedNodeId = input<string | null | undefined>(undefined)
  readonly defaultSelectedNodeId = input<string | null | undefined>(undefined)
  readonly showSummary = input<boolean | undefined>(undefined)
  readonly showDetails = input<boolean | undefined>(undefined)
  readonly disabled = input<boolean | undefined>(undefined)
  readonly labels = input<Partial<FlowDiagramLabels> | undefined>(undefined)
  readonly class = input<string | undefined>(undefined)

  readonly selectNode = output<{ nodeId: string | null; node: FlowNode | null }>()
  readonly nodeAction = output<FlowNode>()

  protected readonly cls = cls
  private readonly rootEl = viewChild.required<ElementRef<HTMLElement>>('rootEl')
  private readonly i18n = injectI18n()
  private readonly options = computed<FlowDiagramOptions>(() => ({
    nodes: this.nodes(),
    edges: this.edges(),
    label: this.label(),
    orientation: this.orientation(),
    selectedNodeId: this.selectedNodeId(),
    defaultSelectedNodeId: this.defaultSelectedNodeId(),
    showSummary: this.showSummary(),
    showDetails: this.showDetails(),
    disabled: this.disabled(),
    labels: this.labels(),
    i18n: this.i18n(),
    onSelect: (nodeId, node) => this.selectNode.emit({ nodeId, node }),
    onNodeAction: node => this.nodeAction.emit(node),
  }))
  private controller: FlowDiagramController | undefined
  private readonly renderOnServer = injectServerView()

  constructor() {
    afterRenderEffect(() => {
      this.options()
      const root = this.rootEl().nativeElement
      untracked(() => {
        if (this.controller) { this.controller.sync(); return }
        this.controller = new FlowDiagramController(root, () => untracked(this.options))
        this.controller.connect()
      })
    })
    inject(DestroyRef).onDestroy(() => this.controller?.disconnect())
  }

  ngAfterViewInit() { this.renderOnServer(this.rootEl().nativeElement, () => new FlowDiagramController(null, this.options)) }
}
