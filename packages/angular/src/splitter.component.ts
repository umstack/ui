import '@umstack/core/css/splitter'
import { ChangeDetectionStrategy, Component, computed, ElementRef, input, output, viewChild } from '@angular/core'
import type { AfterViewChecked } from '@angular/core'
import { cls, SplitterController } from '@umstack/core'
import type { SplitterLabels, SplitterOptions, SplitterOrientation } from '@umstack/core'
import { connectSlots } from './connect-view.js'
import { injectI18n } from './i18n.js'

export type { SplitterLabels, SplitterOptions, SplitterOrientation } from '@umstack/core'

@Component({
  selector: 'um-splitter',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `
    <div #rootEl [class]="cls('splitter', class())">
      <div class="splitter-panel splitter-start"><ng-content select="[start]" /></div>
      <div class="splitter-handle"></div>
      <div class="splitter-panel splitter-end"><ng-content select="[end]" /></div>
    </div>
  `,
})
export class UmSplitter implements AfterViewChecked {
  readonly orientation = input<SplitterOrientation | undefined>(undefined)
  readonly size = input<number | undefined>(undefined)
  readonly defaultSize = input<number | undefined>(undefined)
  readonly minSize = input<number | undefined>(undefined)
  readonly maxSize = input<number | undefined>(undefined)
  readonly step = input<number | undefined>(undefined)
  readonly collapsible = input<boolean | undefined>(undefined)
  readonly disabled = input<boolean | undefined>(undefined)
  readonly label = input<string | undefined>(undefined)
  readonly labels = input<Partial<SplitterLabels> | undefined>(undefined)
  readonly class = input<string | undefined>(undefined)

  readonly sizeChange = output<number>()
  readonly sizeCommit = output<number>()

  protected readonly cls = cls
  private readonly rootEl = viewChild.required<ElementRef<HTMLElement>>('rootEl')
  private readonly i18n = injectI18n()
  private readonly config = computed<SplitterOptions>(() => ({
    orientation: this.orientation(),
    size: this.size(),
    defaultSize: this.defaultSize(),
    minSize: this.minSize(),
    maxSize: this.maxSize(),
    step: this.step(),
    collapsible: this.collapsible(),
    disabled: this.disabled(),
    label: this.label(),
    labels: this.labels(),
    i18n: this.i18n(),
    onSizeChange: size => this.sizeChange.emit(size),
    onSizeCommit: size => this.sizeCommit.emit(size),
  }))
  private readonly renderOnServer = connectSlots(this.rootEl, this.config, SplitterController)

  ngAfterViewChecked(): void {
    this.renderOnServer()
  }
}
