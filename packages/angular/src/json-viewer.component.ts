import '@umstack/core/css/json-viewer'
import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  input,
  output,
  untracked,
  viewChild,
} from '@angular/core'
import { cls, JsonViewerController } from '@umstack/core'
import type { JsonTreeNode, JsonValueKind, JsonViewerLabels, JsonViewerOptions } from '@umstack/core'

export type { JsonTreeNode, JsonValueKind, JsonViewerLabels }

@Component({
  selector: 'um-json-viewer',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `<section #rootEl [class]="cls('json-viewer', class())" [attr.aria-label]="label() ?? null"></section>`,
})
export class UmJsonViewer {
  readonly value = input<unknown>(undefined)
  readonly source = input<string | undefined>(undefined)
  readonly label = input<string | undefined>(undefined)
  readonly defaultExpandDepth = input<number | undefined>(undefined)
  readonly expandedPaths = input<readonly string[] | undefined>(undefined)
  readonly defaultExpandedPaths = input<readonly string[] | undefined>(undefined)
  readonly searchable = input<boolean | undefined>(undefined)
  readonly copyable = input<boolean | undefined>(undefined)
  readonly rootName = input<string | undefined>(undefined)
  readonly sortKeys = input<boolean | undefined>(undefined)
  readonly maxNodes = input<number | undefined>(undefined)
  readonly labels = input<Partial<JsonViewerLabels> | undefined>(undefined)
  readonly class = input<string | undefined>(undefined)

  readonly expandedPathsChange = output<string[]>()
  readonly copy = output<string>()

  protected readonly cls = cls
  private readonly rootEl = viewChild.required<ElementRef<HTMLElement>>('rootEl')
  private readonly options = computed<JsonViewerOptions>(() => ({
    value: this.value(),
    source: this.source(),
    label: this.label(),
    defaultExpandDepth: this.defaultExpandDepth(),
    expandedPaths: this.expandedPaths(),
    defaultExpandedPaths: this.defaultExpandedPaths(),
    searchable: this.searchable(),
    copyable: this.copyable(),
    rootName: this.rootName(),
    sortKeys: this.sortKeys(),
    maxNodes: this.maxNodes(),
    labels: this.labels(),
    onExpandedPathsChange: paths => this.expandedPathsChange.emit(paths),
    onCopy: json => this.copy.emit(json),
  }))
  private controller: JsonViewerController | undefined

  constructor() {
    afterRenderEffect(() => {
      this.options()
      const root = this.rootEl().nativeElement
      untracked(() => {
        if (this.controller) {
          this.controller.sync()
          return
        }
        this.controller = new JsonViewerController(root, () => untracked(this.options))
        this.controller.connect()
      })
    })
    inject(DestroyRef).onDestroy(() => this.controller?.disconnect())
  }
}
