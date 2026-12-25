import type { I18nContextValue } from './i18n/context.js'
import { labelTable } from './i18n/labels.js'
import { shortInitials } from './avatar.js'
import { safeLink } from './safe-link.js'
import { view } from './element-view.js'
import type { ViewContent, ViewElement } from './element-view.js'
import { eventElement, isPlainKey, ViewController } from './element-view-controller.js'

export interface CommentItem {
  id: string
  author: string
  authorRole?: string
  initials?: string
  /** Plain text. Web addresses in it become links, and nothing else is interpreted. */
  body: string
  time?: string
  dateTime?: string
  edited?: boolean
  resolved?: boolean
  disabled?: boolean
  replies?: readonly CommentItem[]
}

export interface CommentReplyEvent {
  parentId: string | null
  body: string
  /** Keep the text in the field until the promise settles. A rejected promise shows an error and loses nothing. Call it synchronously. */
  waitUntil: (promise: PromiseLike<unknown>) => void
}

export interface CommentResolveEvent {
  resolved: boolean
  commentId: string | null
}

export interface CommentThreadLabels {
  thread: string
  empty: string
  resolvedBadge: string
  resolveThread: string
  reopenThread: string
  resolveComment: string
  reopenComment: string
  showResolved: string
  hideResolved: string
  reply: string
  deleteComment: string
  cancel: string
  submitReply: string
  submitComment: string
  replyPlaceholder: string
  commentPlaceholder: string
  replyInputLabel: (author: string) => string
  newCommentLabel: string
  emptyError: string
  /** On the submit button while the comment is being saved. */
  posting: string
  /** Shown when the comment could not be saved. */
  postError: string
  edited: string
  repliesCount: (count: number) => string
  hideReplies: (count: number) => string
  threadCount: (count: number) => string
  resolvedAnnouncement: string
  reopenedAnnouncement: string
  commentResolvedAnnouncement: string
  commentReopenedAnnouncement: string
  replyPostedAnnouncement: string
  deletedAnnouncement: string
}

export interface CommentThreadOptions {
  comments: readonly CommentItem[]
  label?: string
  /** Controlled thread-level resolved state. */
  resolved?: boolean
  defaultResolved?: boolean
  /** Allow resolving individual comments in addition to the thread. */
  allowCommentResolve?: boolean
  /** Allow posting top-level comments in addition to replies. Defaults to true. */
  allowNewComment?: boolean
  /** Collapse body automatically when resolved. Defaults to true. */
  collapseWhenResolved?: boolean
  /** Shows the delete buttons. Defaults to true when there is an `onDelete` callback. */
  allowDelete?: boolean
  readOnly?: boolean
  disabled?: boolean
  labels?: Partial<CommentThreadLabels>
  /** Language of the texts. Adapters pass the one from the nearest provider. */
  i18n?: I18nContextValue
  /** Post the comment. Return a promise, or pass one to `event.waitUntil`, when saving takes time or can fail. */
  onReply?: (event: CommentReplyEvent) => unknown
  onResolveChange?: (event: CommentResolveEvent) => void
  onDelete?: (commentId: string) => void
}

export interface CommentCounts {
  total: number
  resolved: number
  unresolved: number
}

const commentThreadLabels = /* @__PURE__ */ labelTable<CommentThreadLabels>(({ t }) => ({
  thread: t('commentThread.thread', 'Comment thread'),
  empty: t('commentThread.empty', 'No comments yet'),
  resolvedBadge: t('commentThread.resolvedBadge', 'Resolved'),
  resolveThread: t('commentThread.resolveThread', 'Resolve'),
  reopenThread: t('commentThread.reopenThread', 'Reopen'),
  resolveComment: t('commentThread.resolveComment', 'Mark resolved'),
  reopenComment: t('commentThread.reopenComment', 'Reopen'),
  showResolved: t('commentThread.showResolved', 'Show resolved'),
  hideResolved: t('commentThread.hideResolved', 'Hide resolved'),
  reply: t('commentThread.reply', 'Reply'),
  deleteComment: t('commentThread.deleteComment', 'Delete'),
  cancel: t('commentThread.cancel', 'Cancel'),
  submitReply: t('commentThread.submitReply', 'Post reply'),
  submitComment: t('commentThread.submitComment', 'Add comment'),
  replyPlaceholder: t('commentThread.replyPlaceholder', 'Write a reply…'),
  commentPlaceholder: t('commentThread.commentPlaceholder', 'Add a comment…'),
  replyInputLabel: author => t('commentThread.replyInputLabel', 'Reply to {author}', { author }),
  newCommentLabel: t('commentThread.newCommentLabel', 'Write a comment'),
  emptyError: t('commentThread.emptyError', 'Enter a comment before posting.'),
  posting: t('commentThread.posting', 'Posting…'),
  postError: t('commentThread.postError', 'The comment was not posted. Try again.'),
  edited: t('commentThread.edited', 'Edited'),
  repliesCount: count => t('commentThread.repliesCount', { one: '{count} reply', other: '{count} replies' }, { count }),
  hideReplies: count => t('commentThread.hideReplies', { one: 'Hide {count} reply', other: 'Hide {count} replies' }, { count }),
  threadCount: count => t('commentThread.threadCount', { one: '{count} comment', other: '{count} comments' }, { count }),
  resolvedAnnouncement: t('commentThread.resolvedAnnouncement', 'Thread marked as resolved.'),
  reopenedAnnouncement: t('commentThread.reopenedAnnouncement', 'Thread reopened.'),
  commentResolvedAnnouncement: t('commentThread.commentResolvedAnnouncement', 'Comment marked as resolved.'),
  commentReopenedAnnouncement: t('commentThread.commentReopenedAnnouncement', 'Comment reopened.'),
  replyPostedAnnouncement: t('commentThread.replyPostedAnnouncement', 'Comment posted.'),
  deletedAnnouncement: t('commentThread.deletedAnnouncement', 'Comment deleted.'),
}))

/** Count comments and resolved comments across arbitrary nesting depth safely. */
export function countComments(comments: readonly CommentItem[]): CommentCounts {
  const seen = new Set<string>()
  let total = 0
  let resolved = 0
  const walk = (list: readonly CommentItem[]) => {
    for (const item of list) {
      if (!item || typeof item.id !== 'string' || !item.id || seen.has(item.id)) continue
      seen.add(item.id)
      total++
      if (item.resolved) resolved++
      if (item.replies?.length) walk(item.replies)
    }
  }
  walk(comments)
  return { total, resolved, unresolved: total - resolved }
}

const maxLinkLength = 2048
const sentenceEnd = new Set('.,;:!?\'’”»…')

/** Text with its web addresses as links. The text comes from other people, so the links carry no trust. */
function linkedText(text: string): ViewContent {
  const parts: ViewContent[] = []
  let end = 0
  for (const { 0: match, index } of text.matchAll(/\bhttps?:\/\/[^\s<>"]+/gi)) {
    // Punctuation after an address belongs to the sentence. So does a bracket that the address did not open.
    const ownsBracket = match.includes('(')
    let length = match.length
    while (sentenceEnd.has(match[length - 1]!) || match[length - 1] === ')' && !ownsBracket) length--
    const address = match.slice(0, length)
    const link = length > maxLinkLength ? undefined : safeLink(address)
    if (!link) continue
    parts.push(text.slice(end, index), view('a', { class: 'comment-thread-link', href: link.href, rel: 'nofollow ugc noopener noreferrer' }, address))
    end = index + address.length
  }
  return [parts, text.slice(end)]
}

/** The form for a comment that answers no other one. */
const ROOT = ''

interface Draft {
  text: string
  error?: string
  posting?: boolean
}

/** Renders and manages a discussion with answers and a resolved state inside the element of an adapter. */
export class CommentThreadController extends ViewController<CommentThreadOptions> {
  private ownResolved: boolean | undefined
  private showResolvedBody = false
  private readonly collapsed = new Set<string>()
  private replyingTo: string | undefined
  /** Unsent text by the comment it answers. */
  private readonly drafts = new Map<string, Draft>()
  /** Comments on the screen in reading order, now and before the last change. */
  private shown: string[] = []
  private shownBefore: string[] = []

  private get labels(): CommentThreadLabels { return commentThreadLabels(this.options.labels, this.options.i18n) }
  private get resolved(): boolean { return this.options.resolved ?? this.ownResolved ?? false }
  private get interactive(): boolean { return !this.options.disabled && !this.options.readOnly }
  private get bodyHidden(): boolean {
    return this.resolved && (this.options.collapseWhenResolved ?? true) && !this.showResolvedBody
  }

  protected override adopt(root: HTMLElement) {
    const text = root.querySelector<HTMLTextAreaElement>('[data-comment-root-input]')?.value
    if (text && !this.drafts.has(ROOT)) this.drafts.set(ROOT, { text })
  }

  protected listen(root: HTMLElement, signal: AbortSignal) {
    root.addEventListener('click', event => this.click(event), { signal })
    root.addEventListener('input', event => this.input(event), { signal })
    root.addEventListener('keydown', event => this.keydown(event), { signal })
    root.addEventListener('submit', event => this.submit(event), { signal })
  }

  protected override prepare() {
    this.ownResolved ??= this.options.defaultResolved ?? false
    this.shownBefore = this.shown
    this.shown = []
  }

  private comment(id: string, list: readonly CommentItem[] = this.options.comments ?? []): CommentItem | undefined {
    for (const item of list) {
      const found = item?.id === id ? item : item?.replies && this.comment(id, item.replies)
      if (found) return found
    }
    return undefined
  }

  protected override fallbackFocus(lost: HTMLElement): HTMLElement | null {
    if (this.bodyHidden) return this.find('data-comment-toggle-resolved')
    const id = lost.closest<HTMLElement>('[data-comment-id]')?.dataset.commentId
      ?? lost.closest<HTMLElement>('[data-comment-reply-form]')?.dataset.commentReplyForm
      ?? Object.entries(lost.dataset).find(([name]) => name.startsWith('comment'))?.[1]
    const index = id === undefined ? -1 : this.shownBefore.indexOf(id)
    if (index >= 0) {
      // The comment itself, then the one that took its place, then the one before it.
      const near = [...this.shownBefore.slice(index), ...this.shownBefore.slice(0, index).reverse()].find(key => this.shown.includes(key))
      const button = near === id ? this.find('data-comment-reply', near) : null
      if (button) return button
      const card = near === undefined ? null : this.find('data-comment-id', near)
      if (card) {
        card.tabIndex = -1
        return card
      }
    }
    return this.find('data-comment-root-input') ?? this.root!.querySelector<HTMLElement>('.comment-thread-header button')
  }

  private click(event: MouseEvent) {
    const { options, labels } = this
    if (eventElement(event, 'data-comment-toggle-resolved')) {
      this.showResolvedBody = !this.showResolvedBody
      this.render()
      return
    }
    const branch = eventElement(event, 'data-comment-toggle-replies')?.dataset.commentToggleReplies
    if (branch !== undefined) {
      if (!this.collapsed.delete(branch)) this.collapsed.add(branch)
      this.render()
      return
    }
    if (!this.interactive) return

    if (eventElement(event, 'data-comment-resolve-thread')) {
      const next = !this.resolved
      if (options.resolved === undefined) this.ownResolved = next
      if (next) this.showResolvedBody = false
      this.announceOnce(() => this.resolved === next, next ? labels.resolvedAnnouncement : labels.reopenedAnnouncement)
      options.onResolveChange?.({ resolved: next, commentId: null })
      this.render()
      return
    }
    const reply = eventElement(event, 'data-comment-reply')?.dataset.commentReply
    if (reply !== undefined) {
      this.replyingTo = this.replyingTo === reply ? undefined : reply
      this.render()
      if (this.replyingTo !== undefined) this.find('data-comment-reply-input')?.focus()
      return
    }
    if (eventElement(event, 'data-comment-cancel-reply') && this.replyingTo !== undefined) {
      if (this.drafts.get(this.replyingTo)?.posting) return
      this.drafts.delete(this.replyingTo)
      this.closeReply()
      return
    }
    const resolve = eventElement(event, 'data-comment-resolve-item')?.dataset.commentResolveItem
    if (resolve !== undefined) {
      const next = !this.comment(resolve)?.resolved
      this.announceOnce(() => Boolean(this.comment(resolve)?.resolved) === next, next ? labels.commentResolvedAnnouncement : labels.commentReopenedAnnouncement)
      options.onResolveChange?.({ resolved: next, commentId: resolve })
      this.render()
      return
    }
    const remove = eventElement(event, 'data-comment-delete')?.dataset.commentDelete
    if (remove !== undefined) {
      this.announceOnce(() => !this.comment(remove), labels.deletedAnnouncement)
      options.onDelete?.(remove)
      this.render()
    }
  }

  /** Focus goes back to the button that opened the form. The text stays for the next time. */
  private closeReply() {
    this.replyingTo = undefined
    this.render()
  }

  private keyOf(field: Element | null): string | undefined {
    const form = field?.closest('form')
    return form ? form.dataset.commentReplyForm ?? (form.dataset.commentRootForm === undefined ? undefined : ROOT) : undefined
  }

  private input(event: Event) {
    const field = event.target as HTMLTextAreaElement
    const key = this.keyOf(field)
    if (key === undefined) return
    const { error } = this.drafts.get(key) ?? {}
    this.drafts.set(key, { text: field.value, error: field.value.trim() ? undefined : error })
    if (error) this.render()
  }

  private keydown(event: KeyboardEvent) {
    const field = event.target
    if (!(field instanceof HTMLElement) || event.isComposing) return
    if (event.key === 'Escape' && isPlainKey(event) && field.closest('[data-comment-reply-form]')) {
      event.preventDefault()
      this.closeReply()
    } else if (event.key === 'Enter' && (event.ctrlKey || event.metaKey) && field instanceof HTMLTextAreaElement) {
      event.preventDefault()
      field.form?.requestSubmit()
    }
  }

  private submit(event: SubmitEvent) {
    const key = this.keyOf(event.target as HTMLFormElement)
    if (key === undefined) return
    event.preventDefault()
    const draft = this.drafts.get(key)
    if (!this.interactive || draft?.posting) return
    const field = this.find(key === ROOT ? 'data-comment-root-input' : 'data-comment-reply-input')
    const body = draft?.text.trim()
    if (!draft || !body) {
      this.drafts.set(key, { text: draft?.text ?? '', error: this.labels.emptyError })
      this.render()
      field?.focus()
      return
    }

    const waiting: PromiseLike<unknown>[] = []
    let handling = true
    try {
      const result = this.options.onReply?.({
        parentId: key === ROOT ? null : key,
        body,
        waitUntil: promise => {
          if (!handling) throw new Error('Call waitUntil while the reply event is being handled')
          waiting.push(promise)
        },
      })
      if (typeof (result as PromiseLike<unknown> | undefined)?.then === 'function') waiting.push(result as PromiseLike<unknown>)
    } catch (error) {
      reportError(error)
      waiting.push(Promise.reject(error))
    }
    handling = false
    if (!waiting.length) {
      this.posted(key)
      if (key === ROOT) field?.focus()
      return
    }
    this.drafts.set(key, { text: draft.text, posting: true })
    this.render()
    Promise.all(waiting).then(() => this.posted(key), () => this.failed(key, draft.text))
  }

  private posted(key: string) {
    this.drafts.delete(key)
    this.announce(this.labels.replyPostedAnnouncement)
    if (this.replyingTo === key) this.closeReply()
    else this.render()
  }

  private failed(key: string, text: string) {
    const error = this.labels.postError
    this.drafts.set(key, { text, error })
    // The form shows the error. Without the form, only the live region can tell it.
    if (key !== ROOT && this.replyingTo !== key || this.bodyHidden) this.announce(error)
    this.render()
  }

  protected override rootAttributes() {
    return {
      ...this.rootName(this.options.label, this.labels.thread),
      'data-resolved': this.resolved ? 'true' : undefined,
      'data-disabled': this.options.disabled ? 'true' : undefined,
    }
  }

  protected content(): ViewContent {
    const { options, labels, resolved, interactive, bodyHidden } = this
    const badge = () => view('span', { class: 'comment-thread-resolved-badge' }, view('span', { 'aria-hidden': 'true' }, '✓ '), labels.resolvedBadge)
    const comments = options.comments ?? []
    const seen = new Set<string>()

    const list = (items: readonly CommentItem[], depth: number): ViewElement | undefined => {
      const rows = items.map(item => {
        if (!item?.id || seen.has(item.id)) return undefined
        seen.add(item.id)
        this.shown.push(item.id)
        return view('li', { key: item.id, class: 'comment-thread-item', 'data-depth': Math.min(depth, 4) },
          this.card(item, labels, interactive && !item.disabled, badge),
          !this.collapsed.has(item.id) && item.replies?.length ? list(item.replies, depth + 1) : undefined)
      }).filter(row => row !== undefined)
      return rows.length ? view('ol', { class: depth ? 'comment-thread-replies' : 'comment-thread-list', role: 'list' }, rows) : undefined
    }

    return [
      view('div', { class: 'comment-thread-header' },
        view('div', { class: 'comment-thread-header-meta' },
          view('span', { class: 'comment-thread-count' }, labels.threadCount(countComments(comments).total)),
          resolved && badge()),
        view('div', { class: 'comment-thread-header-actions' },
          resolved && (options.collapseWhenResolved ?? true) && view('button', {
            key: 'show', type: 'button', class: 'comment-thread-btn', 'aria-expanded': this.showResolvedBody, 'data-comment-toggle-resolved': true,
          }, this.showResolvedBody ? labels.hideResolved : labels.showResolved),
          interactive && view('button', { key: 'resolve', type: 'button', class: 'comment-thread-btn', 'data-comment-resolve-thread': true },
            resolved ? labels.reopenThread : labels.resolveThread))),
      view('div', { class: 'comment-thread-body', hidden: bodyHidden }, !bodyHidden && [
        list(comments, 0) ?? view('p', { class: 'comment-thread-empty' }, labels.empty),
        interactive && (options.allowNewComment ?? true) && this.form(ROOT, labels, labels.newCommentLabel),
      ]),
      view('p', { class: 'comment-thread-status', role: 'status', 'aria-live': 'polite' }, this.status),
    ]
  }

  private card(item: CommentItem, labels: CommentThreadLabels, interactive: boolean, badge: () => ViewElement): ViewElement {
    const { options } = this
    const replying = interactive && this.replyingTo === item.id
    const open = !this.collapsed.has(item.id)
    const replies = item.replies?.length ?? 0
    // Many comments have the same buttons, so each name also says whose comment it is.
    const action = (key: string, text: string, attributes: Record<string, string | boolean>) =>
      view('button', { key, type: 'button', class: 'comment-thread-action', 'aria-label': `${text}: ${item.author}`, ...attributes }, text)
    const actions = [
      interactive && action('reply', labels.reply, { 'aria-expanded': replying, 'data-comment-reply': item.id }),
      interactive && options.allowCommentResolve && action('resolve', item.resolved ? labels.reopenComment : labels.resolveComment, { 'data-comment-resolve-item': item.id }),
      interactive && (options.allowDelete ?? Boolean(options.onDelete))
        && action('delete', labels.deleteComment, { class: 'comment-thread-action comment-thread-delete', 'data-comment-delete': item.id }),
      replies > 0 && action('replies', open ? labels.hideReplies(replies) : labels.repliesCount(replies), { 'aria-expanded': open, 'data-comment-toggle-replies': item.id }),
    ].filter(Boolean)
    return view('article', { class: 'comment-thread-card', 'aria-label': item.author, 'data-comment-id': item.id, 'data-resolved': Boolean(item.resolved) },
      view('div', { class: 'comment-thread-meta' },
        view('span', { class: 'comment-thread-avatar', 'aria-hidden': 'true' }, shortInitials(item.author, item.initials)),
        view('span', { class: 'comment-thread-author' }, item.author),
        item.authorRole && view('span', { class: 'comment-thread-role' }, item.authorRole),
        item.time && view(item.dateTime ? 'time' : 'span', { class: 'comment-thread-time', datetime: item.dateTime }, item.time),
        item.edited && view('span', { class: 'comment-thread-edited' }, `(${labels.edited})`),
        item.resolved && badge()),
      view('p', { class: 'comment-thread-text' }, linkedText(item.body)),
      actions.length > 0 && view('div', { class: 'comment-thread-actions' }, actions),
      replying && this.form(item.id, labels, labels.replyInputLabel(item.author)))
  }

  private form(key: string, labels: CommentThreadLabels, name: string): ViewElement {
    const isRoot = key === ROOT
    const { text = '', error, posting = false } = this.drafts.get(key) ?? {}
    const errorId = this.idPrefix && `${this.idPrefix}-${isRoot ? 'root' : 'reply'}-error`
    return view('form', {
      key: `form-${key}`,
      class: isRoot ? 'comment-thread-form comment-thread-root-form' : 'comment-thread-form',
      novalidate: true,
      'data-comment-root-form': isRoot,
      'data-comment-reply-form': isRoot ? undefined : key,
    },
    view('textarea', {
      class: 'comment-thread-input',
      rows: 2,
      value: text,
      placeholder: isRoot ? labels.commentPlaceholder : labels.replyPlaceholder,
      readonly: posting,
      'aria-label': name,
      'aria-invalid': error ? 'true' : undefined,
      'aria-describedby': error ? errorId : undefined,
      'data-comment-root-input': isRoot,
      'data-comment-reply-input': !isRoot,
    }),
    view('p', { class: 'comment-thread-error', id: errorId, role: 'alert' }, error),
    view('div', { class: 'comment-thread-form-actions' },
      // Not `disabled`, because that would drop focus while the comment is being saved.
      view('button', { type: 'submit', class: 'comment-thread-submit', 'aria-disabled': posting ? 'true' : undefined },
        posting ? labels.posting : isRoot ? labels.submitComment : labels.submitReply),
      !isRoot && view('button', {
        type: 'button', class: 'comment-thread-btn', 'aria-disabled': posting ? 'true' : undefined, 'data-comment-cancel-reply': true,
      }, labels.cancel)))
  }
}
