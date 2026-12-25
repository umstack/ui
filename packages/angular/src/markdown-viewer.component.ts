import '@umstack/core/css/markdown-viewer'
import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  input,
  untracked,
  viewChild,
} from '@angular/core'
import { cls, MarkdownViewerController } from '@umstack/core'
import type { MarkdownViewerLabels, MarkdownViewerOptions } from '@umstack/core'

export type { MarkdownViewerLabels }

@Component({
  selector: 'um-markdown-viewer',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `<article #rootEl [class]="cls('markdown-viewer', class())" [attr.aria-label]="label() ?? null"></article>`,
})
export class UmMarkdownViewer {
  readonly content = input.required<string>()
  readonly label = input<string | undefined>(undefined)
  readonly headingOffset = input<number | undefined>(undefined)
  readonly openLinksInNewTab = input<boolean | undefined>(undefined)
  readonly allowImages = input<boolean | undefined>(undefined)
  readonly allowMailto = input<boolean | undefined>(undefined)
  readonly allowTel = input<boolean | undefined>(undefined)
  readonly maxLength = input<number | undefined>(undefined)
  readonly labels = input<Partial<MarkdownViewerLabels> | undefined>(undefined)
  readonly class = input<string | undefined>(undefined)

  protected readonly cls = cls
  private readonly rootEl = viewChild.required<ElementRef<HTMLElement>>('rootEl')
  private readonly options = computed<MarkdownViewerOptions>(() => ({
    content: this.content(),
    label: this.label(),
    headingOffset: this.headingOffset(),
    openLinksInNewTab: this.openLinksInNewTab(),
    allowImages: this.allowImages(),
    allowMailto: this.allowMailto(),
    allowTel: this.allowTel(),
    maxLength: this.maxLength(),
    labels: this.labels(),
  }))
  private controller: MarkdownViewerController | undefined

  constructor() {
    afterRenderEffect(() => {
      this.options()
      const root = this.rootEl().nativeElement
      untracked(() => {
        if (this.controller) {
          this.controller.sync()
          return
        }
        this.controller = new MarkdownViewerController(root, () => untracked(this.options))
        this.controller.connect()
      })
    })
    inject(DestroyRef).onDestroy(() => this.controller?.disconnect())
  }
}
