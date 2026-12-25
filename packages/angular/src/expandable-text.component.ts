import '@umstack/core/css/expandable-text'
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
import { cls, ExpandableTextController } from '@umstack/core'
import type { ExpandableTextLabels, ExpandableTextOptions } from '@umstack/core'

export type { ExpandableTextLabels }

@Component({
  selector: 'um-expandable-text',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `<div #rootEl [class]="cls('expandable-text', class())"></div>`,
})
export class UmExpandableText {
  readonly text = input.required<string>()
  readonly lines = input<number | undefined>(undefined)
  readonly maxChars = input<number | undefined>(undefined)
  readonly expanded = input<boolean | undefined>(undefined)
  readonly defaultExpanded = input<boolean | undefined>(undefined)
  readonly label = input<string | undefined>(undefined)
  readonly labels = input<Partial<ExpandableTextLabels> | undefined>(undefined)
  readonly class = input<string | undefined>(undefined)

  readonly expandedChange = output<boolean>()

  protected readonly cls = cls
  private readonly rootEl = viewChild.required<ElementRef<HTMLDivElement>>('rootEl')
  private readonly options = computed<ExpandableTextOptions>(() => ({
    text: this.text(),
    lines: this.lines(),
    maxChars: this.maxChars(),
    expanded: this.expanded(),
    defaultExpanded: this.defaultExpanded(),
    label: this.label(),
    labels: this.labels(),
    onExpandedChange: expanded => this.expandedChange.emit(expanded),
  }))
  private controller: ExpandableTextController | undefined

  constructor() {
    afterRenderEffect(() => {
      this.options()
      const root = this.rootEl().nativeElement
      untracked(() => {
        if (this.controller) {
          this.controller.sync()
          return
        }
        this.controller = new ExpandableTextController(root, () => untracked(this.options))
        this.controller.connect()
      })
    })
    inject(DestroyRef).onDestroy(() => this.controller?.disconnect())
  }
}
