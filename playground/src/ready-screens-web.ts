import type { UmBarChart, UmChatMessage, UmChatMessageList, UmDonutChart, UmLineChart, UmTreeView } from '@umstack/web'
import type { Locale } from './i18n'
import {
  applyApprovalDecision,
  areSettingsEqual,
  computeOnboardingProgress,
  computeReportTotals,
  countEnabledNotifications,
  filterAndPaginateCourses,
  filterAuditEvents,
  filterFilesByFolderAndQuery,
  getApprovalsData,
  getAuditLogData,
  getAuthCopy,
  getChatScreenData,
  getDashboardData,
  getDetailData,
  getFilesData,
  getListData,
  getMembersData,
  getNotificationsData,
  getOnboardingData,
  getReportData,
  getScreenChromeCopy,
  getSettingsData,
  serializeAuditCsv,
  toggleNotificationCell,
  validateAuthSubmission,
  validateNewInvite,
  type ApprovalRequest,
  type AuthMode,
  type DashboardPeriod,
  type ManagedFile,
  type MemberRole,
  type NotificationChannel,
  type NotificationPreferenceRow,
  type OnboardingStep,
  type ReadyScreenSlug,
  type ReportPeriod,
  type ScreenChatMessage,
  type ScreenViewState,
  type SettingsValues,
  type TeamInvite,
  type TeamMember,
} from './ready-screens-data'

export interface ReadyScreenMountOptions {
  readonly locale: Locale
  readonly viewState: ScreenViewState
  readonly onRequestState: (next: ScreenViewState) => void
}

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  attrs?: Record<string, string | boolean | undefined>,
  ...children: (Node | string | null | undefined)[]
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag)
  if (attrs) {
    for (const [key, value] of Object.entries(attrs)) {
      if (value === undefined || value === false) continue
      node.setAttribute(key, value === true ? '' : value)
    }
  }
  for (const child of children) {
    if (child !== null && child !== undefined) node.append(child)
  }
  return node
}

function umEl(
  tag: string,
  attrs?: Record<string, string | boolean | undefined>,
  ...children: (Node | string | null | undefined)[]
): HTMLElement {
  const node = document.createElement(tag)
  if (attrs) {
    for (const [key, value] of Object.entries(attrs)) {
      if (value === undefined || value === false) continue
      node.setAttribute(key, value === true ? '' : value)
    }
  }
  for (const child of children) {
    if (child !== null && child !== undefined) node.append(child)
  }
  return node
}

function setChildren(parent: HTMLElement, ...children: (Node | string | null | undefined)[]) {
  parent.replaceChildren(...children.filter((c): c is Node | string => c !== null && c !== undefined))
}

function renderSharedFallback(
  screen: HTMLElement,
  state: ScreenViewState,
  locale: Locale,
  emptyTitle: string,
  emptyDescription: string,
  onRequestState: (next: ScreenViewState) => void,
): boolean {
  const chrome = getScreenChromeCopy(locale)
  if (state === 'loading') {
    screen.setAttribute('aria-busy', 'true')
    const box = el('div', { class: 'rs-skeleton-stack', role: 'status' },
      el('div', { class: 'rs-actions' },
        umEl('um-spinner', { size: 'sm', color: 'primary', label: chrome.loadingText }),
        el('span', { class: 'rs-status' }, chrome.loadingText),
      ),
      umEl('um-skeleton', { style: 'block-size: 3rem; inline-size: 100%; border-radius: var(--um-radius-medium)' }),
      umEl('um-skeleton', { style: 'block-size: 6rem; inline-size: 100%; border-radius: var(--um-radius-medium)' }),
      umEl('um-skeleton', { style: 'block-size: 4rem; inline-size: 80%; border-radius: var(--um-radius-medium)' }),
    )
    screen.append(box)
    return true
  }
  screen.removeAttribute('aria-busy')
  if (state === 'error') {
    const retryBtn = umEl('um-button', { color: 'danger', variant: 'flat', size: 'sm', 'data-action': 'retry' }, chrome.retryAction)
    retryBtn.addEventListener('click', () => onRequestState('ready'))
    const alert = umEl('um-alert', { color: 'danger', variant: 'flat', title: chrome.errorTitle }, chrome.errorDescription)
    screen.append(alert, el('div', { class: 'rs-actions' }, retryBtn))
    return true
  }
  if (state === 'empty') {
    const restoreBtn = umEl('um-button', { slot: 'action', color: 'primary', variant: 'flat', 'data-action': 'restore' }, chrome.emptyRestoreAction)
    restoreBtn.addEventListener('click', () => onRequestState('ready'))
    const empty = umEl('um-empty-state', { title: emptyTitle, description: emptyDescription, 'heading-level': '3' }, restoreBtn)
    screen.append(empty)
    return true
  }
  return false
}

function renderHeader(title: string, subtitle: string, trailing?: Node[]): HTMLElement {
  const header = el('header', { class: 'rs-header' },
    el('div', { class: 'rs-header__text' },
      el('h3', { class: 'rs-title' }, title),
      el('p', { class: 'rs-subtitle' }, subtitle),
    ),
  )
  if (trailing?.length) header.append(el('div', { class: 'rs-actions' }, ...trailing))
  return header
}

function statusChipColor(status: string): string {
  if (status === 'active' || status === 'approved' || status === 'info') return 'success'
  if (status === 'draft' || status === 'pending' || status === 'warning' || status === 'changes') return 'warning'
  if (status === 'danger' || status === 'rejected') return 'danger'
  return 'default'
}

/* ── 695: Auth Screen ───────────────────────────────────── */

function mountAuth(container: HTMLElement, options: ReadyScreenMountOptions): () => void {
  const copy = getAuthCopy(options.locale)
  const screen = el('section', { class: 'rs-screen', 'data-screen': 'screen-auth', 'aria-label': copy.title })
  container.replaceChildren(screen)
  if (renderSharedFallback(screen, options.viewState, options.locale, copy.emptyTitle, copy.emptyDescription, options.onRequestState)) {
    return () => { container.replaceChildren() }
  }

  let mode: AuthMode = 'signin'
  let email = copy.emailPlaceholder
  let name = ''
  let password = ''
  let confirmPassword = ''
  let otp = ''
  let feedback = ''
  let isError = false

  const host = el('div', { class: 'rs-card rs-card--narrow' })
  screen.append(renderHeader(copy.title, copy.subtitle), host)

  const render = () => {
    const tabBar = el('div', { class: 'rs-tabs-bar', role: 'tablist', 'aria-label': copy.title })
    for (const key of ['signin', 'signup', 'reset', 'code'] as const) {
      const btn = el('button', {
        type: 'button',
        role: 'tab',
        class: 'rs-tab-btn',
        'aria-selected': String(mode === key),
        'data-auth-mode': key,
      }, copy.tabs[key])
      btn.addEventListener('click', () => {
        mode = key
        feedback = ''
        isError = false
        render()
      })
      tabBar.append(btn)
    }

    const form = el('form', { class: 'rs-form', novalidate: true })
    if (mode === 'signup') {
      const nameInput = el('input', { class: 'rs-input', name: 'name', type: 'text', placeholder: copy.namePlaceholder, value: name }) as HTMLInputElement
      nameInput.addEventListener('input', () => { name = nameInput.value })
      form.append(el('label', { class: 'rs-field' }, el('span', { class: 'rs-field__label' }, copy.nameLabel), nameInput))
    }

    if (mode !== 'code') {
      const emailInput = el('input', { class: 'rs-input', name: 'email', type: 'email', placeholder: copy.emailPlaceholder, value: email }) as HTMLInputElement
      emailInput.addEventListener('input', () => { email = emailInput.value })
      form.append(el('label', { class: 'rs-field' }, el('span', { class: 'rs-field__label' }, copy.emailLabel), emailInput))

      const passInput = el('input', { class: 'rs-input', name: 'password', type: 'password', autocomplete: 'off', value: password }) as HTMLInputElement
      passInput.addEventListener('input', () => { password = passInput.value })
      form.append(el('label', { class: 'rs-field' }, el('span', { class: 'rs-field__label' }, copy.passwordLabel), passInput))
    }

    if (mode === 'reset') {
      const confirmInput = el('input', { class: 'rs-input', name: 'confirmPassword', type: 'password', autocomplete: 'off', value: confirmPassword }) as HTMLInputElement
      confirmInput.addEventListener('input', () => { confirmPassword = confirmInput.value })
      form.append(el('label', { class: 'rs-field' }, el('span', { class: 'rs-field__label' }, copy.confirmPasswordLabel), confirmInput))
    }

    if (mode === 'signin') {
      form.append(umEl('um-checkbox', { name: 'remember', color: 'primary' }, copy.rememberLabel))
    }

    if (mode === 'code') {
      const otpInput = el('input', {
        class: 'rs-input',
        name: 'otp',
        type: 'text',
        inputmode: 'numeric',
        maxlength: '6',
        placeholder: '482910',
        value: otp,
      }) as HTMLInputElement
      otpInput.addEventListener('input', () => { otp = otpInput.value })
      form.append(
        el('label', { class: 'rs-field' },
          el('span', { class: 'rs-field__label' }, copy.otpLabel),
          otpInput,
          el('span', { class: 'rs-meta' }, copy.otpHint),
        ),
        umEl('um-input-otp', { length: '6', value: otp, 'aria-label': copy.otpLabel }),
      )
    }

    const submit = umEl('um-button', { type: 'submit', color: 'primary', variant: 'solid', 'full-width': true }, copy.submitLabels[mode])
    form.append(submit)
    form.addEventListener('submit', event => {
      event.preventDefault()
      const result = validateAuthSubmission({ mode, email, name, password, confirmPassword, otp }, options.locale)
      isError = !result.valid
      feedback = result.message
      render()
    })

    const feedbackNode = feedback
      ? umEl('um-alert', { color: isError ? 'danger' : 'success', variant: 'flat', role: isError ? 'alert' : 'status' }, feedback)
      : el('p', { class: 'rs-meta', role: 'status', 'aria-live': 'polite' }, '')

    host.replaceChildren(tabBar, form, feedbackNode)
  }

  render()
  return () => { container.replaceChildren() }
}

/* ── 696: Filterable List ───────────────────────────────── */

function mountList(container: HTMLElement, options: ReadyScreenMountOptions): () => void {
  const { copy, items } = getListData(options.locale)
  const screen = el('section', { class: 'rs-screen', 'data-screen': 'screen-list', 'aria-label': copy.title })
  container.replaceChildren(screen)
  if (renderSharedFallback(screen, options.viewState, options.locale, copy.emptyTitle, copy.emptyDescription, options.onRequestState)) {
    return () => { container.replaceChildren() }
  }

  const departments = [...new Set(items.map(item => item.department))]
  let query = ''
  let status = 'all'
  let department = 'all'
  let page = 1
  const pageSize = 4

  const controls = el('div', { class: 'rs-grid rs-grid--auto' })
  const search = el('input', {
    class: 'rs-input',
    type: 'search',
    placeholder: copy.searchPlaceholder,
    'aria-label': copy.searchLabel,
  }) as HTMLInputElement
  const statusSelect = el('select', { class: 'rs-select', 'aria-label': copy.statusLabel },
    el('option', { value: 'all' }, copy.allOption),
    ...(['active', 'draft', 'archived'] as const).map(key => el('option', { value: key }, copy.statuses[key])),
  ) as HTMLSelectElement
  const deptSelect = el('select', { class: 'rs-select', 'aria-label': copy.departmentLabel },
    el('option', { value: 'all' }, copy.allOption),
    ...departments.map(dept => el('option', { value: dept }, dept)),
  ) as HTMLSelectElement

  controls.append(
    el('label', { class: 'rs-field' }, el('span', { class: 'rs-field__label' }, copy.searchLabel), search),
    el('label', { class: 'rs-field' }, el('span', { class: 'rs-field__label' }, copy.statusLabel), statusSelect),
    el('label', { class: 'rs-field' }, el('span', { class: 'rs-field__label' }, copy.departmentLabel), deptSelect),
  )

  const summary = el('p', { class: 'rs-status', role: 'status', 'aria-live': 'polite' })
  const body = el('div', { class: 'rs-grid' })
  screen.append(renderHeader(copy.title, copy.subtitle), controls, summary, body)

  const render = () => {
    const result = filterAndPaginateCourses(items, { query, status, department, page, pageSize })
    page = result.page
    summary.textContent = copy.summary(result.filtered.length, items.length)

    if (result.filtered.length === 0) {
      const clearBtn = umEl('um-button', { slot: 'action', color: 'primary', variant: 'flat', size: 'sm' }, copy.clearFilters)
      clearBtn.addEventListener('click', () => {
        query = ''
        status = 'all'
        department = 'all'
        page = 1
        search.value = ''
        statusSelect.value = 'all'
        deptSelect.value = 'all'
        render()
      })
      body.replaceChildren(umEl('um-empty-state', { title: copy.noMatchesTitle, description: copy.noMatchesDescription, size: 'compact', 'heading-level': '4' }, clearBtn))
      return
    }

    const table = el('table', { class: 'rs-table' },
      el('thead', undefined, el('tr', undefined,
        el('th', { scope: 'col' }, copy.columns.course),
        el('th', { scope: 'col' }, copy.columns.department),
        el('th', { scope: 'col' }, copy.columns.instructor),
        el('th', { scope: 'col' }, copy.columns.enrolled),
        el('th', { scope: 'col' }, copy.columns.status),
      )),
      el('tbody', undefined, ...result.pageItems.map(item =>
        el('tr', undefined,
          el('td', undefined, el('strong', undefined, item.title), el('div', { class: 'rs-meta' }, item.code)),
          el('td', undefined, item.department),
          el('td', undefined, item.instructor),
          el('td', undefined, String(item.enrolled)),
          el('td', undefined, umEl('um-chip', { size: 'sm', variant: 'flat', color: statusChipColor(item.status) }, copy.statuses[item.status])),
        ),
      )),
    )

    const pagination = umEl('um-pagination', {
      total: String(result.totalPages),
      page: String(result.page),
      'show-controls': true,
      color: 'primary',
      label: copy.title,
    })
    pagination.addEventListener('um-change', event => {
      const nextPage = (event as CustomEvent<{ page: number }>).detail?.page
      if (typeof nextPage === 'number') {
        page = nextPage
        render()
      }
    })
    body.replaceChildren(el('div', { class: 'rs-table-wrap' }, table), pagination)
  }

  search.addEventListener('input', () => { query = search.value; page = 1; render() })
  statusSelect.addEventListener('change', () => { status = statusSelect.value; page = 1; render() })
  deptSelect.addEventListener('change', () => { department = deptSelect.value; page = 1; render() })
  render()
  return () => { container.replaceChildren() }
}

/* ── 697: Detail Page ───────────────────────────────────── */

function mountDetail(container: HTMLElement, options: ReadyScreenMountOptions): () => void {
  const data = getDetailData(options.locale)
  const screen = el('section', { class: 'rs-screen', 'data-screen': 'screen-detail', 'aria-label': data.title })
  container.replaceChildren(screen)
  if (renderSharedFallback(screen, options.viewState, options.locale, data.emptyTitle, data.emptyDescription, options.onRequestState)) {
    return () => { container.replaceChildren() }
  }

  let archived = false
  let activeTab: 'overview' | 'history' | 'notes' = 'overview'
  let notes = [...data.initialNotes]
  let draftNote = ''
  let feedback = ''
  let noteError = ''

  const render = () => {
    const crumbs = umEl('um-breadcrumbs', { size: 'sm' },
      ...data.breadcrumbs.map((label, index) =>
        umEl('um-breadcrumb-item', { 'is-current': index === data.breadcrumbs.length - 1 }, label),
      ),
    )

    const publishBtn = umEl('um-button', { color: 'primary', size: 'sm' }, data.primaryAction)
    publishBtn.addEventListener('click', () => {
      feedback = data.publishedFeedback
      render()
    })
    const toggleArchiveBtn = umEl('um-button', { color: archived ? 'success' : 'danger', variant: 'flat', size: 'sm' }, archived ? data.restoreAction : data.archiveAction)
    toggleArchiveBtn.addEventListener('click', () => {
      archived = !archived
      feedback = data.archivedFeedback
      render()
    })
    const badge = umEl('um-chip', { color: archived ? 'default' : 'success', variant: 'flat', size: 'sm' }, archived ? data.statusArchived : data.statusActive)

    const tabs = el('div', { class: 'rs-tabs-bar', role: 'tablist', 'aria-label': data.title })
    for (const key of ['overview', 'history', 'notes'] as const) {
      const tab = el('button', {
        type: 'button',
        role: 'tab',
        class: 'rs-tab-btn',
        'aria-selected': String(activeTab === key),
        'data-detail-tab': key,
      }, data.tabs[key])
      tab.addEventListener('click', () => {
        activeTab = key
        render()
      })
      tabs.append(tab)
    }

    const panel = el('div', { class: 'rs-card', role: 'tabpanel' })
    if (activeTab === 'overview') {
      const kv = umEl('um-key-value', { divided: true },
        ...data.metadata.map(entry => umEl('um-key-value-item', { label: entry.label }, entry.value)),
      )
      panel.append(kv)
    } else if (activeTab === 'history') {
      const timeline = umEl('um-timeline', { label: data.tabs.history },
        ...data.history.map(item =>
          umEl('um-timeline-item', { title: item.title, time: item.time }, item.detail),
        ),
      )
      panel.append(timeline)
    } else {
      const list = el('ul', { class: 'rs-list' }, ...notes.map(note =>
        el('li', { class: 'rs-list-item' },
          el('div', undefined, el('strong', undefined, note.author), el('p', { class: 'rs-status' }, note.text)),
        ),
      ))
      const textarea = el('textarea', { class: 'rs-textarea', placeholder: data.notePlaceholder }) as HTMLTextAreaElement
      textarea.value = draftNote
      textarea.addEventListener('input', () => { draftNote = textarea.value })
      const form = el('form', { class: 'rs-form' },
        el('label', { class: 'rs-field' }, el('span', { class: 'rs-field__label' }, data.noteLabel), textarea),
        noteError ? el('p', { class: 'rs-status rs-status--error', role: 'alert' }, noteError) : null,
        el('div', { class: 'rs-actions' }, umEl('um-button', { type: 'submit', color: 'primary', size: 'sm' }, data.addNoteAction)),
      )
      form.addEventListener('submit', event => {
        event.preventDefault()
        if (!draftNote.trim()) {
          noteError = data.noteEmptyError
          render()
          return
        }
        notes = [{ id: `n-${notes.length + 1}`, author: data.metadata[0]!.value, text: draftNote.trim() }, ...notes]
        draftNote = ''
        noteError = ''
        render()
      })
      panel.append(list, form)
    }

    screen.replaceChildren(
      crumbs,
      renderHeader(`${data.code} · ${data.title}`, data.summary, [badge, publishBtn, toggleArchiveBtn]),
      feedback ? umEl('um-alert', { color: 'success', variant: 'flat', role: 'status' }, feedback) : el('span'),
      tabs,
      panel,
    )
  }

  render()
  return () => { container.replaceChildren() }
}

/* ── 698: Settings Screen ───────────────────────────────── */

function mountSettings(container: HTMLElement, options: ReadyScreenMountOptions): () => void {
  const data = getSettingsData(options.locale)
  const screen = el('section', { class: 'rs-screen', 'data-screen': 'screen-settings', 'aria-label': data.title })
  container.replaceChildren(screen)
  if (renderSharedFallback(screen, options.viewState, options.locale, data.emptyTitle, data.emptyDescription, options.onRequestState)) {
    return () => { container.replaceChildren() }
  }

  let saved: SettingsValues = { ...data.defaults }
  let draft: SettingsValues = { ...data.defaults }
  let section: 'general' | 'security' = 'general'
  let message = ''
  let error = ''

  const render = () => {
    const dirty = !areSettingsEqual(saved, draft)
    const statusChip = umEl('um-chip', { color: dirty ? 'warning' : 'success', variant: 'flat', size: 'sm' }, dirty ? data.unsavedBadge : data.savedBadge)

    const nav = el('div', { class: 'rs-tabs-bar', role: 'tablist', 'aria-label': data.title })
    for (const key of ['general', 'security'] as const) {
      const btn = el('button', {
        type: 'button',
        role: 'tab',
        class: 'rs-tab-btn',
        'aria-selected': String(section === key),
      }, data.sections[key])
      btn.addEventListener('click', () => { section = key; render() })
      nav.append(btn)
    }

    const form = el('form', { class: 'rs-card rs-form' })
    if (section === 'general') {
      const nameInput = el('input', { class: 'rs-input', name: 'workspaceName', value: draft.workspaceName }) as HTMLInputElement
      nameInput.addEventListener('input', () => { draft = { ...draft, workspaceName: nameInput.value }; message = ''; error = ''; syncHeader() })
      const emailInput = el('input', { class: 'rs-input', name: 'supportEmail', type: 'email', value: draft.supportEmail }) as HTMLInputElement
      emailInput.addEventListener('input', () => { draft = { ...draft, supportEmail: emailInput.value }; message = ''; syncHeader() })
      const tzSelect = el('select', { class: 'rs-select', name: 'timezone' },
        ...data.timezones.map(tz => el('option', { value: tz.value, selected: tz.value === draft.timezone }, tz.label)),
      ) as HTMLSelectElement
      tzSelect.addEventListener('change', () => { draft = { ...draft, timezone: tzSelect.value }; message = ''; render() })

      const catalogSwitch = umEl('um-switch', { checked: draft.publicCatalog, color: 'primary' }, data.fields.publicCatalog)
      catalogSwitch.addEventListener('um-change', event => {
        draft = { ...draft, publicCatalog: Boolean((event as CustomEvent<{ checked: boolean }>).detail?.checked) }
        message = ''
        render()
      })

      form.append(
        el('label', { class: 'rs-field' }, el('span', { class: 'rs-field__label' }, data.fields.workspaceName), nameInput),
        el('label', { class: 'rs-field' }, el('span', { class: 'rs-field__label' }, data.fields.supportEmail), emailInput),
        el('label', { class: 'rs-field' }, el('span', { class: 'rs-field__label' }, data.fields.timezone), tzSelect),
        catalogSwitch,
      )
    } else {
      const archiveSwitch = umEl('um-switch', { checked: draft.autoArchive, color: 'primary' }, data.fields.autoArchive)
      archiveSwitch.addEventListener('um-change', event => {
        draft = { ...draft, autoArchive: Boolean((event as CustomEvent<{ checked: boolean }>).detail?.checked) }
        message = ''
        render()
      })
      const twoFactorSwitch = umEl('um-switch', { checked: draft.enforceTwoFactor, color: 'success' }, data.fields.enforceTwoFactor)
      twoFactorSwitch.addEventListener('um-change', event => {
        draft = { ...draft, enforceTwoFactor: Boolean((event as CustomEvent<{ checked: boolean }>).detail?.checked) }
        message = ''
        render()
      })
      form.append(archiveSwitch, twoFactorSwitch)
    }

    const saveBtn = umEl('um-button', { type: 'submit', color: 'primary', size: 'sm' }, data.saveAction)
    const resetBtn = umEl('um-button', { type: 'button', variant: 'bordered', size: 'sm', disabled: !dirty }, data.resetAction)
    resetBtn.addEventListener('click', () => {
      draft = { ...saved }
      error = ''
      message = data.resetMessage
      render()
    })

    form.append(el('div', { class: 'rs-actions' }, saveBtn, resetBtn))
    form.addEventListener('submit', event => {
      event.preventDefault()
      if (!draft.workspaceName.trim()) {
        error = data.invalidNameError
        message = ''
        render()
        return
      }
      saved = { ...draft, workspaceName: draft.workspaceName.trim() }
      draft = { ...saved }
      error = ''
      message = data.savedMessage
      render()
    })

    const header = renderHeader(data.title, data.subtitle, [statusChip])
    const syncHeader = () => {
      const nextDirty = !areSettingsEqual(saved, draft)
      statusChip.setAttribute('color', nextDirty ? 'warning' : 'success')
      statusChip.textContent = nextDirty ? data.unsavedBadge : data.savedBadge
      resetBtn.toggleAttribute('disabled', !nextDirty)
    }

    setChildren(
      screen,
      header,
      nav,
      error ? umEl('um-alert', { color: 'danger', variant: 'flat', role: 'alert' }, error) : null,
      message ? umEl('um-alert', { color: 'success', variant: 'flat', role: 'status' }, message) : null,
      form,
    )
  }

  render()
  return () => { container.replaceChildren() }
}

/* ── 699: Members & Invitations ─────────────────────────── */

function mountMembers(container: HTMLElement, options: ReadyScreenMountOptions): () => void {
  const data = getMembersData(options.locale)
  const screen = el('section', { class: 'rs-screen', 'data-screen': 'screen-members', 'aria-label': data.title })
  container.replaceChildren(screen)
  if (renderSharedFallback(screen, options.viewState, options.locale, data.emptyTitle, data.emptyDescription, options.onRequestState)) {
    return () => { container.replaceChildren() }
  }

  let members: TeamMember[] = [...data.initialMembers]
  let invites: TeamInvite[] = [...data.initialInvites]
  let inviteEmail = ''
  let inviteRole: MemberRole = 'editor'
  let feedback = ''
  let error = ''

  const render = () => {
    const emailInput = el('input', { class: 'rs-input', type: 'email', placeholder: data.emailPlaceholder, value: inviteEmail }) as HTMLInputElement
    emailInput.addEventListener('input', () => { inviteEmail = emailInput.value })
    const roleSelect = el('select', { class: 'rs-select', 'aria-label': data.roleLabel },
      ...(['editor', 'reviewer', 'viewer'] as const).map(role => el('option', { value: role, selected: role === inviteRole }, data.roles[role])),
    ) as HTMLSelectElement
    roleSelect.addEventListener('change', () => { inviteRole = roleSelect.value as MemberRole })

    const inviteForm = el('form', { class: 'rs-card rs-form' },
      el('h4', { class: 'rs-title', style: 'font-size: 1rem' }, data.inviteHeading),
      el('div', { class: 'rs-grid rs-grid--auto' },
        el('label', { class: 'rs-field' }, el('span', { class: 'rs-field__label' }, data.emailLabel), emailInput),
        el('label', { class: 'rs-field' }, el('span', { class: 'rs-field__label' }, data.roleLabel), roleSelect),
      ),
      el('div', { class: 'rs-actions' }, umEl('um-button', { type: 'submit', color: 'primary', size: 'sm' }, data.inviteAction)),
    )
    inviteForm.addEventListener('submit', event => {
      event.preventDefault()
      const err = validateNewInvite(inviteEmail, members, invites, options.locale)
      if (err) {
        error = err
        feedback = ''
        render()
        return
      }
      const clean = inviteEmail.trim()
      invites = [{ id: `i-${Date.now()}`, email: clean, role: inviteRole, inviteUrl: `https://northstar.example/invite/demo-${invites.length + 7042}` }, ...invites]
      inviteEmail = ''
      error = ''
      feedback = data.invitedFeedback(clean)
      render()
    })

    const memberList = el('ul', { class: 'rs-list' }, ...members.map(member => {
      const select = el('select', { class: 'rs-select', 'aria-label': `${member.name} — ${data.roleLabel}`, style: 'inline-size: auto' },
        ...(['owner', 'editor', 'reviewer', 'viewer'] as const).map(role => el('option', { value: role, selected: role === member.role }, data.roles[role])),
      ) as HTMLSelectElement
      select.addEventListener('change', () => {
        const nextRole = select.value as MemberRole
        members = members.map(item => (item.id === member.id ? { ...item, role: nextRole } : item))
        feedback = data.roleChangedFeedback(member.name, data.roles[nextRole])
        error = ''
        render()
      })
      return el('li', { class: 'rs-list-item' },
        el('div', undefined, el('strong', undefined, member.name), el('div', { class: 'rs-meta' }, member.email)),
        el('div', { class: 'rs-actions' }, select),
      )
    }))

    const inviteList = el('ul', { class: 'rs-list' }, ...invites.map(invite => {
      const revokeBtn = umEl('um-button', { color: 'danger', variant: 'light', size: 'sm' }, data.revokeAction)
      revokeBtn.addEventListener('click', () => {
        invites = invites.filter(item => item.id !== invite.id)
        feedback = data.revokedFeedback(invite.email)
        error = ''
        render()
      })
      return el('li', { class: 'rs-list-item' },
        el('div', undefined,
          el('strong', undefined, invite.email),
          el('div', { class: 'rs-meta' }, data.roles[invite.role]),
        ),
        el('div', { class: 'rs-actions' },
          umEl('um-copy-button', { text: invite.inviteUrl, label: data.copyLinkLabel, 'copied-label': data.copiedLabel, size: 'sm', variant: 'flat' }),
          revokeBtn,
        ),
      )
    }))

    setChildren(
      screen,
      renderHeader(data.title, data.subtitle),
      error ? umEl('um-alert', { color: 'danger', variant: 'flat', role: 'alert' }, error) : null,
      feedback ? umEl('um-alert', { color: 'success', variant: 'flat', role: 'status' }, feedback) : null,
      inviteForm,
      el('div', { class: 'rs-card' }, el('h4', { class: 'rs-title', style: 'font-size: 1rem' }, data.membersHeading), memberList),
      el('div', { class: 'rs-card' }, el('h4', { class: 'rs-title', style: 'font-size: 1rem' }, data.pendingHeading), inviteList),
    )
  }

  render()
  return () => { container.replaceChildren() }
}

/* ── 700: Approval Inbox ────────────────────────────────── */

function mountApprovals(container: HTMLElement, options: ReadyScreenMountOptions): () => void {
  const data = getApprovalsData(options.locale)
  const screen = el('section', { class: 'rs-screen', 'data-screen': 'screen-approvals', 'aria-label': data.title })
  container.replaceChildren(screen)
  if (renderSharedFallback(screen, options.viewState, options.locale, data.emptyTitle, data.emptyDescription, options.onRequestState)) {
    return () => { container.replaceChildren() }
  }

  let items: readonly ApprovalRequest[] = [...data.initialItems]
  let filter: 'all' | 'pending' | 'decided' = 'all'
  let selectedId = items[0]!.id
  let note = ''
  let error = ''
  let feedback = ''

  const render = () => {
    const visible = items.filter(item => {
      if (filter === 'pending') return item.status === 'pending'
      if (filter === 'decided') return item.status !== 'pending'
      return true
    })
    const active = visible.find(item => item.id === selectedId) ?? visible[0]
    if (active) selectedId = active.id

    const tabs = el('div', { class: 'rs-tabs-bar', role: 'tablist', 'aria-label': data.title })
    for (const key of ['all', 'pending', 'decided'] as const) {
      const btn = el('button', { type: 'button', role: 'tab', class: 'rs-tab-btn', 'aria-selected': String(filter === key) }, data.filters[key])
      btn.addEventListener('click', () => { filter = key; render() })
      tabs.append(btn)
    }

    const queue = el('ul', { class: 'rs-list' }, ...visible.map(item => {
      const btn = el('button', {
        type: 'button',
        class: `rs-list-item rs-list-item--selectable${item.id === active?.id ? ' rs-list-item--active' : ''}`,
        'aria-pressed': String(item.id === active?.id),
      },
        el('div', undefined, el('strong', undefined, item.title), el('div', { class: 'rs-meta' }, `${item.requester} · ${item.submittedAt}`)),
        umEl('um-chip', { size: 'sm', variant: 'flat', color: statusChipColor(item.status) }, data.statuses[item.status]),
      )
      btn.addEventListener('click', () => { selectedId = item.id; error = ''; render() })
      return el('li', undefined, btn)
    }))

    const detail = el('div', { class: 'rs-card' })
    if (!active) {
      detail.append(umEl('um-empty-state', { title: data.emptyTitle, description: data.emptyDescription, size: 'compact', 'heading-level': '4' }))
    } else {
      const kv = umEl('um-key-value', { divided: true },
        umEl('um-key-value-item', { label: data.fields.requester }, active.requester),
        umEl('um-key-value-item', { label: data.fields.category }, active.category),
        umEl('um-key-value-item', { label: data.fields.submitted }, active.submittedAt),
        umEl('um-key-value-item', { label: data.fields.impact }, active.amount),
      )
      const textarea = el('textarea', { class: 'rs-textarea', placeholder: data.notePlaceholder }) as HTMLTextAreaElement
      textarea.value = note
      textarea.addEventListener('input', () => { note = textarea.value })

      const decide = (next: 'approved' | 'changes' | 'rejected') => {
        const res = applyApprovalDecision(items, active.id, next, note, options.locale)
        items = res.items
        error = res.error ?? ''
        feedback = res.feedback ?? ''
        if (!res.error) note = ''
        render()
      }

      const approveBtn = umEl('um-button', { color: 'success', size: 'sm' }, data.approveAction)
      approveBtn.addEventListener('click', () => decide('approved'))
      const changesBtn = umEl('um-button', { color: 'warning', variant: 'flat', size: 'sm' }, data.changesAction)
      changesBtn.addEventListener('click', () => decide('changes'))
      const rejectBtn = umEl('um-button', { color: 'danger', variant: 'flat', size: 'sm' }, data.rejectAction)
      rejectBtn.addEventListener('click', () => decide('rejected'))

      setChildren(
        detail,
        el('h4', { class: 'rs-title', style: 'font-size: 1rem' }, active.title),
        el('p', { class: 'rs-status' }, active.summary),
        kv,
        el('label', { class: 'rs-field' }, el('span', { class: 'rs-field__label' }, data.noteLabel), textarea),
        error ? umEl('um-alert', { color: 'danger', variant: 'flat', role: 'alert' }, error) : null,
        el('div', { class: 'rs-actions' }, approveBtn, changesBtn, rejectBtn),
      )
    }

    setChildren(
      screen,
      renderHeader(data.title, data.subtitle),
      feedback ? umEl('um-alert', { color: 'success', variant: 'flat', role: 'status' }, feedback) : null,
      tabs,
      el('div', { class: 'rs-split rs-split--wide-list' }, queue, detail),
    )
  }

  render()
  return () => { container.replaceChildren() }
}

/* ── 701: Dashboard ─────────────────────────────────────── */

function mountDashboard(container: HTMLElement, options: ReadyScreenMountOptions): () => void {
  const data = getDashboardData(options.locale)
  const screen = el('section', { class: 'rs-screen', 'data-screen': 'screen-dashboard', 'aria-label': data.title })
  container.replaceChildren(screen)
  if (renderSharedFallback(screen, options.viewState, options.locale, data.emptyTitle, data.emptyDescription, options.onRequestState)) {
    return () => { container.replaceChildren() }
  }

  let period: DashboardPeriod = '7d'
  const chartLocale = options.locale === 'uk' ? 'uk-UA' : 'en-US'

  const render = () => {
    const dataset = data.datasets[period]
    const periodSelect = el('select', { class: 'rs-select', 'aria-label': data.periodLabel, style: 'inline-size: auto' },
      ...(['7d', '30d', '90d'] as const).map(key => el('option', { value: key, selected: key === period }, data.periods[key])),
    ) as HTMLSelectElement
    periodSelect.addEventListener('change', () => {
      period = periodSelect.value as DashboardPeriod
      render()
    })

    const kpiGrid = el('div', { class: 'rs-grid rs-grid--auto' }, ...dataset.kpis.map(kpi =>
      umEl('um-stat', {
        label: kpi.label,
        value: kpi.value,
        trend: kpi.trend,
        direction: kpi.direction,
        tone: kpi.tone,
        variant: 'card',
      }),
    ))

    const lineChart = document.createElement('um-line-chart') as UmLineChart
    lineChart.setAttribute('label', data.lineChartTitle)
    lineChart.setAttribute('height', '220')
    lineChart.setAttribute('locale', chartLocale)
    lineChart.categories = [...dataset.categories]
    lineChart.series = dataset.lineSeries.map(s => ({ name: s.name, values: [...s.values] }))

    const barChart = document.createElement('um-bar-chart') as UmBarChart
    barChart.setAttribute('label', data.barChartTitle)
    barChart.setAttribute('height', '220')
    barChart.setAttribute('locale', chartLocale)
    barChart.categories = [...dataset.barCategories]
    barChart.series = dataset.barSeries.map(s => ({ name: s.name, values: [...s.values] }))

    const donutChart = document.createElement('um-donut-chart') as UmDonutChart
    donutChart.setAttribute('label', data.donutChartTitle)
    donutChart.setAttribute('locale', chartLocale)
    donutChart.items = dataset.donutSlices.map(s => ({ label: s.name, value: s.value }))

    screen.replaceChildren(
      renderHeader(data.title, data.subtitle, [periodSelect]),
      umEl('um-alert', { color: 'warning', variant: 'flat', title: data.alertTitle }, data.alertBody),
      kpiGrid,
      el('div', { class: 'rs-grid rs-grid--charts' },
        el('div', { class: 'rs-card' }, lineChart),
        el('div', { class: 'rs-card' }, barChart),
        el('div', { class: 'rs-card' }, donutChart),
      ),
    )
  }

  render()
  return () => { container.replaceChildren() }
}

/* ── 702: Chat Screen with Sources ──────────────────────── */

function mountChat(container: HTMLElement, options: ReadyScreenMountOptions): () => void {
  const data = getChatScreenData(options.locale)
  const screen = el('section', { class: 'rs-screen', 'data-screen': 'screen-chat', 'aria-label': data.title })
  container.replaceChildren(screen)
  if (renderSharedFallback(screen, options.viewState, options.locale, data.emptyTitle, data.emptyDescription, options.onRequestState)) {
    return () => { container.replaceChildren() }
  }

  let messages: ScreenChatMessage[] = [...data.initialMessages]
  let draft = ''

  const sendText = (raw: string) => {
    const clean = raw.trim()
    if (!clean) return
    const reply = data.replyFor(clean)
    messages = [
      ...messages,
      { id: `cm-${messages.length + 1}`, author: data.userAuthor, side: 'end', time: '10:25', status: 'read', text: clean },
      { id: `cm-${messages.length + 2}`, author: data.assistantAuthor, variant: 'plain', time: '10:25', text: reply.text, sources: reply.sources },
    ]
    draft = ''
    render()
  }

  const render = () => {
    const clearBtn = umEl('um-button', { variant: 'bordered', size: 'sm' }, data.clearAction)
    clearBtn.addEventListener('click', () => {
      messages = []
      render()
    })

    const list = document.createElement('um-chat-message-list') as UmChatMessageList
    list.setAttribute('label', data.listLabel)
    for (const msg of messages) {
      const node = document.createElement('um-chat-message') as UmChatMessage
      node.setAttribute('author', msg.author)
      node.setAttribute('time', msg.time)
      if (msg.side) node.setAttribute('side', msg.side)
      if (msg.variant) node.setAttribute('variant', msg.variant)
      if (msg.status) node.setAttribute('status', msg.status)
      if (msg.sources) node.sources = [...msg.sources]
      const body = el('p', undefined, msg.text)
      node.append(body)
      if (msg.variant === 'plain') {
        node.append(umEl('um-copy-button', {
          slot: 'actions',
          text: msg.text,
          label: data.copyLabel,
          'copied-label': data.copiedLabel,
          size: 'sm',
          variant: 'light',
          'icon-only': true,
        }))
      }
      list.append(node)
    }

    const promptRow = el('div', { class: 'rs-actions' }, ...data.prompts.map(prompt => {
      const chipBtn = umEl('um-button', { size: 'sm', variant: 'flat', color: 'secondary' }, prompt)
      chipBtn.addEventListener('click', () => sendText(prompt))
      return chipBtn
    }))

    const input = el('input', {
      class: 'rs-input',
      name: 'question',
      type: 'text',
      placeholder: data.inputPlaceholder,
      'aria-label': data.inputLabel,
      value: draft,
    }) as HTMLInputElement
    input.addEventListener('input', () => { draft = input.value })

    const form = el('form', { class: 'rs-chat-form' },
      input,
      umEl('um-button', { type: 'submit', color: 'primary' }, data.sendAction),
    )
    form.addEventListener('submit', event => {
      event.preventDefault()
      sendText(draft)
    })

    screen.replaceChildren(
      renderHeader(data.title, data.subtitle, [clearBtn]),
      messages.length > 0
        ? el('div', { class: 'rs-card' }, list)
        : umEl('um-empty-state', { title: data.emptyTitle, description: data.emptyDescription, size: 'compact', 'heading-level': '4' }),
      promptRow,
      form,
    )
  }

  render()
  return () => { container.replaceChildren() }
}

/* ── 703: File Manager ──────────────────────────────────── */

function mountFiles(container: HTMLElement, options: ReadyScreenMountOptions): () => void {
  const data = getFilesData(options.locale)
  const screen = el('section', { class: 'rs-screen', 'data-screen': 'screen-files', 'aria-label': data.title })
  container.replaceChildren(screen)
  if (renderSharedFallback(screen, options.viewState, options.locale, data.emptyTitle, data.emptyDescription, options.onRequestState)) {
    return () => { container.replaceChildren() }
  }

  let files: ManagedFile[] = [...data.initialFiles]
  let folderId = 'root'
  let query = ''
  let selectedFileId = files[0]!.id
  let feedback = ''

  const addFile = (name: string) => {
    const targetFolder = folderId === 'root' ? 'syllabi' : folderId
    const created: ManagedFile = {
      id: `f-${files.length + 1}`,
      folderId: targetFolder,
      name,
      kind: 'PDF document',
      size: '160 KB',
      updated: '25 Dec 2026',
      owner: data.initialFiles[0]!.owner,
    }
    files = [created, ...files]
    selectedFileId = created.id
    feedback = data.uploadedFeedback(name)
    render()
  }

  const render = () => {
    const visible = filterFilesByFolderAndQuery(files, folderId, query)
    const active = visible.find(f => f.id === selectedFileId) ?? visible[0]
    if (active) selectedFileId = active.id

    const tree = document.createElement('um-tree-view') as UmTreeView
    tree.setAttribute('label', data.treeLabel)
    tree.setAttribute('selection-mode', 'single')
    tree.items = data.folders.map(f => ({
      value: f.id,
      label: f.label,
      children: f.children?.map(child => ({ value: child.id, label: child.label })),
    }))
    tree.expandedKeys = ['root']
    tree.selectedKeys = [folderId]
    tree.addEventListener('um-selection-change', event => {
      const keys = (event as CustomEvent<{ selectedKeys: string[] }>).detail?.selectedKeys
      if (keys?.[0]) {
        folderId = keys[0]
        render()
      }
    })

    const search = el('input', { class: 'rs-input', type: 'search', placeholder: data.searchPlaceholder, 'aria-label': data.searchLabel, value: query }) as HTMLInputElement
    search.addEventListener('input', () => { query = search.value; render() })

    const demoAddBtn = umEl('um-button', { color: 'primary', variant: 'flat', size: 'sm' }, data.addDemoFileAction)
    demoAddBtn.addEventListener('click', () => addFile(`course-notes-${files.length + 1}.pdf`))

    const upload = umEl('um-upload', { label: data.uploadLabel, hint: data.uploadHint, multiple: true })
    upload.addEventListener('files-change', event => {
      const incoming = (event as CustomEvent<{ files: File[] }>).detail?.files ?? []
      if (incoming[0]) addFile(incoming[0].name)
    })

    const fileList = visible.length > 0
      ? el('ul', { class: 'rs-list' }, ...visible.map(file => {
          const btn = el('button', {
            type: 'button',
            class: `rs-list-item rs-list-item--selectable${file.id === active?.id ? ' rs-list-item--active' : ''}`,
            'aria-pressed': String(file.id === active?.id),
          },
            el('div', undefined, el('strong', undefined, file.name), el('div', { class: 'rs-meta' }, `${file.kind} · ${file.size}`)),
            umEl('um-chip', { size: 'sm', variant: 'flat' }, file.folderId),
          )
          btn.addEventListener('click', () => { selectedFileId = file.id; render() })
          return el('li', undefined, btn)
        }))
      : umEl('um-empty-state', { title: data.emptyTitle, description: data.emptyDescription, size: 'compact', 'heading-level': '4' })

    const details = active
      ? el('div', { class: 'rs-card' },
          el('h4', { class: 'rs-title', style: 'font-size: 1rem' }, `${data.detailsHeading}: ${active.name}`),
          umEl('um-key-value', { divided: true },
            umEl('um-key-value-item', { label: data.fields.kind }, active.kind),
            umEl('um-key-value-item', { label: data.fields.size }, active.size),
            umEl('um-key-value-item', { label: data.fields.updated }, active.updated),
            umEl('um-key-value-item', { label: data.fields.owner }, active.owner),
          ),
        )
      : null

    setChildren(
      screen,
      renderHeader(data.title, data.subtitle, [demoAddBtn]),
      feedback ? umEl('um-alert', { color: 'success', variant: 'flat', role: 'status' }, feedback) : null,
      el('div', { class: 'rs-split' },
        el('div', { class: 'rs-card' }, tree),
        el('div', { class: 'rs-grid' },
          search,
          upload,
          fileList,
          details,
        ),
      ),
    )
  }

  render()
  return () => { container.replaceChildren() }
}

/* ── 704: Notification Settings ─────────────────────────── */

function mountNotifications(container: HTMLElement, options: ReadyScreenMountOptions): () => void {
  const data = getNotificationsData(options.locale)
  const screen = el('section', { class: 'rs-screen', 'data-screen': 'screen-notifications', 'aria-label': data.title })
  container.replaceChildren(screen)
  if (renderSharedFallback(screen, options.viewState, options.locale, data.emptyTitle, data.emptyDescription, options.onRequestState)) {
    return () => { container.replaceChildren() }
  }

  let rows: readonly NotificationPreferenceRow[] = [...data.initialRows]
  let digest = 'daily'
  let muteAll = false
  let feedback = ''

  const render = () => {
    const muteSwitch = umEl('um-switch', { checked: muteAll, color: 'warning' }, data.muteAllLabel)
    muteSwitch.addEventListener('um-change', event => {
      muteAll = Boolean((event as CustomEvent<{ checked: boolean }>).detail?.checked)
      feedback = ''
      render()
    })

    const digestSelect = el('select', { class: 'rs-select', 'aria-label': data.digestLabel, style: 'inline-size: auto' },
      ...data.digestOptions.map(opt => el('option', { value: opt.value, selected: opt.value === digest }, opt.label)),
    ) as HTMLSelectElement
    digestSelect.addEventListener('change', () => { digest = digestSelect.value; feedback = '' })

    const channels: readonly NotificationChannel[] = ['email', 'inApp', 'digest']
    const table = el('table', { class: 'rs-table' },
      el('thead', undefined, el('tr', undefined,
        el('th', { scope: 'col' }, data.title),
        ...channels.map(ch => el('th', { scope: 'col' }, data.channels[ch])),
      )),
      el('tbody', undefined, ...rows.map(row =>
        el('tr', undefined,
          el('td', undefined, el('strong', undefined, row.label), el('div', { class: 'rs-meta' }, row.description)),
          ...channels.map(ch => {
            const disabled = muteAll && row.id !== 'security'
            const sw = umEl('um-switch', {
              checked: row[ch] && !disabled,
              disabled,
              size: 'sm',
              color: 'primary',
              'aria-label': `${row.label} — ${data.channels[ch]}`,
            })
            sw.addEventListener('um-change', event => {
              const checked = Boolean((event as CustomEvent<{ checked: boolean }>).detail?.checked)
              rows = toggleNotificationCell(rows, row.id, ch, checked)
              feedback = ''
              render()
            })
            return el('td', undefined, sw)
          }),
        ),
      )),
    )

    const saveBtn = umEl('um-button', { color: 'primary', size: 'sm' }, data.saveAction)
    saveBtn.addEventListener('click', () => {
      feedback = data.savedFeedback(countEnabledNotifications(rows, muteAll))
      render()
    })
    const resetBtn = umEl('um-button', { variant: 'bordered', size: 'sm' }, data.resetAction)
    resetBtn.addEventListener('click', () => {
      rows = [...data.initialRows]
      muteAll = false
      digest = 'daily'
      feedback = ''
      render()
    })

    setChildren(
      screen,
      renderHeader(data.title, data.subtitle),
      feedback ? umEl('um-alert', { color: 'success', variant: 'flat', role: 'status' }, feedback) : null,
      el('div', { class: 'rs-card' },
        el('div', { class: 'rs-actions', style: 'justify-content: space-between' },
          muteSwitch,
          el('label', { class: 'rs-toolbar__label' }, data.digestLabel, digestSelect),
        ),
      ),
      el('div', { class: 'rs-table-wrap' }, table),
      el('div', { class: 'rs-actions' }, saveBtn, resetBtn),
    )
  }

  render()
  return () => { container.replaceChildren() }
}

/* ── 705: Audit Log ─────────────────────────────────────── */

function mountAuditLog(container: HTMLElement, options: ReadyScreenMountOptions): () => void {
  const data = getAuditLogData(options.locale)
  const screen = el('section', { class: 'rs-screen', 'data-screen': 'screen-audit-log', 'aria-label': data.title })
  container.replaceChildren(screen)
  if (renderSharedFallback(screen, options.viewState, options.locale, data.emptyTitle, data.emptyDescription, options.onRequestState)) {
    return () => { container.replaceChildren() }
  }

  let query = ''
  let severity = 'all'
  let selectedId = data.initialEvents[0]!.id

  const search = el('input', { class: 'rs-input', type: 'search', placeholder: data.searchPlaceholder, 'aria-label': data.searchLabel }) as HTMLInputElement
  const sevSelect = el('select', { class: 'rs-select', 'aria-label': data.severityLabel },
    el('option', { value: 'all' }, data.allOption),
    ...(['info', 'warning', 'danger'] as const).map(s => el('option', { value: s }, data.severities[s])),
  ) as HTMLSelectElement

  const body = el('div', { class: 'rs-grid' })
  screen.append(
    renderHeader(data.title, data.subtitle),
    el('div', { class: 'rs-grid rs-grid--auto' },
      el('label', { class: 'rs-field' }, el('span', { class: 'rs-field__label' }, data.searchLabel), search),
      el('label', { class: 'rs-field' }, el('span', { class: 'rs-field__label' }, data.severityLabel), sevSelect),
    ),
    body,
  )

  const render = () => {
    const filtered = filterAuditEvents(data.initialEvents, query, severity)
    const active = filtered.find(event => event.id === selectedId) ?? filtered[0]
    if (active) selectedId = active.id

    const exportBar = el('div', { class: 'rs-actions' },
      umEl('um-copy-button', { text: serializeAuditCsv(filtered), label: data.copyCsvLabel, 'copied-label': data.copiedLabel, size: 'sm', variant: 'flat', color: 'primary' }),
      umEl('um-copy-button', { text: JSON.stringify(filtered, null, 2), label: data.copyJsonLabel, 'copied-label': data.copiedLabel, size: 'sm', variant: 'bordered' }),
    )

    if (filtered.length === 0) {
      body.replaceChildren(exportBar, umEl('um-empty-state', { title: data.emptyTitle, description: data.emptyDescription, size: 'compact', 'heading-level': '4' }))
      return
    }

    const table = el('table', { class: 'rs-table' },
      el('thead', undefined, el('tr', undefined,
        el('th', { scope: 'col' }, data.columns.time),
        el('th', { scope: 'col' }, data.columns.actor),
        el('th', { scope: 'col' }, data.columns.action),
        el('th', { scope: 'col' }, data.columns.severity),
      )),
      el('tbody', undefined, ...filtered.map(item => {
        const rowBtn = el('button', { type: 'button', class: 'rs-table__row-btn' }, item.action)
        rowBtn.addEventListener('click', () => { selectedId = item.id; render() })
        return el('tr', undefined,
          el('td', undefined, item.timestamp),
          el('td', undefined, item.actor),
          el('td', undefined, rowBtn),
          el('td', undefined, umEl('um-chip', { size: 'sm', variant: 'flat', color: statusChipColor(item.severity) }, data.severities[item.severity])),
        )
      })),
    )

    const inspector = active
      ? el('div', { class: 'rs-card' },
          el('h4', { class: 'rs-title', style: 'font-size: 1rem' }, `${data.detailsHeading}: ${active.action}`),
          umEl('um-key-value', { divided: true },
            umEl('um-key-value-item', { label: data.columns.actor }, active.actor),
            umEl('um-key-value-item', { label: data.resourceLabel }, active.resource),
            umEl('um-key-value-item', { label: data.ipLabel }, active.ip),
            umEl('um-key-value-item', { label: data.columns.time }, active.timestamp),
          ),
        )
      : null

    setChildren(body, exportBar, el('div', { class: 'rs-table-wrap' }, table), inspector)
  }

  search.addEventListener('input', () => { query = search.value; render() })
  sevSelect.addEventListener('change', () => { severity = sevSelect.value; render() })
  render()
  return () => { container.replaceChildren() }
}

/* ── 706: Printable Report ──────────────────────────────── */

function mountReport(container: HTMLElement, options: ReadyScreenMountOptions): () => void {
  const data = getReportData(options.locale)
  const screen = el('section', { class: 'rs-screen', 'data-screen': 'screen-report', 'aria-label': data.title })
  container.replaceChildren(screen)
  if (renderSharedFallback(screen, options.viewState, options.locale, data.emptyTitle, data.emptyDescription, options.onRequestState)) {
    return () => { container.replaceChildren() }
  }

  let period: ReportPeriod = 'q1'
  let printNote = ''
  const chartLocale = options.locale === 'uk' ? 'uk-UA' : 'en-US'

  const render = () => {
    const slice = data.byPeriod[period]
    const totals = computeReportTotals(slice.rows)

    const periodSelect = el('select', { class: 'rs-select rs-no-print', 'aria-label': data.periodLabel, style: 'inline-size: auto' },
      ...(['q1', 'q2', 'q3'] as const).map(key => el('option', { value: key, selected: key === period }, data.periods[key])),
    ) as HTMLSelectElement
    periodSelect.addEventListener('change', () => { period = periodSelect.value as ReportPeriod; render() })

    const printBtn = umEl('um-button', { color: 'primary', size: 'sm', class: 'rs-no-print' }, data.printAction)
    printBtn.addEventListener('click', () => {
      if (typeof window !== 'undefined' && typeof window.print === 'function') {
        try { window.print() } catch { /* ignore in non-interactive hosts */ }
      }
      printNote = data.printFeedback
      render()
    })

    const barChart = document.createElement('um-bar-chart') as UmBarChart
    barChart.setAttribute('label', data.chartTitle)
    barChart.setAttribute('height', '200')
    barChart.setAttribute('locale', chartLocale)
    barChart.categories = slice.rows.map(row => row.department)
    barChart.series = [{ name: data.columns.learners, values: slice.rows.map(row => row.learners) }]

    const table = el('table', { class: 'rs-table' },
      el('thead', undefined, el('tr', undefined,
        el('th', { scope: 'col' }, data.columns.department),
        el('th', { scope: 'col' }, data.columns.courses),
        el('th', { scope: 'col' }, data.columns.learners),
        el('th', { scope: 'col' }, data.columns.completion),
      )),
      el('tbody', undefined, ...slice.rows.map(row =>
        el('tr', undefined,
          el('td', undefined, row.department),
          el('td', undefined, String(row.courses)),
          el('td', undefined, String(row.learners)),
          el('td', undefined, row.completion),
        ),
      )),
      el('tfoot', undefined, el('tr', undefined,
        el('th', { scope: 'row' }, data.totalsLabel),
        el('td', undefined, String(totals.courses)),
        el('td', undefined, String(totals.learners)),
        el('td', undefined, '—'),
      )),
    )

    screen.replaceChildren(
      el('article', { class: 'rs-report-sheet' },
        renderHeader(`${data.title} — ${data.periods[period]}`, data.subtitle, [periodSelect, printBtn]),
        printNote ? el('p', { class: 'rs-status rs-no-print', role: 'status' }, printNote) : null,
        el('div', { class: 'rs-grid rs-grid--auto' }, ...slice.kpis.map(kpi =>
          umEl('um-stat', { label: kpi.label, value: kpi.value, variant: 'card', tone: 'primary' }),
        )),
        el('div', { class: 'rs-card' }, barChart),
        el('div', { class: 'rs-table-wrap' }, table),
        el('footer', { class: 'rs-report-footer' }, `${data.preparedByLabel}: ${data.preparedByValue}`),
      ),
    )
  }

  render()
  return () => { container.replaceChildren() }
}

/* ── 707: First-Steps Onboarding Checklist ──────────────── */

function mountOnboarding(container: HTMLElement, options: ReadyScreenMountOptions): () => void {
  const data = getOnboardingData(options.locale)
  const screen = el('section', { class: 'rs-screen', 'data-screen': 'screen-onboarding', 'aria-label': data.title })
  container.replaceChildren(screen)
  if (renderSharedFallback(screen, options.viewState, options.locale, data.emptyTitle, data.emptyDescription, options.onRequestState)) {
    return () => { container.replaceChildren() }
  }

  let steps: readonly OnboardingStep[] = [...data.initialSteps]

  const render = () => {
    const progress = computeOnboardingProgress(steps)
    const resetBtn = umEl('um-button', { variant: 'bordered', size: 'sm' }, data.resetAction)
    resetBtn.addEventListener('click', () => {
      steps = [...data.initialSteps]
      render()
    })

    const bar = umEl('um-progress', {
      value: String(progress.percent),
      color: progress.allResolved ? 'success' : 'primary',
      label: data.progressLabel(progress.doneCount, progress.totalCount),
      'show-value-label': true,
    })

    const list = el('ul', { class: 'rs-list' }, ...steps.map(step => {
      const check = umEl('um-checkbox', { checked: step.done, color: 'success', 'line-through': true }, step.title)
      check.addEventListener('um-change', event => {
        const checked = Boolean((event as CustomEvent<{ checked: boolean }>).detail?.checked)
        steps = steps.map(item => (item.id === step.id ? { ...item, done: checked, skipped: false } : item))
        render()
      })

      const actionBtn = umEl('um-button', { color: 'primary', variant: 'flat', size: 'sm', disabled: step.done }, step.actionLabel)
      actionBtn.addEventListener('click', () => {
        steps = steps.map(item => (item.id === step.id ? { ...item, done: true, skipped: false } : item))
        render()
      })

      const skipBtn = umEl('um-button', { variant: 'light', size: 'sm' }, step.skipped ? data.undoSkipAction : data.skipAction)
      skipBtn.addEventListener('click', () => {
        steps = steps.map(item => (item.id === step.id ? { ...item, skipped: !item.skipped, done: false } : item))
        render()
      })

      const badge = step.done
        ? umEl('um-chip', { size: 'sm', color: 'success', variant: 'flat' }, data.doneBadge)
        : step.skipped
          ? umEl('um-chip', { size: 'sm', color: 'default', variant: 'flat' }, data.skippedBadge)
          : umEl('um-chip', { size: 'sm', color: 'secondary', variant: 'flat' }, step.estimated)

      return el('li', { class: 'rs-list-item' },
        el('div', { style: 'min-inline-size: 0' }, check, el('div', { class: 'rs-meta' }, step.description)),
        el('div', { class: 'rs-actions' }, badge, actionBtn, skipBtn),
      )
    }))

    setChildren(
      screen,
      renderHeader(data.title, data.subtitle, [resetBtn]),
      el('div', { class: 'rs-card' }, bar),
      progress.allResolved
        ? umEl('um-alert', { color: 'success', variant: 'flat', title: data.completeTitle, role: 'status' }, data.completeDescription)
        : null,
      list,
    )
  }

  render()
  return () => { container.replaceChildren() }
}

const mountMap: Record<ReadyScreenSlug, (container: HTMLElement, options: ReadyScreenMountOptions) => () => void> = {
  'screen-auth': mountAuth,
  'screen-list': mountList,
  'screen-detail': mountDetail,
  'screen-settings': mountSettings,
  'screen-members': mountMembers,
  'screen-approvals': mountApprovals,
  'screen-dashboard': mountDashboard,
  'screen-chat': mountChat,
  'screen-files': mountFiles,
  'screen-notifications': mountNotifications,
  'screen-audit-log': mountAuditLog,
  'screen-report': mountReport,
  'screen-onboarding': mountOnboarding,
}

export function mountWebReadyScreen(
  container: HTMLElement,
  slug: ReadyScreenSlug,
  options: ReadyScreenMountOptions,
): () => void {
  return mountMap[slug](container, options)
}
