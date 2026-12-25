import { createRoot, on } from '@remix-run/component'
import type { Handle, RemixNode } from '@remix-run/component'
import { Alert } from '@umstack/remix/alert'
import { BreadcrumbItem, Breadcrumbs } from '@umstack/remix/breadcrumbs'
import { Button } from '@umstack/remix/button'
import { BarChart, DonutChart, LineChart } from '@umstack/remix/chart'
import { ChatMessage, ChatMessageList } from '@umstack/remix/chat-message'
import { Checkbox } from '@umstack/remix/checkbox'
import { Chip } from '@umstack/remix/chip'
import { CopyButton } from '@umstack/remix/copy-button'
import { EmptyState } from '@umstack/remix/empty-state'
import { InputOTP } from '@umstack/remix/input-otp'
import { KeyValue, KeyValueItem } from '@umstack/remix/key-value'
import { Pagination } from '@umstack/remix/pagination'
import { Progress } from '@umstack/remix/progress'
import { Skeleton } from '@umstack/remix/skeleton'
import { Spinner } from '@umstack/remix/spinner'
import { Stat } from '@umstack/remix/stat'
import { Switch } from '@umstack/remix/switch'
import { Timeline, TimelineItem } from '@umstack/remix/timeline'
import { TreeView } from '@umstack/remix/tree-view'
import { Upload } from '@umstack/remix/upload'
import type { SemanticColor } from '@umstack/core'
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
  type SettingsValues,
  type TeamInvite,
  type TeamMember,
} from './ready-screens-data'
import type { ReadyScreenMountOptions } from './ready-screens-web'

function statusColor(status: string): SemanticColor {
  if (status === 'active' || status === 'approved' || status === 'info') return 'success'
  if (status === 'draft' || status === 'pending' || status === 'warning' || status === 'changes') return 'warning'
  if (status === 'danger' || status === 'rejected') return 'danger'
  return 'default'
}

function renderFallback(
  options: ReadyScreenMountOptions,
  emptyTitle: string,
  emptyDescription: string,
): RemixNode | null {
  const chrome = getScreenChromeCopy(options.locale)
  if (options.viewState === 'loading') {
    return (
      <div class="rs-skeleton-stack" role="status" aria-busy="true">
        <div class="rs-actions">
          <Spinner setup={{ size: 'sm', color: 'primary' }} label={chrome.loadingText} />
          <span class="rs-status">{chrome.loadingText}</span>
        </div>
        <Skeleton class="rs-skel" />
        <Skeleton class="rs-skel" />
      </div>
    )
  }
  if (options.viewState === 'error') {
    return (
      <>
        <Alert setup={{ color: 'danger', variant: 'flat' }} title={chrome.errorTitle}>{chrome.errorDescription}</Alert>
        <div class="rs-actions">
          <Button setup={{ color: 'danger', variant: 'flat', size: 'sm' }} mix={on('click', () => options.onRequestState('ready'))}>{chrome.retryAction}</Button>
        </div>
      </>
    )
  }
  if (options.viewState === 'empty') {
    return (
      <EmptyState
        setup={{ headingLevel: 3 }}
        title={emptyTitle}
        description={emptyDescription}
        action={<Button setup={{ color: 'primary', variant: 'flat' }} mix={on('click', () => options.onRequestState('ready'))}>{chrome.emptyRestoreAction}</Button>}
      />
    )
  }
  return null
}

function createRemixReadyScreen(slug: ReadyScreenSlug, options: ReadyScreenMountOptions) {
  return function RemixReadyScreen(handle: Handle) {
  let authMode: AuthMode = 'signin'
  let authEmail = ''
  let authName = ''
  let authPassword = ''
  let authConfirm = ''
  let authOtp = ''
  let authFeedback = ''
  let authError = false

  let listQuery = ''
  let listStatus = 'all'
  let listDept = 'all'
  let listPage = 1

  let detailTab: 'overview' | 'history' | 'notes' = 'overview'
  let detailArchived = false
  let detailNotes: { id: string; author: string; text: string }[] | null = null
  let detailDraft = ''
  let detailFeedback = ''
  let detailError = ''

  let settingsSection: 'general' | 'security' = 'general'
  let settingsSaved: SettingsValues | null = null
  let settingsDraft: SettingsValues | null = null
  let settingsMsg = ''
  let settingsErr = ''

  let membersList: TeamMember[] | null = null
  let invitesList: TeamInvite[] | null = null
  let inviteEmail = ''
  let inviteRole: MemberRole = 'editor'
  let membersFeedback = ''
  let membersErr = ''

  let approvalItems: readonly ApprovalRequest[] | null = null
  let approvalFilter: 'all' | 'pending' | 'decided' = 'all'
  let approvalSelected = ''
  let approvalNote = ''
  let approvalFeedback = ''
  let approvalErr = ''

  let dashPeriod: DashboardPeriod = '7d'

  let chatMessages: ScreenChatMessage[] | null = null
  let chatDraft = ''

  let filesList: ManagedFile[] | null = null
  let fileFolder = 'root'
  let fileQuery = ''
  let fileSelected = ''
  let fileFeedback = ''

  let notifRows: readonly NotificationPreferenceRow[] | null = null
  let notifDigest = 'daily'
  let notifMute = false
  let notifFeedback = ''

  let auditQuery = ''
  let auditSeverity = 'all'
  let auditSelected = ''

  let reportPeriod: ReportPeriod = 'q1'
  let reportPrintNote = ''

  let onboardingSteps: readonly OnboardingStep[] | null = null

  const refresh = () => { void handle.update() }

  return () => {
    const { locale } = options
    const chartLocale = locale === 'uk' ? 'uk-UA' : 'en-US'

    if (slug === 'screen-auth') {
      const copy = getAuthCopy(locale)
      const fallback = renderFallback(options, copy.emptyTitle, copy.emptyDescription)
      if (!authEmail) authEmail = copy.emailPlaceholder
      return (
        <section class="rs-screen" data-screen="screen-auth" aria-label={copy.title}>
          {fallback ?? (
            <>
              <header class="rs-header">
                <div class="rs-header__text"><h3 class="rs-title">{copy.title}</h3><p class="rs-subtitle">{copy.subtitle}</p></div>
              </header>
              <div class="rs-card rs-card--narrow">
                <div class="rs-tabs-bar" role="tablist" aria-label={copy.title}>
                  {(['signin', 'signup', 'reset', 'code'] as const).map(key => (
                    <button key={key} type="button" role="tab" class="rs-tab-btn" aria-selected={authMode === key} mix={on('click', () => { authMode = key; authFeedback = ''; authError = false; refresh() })}>
                      {copy.tabs[key]}
                    </button>
                  ))}
                </div>
                <form class="rs-form" noValidate mix={on('submit', event => {
                  event.preventDefault()
                  const res = validateAuthSubmission({ mode: authMode, email: authEmail, name: authName, password: authPassword, confirmPassword: authConfirm, otp: authOtp }, locale)
                  authError = !res.valid
                  authFeedback = res.message
                  refresh()
                })}>
                  {authMode === 'signup' ? (
                    <label class="rs-field"><span class="rs-field__label">{copy.nameLabel}</span><input class="rs-input" name="name" value={authName} placeholder={copy.namePlaceholder} mix={on('input', e => { authName = (e.currentTarget as HTMLInputElement).value })} /></label>
                  ) : null}
                  {authMode !== 'code' ? (
                    <>
                      <label class="rs-field"><span class="rs-field__label">{copy.emailLabel}</span><input class="rs-input" name="email" type="email" value={authEmail} placeholder={copy.emailPlaceholder} mix={on('input', e => { authEmail = (e.currentTarget as HTMLInputElement).value })} /></label>
                      <label class="rs-field"><span class="rs-field__label">{copy.passwordLabel}</span><input class="rs-input" name="password" type="password" autoComplete="off" value={authPassword} mix={on('input', e => { authPassword = (e.currentTarget as HTMLInputElement).value })} /></label>
                    </>
                  ) : null}
                  {authMode === 'reset' ? (
                    <label class="rs-field"><span class="rs-field__label">{copy.confirmPasswordLabel}</span><input class="rs-input" name="confirmPassword" type="password" autoComplete="off" value={authConfirm} mix={on('input', e => { authConfirm = (e.currentTarget as HTMLInputElement).value })} /></label>
                  ) : null}
                  {authMode === 'signin' ? <Checkbox name="remember" setup={{ color: 'primary' }}>{copy.rememberLabel}</Checkbox> : null}
                  {authMode === 'code' ? (
                    <>
                      <label class="rs-field"><span class="rs-field__label">{copy.otpLabel}</span><input class="rs-input" name="otp" inputMode="numeric" maxLength={6} placeholder="482910" value={authOtp} mix={on('input', e => { authOtp = (e.currentTarget as HTMLInputElement).value; refresh() })} /><span class="rs-meta">{copy.otpHint}</span></label>
                      <InputOTP length={6} value={authOtp} onValueChange={val => { authOtp = val; refresh() }} />
                    </>
                  ) : null}
                  <Button setup={{ type: 'submit', color: 'primary', variant: 'solid', fullWidth: true }}>{copy.submitLabels[authMode]}</Button>
                </form>
                {authFeedback ? <Alert setup={{ color: authError ? 'danger' : 'success', variant: 'flat' }}>{authFeedback}</Alert> : null}
              </div>
            </>
          )}
        </section>
      )
    }

    if (slug === 'screen-list') {
      const { copy, items } = getListData(locale)
      const fallback = renderFallback(options, copy.emptyTitle, copy.emptyDescription)
      const departments = [...new Set(items.map(i => i.department))]
      const res = filterAndPaginateCourses(items, { query: listQuery, status: listStatus, department: listDept, page: listPage, pageSize: 4 })
      return (
        <section class="rs-screen" data-screen="screen-list" aria-label={copy.title}>
          {fallback ?? (
            <>
              <header class="rs-header"><div class="rs-header__text"><h3 class="rs-title">{copy.title}</h3><p class="rs-subtitle">{copy.subtitle}</p></div></header>
              <div class="rs-grid rs-grid--auto">
                <label class="rs-field"><span class="rs-field__label">{copy.searchLabel}</span><input class="rs-input" type="search" value={listQuery} placeholder={copy.searchPlaceholder} mix={on('input', e => { listQuery = (e.currentTarget as HTMLInputElement).value; listPage = 1; refresh() })} /></label>
                <label class="rs-field"><span class="rs-field__label">{copy.statusLabel}</span><select class="rs-select" value={listStatus} mix={on('change', e => { listStatus = (e.currentTarget as HTMLSelectElement).value; listPage = 1; refresh() })}><option value="all">{copy.allOption}</option>{(['active', 'draft', 'archived'] as const).map(k => <option key={k} value={k}>{copy.statuses[k]}</option>)}</select></label>
                <label class="rs-field"><span class="rs-field__label">{copy.departmentLabel}</span><select class="rs-select" value={listDept} mix={on('change', e => { listDept = (e.currentTarget as HTMLSelectElement).value; listPage = 1; refresh() })}><option value="all">{copy.allOption}</option>{departments.map(d => <option key={d} value={d}>{d}</option>)}</select></label>
              </div>
              <p class="rs-status" role="status" aria-live="polite">{copy.summary(res.filtered.length, items.length)}</p>
              {res.filtered.length === 0 ? (
                <EmptyState setup={{ size: 'compact', headingLevel: 4 }} title={copy.noMatchesTitle} description={copy.noMatchesDescription} action={<Button setup={{ color: 'primary', variant: 'flat', size: 'sm' }} mix={on('click', () => { listQuery = ''; listStatus = 'all'; listDept = 'all'; listPage = 1; refresh() })}>{copy.clearFilters}</Button>} />
              ) : (
                <>
                  <div class="rs-table-wrap">
                    <table class="rs-table">
                      <thead><tr><th scope="col">{copy.columns.course}</th><th scope="col">{copy.columns.department}</th><th scope="col">{copy.columns.instructor}</th><th scope="col">{copy.columns.enrolled}</th><th scope="col">{copy.columns.status}</th></tr></thead>
                      <tbody>
                        {res.pageItems.map(item => (
                          <tr key={item.id}>
                            <td><strong>{item.title}</strong><div class="rs-meta">{item.code}</div></td>
                            <td>{item.department}</td>
                            <td>{item.instructor}</td>
                            <td>{String(item.enrolled)}</td>
                            <td><Chip setup={{ size: 'sm', variant: 'flat', color: statusColor(item.status) }}>{copy.statuses[item.status]}</Chip></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <Pagination total={res.totalPages} page={res.page} showControls color="primary" label={copy.title} onPageChange={p => { listPage = p; refresh() }} />
                </>
              )}
            </>
          )}
        </section>
      )
    }

    if (slug === 'screen-detail') {
      const data = getDetailData(locale)
      const fallback = renderFallback(options, data.emptyTitle, data.emptyDescription)
      if (!detailNotes) detailNotes = [...data.initialNotes]
      return (
        <section class="rs-screen" data-screen="screen-detail" aria-label={data.title}>
          {fallback ?? (
            <>
              <Breadcrumbs setup={{ size: 'sm' }}>{data.breadcrumbs.map((label, i) => <BreadcrumbItem key={label} isCurrent={i === data.breadcrumbs.length - 1}>{label}</BreadcrumbItem>)}</Breadcrumbs>
              <header class="rs-header">
                <div class="rs-header__text"><h3 class="rs-title">{`${data.code} · ${data.title}`}</h3><p class="rs-subtitle">{data.summary}</p></div>
                <div class="rs-actions">
                  <Chip setup={{ color: detailArchived ? 'default' : 'success', variant: 'flat', size: 'sm' }}>{detailArchived ? data.statusArchived : data.statusActive}</Chip>
                  <Button setup={{ color: 'primary', size: 'sm' }} mix={on('click', () => { detailFeedback = data.publishedFeedback; refresh() })}>{data.primaryAction}</Button>
                  <Button setup={{ color: detailArchived ? 'success' : 'danger', variant: 'flat', size: 'sm' }} mix={on('click', () => { detailArchived = !detailArchived; detailFeedback = data.archivedFeedback; refresh() })}>{detailArchived ? data.restoreAction : data.archiveAction}</Button>
                </div>
              </header>
              {detailFeedback ? <Alert setup={{ color: 'success', variant: 'flat' }}>{detailFeedback}</Alert> : null}
              <div class="rs-tabs-bar" role="tablist" aria-label={data.title}>
                {(['overview', 'history', 'notes'] as const).map(k => (
                  <button key={k} type="button" role="tab" class="rs-tab-btn" aria-selected={detailTab === k} mix={on('click', () => { detailTab = k; refresh() })}>{data.tabs[k]}</button>
                ))}
              </div>
              <div class="rs-card" role="tabpanel">
                {detailTab === 'overview' ? (
                  <KeyValue divided>{data.metadata.map(entry => <KeyValueItem key={entry.label} label={entry.label}>{entry.value}</KeyValueItem>)}</KeyValue>
                ) : detailTab === 'history' ? (
                  <Timeline label={data.tabs.history}>{data.history.map(item => <TimelineItem key={item.id} title={item.title} time={item.time}>{item.detail}</TimelineItem>)}</Timeline>
                ) : (
                  <>
                    <ul class="rs-list">{detailNotes.map(note => <li key={note.id} class="rs-list-item"><div><strong>{note.author}</strong><p class="rs-status">{note.text}</p></div></li>)}</ul>
                    <form class="rs-form" mix={on('submit', e => {
                      e.preventDefault()
                      if (!detailDraft.trim()) { detailError = data.noteEmptyError; refresh(); return }
                      detailNotes = [{ id: `n-${(detailNotes?.length ?? 0) + 1}`, author: data.metadata[0]!.value, text: detailDraft.trim() }, ...(detailNotes ?? [])]
                      detailDraft = ''
                      detailError = ''
                      refresh()
                    })}>
                      <label class="rs-field"><span class="rs-field__label">{data.noteLabel}</span><textarea class="rs-textarea" value={detailDraft} placeholder={data.notePlaceholder} mix={on('input', e => { detailDraft = (e.currentTarget as HTMLTextAreaElement).value })} /></label>
                      {detailError ? <p class="rs-status rs-status--error" role="alert">{detailError}</p> : null}
                      <div class="rs-actions"><Button setup={{ type: 'submit', color: 'primary', size: 'sm' }}>{data.addNoteAction}</Button></div>
                    </form>
                  </>
                )}
              </div>
            </>
          )}
        </section>
      )
    }

    if (slug === 'screen-settings') {
      const data = getSettingsData(locale)
      const fallback = renderFallback(options, data.emptyTitle, data.emptyDescription)
      if (!settingsSaved) settingsSaved = { ...data.defaults }
      if (!settingsDraft) settingsDraft = { ...data.defaults }
      const dirty = !areSettingsEqual(settingsSaved, settingsDraft)
      return (
        <section class="rs-screen" data-screen="screen-settings" aria-label={data.title}>
          {fallback ?? (
            <>
              <header class="rs-header">
                <div class="rs-header__text"><h3 class="rs-title">{data.title}</h3><p class="rs-subtitle">{data.subtitle}</p></div>
                <Chip setup={{ color: dirty ? 'warning' : 'success', variant: 'flat', size: 'sm' }}>{dirty ? data.unsavedBadge : data.savedBadge}</Chip>
              </header>
              <div class="rs-tabs-bar" role="tablist" aria-label={data.title}>
                {(['general', 'security'] as const).map(k => (
                  <button key={k} type="button" role="tab" class="rs-tab-btn" aria-selected={settingsSection === k} mix={on('click', () => { settingsSection = k; refresh() })}>{data.sections[k]}</button>
                ))}
              </div>
              {settingsErr ? <Alert setup={{ color: 'danger', variant: 'flat' }}>{settingsErr}</Alert> : null}
              {settingsMsg ? <Alert setup={{ color: 'success', variant: 'flat' }}>{settingsMsg}</Alert> : null}
              <form class="rs-card rs-form" mix={on('submit', e => {
                e.preventDefault()
                if (!settingsDraft?.workspaceName.trim()) { settingsErr = data.invalidNameError; settingsMsg = ''; refresh(); return }
                settingsSaved = { ...settingsDraft, workspaceName: settingsDraft.workspaceName.trim() }
                settingsDraft = { ...settingsSaved }
                settingsErr = ''
                settingsMsg = data.savedMessage
                refresh()
              })}>
                {settingsSection === 'general' ? (
                  <>
                    <label class="rs-field"><span class="rs-field__label">{data.fields.workspaceName}</span><input class="rs-input" value={settingsDraft.workspaceName} mix={on('input', e => { settingsDraft = { ...settingsDraft!, workspaceName: (e.currentTarget as HTMLInputElement).value }; settingsMsg = ''; refresh() })} /></label>
                    <label class="rs-field"><span class="rs-field__label">{data.fields.supportEmail}</span><input class="rs-input" type="email" value={settingsDraft.supportEmail} mix={on('input', e => { settingsDraft = { ...settingsDraft!, supportEmail: (e.currentTarget as HTMLInputElement).value }; settingsMsg = ''; refresh() })} /></label>
                    <label class="rs-field"><span class="rs-field__label">{data.fields.timezone}</span><select class="rs-select" value={settingsDraft.timezone} mix={on('change', e => { settingsDraft = { ...settingsDraft!, timezone: (e.currentTarget as HTMLSelectElement).value }; settingsMsg = ''; refresh() })}>{data.timezones.map(tz => <option key={tz.value} value={tz.value}>{tz.label}</option>)}</select></label>
                    <Switch setup={{ color: 'primary' }} checked={settingsDraft.publicCatalog} onValueChange={v => { settingsDraft = { ...settingsDraft!, publicCatalog: v }; settingsMsg = ''; refresh() }}>{data.fields.publicCatalog}</Switch>
                  </>
                ) : (
                  <>
                    <Switch setup={{ color: 'primary' }} checked={settingsDraft.autoArchive} onValueChange={v => { settingsDraft = { ...settingsDraft!, autoArchive: v }; settingsMsg = ''; refresh() }}>{data.fields.autoArchive}</Switch>
                    <Switch setup={{ color: 'success' }} checked={settingsDraft.enforceTwoFactor} onValueChange={v => { settingsDraft = { ...settingsDraft!, enforceTwoFactor: v }; settingsMsg = ''; refresh() }}>{data.fields.enforceTwoFactor}</Switch>
                  </>
                )}
                <div class="rs-actions">
                  <Button setup={{ type: 'submit', color: 'primary', size: 'sm' }}>{data.saveAction}</Button>
                  <Button setup={{ variant: 'bordered', size: 'sm' }} disabled={!dirty} mix={on('click', () => { settingsDraft = { ...settingsSaved! }; settingsErr = ''; settingsMsg = data.resetMessage; refresh() })}>{data.resetAction}</Button>
                </div>
              </form>
            </>
          )}
        </section>
      )
    }

    if (slug === 'screen-members') {
      const data = getMembersData(locale)
      const fallback = renderFallback(options, data.emptyTitle, data.emptyDescription)
      if (!membersList) membersList = [...data.initialMembers]
      if (!invitesList) invitesList = [...data.initialInvites]
      return (
        <section class="rs-screen" data-screen="screen-members" aria-label={data.title}>
          {fallback ?? (
            <>
              <header class="rs-header"><div class="rs-header__text"><h3 class="rs-title">{data.title}</h3><p class="rs-subtitle">{data.subtitle}</p></div></header>
              {membersErr ? <Alert setup={{ color: 'danger', variant: 'flat' }}>{membersErr}</Alert> : null}
              {membersFeedback ? <Alert setup={{ color: 'success', variant: 'flat' }}>{membersFeedback}</Alert> : null}
              <form class="rs-card rs-form" mix={on('submit', e => {
                e.preventDefault()
                const err = validateNewInvite(inviteEmail, membersList!, invitesList!, locale)
                if (err) { membersErr = err; membersFeedback = ''; refresh(); return }
                const clean = inviteEmail.trim()
                invitesList = [{ id: `i-${Date.now()}`, email: clean, role: inviteRole, inviteUrl: `https://northstar.example/invite/demo-${invitesList!.length + 7042}` }, ...invitesList!]
                inviteEmail = ''
                membersErr = ''
                membersFeedback = data.invitedFeedback(clean)
                refresh()
              })}>
                <h4 class="rs-title">{data.inviteHeading}</h4>
                <div class="rs-grid rs-grid--auto">
                  <label class="rs-field"><span class="rs-field__label">{data.emailLabel}</span><input class="rs-input" type="email" value={inviteEmail} placeholder={data.emailPlaceholder} mix={on('input', e => { inviteEmail = (e.currentTarget as HTMLInputElement).value })} /></label>
                  <label class="rs-field"><span class="rs-field__label">{data.roleLabel}</span><select class="rs-select" value={inviteRole} mix={on('change', e => { inviteRole = (e.currentTarget as HTMLSelectElement).value as MemberRole })}>{(['editor', 'reviewer', 'viewer'] as const).map(r => <option key={r} value={r}>{data.roles[r]}</option>)}</select></label>
                </div>
                <div class="rs-actions"><Button setup={{ type: 'submit', color: 'primary', size: 'sm' }}>{data.inviteAction}</Button></div>
              </form>
              <div class="rs-card">
                <h4 class="rs-title">{data.membersHeading}</h4>
                <ul class="rs-list">
                  {membersList.map(member => (
                    <li key={member.id} class="rs-list-item">
                      <div><strong>{member.name}</strong><div class="rs-meta">{member.email}</div></div>
                      <select class="rs-select" aria-label={`${member.name} — ${data.roleLabel}`} value={member.role} style={{ inlineSize: 'auto' }} mix={on('change', e => {
                        const nextRole = (e.currentTarget as HTMLSelectElement).value as MemberRole
                        membersList = membersList!.map(m => (m.id === member.id ? { ...m, role: nextRole } : m))
                        membersFeedback = data.roleChangedFeedback(member.name, data.roles[nextRole])
                        membersErr = ''
                        refresh()
                      })}>{(['owner', 'editor', 'reviewer', 'viewer'] as const).map(r => <option key={r} value={r}>{data.roles[r]}</option>)}</select>
                    </li>
                  ))}
                </ul>
              </div>
              <div class="rs-card">
                <h4 class="rs-title">{data.pendingHeading}</h4>
                <ul class="rs-list">
                  {invitesList.map(invite => (
                    <li key={invite.id} class="rs-list-item">
                      <div><strong>{invite.email}</strong><div class="rs-meta">{data.roles[invite.role]}</div></div>
                      <div class="rs-actions">
                        <CopyButton text={invite.inviteUrl} label={data.copyLinkLabel} copiedLabel={data.copiedLabel} setup={{ size: 'sm', variant: 'flat' }} />
                        <Button setup={{ color: 'danger', variant: 'light', size: 'sm' }} mix={on('click', () => { invitesList = invitesList!.filter(i => i.id !== invite.id); membersFeedback = data.revokedFeedback(invite.email); refresh() })}>{data.revokeAction}</Button>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            </>
          )}
        </section>
      )
    }

    if (slug === 'screen-approvals') {
      const data = getApprovalsData(locale)
      const fallback = renderFallback(options, data.emptyTitle, data.emptyDescription)
      if (!approvalItems) { approvalItems = [...data.initialItems]; approvalSelected = data.initialItems[0]!.id }
      const visible = approvalItems.filter(item => approvalFilter === 'pending' ? item.status === 'pending' : approvalFilter === 'decided' ? item.status !== 'pending' : true)
      const active = visible.find(i => i.id === approvalSelected) ?? visible[0]
      const decide = (next: 'approved' | 'changes' | 'rejected') => {
        if (!active) return
        const res = applyApprovalDecision(approvalItems!, active.id, next, approvalNote, locale)
        approvalItems = res.items
        approvalErr = res.error ?? ''
        approvalFeedback = res.feedback ?? ''
        if (!res.error) approvalNote = ''
        refresh()
      }
      return (
        <section class="rs-screen" data-screen="screen-approvals" aria-label={data.title}>
          {fallback ?? (
            <>
              <header class="rs-header"><div class="rs-header__text"><h3 class="rs-title">{data.title}</h3><p class="rs-subtitle">{data.subtitle}</p></div></header>
              {approvalFeedback ? <Alert setup={{ color: 'success', variant: 'flat' }}>{approvalFeedback}</Alert> : null}
              <div class="rs-tabs-bar" role="tablist" aria-label={data.title}>
                {(['all', 'pending', 'decided'] as const).map(k => (
                  <button key={k} type="button" role="tab" class="rs-tab-btn" aria-selected={approvalFilter === k} mix={on('click', () => { approvalFilter = k; refresh() })}>{data.filters[k]}</button>
                ))}
              </div>
              <div class="rs-split rs-split--wide-list">
                <ul class="rs-list">
                  {visible.map(item => (
                    <li key={item.id}>
                      <button type="button" class={`rs-list-item rs-list-item--selectable${item.id === active?.id ? ' rs-list-item--active' : ''}`} aria-pressed={item.id === active?.id} mix={on('click', () => { approvalSelected = item.id; approvalErr = ''; refresh() })}>
                        <div><strong>{item.title}</strong><div class="rs-meta">{`${item.requester} · ${item.submittedAt}`}</div></div>
                        <Chip setup={{ size: 'sm', variant: 'flat', color: statusColor(item.status) }}>{data.statuses[item.status]}</Chip>
                      </button>
                    </li>
                  ))}
                </ul>
                <div class="rs-card">
                  {active ? (
                    <>
                      <h4 class="rs-title">{active.title}</h4>
                      <p class="rs-status">{active.summary}</p>
                      <KeyValue divided>
                        <KeyValueItem label={data.fields.requester}>{active.requester}</KeyValueItem>
                        <KeyValueItem label={data.fields.category}>{active.category}</KeyValueItem>
                        <KeyValueItem label={data.fields.submitted}>{active.submittedAt}</KeyValueItem>
                        <KeyValueItem label={data.fields.impact}>{active.amount}</KeyValueItem>
                      </KeyValue>
                      <label class="rs-field"><span class="rs-field__label">{data.noteLabel}</span><textarea class="rs-textarea" value={approvalNote} placeholder={data.notePlaceholder} mix={on('input', e => { approvalNote = (e.currentTarget as HTMLTextAreaElement).value })} /></label>
                      {approvalErr ? <Alert setup={{ color: 'danger', variant: 'flat' }}>{approvalErr}</Alert> : null}
                      <div class="rs-actions">
                        <Button setup={{ color: 'success', size: 'sm' }} mix={on('click', () => decide('approved'))}>{data.approveAction}</Button>
                        <Button setup={{ color: 'warning', variant: 'flat', size: 'sm' }} mix={on('click', () => decide('changes'))}>{data.changesAction}</Button>
                        <Button setup={{ color: 'danger', variant: 'flat', size: 'sm' }} mix={on('click', () => decide('rejected'))}>{data.rejectAction}</Button>
                      </div>
                    </>
                  ) : <EmptyState setup={{ size: 'compact', headingLevel: 4 }} title={data.emptyTitle} description={data.emptyDescription} />}
                </div>
              </div>
            </>
          )}
        </section>
      )
    }

    if (slug === 'screen-dashboard') {
      const data = getDashboardData(locale)
      const fallback = renderFallback(options, data.emptyTitle, data.emptyDescription)
      const ds = data.datasets[dashPeriod]
      return (
        <section class="rs-screen" data-screen="screen-dashboard" aria-label={data.title}>
          {fallback ?? (
            <>
              <header class="rs-header">
                <div class="rs-header__text"><h3 class="rs-title">{data.title}</h3><p class="rs-subtitle">{data.subtitle}</p></div>
                <select class="rs-select" aria-label={data.periodLabel} value={dashPeriod} style={{ inlineSize: 'auto' }} mix={on('change', e => { dashPeriod = (e.currentTarget as HTMLSelectElement).value as DashboardPeriod; refresh() })}>
                  {(['7d', '30d', '90d'] as const).map(p => <option key={p} value={p}>{data.periods[p]}</option>)}
                </select>
              </header>
              <Alert setup={{ color: 'warning', variant: 'flat' }} title={data.alertTitle}>{data.alertBody}</Alert>
              <div class="rs-grid rs-grid--auto">
                {ds.kpis.map(kpi => <Stat key={kpi.label} setup={{ tone: kpi.tone, variant: 'card' }} label={kpi.label} value={kpi.value} trend={kpi.trend} direction={kpi.direction} />)}
              </div>
              <div class="rs-grid rs-grid--charts">
                <div class="rs-card"><LineChart label={data.lineChartTitle} height={220} locale={chartLocale} categories={[...ds.categories]} series={ds.lineSeries.map(s => ({ name: s.name, values: [...s.values] }))} /></div>
                <div class="rs-card"><BarChart label={data.barChartTitle} height={220} locale={chartLocale} categories={[...ds.barCategories]} series={ds.barSeries.map(s => ({ name: s.name, values: [...s.values] }))} /></div>
                <div class="rs-card"><DonutChart label={data.donutChartTitle} locale={chartLocale} items={ds.donutSlices.map(s => ({ label: s.name, value: s.value }))} /></div>
              </div>
            </>
          )}
        </section>
      )
    }

    if (slug === 'screen-chat') {
      const data = getChatScreenData(locale)
      const fallback = renderFallback(options, data.emptyTitle, data.emptyDescription)
      if (!chatMessages) chatMessages = [...data.initialMessages]
      const send = (raw: string) => {
        const clean = raw.trim()
        if (!clean) return
        const reply = data.replyFor(clean)
        chatMessages = [
          ...chatMessages!,
          { id: `cm-${chatMessages!.length + 1}`, author: data.userAuthor, side: 'end', time: '10:25', status: 'read', text: clean },
          { id: `cm-${chatMessages!.length + 2}`, author: data.assistantAuthor, variant: 'plain', time: '10:25', text: reply.text, sources: reply.sources },
        ]
        chatDraft = ''
        refresh()
      }
      return (
        <section class="rs-screen" data-screen="screen-chat" aria-label={data.title}>
          {fallback ?? (
            <>
              <header class="rs-header">
                <div class="rs-header__text"><h3 class="rs-title">{data.title}</h3><p class="rs-subtitle">{data.subtitle}</p></div>
                <Button setup={{ variant: 'bordered', size: 'sm' }} mix={on('click', () => { chatMessages = []; refresh() })}>{data.clearAction}</Button>
              </header>
              {chatMessages.length > 0 ? (
                <div class="rs-card">
                  <ChatMessageList label={data.listLabel}>
                    {chatMessages.map(msg => (
                      <ChatMessage key={msg.id} author={msg.author} time={msg.time} side={msg.side} variant={msg.variant} status={msg.status} sources={msg.sources ? [...msg.sources] : undefined} actions={msg.variant === 'plain' ? <CopyButton text={msg.text} label={data.copyLabel} copiedLabel={data.copiedLabel} setup={{ size: 'sm', variant: 'light', iconOnly: true }} /> : undefined}>
                        <p>{msg.text}</p>
                      </ChatMessage>
                    ))}
                  </ChatMessageList>
                </div>
              ) : <EmptyState setup={{ size: 'compact', headingLevel: 4 }} title={data.emptyTitle} description={data.emptyDescription} />}
              <div class="rs-actions">
                {data.prompts.map(prompt => <Button key={prompt} setup={{ size: 'sm', variant: 'flat', color: 'secondary' }} mix={on('click', () => send(prompt))}>{prompt}</Button>)}
              </div>
              <form class="rs-chat-form" mix={on('submit', e => { e.preventDefault(); send(chatDraft) })}>
                <input class="rs-input" name="question" value={chatDraft} aria-label={data.inputLabel} placeholder={data.inputPlaceholder} mix={on('input', e => { chatDraft = (e.currentTarget as HTMLInputElement).value })} />
                <Button setup={{ type: 'submit', color: 'primary' }}>{data.sendAction}</Button>
              </form>
            </>
          )}
        </section>
      )
    }

    if (slug === 'screen-files') {
      const data = getFilesData(locale)
      const fallback = renderFallback(options, data.emptyTitle, data.emptyDescription)
      if (!filesList) { filesList = [...data.initialFiles]; fileSelected = data.initialFiles[0]!.id }
      const visible = filterFilesByFolderAndQuery(filesList, fileFolder, fileQuery)
      const active = visible.find(f => f.id === fileSelected) ?? visible[0]
      const addFile = (name: string) => {
        const created: ManagedFile = { id: `f-${filesList!.length + 1}`, folderId: fileFolder === 'root' ? 'syllabi' : fileFolder, name, kind: 'PDF document', size: '160 KB', updated: '25 Dec 2026', owner: data.initialFiles[0]!.owner }
        filesList = [created, ...filesList!]
        fileSelected = created.id
        fileFeedback = data.uploadedFeedback(name)
        refresh()
      }
      return (
        <section class="rs-screen" data-screen="screen-files" aria-label={data.title}>
          {fallback ?? (
            <>
              <header class="rs-header">
                <div class="rs-header__text"><h3 class="rs-title">{data.title}</h3><p class="rs-subtitle">{data.subtitle}</p></div>
                <Button setup={{ color: 'primary', variant: 'flat', size: 'sm' }} mix={on('click', () => addFile(`course-notes-${filesList!.length + 1}.pdf`))}>{data.addDemoFileAction}</Button>
              </header>
              {fileFeedback ? <Alert setup={{ color: 'success', variant: 'flat' }}>{fileFeedback}</Alert> : null}
              <div class="rs-split">
                <div class="rs-card">
                  <TreeView label={data.treeLabel} selectionMode="single" items={data.folders.map(f => ({ value: f.id, label: f.label, children: f.children?.map(c => ({ value: c.id, label: c.label })) }))} expandedKeys={['root']} selectedKeys={[fileFolder]} onSelectionChange={keys => { if (keys[0]) { fileFolder = keys[0]; refresh() } }} />
                </div>
                <div class="rs-grid">
                  <input class="rs-input" type="search" value={fileQuery} aria-label={data.searchLabel} placeholder={data.searchPlaceholder} mix={on('input', e => { fileQuery = (e.currentTarget as HTMLInputElement).value; refresh() })} />
                  <Upload label={data.uploadLabel} hint={data.uploadHint} multiple onFilesChange={incoming => { if (incoming[0]) addFile(incoming[0].name) }} />
                  {visible.length > 0 ? (
                    <ul class="rs-list">
                      {visible.map(file => (
                        <li key={file.id}><button type="button" class={`rs-list-item rs-list-item--selectable${file.id === active?.id ? ' rs-list-item--active' : ''}`} aria-pressed={file.id === active?.id} mix={on('click', () => { fileSelected = file.id; refresh() })}><div><strong>{file.name}</strong><div class="rs-meta">{`${file.kind} · ${file.size}`}</div></div><Chip setup={{ size: 'sm', variant: 'flat' }}>{file.folderId}</Chip></button></li>
                      ))}
                    </ul>
                  ) : <EmptyState setup={{ size: 'compact', headingLevel: 4 }} title={data.emptyTitle} description={data.emptyDescription} />}
                  {active ? (
                    <div class="rs-card">
                      <h4 class="rs-title">{`${data.detailsHeading}: ${active.name}`}</h4>
                      <KeyValue divided>
                        <KeyValueItem label={data.fields.kind}>{active.kind}</KeyValueItem>
                        <KeyValueItem label={data.fields.size}>{active.size}</KeyValueItem>
                        <KeyValueItem label={data.fields.updated}>{active.updated}</KeyValueItem>
                        <KeyValueItem label={data.fields.owner}>{active.owner}</KeyValueItem>
                      </KeyValue>
                    </div>
                  ) : null}
                </div>
              </div>
            </>
          )}
        </section>
      )
    }

    if (slug === 'screen-notifications') {
      const data = getNotificationsData(locale)
      const fallback = renderFallback(options, data.emptyTitle, data.emptyDescription)
      if (!notifRows) notifRows = [...data.initialRows]
      const channels: readonly NotificationChannel[] = ['email', 'inApp', 'digest']
      return (
        <section class="rs-screen" data-screen="screen-notifications" aria-label={data.title}>
          {fallback ?? (
            <>
              <header class="rs-header"><div class="rs-header__text"><h3 class="rs-title">{data.title}</h3><p class="rs-subtitle">{data.subtitle}</p></div></header>
              {notifFeedback ? <Alert setup={{ color: 'success', variant: 'flat' }}>{notifFeedback}</Alert> : null}
              <div class="rs-card">
                <div class="rs-actions" style={{ justifyContent: 'space-between' }}>
                  <Switch setup={{ color: 'warning' }} checked={notifMute} onValueChange={v => { notifMute = v; notifFeedback = ''; refresh() }}>{data.muteAllLabel}</Switch>
                  <label class="rs-toolbar__label">{data.digestLabel}<select class="rs-select" value={notifDigest} style={{ inlineSize: 'auto' }} mix={on('change', e => { notifDigest = (e.currentTarget as HTMLSelectElement).value; notifFeedback = ''; refresh() })}>{data.digestOptions.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}</select></label>
                </div>
              </div>
              <div class="rs-table-wrap">
                <table class="rs-table">
                  <thead><tr><th scope="col">{data.title}</th>{channels.map(ch => <th key={ch} scope="col">{data.channels[ch]}</th>)}</tr></thead>
                  <tbody>
                    {notifRows.map(row => (
                      <tr key={row.id}>
                        <td><strong>{row.label}</strong><div class="rs-meta">{row.description}</div></td>
                        {channels.map(ch => {
                          const disabled = notifMute && row.id !== 'security'
                          return <td key={ch}><Switch setup={{ size: 'sm', color: 'primary' }} checked={row[ch] && !disabled} disabled={disabled} aria-label={`${row.label} — ${data.channels[ch]}`} onValueChange={v => { notifRows = toggleNotificationCell(notifRows!, row.id, ch, v); notifFeedback = ''; refresh() }} /></td>
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div class="rs-actions">
                <Button setup={{ color: 'primary', size: 'sm' }} mix={on('click', () => { notifFeedback = data.savedFeedback(countEnabledNotifications(notifRows!, notifMute)); refresh() })}>{data.saveAction}</Button>
                <Button setup={{ variant: 'bordered', size: 'sm' }} mix={on('click', () => { notifRows = [...data.initialRows]; notifMute = false; notifDigest = 'daily'; notifFeedback = ''; refresh() })}>{data.resetAction}</Button>
              </div>
            </>
          )}
        </section>
      )
    }

    if (slug === 'screen-audit-log') {
      const data = getAuditLogData(locale)
      const fallback = renderFallback(options, data.emptyTitle, data.emptyDescription)
      const filtered = filterAuditEvents(data.initialEvents, auditQuery, auditSeverity)
      const active = filtered.find(e => e.id === auditSelected) ?? filtered[0]
      return (
        <section class="rs-screen" data-screen="screen-audit-log" aria-label={data.title}>
          {fallback ?? (
            <>
              <header class="rs-header"><div class="rs-header__text"><h3 class="rs-title">{data.title}</h3><p class="rs-subtitle">{data.subtitle}</p></div></header>
              <div class="rs-grid rs-grid--auto">
                <label class="rs-field"><span class="rs-field__label">{data.searchLabel}</span><input class="rs-input" type="search" value={auditQuery} placeholder={data.searchPlaceholder} mix={on('input', e => { auditQuery = (e.currentTarget as HTMLInputElement).value; refresh() })} /></label>
                <label class="rs-field"><span class="rs-field__label">{data.severityLabel}</span><select class="rs-select" value={auditSeverity} mix={on('change', e => { auditSeverity = (e.currentTarget as HTMLSelectElement).value; refresh() })}><option value="all">{data.allOption}</option>{(['info', 'warning', 'danger'] as const).map(s => <option key={s} value={s}>{data.severities[s]}</option>)}</select></label>
              </div>
              <div class="rs-actions">
                <CopyButton text={serializeAuditCsv(filtered)} label={data.copyCsvLabel} copiedLabel={data.copiedLabel} setup={{ size: 'sm', variant: 'flat', color: 'primary' }} />
                <CopyButton text={JSON.stringify(filtered, null, 2)} label={data.copyJsonLabel} copiedLabel={data.copiedLabel} setup={{ size: 'sm', variant: 'bordered' }} />
              </div>
              {filtered.length === 0 ? <EmptyState setup={{ size: 'compact', headingLevel: 4 }} title={data.emptyTitle} description={data.emptyDescription} /> : (
                <>
                  <div class="rs-table-wrap">
                    <table class="rs-table">
                      <thead><tr><th scope="col">{data.columns.time}</th><th scope="col">{data.columns.actor}</th><th scope="col">{data.columns.action}</th><th scope="col">{data.columns.severity}</th></tr></thead>
                      <tbody>
                        {filtered.map(ev => (
                          <tr key={ev.id}>
                            <td>{ev.timestamp}</td>
                            <td>{ev.actor}</td>
                            <td><button type="button" class="rs-table__row-btn" mix={on('click', () => { auditSelected = ev.id; refresh() })}>{ev.action}</button></td>
                            <td><Chip setup={{ size: 'sm', variant: 'flat', color: statusColor(ev.severity) }}>{data.severities[ev.severity]}</Chip></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  {active ? (
                    <div class="rs-card">
                      <h4 class="rs-title">{`${data.detailsHeading}: ${active.action}`}</h4>
                      <KeyValue divided>
                        <KeyValueItem label={data.columns.actor}>{active.actor}</KeyValueItem>
                        <KeyValueItem label={data.resourceLabel}>{active.resource}</KeyValueItem>
                        <KeyValueItem label={data.ipLabel}>{active.ip}</KeyValueItem>
                        <KeyValueItem label={data.columns.time}>{active.timestamp}</KeyValueItem>
                      </KeyValue>
                    </div>
                  ) : null}
                </>
              )}
            </>
          )}
        </section>
      )
    }

    if (slug === 'screen-report') {
      const data = getReportData(locale)
      const fallback = renderFallback(options, data.emptyTitle, data.emptyDescription)
      const slice = data.byPeriod[reportPeriod]
      const totals = computeReportTotals(slice.rows)
      return (
        <section class="rs-screen" data-screen="screen-report" aria-label={data.title}>
          {fallback ?? (
            <article class="rs-report-sheet">
              <header class="rs-header">
                <div class="rs-header__text"><h3 class="rs-title">{`${data.title} — ${data.periods[reportPeriod]}`}</h3><p class="rs-subtitle">{data.subtitle}</p></div>
                <div class="rs-actions rs-no-print">
                  <select class="rs-select" aria-label={data.periodLabel} value={reportPeriod} style={{ inlineSize: 'auto' }} mix={on('change', e => { reportPeriod = (e.currentTarget as HTMLSelectElement).value as ReportPeriod; refresh() })}>
                    {(['q1', 'q2', 'q3'] as const).map(p => <option key={p} value={p}>{data.periods[p]}</option>)}
                  </select>
                  <Button setup={{ color: 'primary', size: 'sm' }} mix={on('click', () => { if (typeof window !== 'undefined' && typeof window.print === 'function') { try { window.print() } catch { /* noop */ } } reportPrintNote = data.printFeedback; refresh() })}>{data.printAction}</Button>
                </div>
              </header>
              {reportPrintNote ? <p class="rs-status rs-no-print" role="status">{reportPrintNote}</p> : null}
              <div class="rs-grid rs-grid--auto">{slice.kpis.map(kpi => <Stat key={kpi.label} setup={{ variant: 'card', tone: 'primary' }} label={kpi.label} value={kpi.value} />)}</div>
              <div class="rs-card"><BarChart label={data.chartTitle} height={200} locale={chartLocale} categories={slice.rows.map(r => r.department)} series={[{ name: data.columns.learners, values: slice.rows.map(r => r.learners) }]} /></div>
              <div class="rs-table-wrap">
                <table class="rs-table">
                  <thead><tr><th scope="col">{data.columns.department}</th><th scope="col">{data.columns.courses}</th><th scope="col">{data.columns.learners}</th><th scope="col">{data.columns.completion}</th></tr></thead>
                  <tbody>{slice.rows.map(r => <tr key={r.department}><td>{r.department}</td><td>{String(r.courses)}</td><td>{String(r.learners)}</td><td>{r.completion}</td></tr>)}</tbody>
                  <tfoot><tr><th scope="row">{data.totalsLabel}</th><td>{String(totals.courses)}</td><td>{String(totals.learners)}</td><td>—</td></tr></tfoot>
                </table>
              </div>
              <footer class="rs-report-footer">{`${data.preparedByLabel}: ${data.preparedByValue}`}</footer>
            </article>
          )}
        </section>
      )
    }

    const data = getOnboardingData(locale)
    const fallback = renderFallback(options, data.emptyTitle, data.emptyDescription)
    if (!onboardingSteps) onboardingSteps = [...data.initialSteps]
    const progress = computeOnboardingProgress(onboardingSteps)
    return (
      <section class="rs-screen" data-screen="screen-onboarding" aria-label={data.title}>
        {fallback ?? (
          <>
            <header class="rs-header">
              <div class="rs-header__text"><h3 class="rs-title">{data.title}</h3><p class="rs-subtitle">{data.subtitle}</p></div>
              <Button setup={{ variant: 'bordered', size: 'sm' }} mix={on('click', () => { onboardingSteps = [...data.initialSteps]; refresh() })}>{data.resetAction}</Button>
            </header>
            <div class="rs-card">
              <Progress setup={{ color: progress.allResolved ? 'success' : 'primary' }} showValueLabel value={progress.percent} label={data.progressLabel(progress.doneCount, progress.totalCount)} />
            </div>
            {progress.allResolved ? <Alert setup={{ color: 'success', variant: 'flat' }} title={data.completeTitle}>{data.completeDescription}</Alert> : null}
            <ul class="rs-list">
              {onboardingSteps.map(step => (
                <li key={step.id} class="rs-list-item">
                  <div>
                    <Checkbox setup={{ color: 'success', lineThrough: true }} checked={step.done} onValueChange={v => { onboardingSteps = onboardingSteps!.map(s => (s.id === step.id ? { ...s, done: v, skipped: false } : s)); refresh() }}>{step.title}</Checkbox>
                    <div class="rs-meta">{step.description}</div>
                  </div>
                  <div class="rs-actions">
                    <Chip setup={{ size: 'sm', variant: 'flat', color: step.done ? 'success' : step.skipped ? 'default' : 'secondary' }}>{step.done ? data.doneBadge : step.skipped ? data.skippedBadge : step.estimated}</Chip>
                    <Button setup={{ color: 'primary', variant: 'flat', size: 'sm' }} disabled={step.done} mix={on('click', () => { onboardingSteps = onboardingSteps!.map(s => (s.id === step.id ? { ...s, done: true, skipped: false } : s)); refresh() })}>{step.actionLabel}</Button>
                    <Button setup={{ variant: 'light', size: 'sm' }} mix={on('click', () => { onboardingSteps = onboardingSteps!.map(s => (s.id === step.id ? { ...s, skipped: !s.skipped, done: false } : s)); refresh() })}>{step.skipped ? data.undoSkipAction : data.skipAction}</Button>
                  </div>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>
    )
  }
  }
}

export function mountRemixReadyScreen(
  container: HTMLElement,
  slug: ReadyScreenSlug,
  options: ReadyScreenMountOptions,
): () => void {
  const Screen = createRemixReadyScreen(slug, options)
  const root = createRoot(container)
  root.render(<Screen />)
  return () => root.dispose()
}
