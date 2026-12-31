import '@umstack/core/css/expandable-text'
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  input,
  output,
  viewChild,
} from '@angular/core'
import type { AfterViewChecked } from '@angular/core'
import { cls, ExpandableTextController, expandableTextView } from '@umstack/core'
import type { ExpandableTextLabels, ExpandableTextOptions } from '@umstack/core'
import { connectView } from './connect-view.js'
import { injectI18n } from './i18n.js'

export type { ExpandableTextLabels }

let nextContentId = 0

@Component({
  selector: 'um-expandable-text',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `<div #rootEl [class]="cls('expandable-text', class())"></div>`,
})
export class UmExpandableText implements AfterViewChecked {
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
  private readonly contentId = `um-expandable-text-content-${++nextContentId}`
  private readonly rootEl = viewChild.required<ElementRef<HTMLDivElement>>('rootEl')
  private readonly i18n = injectI18n()
  private readonly options = computed<ExpandableTextOptions>(() => ({
    text: this.text(),
    lines: this.lines(),
    maxChars: this.maxChars(),
    expanded: this.expanded(),
    defaultExpanded: this.defaultExpanded(),
    label: this.label(),
    labels: this.labels(),
    i18n: this.i18n(),
    onExpandedChange: expanded => this.expandedChange.emit(expanded),
  }))
  private readonly renderOnServer = connectView(
    this.rootEl, this.options, ExpandableTextController, options => expandableTextView(options, this.contentId),
  )

  ngAfterViewChecked(): void {
    this.renderOnServer()
  }
}
