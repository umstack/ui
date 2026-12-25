import '@umstack/core/css/formula-viewer'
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
import { cls, FormulaViewerController, formulaViewerView } from '@umstack/core'
import type { FormulaDisplay, FormulaViewerLabels, FormulaViewerOptions } from '@umstack/core'
import { connectView } from './connect-view.js'
import { injectI18n } from './i18n.js'

export type { FormulaDisplay, FormulaViewerLabels }

@Component({
  selector: 'um-formula-viewer',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `<span #rootEl [class]="cls('formula-viewer', class())"></span>`,
})
export class UmFormulaViewer implements AfterViewChecked {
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
  private readonly i18n = injectI18n()
  private readonly options = computed<FormulaViewerOptions>(() => ({
    formula: this.formula(),
    display: this.display(),
    label: this.label(),
    showCopyButton: this.showCopyButton(),
    showSourceToggle: this.showSourceToggle(),
    maxLength: this.maxLength(),
    labels: this.labels(),
    i18n: this.i18n(),
    onCopy: formula => this.copy.emit(formula),
  }))
  private readonly renderOnServer = connectView(this.rootEl, this.options, formulaViewerView, FormulaViewerController)

  ngAfterViewChecked(): void {
    this.renderOnServer()
  }
}
