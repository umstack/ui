import '@umstack/core/css/diff-viewer'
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
import { cls, DiffViewerController } from '@umstack/core'
import type { DiffViewerLabels, DiffViewerOptions, DiffViewerResult, DiffViewerView } from '@umstack/core'
import { injectI18n } from './i18n.js'

export type { DiffViewerLabels, DiffViewerResult, DiffViewerView }

@Component({
  selector: 'um-diff-viewer',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  // The controller fills the element.
  template: `<section #rootEl [class]="cls('diff-viewer', class())" [attr.aria-label]="label() ?? null"></section>`,
})
export class UmDiffViewer {
  readonly oldText = input.required<string>()
  readonly newText = input.required<string>()
  readonly label = input<string | undefined>(undefined)
  readonly view = input<DiffViewerView | undefined>(undefined)
  readonly defaultView = input<DiffViewerView | undefined>(undefined)
  readonly context = input<number | undefined>(undefined)
  readonly maxLength = input<number | undefined>(undefined)
  readonly hideViewSwitch = input<boolean | undefined>(undefined)
  readonly textLang = input<string | undefined>(undefined)
  readonly labels = input<Partial<DiffViewerLabels> | undefined>(undefined)
  readonly class = input<string | undefined>(undefined)

  readonly viewChange = output<DiffViewerView>()
  readonly compare = output<DiffViewerResult>()

  protected readonly cls = cls
  private readonly i18n = injectI18n()
  private readonly rootEl = viewChild.required<ElementRef<HTMLElement>>('rootEl')
  private readonly options = computed<DiffViewerOptions>(() => ({
    oldText: this.oldText(),
    newText: this.newText(),
    label: this.label(),
    view: this.view(),
    defaultView: this.defaultView(),
    context: this.context(),
    maxLength: this.maxLength(),
    hideViewSwitch: this.hideViewSwitch(),
    textLang: this.textLang(),
    labels: this.labels(),
    i18n: this.i18n(),
    onViewChange: view => this.viewChange.emit(view),
    onCompare: result => this.compare.emit(result),
  }))
  private controller: DiffViewerController | undefined

  constructor() {
    afterRenderEffect(() => {
      this.options()
      const root = this.rootEl().nativeElement
      untracked(() => {
        if (this.controller) {
          this.controller.sync()
          return
        }
        this.controller = new DiffViewerController(root, () => untracked(this.options))
        this.controller.connect()
      })
    })
    inject(DestroyRef).onDestroy(() => this.controller?.disconnect())
  }
}
