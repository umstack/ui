import '@umstack/core/css/code-block'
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
import { cls, CodeBlockController, codeBlockView } from '@umstack/core'
import type { CodeBlockLabels, CodeBlockOptions } from '@umstack/core'
import { connectView } from './connect-view.js'
import { injectI18n } from './i18n.js'

export type { CodeBlockLabels }

@Component({
  selector: 'um-code-block',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `<section #rootEl [class]="cls('code-block', class())" [attr.aria-label]="label() ?? null"></section>`,
})
export class UmCodeBlock implements AfterViewChecked {
  readonly code = input.required<string>()
  readonly language = input<string | undefined>(undefined)
  readonly title = input<string | undefined>(undefined)
  readonly label = input<string | undefined>(undefined)
  readonly showLineNumbers = input<boolean | undefined>(undefined)
  readonly startLine = input<number | undefined>(undefined)
  readonly markedLines = input<readonly number[] | string | undefined>(undefined)
  readonly wrapLines = input<boolean | undefined>(undefined)
  readonly hideCopyButton = input<boolean | undefined>(undefined)
  readonly labels = input<Partial<CodeBlockLabels> | undefined>(undefined)
  readonly class = input<string | undefined>(undefined)

  readonly copy = output<string>()

  protected readonly cls = cls
  private readonly rootEl = viewChild.required<ElementRef<HTMLElement>>('rootEl')
  private readonly i18n = injectI18n()
  private readonly options = computed<CodeBlockOptions>(() => ({
    code: this.code(),
    language: this.language(),
    title: this.title(),
    label: this.label(),
    showLineNumbers: this.showLineNumbers(),
    startLine: this.startLine(),
    markedLines: this.markedLines(),
    wrapLines: this.wrapLines(),
    hideCopyButton: this.hideCopyButton(),
    labels: this.labels(),
    i18n: this.i18n(),
    onCopy: code => this.copy.emit(code),
  }))
  private readonly renderOnServer = connectView(this.rootEl, this.options, codeBlockView, CodeBlockController)

  ngAfterViewChecked(): void {
    this.renderOnServer()
  }
}
