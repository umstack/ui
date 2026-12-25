import '@umstack/core/css/markdown-viewer'
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  input,
  viewChild,
} from '@angular/core'
import type { AfterViewChecked } from '@angular/core'
import { cls, MarkdownViewerController, markdownViewerView } from '@umstack/core'
import type { MarkdownViewerLabels, MarkdownViewerOptions } from '@umstack/core'
import { connectView } from './connect-view.js'

export type { MarkdownViewerLabels }

@Component({
  selector: 'um-markdown-viewer',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `<article #rootEl [class]="cls('markdown-viewer', class())" [attr.aria-label]="label() ?? null"></article>`,
})
export class UmMarkdownViewer implements AfterViewChecked {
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
  private readonly renderOnServer = connectView(this.rootEl, this.options, markdownViewerView, MarkdownViewerController)

  ngAfterViewChecked(): void {
    this.renderOnServer()
  }
}
