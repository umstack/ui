import '@umstack/core/css/formula-viewer'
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
import { cls, FormulaViewerController } from '@umstack/core'
import type { FormulaDisplay, FormulaViewerLabels, FormulaViewerOptions } from '@umstack/core'

export type { FormulaDisplay, FormulaViewerLabels }

@Component({
  selector: 'um-formula-viewer',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `<span #rootEl [class]="cls('formula-viewer', class())" [attr.aria-label]="label() ?? null"></span>`,
})
export class UmFormulaViewer {
  readonly formula = input.required<string>()
  readonly display = input<FormulaDisplay | undefined>(undefined)
  readonly label = input<string | undefined>(undefined)
  readonly showCopyButton = input<boolean | undefined>(undefined)
  readonly showSourceToggle = input<boolean | undefined>(undefined)
  readonly maxLength = input<number | undefined>(undefined)
  readonly labels = input<Partial<FormulaViewerLabels> | undefined>(undefined)
  readonly class = input<string | undefined>(undefined)

  readonly copy = output<string>()

  protected readonly cls = cls
  private readonly rootEl = viewChild.required<ElementRef<HTMLSpanElement>>('rootEl')
  private readonly options = computed<FormulaViewerOptions>(() => ({
    formula: this.formula(),
    display: this.display(),
    label: this.label(),
    showCopyButton: this.showCopyButton(),
    showSourceToggle: this.showSourceToggle(),
    maxLength: this.maxLength(),
    labels: this.labels(),
    onCopy: formula => this.copy.emit(formula),
  }))
  private controller: FormulaViewerController | undefined

  constructor() {
    afterRenderEffect(() => {
      this.options()
      const root = this.rootEl().nativeElement
      untracked(() => {
        if (this.controller) {
          this.controller.sync()
          return
        }
        this.controller = new FormulaViewerController(root, () => untracked(this.options))
        this.controller.connect()
      })
    })
    inject(DestroyRef).onDestroy(() => this.controller?.disconnect())
  }
}
