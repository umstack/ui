export interface CommentItem {
  id: string
  author: string
  authorRole?: string
  initials?: string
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
  edited: string
  repliesCount: (count: number) => string
  hideReplies: (count: number) => string
  threadCount: (count: number) => string
  resolvedAnnouncement: string
  reopenedAnnouncement: string
  replyPostedAnnouncement: string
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
  readOnly?: boolean
  disabled?: boolean
  labels?: Partial<CommentThreadLabels>
  onReply?: (event: CommentReplyEvent) => void
  onResolveChange?: (event: CommentResolveEvent) => void
  onDelete?: (commentId: string) => void
}

export interface CommentCounts {
  total: number
  resolved: number
  unresolved: number
}

const defaultLabels: CommentThreadLabels = {
  thread: 'Comment thread',
  empty: 'No comments yet',
  resolvedBadge: 'Resolved',
  resolveThread: 'Resolve',
  reopenThread: 'Reopen',
  resolveComment: 'Mark resolved',
  reopenComment: 'Reopen',
  showResolved: 'Show resolved',
  hideResolved: 'Hide resolved',
  reply: 'Reply',
  deleteComment: 'Delete',
  cancel: 'Cancel',
  submitReply: 'Post reply',
  submitComment: 'Add comment',
  replyPlaceholder: 'Write a reply…',
  commentPlaceholder: 'Add a comment…',
  replyInputLabel: author => `Reply to ${author}`,
  newCommentLabel: 'Write a comment',
  emptyError: 'Enter a comment before posting.',
  edited: 'Edited',
  repliesCount: count => (count === 1 ? '1 reply' : `${count} replies`),
  hideReplies: count => (count === 1 ? 'Hide 1 reply' : `Hide ${count} replies`),
  threadCount: count => (count === 1 ? '1 comment' : `${count} comments`),
  resolvedAnnouncement: 'Thread marked as resolved.',
  reopenedAnnouncement: 'Thread reopened.',
  replyPostedAnnouncement: 'Comment posted.',
}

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

function initialsFrom(author: string, explicit?: string): string {
  if (explicit) return explicit.slice(0, 3)
  const parts = author.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return '?'
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase()
  return `${parts[0]![0] ?? ''}${parts[1]![0] ?? ''}`.toUpperCase()
}

/** Framework-independent controller rendering an accessible threaded comment discussion with replies and resolved state. */
export class CommentThreadController {
  private readonly root: HTMLElement
  private readonly readOptions: () => CommentThreadOptions
  private connected = false
  private abort: AbortController | undefined
  private internalResolved: boolean | undefined
  private showResolvedBody = false
  private collapsedBranches = new Set<string>()
  private replyingTo: string | null = null
  private replyDraft = ''
  private replyError = ''
  private rootDraft = ''
  private rootError = ''
  private announcement = ''

  private headerEl: HTMLDivElement | undefined
  private bodyEl: HTMLDivElement | undefined
  private statusEl: HTMLParagraphElement | undefined

  constructor(root: HTMLElement, readOptions: () => CommentThreadOptions) {
    this.root = root
    this.readOptions = readOptions
  }

  connect() {
    if (this.connected) return
    this.connected = true
    this.abort = new AbortController()
    const options = this.readOptions()
    if (this.internalResolved === undefined) {
      this.internalResolved = Boolean(options.defaultResolved)
    }
    this.buildShell()
    this.sync()
  }

  disconnect() {
    if (!this.connected) return
    this.connected = false
    this.abort?.abort()
    this.abort = undefined
  }

  sync() {
    if (!this.connected) return
    this.render(this.readOptions())
  }

  private labels(options: CommentThreadOptions): CommentThreadLabels {
    return options.labels ? { ...defaultLabels, ...options.labels } : defaultLabels
  }

  private isResolved(options: CommentThreadOptions): boolean {
    return options.resolved !== undefined ? options.resolved : Boolean(this.internalResolved)
  }

  private buildShell() {
    const signal = this.abort!.signal
    this.root.replaceChildren()

    const header = document.createElement('div')
    header.className = 'comment-thread-header'
    header.addEventListener('click', event => this.onHeaderClick(event), { signal })

    const body = document.createElement('div')
    body.className = 'comment-thread-body'
    body.addEventListener('click', event => this.onBodyClick(event), { signal })
    body.addEventListener('submit', event => this.onFormSubmit(event), { signal })
    body.addEventListener('input', event => this.onInput(event), { signal })
    body.addEventListener('keydown', event => this.onKeyDown(event), { signal })

    const status = document.createElement('p')
    status.className = 'comment-thread-status'
    status.setAttribute('role', 'status')
    status.setAttribute('aria-live', 'polite')

    this.headerEl = header
    this.bodyEl = body
    this.statusEl = status
    this.root.append(header, body, status)
  }

  private announce(message: string) {
    this.announcement = message
    if (this.statusEl) this.statusEl.textContent = message
  }

  private onHeaderClick(event: MouseEvent) {
    const target = event.target as HTMLElement | null
    if (!target) return
    const options = this.readOptions()
    const labels = this.labels(options)

    if (target.closest('[data-comment-resolve-thread]')) {
      if (options.disabled || options.readOnly) return
      const next = !this.isResolved(options)
      if (options.resolved === undefined) this.internalResolved = next
      if (next) this.showResolvedBody = false
      this.announce(next ? labels.resolvedAnnouncement : labels.reopenedAnnouncement)
      options.onResolveChange?.({ resolved: next, commentId: null })
      this.render(options)
      this.headerEl?.querySelector<HTMLButtonElement>('[data-comment-resolve-thread]')?.focus()
      return
    }

    if (target.closest('[data-comment-toggle-resolved]')) {
      this.showResolvedBody = !this.showResolvedBody
      this.render(options)
      this.headerEl?.querySelector<HTMLButtonElement>('[data-comment-toggle-resolved]')?.focus()
    }
  }

  private onBodyClick(event: MouseEvent) {
    const target = event.target as HTMLElement | null
    if (!target) return
    const options = this.readOptions()
    const labels = this.labels(options)

    const toggleBtn = target.closest<HTMLButtonElement>('[data-comment-toggle-replies]')
    if (toggleBtn) {
      const id = toggleBtn.dataset.commentToggleReplies!
      if (this.collapsedBranches.has(id)) this.collapsedBranches.delete(id)
      else this.collapsedBranches.add(id)
      this.render(options)
      this.bodyEl?.querySelector<HTMLButtonElement>(`[data-comment-toggle-replies="${CSS.escape(id)}"]`)?.focus()
      return
    }

    const replyBtn = target.closest<HTMLButtonElement>('[data-comment-reply]')
    if (replyBtn && !options.disabled && !options.readOnly) {
      const id = replyBtn.dataset.commentReply!
      this.replyingTo = this.replyingTo === id ? null : id
      this.replyDraft = ''
      this.replyError = ''
      this.render(options)
      if (this.replyingTo) {
        this.bodyEl?.querySelector<HTMLTextAreaElement>('[data-comment-reply-input]')?.focus()
      }
      return
    }

    const cancelBtn = target.closest<HTMLButtonElement>('[data-comment-cancel-reply]')
    if (cancelBtn) {
      const prevId = this.replyingTo
      this.replyingTo = null
      this.replyDraft = ''
      this.replyError = ''
      this.render(options)
      if (prevId) {
        this.bodyEl?.querySelector<HTMLButtonElement>(`[data-comment-reply="${CSS.escape(prevId)}"]`)?.focus()
      }
      return
    }

    const resolveBtn = target.closest<HTMLButtonElement>('[data-comment-resolve-item]')
    if (resolveBtn && !options.disabled && !options.readOnly) {
      const id = resolveBtn.dataset.commentResolveItem!
      const next = resolveBtn.dataset.commentNextResolved === 'true'
      this.announce(next ? labels.resolvedAnnouncement : labels.reopenedAnnouncement)
      options.onResolveChange?.({ resolved: next, commentId: id })
      return
    }

    const deleteBtn = target.closest<HTMLButtonElement>('[data-comment-delete]')
    if (deleteBtn && !options.disabled && !options.readOnly) {
      const id = deleteBtn.dataset.commentDelete!
      options.onDelete?.(id)
    }
  }

  private onInput(event: Event) {
    const target = event.target as HTMLTextAreaElement | null
    if (!target) return
    if (target.dataset.commentReplyInput !== undefined) {
      this.replyDraft = target.value
      if (this.replyError && target.value.trim()) {
        this.replyError = ''
        const err = target.closest('form')?.querySelector<HTMLElement>('.comment-thread-error')
        if (err) err.textContent = ''
      }
    } else if (target.dataset.commentRootInput !== undefined) {
      this.rootDraft = target.value
      if (this.rootError && target.value.trim()) {
        this.rootError = ''
        const err = target.closest('form')?.querySelector<HTMLElement>('.comment-thread-error')
        if (err) err.textContent = ''
      }
    }
  }

  private onKeyDown(event: KeyboardEvent) {
    const target = event.target as HTMLElement | null
    if (!target) return
    if (event.key === 'Escape' && target.closest('[data-comment-reply-form]')) {
      event.preventDefault()
      const prevId = this.replyingTo
      this.replyingTo = null
      this.replyDraft = ''
      this.replyError = ''
      this.render(this.readOptions())
      if (prevId) {
        this.bodyEl?.querySelector<HTMLButtonElement>(`[data-comment-reply="${CSS.escape(prevId)}"]`)?.focus()
      }
      return
    }
    if ((event.ctrlKey || event.metaKey) && event.key === 'Enter' && target instanceof HTMLTextAreaElement) {
      const form = target.closest('form')
      if (form) {
        event.preventDefault()
        form.requestSubmit()
      }
    }
  }

  private onFormSubmit(event: SubmitEvent) {
    const form = event.target as HTMLFormElement | null
    if (!form) return
    event.preventDefault()
    const options = this.readOptions()
    if (options.disabled || options.readOnly) return
    const labels = this.labels(options)

    if (form.dataset.commentReplyForm !== undefined) {
      const parentId = form.dataset.commentReplyForm!
      const body = this.replyDraft.trim()
      if (!body) {
        this.replyError = labels.emptyError
        this.render(options)
        this.bodyEl?.querySelector<HTMLTextAreaElement>('[data-comment-reply-input]')?.focus()
        return
      }
      this.replyingTo = null
      this.replyDraft = ''
      this.replyError = ''
      this.announce(labels.replyPostedAnnouncement)
      options.onReply?.({ parentId, body })
      this.render(options)
      this.bodyEl?.querySelector<HTMLButtonElement>(`[data-comment-reply="${CSS.escape(parentId)}"]`)?.focus()
      return
    }

    if (form.dataset.commentRootForm !== undefined) {
      const body = this.rootDraft.trim()
      if (!body) {
        this.rootError = labels.emptyError
        this.render(options)
        this.bodyEl?.querySelector<HTMLTextAreaElement>('[data-comment-root-input]')?.focus()
        return
      }
      this.rootDraft = ''
      this.rootError = ''
      this.announce(labels.replyPostedAnnouncement)
      options.onReply?.({ parentId: null, body })
      this.render(options)
      this.bodyEl?.querySelector<HTMLTextAreaElement>('[data-comment-root-input]')?.focus()
    }
  }

  private render(options: CommentThreadOptions) {
    const labels = this.labels(options)
    const resolved = this.isResolved(options)
    const collapseWhenResolved = options.collapseWhenResolved ?? true
    const counts = countComments(options.comments ?? [])
    const interactive = !options.disabled && !options.readOnly

    if (resolved) this.root.dataset.resolved = 'true'
    else delete this.root.dataset.resolved
    if (options.disabled) this.root.dataset.disabled = 'true'
    else delete this.root.dataset.disabled

    const ariaLabel = options.label ?? this.root.getAttribute('aria-label') ?? labels.thread
    if (!this.root.hasAttribute('aria-labelledby')) {
      this.root.setAttribute('aria-label', ariaLabel)
    }

    const header = this.headerEl!
    header.replaceChildren()

    const metaWrap = document.createElement('div')
    metaWrap.className = 'comment-thread-header-meta'
    const countSpan = document.createElement('span')
    countSpan.className = 'comment-thread-count'
    countSpan.textContent = labels.threadCount(counts.total)
    metaWrap.append(countSpan)

    if (resolved) {
      const badge = document.createElement('span')
      badge.className = 'comment-thread-resolved-badge'
      badge.textContent = `✓ ${labels.resolvedBadge}`
      metaWrap.append(badge)
    }

    const headerActions = document.createElement('div')
    headerActions.className = 'comment-thread-header-actions'

    if (resolved && collapseWhenResolved) {
      const toggleRes = document.createElement('button')
      toggleRes.type = 'button'
      toggleRes.className = 'comment-thread-btn'
      toggleRes.dataset.commentToggleResolved = 'true'
      toggleRes.setAttribute('aria-expanded', String(this.showResolvedBody))
      toggleRes.textContent = this.showResolvedBody ? labels.hideResolved : labels.showResolved
      headerActions.append(toggleRes)
    }

    if (interactive) {
      const resolveBtn = document.createElement('button')
      resolveBtn.type = 'button'
      resolveBtn.className = 'comment-thread-btn'
      resolveBtn.dataset.commentResolveThread = 'true'
      resolveBtn.setAttribute('aria-pressed', String(resolved))
      resolveBtn.textContent = resolved ? labels.reopenThread : labels.resolveThread
      headerActions.append(resolveBtn)
    }

    header.append(metaWrap, headerActions)

    const bodyEl = this.bodyEl!
    bodyEl.replaceChildren()
    const bodyCollapsed = resolved && collapseWhenResolved && !this.showResolvedBody
    bodyEl.hidden = bodyCollapsed
    if (bodyCollapsed) {
      if (this.statusEl && this.statusEl.textContent !== this.announcement) {
        this.statusEl.textContent = this.announcement
      }
      return
    }

    const seen = new Set<string>()
    const renderList = (items: readonly CommentItem[], depth: number): HTMLOListElement => {
      const ol = document.createElement('ol')
      ol.className = depth === 0 ? 'comment-thread-list' : 'comment-thread-replies'
      ol.setAttribute('role', 'list')

      for (const item of items) {
        if (!item || typeof item.id !== 'string' || !item.id || seen.has(item.id)) continue
        seen.add(item.id)

        const li = document.createElement('li')
        li.className = 'comment-thread-item'
        li.dataset.depth = String(Math.min(depth, 4))

        const article = document.createElement('article')
        article.className = 'comment-thread-card'
        article.dataset.commentId = item.id
        if (item.resolved) article.dataset.resolved = 'true'

        const top = document.createElement('div')
        top.className = 'comment-thread-meta'

        const avatar = document.createElement('span')
        avatar.className = 'comment-thread-avatar'
        avatar.setAttribute('aria-hidden', 'true')
        avatar.textContent = initialsFrom(item.author, item.initials)

        const authorEl = document.createElement('span')
        authorEl.className = 'comment-thread-author'
        authorEl.textContent = item.author

        top.append(avatar, authorEl)

        if (item.authorRole) {
          const role = document.createElement('span')
          role.className = 'comment-thread-role'
          role.textContent = item.authorRole
          top.append(role)
        }

        if (item.time) {
          const time = document.createElement('time')
          time.className = 'comment-thread-time'
          if (item.dateTime) time.dateTime = item.dateTime
          time.textContent = item.time
          top.append(time)
        }

        if (item.edited) {
          const edited = document.createElement('span')
          edited.className = 'comment-thread-edited'
          edited.textContent = `(${labels.edited})`
          top.append(edited)
        }

        if (item.resolved) {
          const badge = document.createElement('span')
          badge.className = 'comment-thread-resolved-badge'
          badge.textContent = `✓ ${labels.resolvedBadge}`
          top.append(badge)
        }

        const content = document.createElement('p')
        content.className = 'comment-thread-text'
        content.textContent = item.body

        const actions = document.createElement('div')
        actions.className = 'comment-thread-actions'

        const canInteract = interactive && !item.disabled
        if (canInteract) {
          const replyBtn = document.createElement('button')
          replyBtn.type = 'button'
          replyBtn.className = 'comment-thread-action'
          replyBtn.dataset.commentReply = item.id
          replyBtn.setAttribute('aria-expanded', String(this.replyingTo === item.id))
          replyBtn.textContent = labels.reply
          actions.append(replyBtn)

          if (options.allowCommentResolve) {
            const resBtn = document.createElement('button')
            resBtn.type = 'button'
            resBtn.className = 'comment-thread-action'
            resBtn.dataset.commentResolveItem = item.id
            resBtn.dataset.commentNextResolved = String(!item.resolved)
            resBtn.textContent = item.resolved ? labels.reopenComment : labels.resolveComment
            actions.append(resBtn)
          }

          if (options.onDelete) {
            const delBtn = document.createElement('button')
            delBtn.type = 'button'
            delBtn.className = 'comment-thread-action comment-thread-delete'
            delBtn.dataset.commentDelete = item.id
            delBtn.textContent = labels.deleteComment
            actions.append(delBtn)
          }
        }

        const replyList = item.replies ?? []
        const isBranchCollapsed = this.collapsedBranches.has(item.id)
        if (replyList.length > 0) {
          const toggle = document.createElement('button')
          toggle.type = 'button'
          toggle.className = 'comment-thread-action'
          toggle.dataset.commentToggleReplies = item.id
          toggle.setAttribute('aria-expanded', String(!isBranchCollapsed))
          toggle.textContent = isBranchCollapsed ? labels.repliesCount(replyList.length) : labels.hideReplies(replyList.length)
          actions.append(toggle)
        }

        article.append(top, content)
        if (actions.childElementCount > 0) article.append(actions)

        if (canInteract && this.replyingTo === item.id) {
          const form = document.createElement('form')
          form.className = 'comment-thread-form'
          form.dataset.commentReplyForm = item.id
          form.noValidate = true

          const textarea = document.createElement('textarea')
          textarea.className = 'comment-thread-input'
          textarea.rows = 2
          textarea.dataset.commentReplyInput = 'true'
          textarea.placeholder = labels.replyPlaceholder
          textarea.setAttribute('aria-label', labels.replyInputLabel(item.author))
          textarea.value = this.replyDraft
          if (this.replyError) textarea.setAttribute('aria-invalid', 'true')

          const err = document.createElement('p')
          err.className = 'comment-thread-error'
          err.setAttribute('role', 'alert')
          err.textContent = this.replyError

          const formActions = document.createElement('div')
          formActions.className = 'comment-thread-form-actions'
          const submit = document.createElement('button')
          submit.type = 'submit'
          submit.className = 'comment-thread-submit'
          submit.textContent = labels.submitReply
          const cancel = document.createElement('button')
          cancel.type = 'button'
          cancel.className = 'comment-thread-btn'
          cancel.dataset.commentCancelReply = 'true'
          cancel.textContent = labels.cancel
          formActions.append(submit, cancel)

          form.append(textarea, err, formActions)
          article.append(form)
        }

        li.append(article)

        if (replyList.length > 0 && !isBranchCollapsed) {
          const nested = renderList(replyList, depth + 1)
          if (nested.childElementCount > 0) li.append(nested)
        }

        ol.append(li)
      }

      return ol
    }

    if ((options.comments ?? []).length === 0) {
      const empty = document.createElement('p')
      empty.className = 'comment-thread-empty'
      empty.textContent = labels.empty
      bodyEl.append(empty)
    } else {
      bodyEl.append(renderList(options.comments, 0))
    }

    if (interactive && (options.allowNewComment ?? true)) {
      const rootForm = document.createElement('form')
      rootForm.className = 'comment-thread-form comment-thread-root-form'
      rootForm.dataset.commentRootForm = 'true'
      rootForm.noValidate = true

      const textarea = document.createElement('textarea')
      textarea.className = 'comment-thread-input'
      textarea.rows = 2
      textarea.dataset.commentRootInput = 'true'
      textarea.placeholder = labels.commentPlaceholder
      textarea.setAttribute('aria-label', labels.newCommentLabel)
      textarea.value = this.rootDraft
      if (this.rootError) textarea.setAttribute('aria-invalid', 'true')

      const err = document.createElement('p')
      err.className = 'comment-thread-error'
      err.setAttribute('role', 'alert')
      err.textContent = this.rootError

      const formActions = document.createElement('div')
      formActions.className = 'comment-thread-form-actions'
      const submit = document.createElement('button')
      submit.type = 'submit'
      submit.className = 'comment-thread-submit'
      submit.textContent = labels.submitComment
      formActions.append(submit)

      rootForm.append(textarea, err, formActions)
      bodyEl.append(rootForm)
    }

    if (this.statusEl && this.statusEl.textContent !== this.announcement) {
      this.statusEl.textContent = this.announcement
    }
  }
}
