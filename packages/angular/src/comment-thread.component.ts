import '@umstack/core/css/comment-thread'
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
import { cls, CommentThreadController } from '@umstack/core'
import type { CommentItem, CommentReplyEvent, CommentResolveEvent, CommentThreadLabels, CommentThreadOptions } from '@umstack/core'
import { connectView } from './connect-view.js'
import { injectI18n } from './i18n.js'

export type { CommentCounts, CommentItem, CommentReplyEvent, CommentResolveEvent, CommentThreadLabels, CommentThreadOptions } from '@umstack/core'

@Component({
  selector: 'um-comment-thread',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `<section #rootEl [class]="cls('comment-thread', class())" [attr.aria-label]="label() ?? null"></section>`,
})
export class UmCommentThread implements AfterViewChecked {
  readonly comments = input<readonly CommentItem[]>([])
  readonly label = input<string | undefined>(undefined)
  readonly resolved = input<boolean | undefined>(undefined)
  readonly defaultResolved = input<boolean | undefined>(undefined)
  readonly allowCommentResolve = input<boolean | undefined>(undefined)
  readonly allowNewComment = input<boolean | undefined>(undefined)
  /** Shows the delete buttons for `(deleteComment)`. */
  readonly allowDelete = input(false)
  readonly collapseWhenResolved = input<boolean | undefined>(undefined)
  readonly readOnly = input<boolean | undefined>(undefined)
  readonly disabled = input<boolean | undefined>(undefined)
  readonly labels = input<Partial<CommentThreadLabels> | undefined>(undefined)
  readonly class = input<string | undefined>(undefined)

  readonly reply = output<CommentReplyEvent>()
  readonly resolveChange = output<CommentResolveEvent>()
  readonly deleteComment = output<string>()

  protected readonly cls = cls
  private readonly rootEl = viewChild.required<ElementRef<HTMLElement>>('rootEl')
  private readonly i18n = injectI18n()
  private readonly options = computed<CommentThreadOptions>(() => ({
    comments: this.comments(),
    label: this.label(),
    resolved: this.resolved(),
    defaultResolved: this.defaultResolved(),
    allowCommentResolve: this.allowCommentResolve(),
    allowNewComment: this.allowNewComment(),
    allowDelete: this.allowDelete(),
    collapseWhenResolved: this.collapseWhenResolved(),
    readOnly: this.readOnly(),
    disabled: this.disabled(),
    labels: this.labels(),
    i18n: this.i18n(),
    onReply: event => this.reply.emit(event),
    onResolveChange: event => this.resolveChange.emit(event),
    onDelete: id => this.deleteComment.emit(id),
  }))
  private readonly renderOnServer = connectView(this.rootEl, this.options, CommentThreadController)

  ngAfterViewChecked(): void {
    this.renderOnServer()
  }
}
