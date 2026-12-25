import '@umstack/core/css/code-block'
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
import { cls, CodeBlockController } from '@umstack/core'
import type { CodeBlockLabels, CodeBlockOptions } from '@umstack/core'

export type { CodeBlockLabels }

@Component({
  selector: 'um-code-block',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `<section #rootEl [class]="cls('code-block', class())" [attr.aria-label]="label() ?? null"></section>`,
})
export class UmCodeBlock {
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
    onCopy: code => this.copy.emit(code),
  }))
  private controller: CodeBlockController | undefined

  constructor() {
    afterRenderEffect(() => {
      this.options()
      const root = this.rootEl().nativeElement
      untracked(() => {
        if (this.controller) {
          this.controller.sync()
          return
        }
        this.controller = new CodeBlockController(root, () => untracked(this.options))
        this.controller.connect()
      })
    })
    inject(DestroyRef).onDestroy(() => this.controller?.disconnect())
  }
}
