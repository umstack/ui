/** @jsxImportSource @solidjs/web */
import { createSignal, For, Match, Show, Switch } from 'solid-js'
import { render, type JSX } from '@solidjs/web'
import { Alert } from '@umstack/solid/alert'
import { BreadcrumbItem, Breadcrumbs } from '@umstack/solid/breadcrumbs'
import { Button } from '@umstack/solid/button'
import { BarChart, DonutChart, LineChart } from '@umstack/solid/chart'
import { ChatMessage, ChatMessageList } from '@umstack/solid/chat-message'
import { Checkbox } from '@umstack/solid/checkbox'
import { Chip } from '@umstack/solid/chip'
import { CopyButton } from '@umstack/solid/copy-button'
import { EmptyState } from '@umstack/solid/empty-state'
import { InputOTP } from '@umstack/solid/input-otp'
import { KeyValue, KeyValueItem } from '@umstack/solid/key-value'
import { Pagination } from '@umstack/solid/pagination'
import { Progress } from '@umstack/solid/progress'
import { Skeleton } from '@umstack/solid/skeleton'
import { Spinner } from '@umstack/solid/spinner'
import { Stat } from '@umstack/solid/stat'
import { Switch as UmSwitch } from '@umstack/solid/switch'
import { Timeline, TimelineItem } from '@umstack/solid/timeline'
import { TreeView } from '@umstack/solid/tree-view'
import { Upload } from '@umstack/solid/upload'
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

function SolidFallback(props: { options: ReadyScreenMountOptions; emptyTitle: string; emptyDescription: string; children: JSX.Element }) {
  const chrome = getScreenChromeCopy(props.options.locale)
  return (
    <Switch fallback={props.children}>
      <Match when={props.options.viewState === 'loading'}>
        <div class="rs-skeleton-stack" role="status" aria-busy="true">
          <div class="rs-actions">
            <Spinner size="sm" color="primary" label={chrome.loadingText} />
            <span class="rs-status">{chrome.loadingText}</span>
          </div>
          <Skeleton class="rs-skel" />
          <Skeleton class="rs-skel" />
        </div>
      </Match>
      <Match when={props.options.viewState === 'error'}>
        <>
          <Alert color="danger" variant="flat" title={chrome.errorTitle}>{chrome.errorDescription}</Alert>
          <div class="rs-actions">
            <Button color="danger" variant="flat" size="sm" onClick={() => props.options.onRequestState('ready')}>{chrome.retryAction}</Button>
          </div>
        </>
      </Match>
      <Match when={props.options.viewState === 'empty'}>
        <EmptyState
          title={props.emptyTitle}
          description={props.emptyDescription}
          headingLevel={3}
          action={<Button color="primary" variant="flat" onClick={() => props.options.onRequestState('ready')}>{chrome.emptyRestoreAction}</Button>}
        />
      </Match>
    </Switch>
  )
}

function SolidAuthScreen(props: { options: ReadyScreenMountOptions }) {
  const copy = getAuthCopy(props.options.locale)
  const [mode, setMode] = createSignal<AuthMode>('signin')
  const [email, setEmail] = createSignal(copy.emailPlaceholder)
  const [name, setName] = createSignal('')
  const [password, setPassword] = createSignal('')
  const [confirmPassword, setConfirmPassword] = createSignal('')
  const [otp, setOtp] = createSignal('')
  const [feedback, setFeedback] = createSignal<{ error: boolean; text: string } | null>(null)

  return (
    <section class="rs-screen" data-screen="screen-auth" aria-label={copy.title}>
      <SolidFallback options={props.options} emptyTitle={copy.emptyTitle} emptyDescription={copy.emptyDescription}>
        <header class="rs-header"><div class="rs-header__text"><h3 class="rs-title">{copy.title}</h3><p class="rs-subtitle">{copy.subtitle}</p></div></header>
        <div class="rs-card rs-card--narrow">
          <div class="rs-tabs-bar" role="tablist" aria-label={copy.title}>
            <For each={['signin', 'signup', 'reset', 'code'] as const}>
              {k => <button type="button" role="tab" class="rs-tab-btn" aria-selected={mode() === k ? 'true' : 'false'} onClick={() => { setMode(k); setFeedback(null) }}>{copy.tabs[k]}</button>}
            </For>
          </div>
          <form class="rs-form" novalidate onSubmit={e => {
            e.preventDefault()
            const res = validateAuthSubmission({ mode: mode(), email: email(), name: name(), password: password(), confirmPassword: confirmPassword(), otp: otp() }, props.options.locale)
            setFeedback({ error: !res.valid, text: res.message })
          }}>
            <Show when={mode() === 'signup'}>
              <label class="rs-field"><span class="rs-field__label">{copy.nameLabel}</span><input class="rs-input" name="name" value={name()} placeholder={copy.namePlaceholder} onInput={e => setName(e.currentTarget.value)} /></label>
            </Show>
            <Show when={mode() !== 'code'}>
              <label class="rs-field"><span class="rs-field__label">{copy.emailLabel}</span><input class="rs-input" name="email" type="email" value={email()} placeholder={copy.emailPlaceholder} onInput={e => setEmail(e.currentTarget.value)} /></label>
              <label class="rs-field"><span class="rs-field__label">{copy.passwordLabel}</span><input class="rs-input" name="password" type="password" autocomplete="off" value={password()} onInput={e => setPassword(e.currentTarget.value)} /></label>
            </Show>
            <Show when={mode() === 'reset'}>
              <label class="rs-field"><span class="rs-field__label">{copy.confirmPasswordLabel}</span><input class="rs-input" name="confirmPassword" type="password" autocomplete="off" value={confirmPassword()} onInput={e => setConfirmPassword(e.currentTarget.value)} /></label>
            </Show>
            <Show when={mode() === 'signin'}>
              <Checkbox name="remember" color="primary">{copy.rememberLabel}</Checkbox>
            </Show>
            <Show when={mode() === 'code'}>
              <label class="rs-field"><span class="rs-field__label">{copy.otpLabel}</span><input class="rs-input" name="otp" inputmode="numeric" maxlength={6} placeholder="482910" value={otp()} onInput={e => setOtp(e.currentTarget.value)} /><span class="rs-meta">{copy.otpHint}</span></label>
              <InputOTP length={6} value={otp()} aria-label={copy.otpLabel} onComplete={setOtp} />
            </Show>
            <Button type="submit" color="primary" variant="solid" fullWidth>{copy.submitLabels[mode()]}</Button>
          </form>
          <Show when={feedback()}>{fb => <Alert color={fb().error ? 'danger' : 'success'} variant="flat">{fb().text}</Alert>}</Show>
        </div>
      </SolidFallback>
    </section>
  )
}

function SolidListScreen(props: { options: ReadyScreenMountOptions }) {
  const { copy, items } = getListData(props.options.locale)
  const departments = [...new Set(items.map(i => i.department))]
  const [query, setQuery] = createSignal('')
  const [status, setStatus] = createSignal('all')
  const [department, setDepartment] = createSignal('all')
  const [page, setPage] = createSignal(1)
  const res = () => filterAndPaginateCourses(items, { query: query(), status: status(), department: department(), page: page(), pageSize: 4 })

  return (
    <section class="rs-screen" data-screen="screen-list" aria-label={copy.title}>
      <SolidFallback options={props.options} emptyTitle={copy.emptyTitle} emptyDescription={copy.emptyDescription}>
        <header class="rs-header"><div class="rs-header__text"><h3 class="rs-title">{copy.title}</h3><p class="rs-subtitle">{copy.subtitle}</p></div></header>
        <div class="rs-grid rs-grid--auto">
          <label class="rs-field"><span class="rs-field__label">{copy.searchLabel}</span><input class="rs-input" type="search" value={query()} placeholder={copy.searchPlaceholder} onInput={e => { setQuery(e.currentTarget.value); setPage(1) }} /></label>
          <label class="rs-field"><span class="rs-field__label">{copy.statusLabel}</span><select class="rs-select" value={status()} onChange={e => { setStatus(e.currentTarget.value); setPage(1) }}><option value="all">{copy.allOption}</option><For each={['active', 'draft', 'archived'] as const}>{k => <option value={k}>{copy.statuses[k]}</option>}</For></select></label>
          <label class="rs-field"><span class="rs-field__label">{copy.departmentLabel}</span><select class="rs-select" value={department()} onChange={e => { setDepartment(e.currentTarget.value); setPage(1) }}><option value="all">{copy.allOption}</option><For each={departments}>{d => <option value={d}>{d}</option>}</For></select></label>
        </div>
        <p class="rs-status" role="status" aria-live="polite">{copy.summary(res().filtered.length, items.length)}</p>
        <Show
          when={res().filtered.length > 0}
          fallback={<EmptyState title={copy.noMatchesTitle} description={copy.noMatchesDescription} size="compact" headingLevel={4} action={<Button color="primary" variant="flat" size="sm" onClick={() => { setQuery(''); setStatus('all'); setDepartment('all'); setPage(1) }}>{copy.clearFilters}</Button>} />}
        >
          <div class="rs-table-wrap">
            <table class="rs-table">
              <thead><tr><th scope="col">{copy.columns.course}</th><th scope="col">{copy.columns.department}</th><th scope="col">{copy.columns.instructor}</th><th scope="col">{copy.columns.enrolled}</th><th scope="col">{copy.columns.status}</th></tr></thead>
              <tbody>
                <For each={res().pageItems}>
                  {item => (
                    <tr>
                      <td><strong>{item.title}</strong><div class="rs-meta">{item.code}</div></td>
                      <td>{item.department}</td>
                      <td>{item.instructor}</td>
                      <td>{item.enrolled}</td>
                      <td><Chip size="sm" variant="flat" color={statusColor(item.status)}>{copy.statuses[item.status]}</Chip></td>
                    </tr>
                  )}
                </For>
              </tbody>
            </table>
          </div>
          <Pagination total={res().totalPages} page={res().page} showControls color="primary" label={copy.title} onPageChange={setPage} />
        </Show>
      </SolidFallback>
    </section>
  )
}

function SolidDetailScreen(props: { options: ReadyScreenMountOptions }) {
  const data = getDetailData(props.options.locale)
  const [tab, setTab] = createSignal<'overview' | 'history' | 'notes'>('overview')
  const [archived, setArchived] = createSignal(false)
  const [notes, setNotes] = createSignal([...data.initialNotes])
  const [draft, setDraft] = createSignal('')
  const [feedback, setFeedback] = createSignal('')
  const [error, setError] = createSignal('')

  return (
    <section class="rs-screen" data-screen="screen-detail" aria-label={data.title}>
      <SolidFallback options={props.options} emptyTitle={data.emptyTitle} emptyDescription={data.emptyDescription}>
        <Breadcrumbs size="sm"><For each={data.breadcrumbs}>{(label, i) => <BreadcrumbItem isCurrent={i() === data.breadcrumbs.length - 1}>{label}</BreadcrumbItem>}</For></Breadcrumbs>
        <header class="rs-header">
          <div class="rs-header__text"><h3 class="rs-title">{`${data.code} · ${data.title}`}</h3><p class="rs-subtitle">{data.summary}</p></div>
          <div class="rs-actions">
            <Chip color={archived() ? 'default' : 'success'} variant="flat" size="sm">{archived() ? data.statusArchived : data.statusActive}</Chip>
            <Button color="primary" size="sm" onClick={() => setFeedback(data.publishedFeedback)}>{data.primaryAction}</Button>
            <Button color={archived() ? 'success' : 'danger'} variant="flat" size="sm" onClick={() => { setArchived(a => !a); setFeedback(data.archivedFeedback) }}>{archived() ? data.restoreAction : data.archiveAction}</Button>
          </div>
        </header>
        <Show when={feedback()}><Alert color="success" variant="flat">{feedback()}</Alert></Show>
        <div class="rs-tabs-bar" role="tablist" aria-label={data.title}>
          <For each={['overview', 'history', 'notes'] as const}>{k => <button type="button" role="tab" class="rs-tab-btn" aria-selected={tab() === k ? 'true' : 'false'} onClick={() => setTab(k)}>{data.tabs[k]}</button>}</For>
        </div>
        <div class="rs-card" role="tabpanel">
          <Show when={tab() === 'overview'}><KeyValue divided><For each={data.metadata}>{entry => <KeyValueItem label={entry.label}>{entry.value}</KeyValueItem>}</For></KeyValue></Show>
          <Show when={tab() === 'history'}><Timeline label={data.tabs.history}><For each={data.history}>{item => <TimelineItem title={item.title} time={item.time}>{item.detail}</TimelineItem>}</For></Timeline></Show>
          <Show when={tab() === 'notes'}>
            <ul class="rs-list"><For each={notes()}>{note => <li class="rs-list-item"><div><strong>{note.author}</strong><p class="rs-status">{note.text}</p></div></li>}</For></ul>
            <form class="rs-form" onSubmit={e => {
              e.preventDefault()
              if (!draft().trim()) { setError(data.noteEmptyError); return }
              setNotes(prev => [{ id: `n-${prev.length + 1}`, author: data.metadata[0]!.value, text: draft().trim() }, ...prev])
              setDraft(''); setError('')
            }}>
              <label class="rs-field"><span class="rs-field__label">{data.noteLabel}</span><textarea class="rs-textarea" value={draft()} placeholder={data.notePlaceholder} onInput={e => setDraft(e.currentTarget.value)} /></label>
              <Show when={error()}><p class="rs-status rs-status--error" role="alert">{error()}</p></Show>
              <div class="rs-actions"><Button type="submit" color="primary" size="sm">{data.addNoteAction}</Button></div>
            </form>
          </Show>
        </div>
      </SolidFallback>
    </section>
  )
}

function SolidSettingsScreen(props: { options: ReadyScreenMountOptions }) {
  const data = getSettingsData(props.options.locale)
  const [section, setSection] = createSignal<'general' | 'security'>('general')
  const [saved, setSaved] = createSignal<SettingsValues>({ ...data.defaults })
  const [draft, setDraft] = createSignal<SettingsValues>({ ...data.defaults })
  const [message, setMessage] = createSignal('')
  const [error, setError] = createSignal('')
  const dirty = () => !areSettingsEqual(saved(), draft())

  return (
    <section class="rs-screen" data-screen="screen-settings" aria-label={data.title}>
      <SolidFallback options={props.options} emptyTitle={data.emptyTitle} emptyDescription={data.emptyDescription}>
        <header class="rs-header">
          <div class="rs-header__text"><h3 class="rs-title">{data.title}</h3><p class="rs-subtitle">{data.subtitle}</p></div>
          <Chip color={dirty() ? 'warning' : 'success'} variant="flat" size="sm">{dirty() ? data.unsavedBadge : data.savedBadge}</Chip>
        </header>
        <div class="rs-tabs-bar" role="tablist" aria-label={data.title}>
          <For each={['general', 'security'] as const}>{k => <button type="button" role="tab" class="rs-tab-btn" aria-selected={section() === k ? 'true' : 'false'} onClick={() => setSection(k)}>{data.sections[k]}</button>}</For>
        </div>
        <Show when={error()}><Alert color="danger" variant="flat">{error()}</Alert></Show>
        <Show when={message()}><Alert color="success" variant="flat">{message()}</Alert></Show>
        <form class="rs-card rs-form" onSubmit={e => {
          e.preventDefault()
          if (!draft().workspaceName.trim()) { setError(data.invalidNameError); setMessage(''); return }
          const next = { ...draft(), workspaceName: draft().workspaceName.trim() }
          setSaved(next); setDraft(next); setError(''); setMessage(data.savedMessage)
        }}>
          <Show
            when={section() === 'general'}
            fallback={
              <>
                <UmSwitch color="primary" checked={draft().autoArchive} onChange={e => { setDraft(d => ({ ...d, autoArchive: (e.currentTarget as HTMLInputElement).checked })); setMessage('') }}>{data.fields.autoArchive}</UmSwitch>
                <UmSwitch color="success" checked={draft().enforceTwoFactor} onChange={e => { setDraft(d => ({ ...d, enforceTwoFactor: (e.currentTarget as HTMLInputElement).checked })); setMessage('') }}>{data.fields.enforceTwoFactor}</UmSwitch>
              </>
            }
          >
            <label class="rs-field"><span class="rs-field__label">{data.fields.workspaceName}</span><input class="rs-input" value={draft().workspaceName} onInput={e => { setDraft(d => ({ ...d, workspaceName: e.currentTarget.value })); setMessage('') }} /></label>
            <label class="rs-field"><span class="rs-field__label">{data.fields.supportEmail}</span><input class="rs-input" type="email" value={draft().supportEmail} onInput={e => { setDraft(d => ({ ...d, supportEmail: e.currentTarget.value })); setMessage('') }} /></label>
            <label class="rs-field"><span class="rs-field__label">{data.fields.timezone}</span><select class="rs-select" value={draft().timezone} onChange={e => { setDraft(d => ({ ...d, timezone: e.currentTarget.value })); setMessage('') }}><For each={data.timezones}>{tz => <option value={tz.value}>{tz.label}</option>}</For></select></label>
            <UmSwitch color="primary" checked={draft().publicCatalog} onChange={e => { setDraft(d => ({ ...d, publicCatalog: (e.currentTarget as HTMLInputElement).checked })); setMessage('') }}>{data.fields.publicCatalog}</UmSwitch>
          </Show>
          <div class="rs-actions">
            <Button type="submit" color="primary" size="sm">{data.saveAction}</Button>
            <Button type="button" variant="bordered" size="sm" disabled={!dirty()} onClick={() => { setDraft({ ...saved() }); setError(''); setMessage(data.resetMessage) }}>{data.resetAction}</Button>
          </div>
        </form>
      </SolidFallback>
    </section>
  )
}

function SolidMembersScreen(props: { options: ReadyScreenMountOptions }) {
  const data = getMembersData(props.options.locale)
  const [members, setMembers] = createSignal<TeamMember[]>([...data.initialMembers])
  const [invites, setInvites] = createSignal<TeamInvite[]>([...data.initialInvites])
  const [email, setEmail] = createSignal('')
  const [role, setRole] = createSignal<MemberRole>('editor')
  const [feedback, setFeedback] = createSignal('')
  const [error, setError] = createSignal('')

  return (
    <section class="rs-screen" data-screen="screen-members" aria-label={data.title}>
      <SolidFallback options={props.options} emptyTitle={data.emptyTitle} emptyDescription={data.emptyDescription}>
        <header class="rs-header"><div class="rs-header__text"><h3 class="rs-title">{data.title}</h3><p class="rs-subtitle">{data.subtitle}</p></div></header>
        <Show when={error()}><Alert color="danger" variant="flat">{error()}</Alert></Show>
        <Show when={feedback()}><Alert color="success" variant="flat">{feedback()}</Alert></Show>
        <form class="rs-card rs-form" onSubmit={e => {
          e.preventDefault()
          const err = validateNewInvite(email(), members(), invites(), props.options.locale)
          if (err) { setError(err); setFeedback(''); return }
          const clean = email().trim()
          setInvites(prev => [{ id: `i-${Date.now()}`, email: clean, role: role(), inviteUrl: `https://northstar.example/invite/demo-${prev.length + 7042}` }, ...prev])
          setEmail(''); setError(''); setFeedback(data.invitedFeedback(clean))
        }}>
          <h4 class="rs-title">{data.inviteHeading}</h4>
          <div class="rs-grid rs-grid--auto">
            <label class="rs-field"><span class="rs-field__label">{data.emailLabel}</span><input class="rs-input" type="email" value={email()} placeholder={data.emailPlaceholder} onInput={e => setEmail(e.currentTarget.value)} /></label>
            <label class="rs-field"><span class="rs-field__label">{data.roleLabel}</span><select class="rs-select" value={role()} onChange={e => setRole(e.currentTarget.value as MemberRole)}><For each={['editor', 'reviewer', 'viewer'] as const}>{r => <option value={r}>{data.roles[r]}</option>}</For></select></label>
          </div>
          <div class="rs-actions"><Button type="submit" color="primary" size="sm">{data.inviteAction}</Button></div>
        </form>
        <div class="rs-card">
          <h4 class="rs-title">{data.membersHeading}</h4>
          <ul class="rs-list">
            <For each={members()}>
              {member => (
                <li class="rs-list-item">
                  <div><strong>{member.name}</strong><div class="rs-meta">{member.email}</div></div>
                  <select class="rs-select" aria-label={`${member.name} — ${data.roleLabel}`} value={member.role} style={{ 'inline-size': 'auto' }} onChange={e => {
                    const next = e.currentTarget.value as MemberRole
                    setMembers(prev => prev.map(m => (m.id === member.id ? { ...m, role: next } : m)))
                    setFeedback(data.roleChangedFeedback(member.name, data.roles[next])); setError('')
                  }}><For each={['owner', 'editor', 'reviewer', 'viewer'] as const}>{r => <option value={r}>{data.roles[r]}</option>}</For></select>
                </li>
              )}
            </For>
          </ul>
        </div>
        <div class="rs-card">
          <h4 class="rs-title">{data.pendingHeading}</h4>
          <ul class="rs-list">
            <For each={invites()}>
              {invite => (
                <li class="rs-list-item">
                  <div><strong>{invite.email}</strong><div class="rs-meta">{data.roles[invite.role]}</div></div>
                  <div class="rs-actions">
                    <CopyButton text={invite.inviteUrl} label={data.copyLinkLabel} copiedLabel={data.copiedLabel} size="sm" variant="flat" />
                    <Button color="danger" variant="light" size="sm" onClick={() => { setInvites(prev => prev.filter(i => i.id !== invite.id)); setFeedback(data.revokedFeedback(invite.email)) }}>{data.revokeAction}</Button>
                  </div>
                </li>
              )}
            </For>
          </ul>
        </div>
      </SolidFallback>
    </section>
  )
}

function SolidApprovalsScreen(props: { options: ReadyScreenMountOptions }) {
  const data = getApprovalsData(props.options.locale)
  const [items, setItems] = createSignal<readonly ApprovalRequest[]>([...data.initialItems])
  const [filter, setFilter] = createSignal<'all' | 'pending' | 'decided'>('all')
  const [selectedId, setSelectedId] = createSignal(data.initialItems[0]!.id)
  const [note, setNote] = createSignal('')
  const [error, setError] = createSignal('')
  const [feedback, setFeedback] = createSignal('')

  const visible = () => items().filter(i => filter() === 'pending' ? i.status === 'pending' : filter() === 'decided' ? i.status !== 'pending' : true)
  const active = () => visible().find(i => i.id === selectedId()) ?? visible()[0]
  const decide = (next: 'approved' | 'changes' | 'rejected') => {
    const current = active()
    if (!current) return
    const res = applyApprovalDecision(items(), current.id, next, note(), props.options.locale)
    setItems(res.items); setError(res.error ?? ''); setFeedback(res.feedback ?? '')
    if (!res.error) setNote('')
  }

  return (
    <section class="rs-screen" data-screen="screen-approvals" aria-label={data.title}>
      <SolidFallback options={props.options} emptyTitle={data.emptyTitle} emptyDescription={data.emptyDescription}>
        <header class="rs-header"><div class="rs-header__text"><h3 class="rs-title">{data.title}</h3><p class="rs-subtitle">{data.subtitle}</p></div></header>
        <Show when={feedback()}><Alert color="success" variant="flat">{feedback()}</Alert></Show>
        <div class="rs-tabs-bar" role="tablist" aria-label={data.title}>
          <For each={['all', 'pending', 'decided'] as const}>{k => <button type="button" role="tab" class="rs-tab-btn" aria-selected={filter() === k ? 'true' : 'false'} onClick={() => setFilter(k)}>{data.filters[k]}</button>}</For>
        </div>
        <div class="rs-split rs-split--wide-list">
          <ul class="rs-list">
            <For each={visible()}>
              {item => (
                <li>
                  <button type="button" class={`rs-list-item rs-list-item--selectable${item.id === active()?.id ? ' rs-list-item--active' : ''}`} aria-pressed={item.id === active()?.id ? 'true' : 'false'} onClick={() => { setSelectedId(item.id); setError('') }}>
                    <div><strong>{item.title}</strong><div class="rs-meta">{`${item.requester} · ${item.submittedAt}`}</div></div>
                    <Chip size="sm" variant="flat" color={statusColor(item.status)}>{data.statuses[item.status]}</Chip>
                  </button>
                </li>
              )}
            </For>
          </ul>
          <div class="rs-card">
            <Show when={active()} fallback={<EmptyState title={data.emptyTitle} description={data.emptyDescription} size="compact" headingLevel={4} />}>
              {current => (
                <>
                  <h4 class="rs-title">{current().title}</h4>
                  <p class="rs-status">{current().summary}</p>
                  <KeyValue divided>
                    <KeyValueItem label={data.fields.requester}>{current().requester}</KeyValueItem>
                    <KeyValueItem label={data.fields.category}>{current().category}</KeyValueItem>
                    <KeyValueItem label={data.fields.submitted}>{current().submittedAt}</KeyValueItem>
                    <KeyValueItem label={data.fields.impact}>{current().amount}</KeyValueItem>
                  </KeyValue>
                  <label class="rs-field"><span class="rs-field__label">{data.noteLabel}</span><textarea class="rs-textarea" value={note()} placeholder={data.notePlaceholder} onInput={e => setNote(e.currentTarget.value)} /></label>
                  <Show when={error()}><Alert color="danger" variant="flat">{error()}</Alert></Show>
                  <div class="rs-actions">
                    <Button color="success" size="sm" onClick={() => decide('approved')}>{data.approveAction}</Button>
                    <Button color="warning" variant="flat" size="sm" onClick={() => decide('changes')}>{data.changesAction}</Button>
                    <Button color="danger" variant="flat" size="sm" onClick={() => decide('rejected')}>{data.rejectAction}</Button>
                  </div>
                </>
              )}
            </Show>
          </div>
        </div>
      </SolidFallback>
    </section>
  )
}

function SolidDashboardScreen(props: { options: ReadyScreenMountOptions }) {
  const data = getDashboardData(props.options.locale)
  const [period, setPeriod] = createSignal<DashboardPeriod>('7d')
  const ds = () => data.datasets[period()]
  const chartLocale = props.options.locale === 'uk' ? 'uk-UA' : 'en-US'

  return (
    <section class="rs-screen" data-screen="screen-dashboard" aria-label={data.title}>
      <SolidFallback options={props.options} emptyTitle={data.emptyTitle} emptyDescription={data.emptyDescription}>
        <header class="rs-header">
          <div class="rs-header__text"><h3 class="rs-title">{data.title}</h3><p class="rs-subtitle">{data.subtitle}</p></div>
          <select class="rs-select" aria-label={data.periodLabel} value={period()} style={{ 'inline-size': 'auto' }} onChange={e => setPeriod(e.currentTarget.value as DashboardPeriod)}>
            <For each={['7d', '30d', '90d'] as const}>{p => <option value={p}>{data.periods[p]}</option>}</For>
          </select>
        </header>
        <Alert color="warning" variant="flat" title={data.alertTitle}>{data.alertBody}</Alert>
        <div class="rs-grid rs-grid--auto"><For each={ds().kpis}>{kpi => <Stat label={kpi.label} value={kpi.value} trend={kpi.trend} direction={kpi.direction} tone={kpi.tone} variant="card" />}</For></div>
        <div class="rs-grid rs-grid--charts">
          <div class="rs-card"><LineChart label={data.lineChartTitle} height={220} locale={chartLocale} categories={[...ds().categories]} series={ds().lineSeries.map(s => ({ name: s.name, values: [...s.values] }))} /></div>
          <div class="rs-card"><BarChart label={data.barChartTitle} height={220} locale={chartLocale} categories={[...ds().barCategories]} series={ds().barSeries.map(s => ({ name: s.name, values: [...s.values] }))} /></div>
          <div class="rs-card"><DonutChart label={data.donutChartTitle} locale={chartLocale} items={ds().donutSlices.map(s => ({ label: s.name, value: s.value }))} /></div>
        </div>
      </SolidFallback>
    </section>
  )
}

function SolidChatScreen(props: { options: ReadyScreenMountOptions }) {
  const data = getChatScreenData(props.options.locale)
  const [messages, setMessages] = createSignal<ScreenChatMessage[]>([...data.initialMessages])
  const [draft, setDraft] = createSignal('')
  const send = (raw: string) => {
    const clean = raw.trim()
    if (!clean) return
    const reply = data.replyFor(clean)
    setMessages(prev => [
      ...prev,
      { id: `cm-${prev.length + 1}`, author: data.userAuthor, side: 'end', time: '10:25', status: 'read', text: clean },
      { id: `cm-${prev.length + 2}`, author: data.assistantAuthor, variant: 'plain', time: '10:25', text: reply.text, sources: reply.sources },
    ])
    setDraft('')
  }

  return (
    <section class="rs-screen" data-screen="screen-chat" aria-label={data.title}>
      <SolidFallback options={props.options} emptyTitle={data.emptyTitle} emptyDescription={data.emptyDescription}>
        <header class="rs-header">
          <div class="rs-header__text"><h3 class="rs-title">{data.title}</h3><p class="rs-subtitle">{data.subtitle}</p></div>
          <Button variant="bordered" size="sm" onClick={() => setMessages([])}>{data.clearAction}</Button>
        </header>
        <Show when={messages().length > 0} fallback={<EmptyState title={data.emptyTitle} description={data.emptyDescription} size="compact" headingLevel={4} />}>
          <div class="rs-card">
            <ChatMessageList label={data.listLabel}>
              <For each={messages()}>
                {msg => (
                  <ChatMessage author={msg.author} time={msg.time} side={msg.side} variant={msg.variant} status={msg.status} sources={msg.sources ? [...msg.sources] : undefined} actions={msg.variant === 'plain' ? <CopyButton text={msg.text} label={data.copyLabel} copiedLabel={data.copiedLabel} size="sm" variant="light" iconOnly /> : undefined}>
                    <p>{msg.text}</p>
                  </ChatMessage>
                )}
              </For>
            </ChatMessageList>
          </div>
        </Show>
        <div class="rs-actions"><For each={data.prompts}>{p => <Button size="sm" variant="flat" color="secondary" onClick={() => send(p)}>{p}</Button>}</For></div>
        <form class="rs-chat-form" onSubmit={e => { e.preventDefault(); send(draft()) }}>
          <input class="rs-input" name="question" value={draft()} aria-label={data.inputLabel} placeholder={data.inputPlaceholder} onInput={e => setDraft(e.currentTarget.value)} />
          <Button type="submit" color="primary">{data.sendAction}</Button>
        </form>
      </SolidFallback>
    </section>
  )
}

function SolidFilesScreen(props: { options: ReadyScreenMountOptions }) {
  const data = getFilesData(props.options.locale)
  const [files, setFiles] = createSignal<ManagedFile[]>([...data.initialFiles])
  const [folderId, setFolderId] = createSignal('root')
  const [query, setQuery] = createSignal('')
  const [selectedId, setSelectedId] = createSignal(data.initialFiles[0]!.id)
  const [feedback, setFeedback] = createSignal('')
  const visible = () => filterFilesByFolderAndQuery(files(), folderId(), query())
  const active = () => visible().find(f => f.id === selectedId()) ?? visible()[0]
  const addFile = (name: string) => {
    const created: ManagedFile = { id: `f-${files().length + 1}`, folderId: folderId() === 'root' ? 'syllabi' : folderId(), name, kind: 'PDF document', size: '160 KB', updated: '25 Dec 2026', owner: data.initialFiles[0]!.owner }
    setFiles(prev => [created, ...prev]); setSelectedId(created.id); setFeedback(data.uploadedFeedback(name))
  }

  return (
    <section class="rs-screen" data-screen="screen-files" aria-label={data.title}>
      <SolidFallback options={props.options} emptyTitle={data.emptyTitle} emptyDescription={data.emptyDescription}>
        <header class="rs-header">
          <div class="rs-header__text"><h3 class="rs-title">{data.title}</h3><p class="rs-subtitle">{data.subtitle}</p></div>
          <Button color="primary" variant="flat" size="sm" onClick={() => addFile(`course-notes-${files().length + 1}.pdf`)}>{data.addDemoFileAction}</Button>
        </header>
        <Show when={feedback()}><Alert color="success" variant="flat">{feedback()}</Alert></Show>
        <div class="rs-split">
          <div class="rs-card">
            <TreeView label={data.treeLabel} selectionMode="single" items={data.folders.map(f => ({ value: f.id, label: f.label, children: f.children?.map(c => ({ value: c.id, label: c.label })) }))} expandedKeys={['root']} selectedKeys={[folderId()]} onSelectionChange={keys => { if (keys[0]) setFolderId(keys[0]) }} />
          </div>
          <div class="rs-grid">
            <input class="rs-input" type="search" value={query()} aria-label={data.searchLabel} placeholder={data.searchPlaceholder} onInput={e => setQuery(e.currentTarget.value)} />
            <Upload label={data.uploadLabel} hint={data.uploadHint} multiple onFilesChange={incoming => { if (incoming[0]) addFile(incoming[0].name) }} />
            <Show when={visible().length > 0} fallback={<EmptyState title={data.emptyTitle} description={data.emptyDescription} size="compact" headingLevel={4} />}>
              <ul class="rs-list">
                <For each={visible()}>
                  {file => <li><button type="button" class={`rs-list-item rs-list-item--selectable${file.id === active()?.id ? ' rs-list-item--active' : ''}`} aria-pressed={file.id === active()?.id ? 'true' : 'false'} onClick={() => setSelectedId(file.id)}><div><strong>{file.name}</strong><div class="rs-meta">{`${file.kind} · ${file.size}`}</div></div><Chip size="sm" variant="flat">{file.folderId}</Chip></button></li>}
                </For>
              </ul>
            </Show>
            <Show when={active()}>
              {current => (
                <div class="rs-card">
                  <h4 class="rs-title">{`${data.detailsHeading}: ${current().name}`}</h4>
                  <KeyValue divided>
                    <KeyValueItem label={data.fields.kind}>{current().kind}</KeyValueItem>
                    <KeyValueItem label={data.fields.size}>{current().size}</KeyValueItem>
                    <KeyValueItem label={data.fields.updated}>{current().updated}</KeyValueItem>
                    <KeyValueItem label={data.fields.owner}>{current().owner}</KeyValueItem>
                  </KeyValue>
                </div>
              )}
            </Show>
          </div>
        </div>
      </SolidFallback>
    </section>
  )
}

function SolidNotificationsScreen(props: { options: ReadyScreenMountOptions }) {
  const data = getNotificationsData(props.options.locale)
  const [rows, setRows] = createSignal<readonly NotificationPreferenceRow[]>([...data.initialRows])
  const [digest, setDigest] = createSignal('daily')
  const [muteAll, setMuteAll] = createSignal(false)
  const [feedback, setFeedback] = createSignal('')
  const channels: readonly NotificationChannel[] = ['email', 'inApp', 'digest']

  return (
    <section class="rs-screen" data-screen="screen-notifications" aria-label={data.title}>
      <SolidFallback options={props.options} emptyTitle={data.emptyTitle} emptyDescription={data.emptyDescription}>
        <header class="rs-header"><div class="rs-header__text"><h3 class="rs-title">{data.title}</h3><p class="rs-subtitle">{data.subtitle}</p></div></header>
        <Show when={feedback()}><Alert color="success" variant="flat">{feedback()}</Alert></Show>
        <div class="rs-card">
          <div class="rs-actions" style={{ 'justify-content': 'space-between' }}>
            <UmSwitch color="warning" checked={muteAll()} onChange={e => { setMuteAll((e.currentTarget as HTMLInputElement).checked); setFeedback('') }}>{data.muteAllLabel}</UmSwitch>
            <label class="rs-toolbar__label">{data.digestLabel}<select class="rs-select" value={digest()} style={{ 'inline-size': 'auto' }} onChange={e => { setDigest(e.currentTarget.value); setFeedback('') }}><For each={data.digestOptions}>{o => <option value={o.value}>{o.label}</option>}</For></select></label>
          </div>
        </div>
        <div class="rs-table-wrap">
          <table class="rs-table">
            <thead><tr><th scope="col">{data.title}</th><For each={channels}>{ch => <th scope="col">{data.channels[ch]}</th>}</For></tr></thead>
            <tbody>
              <For each={rows()}>
                {row => (
                  <tr>
                    <td><strong>{row.label}</strong><div class="rs-meta">{row.description}</div></td>
                    <For each={channels}>
                      {ch => {
                        const disabled = () => muteAll() && row.id !== 'security'
                        return <td><UmSwitch size="sm" color="primary" checked={row[ch] && !disabled()} disabled={disabled()} aria-label={`${row.label} — ${data.channels[ch]}`} onChange={e => { setRows(prev => toggleNotificationCell(prev, row.id, ch, (e.currentTarget as HTMLInputElement).checked)); setFeedback('') }} /></td>
                      }}
                    </For>
                  </tr>
                )}
              </For>
            </tbody>
          </table>
        </div>
        <div class="rs-actions">
          <Button color="primary" size="sm" onClick={() => setFeedback(data.savedFeedback(countEnabledNotifications(rows(), muteAll())))}>{data.saveAction}</Button>
          <Button variant="bordered" size="sm" onClick={() => { setRows([...data.initialRows]); setMuteAll(false); setDigest('daily'); setFeedback('') }}>{data.resetAction}</Button>
        </div>
      </SolidFallback>
    </section>
  )
}

function SolidAuditLogScreen(props: { options: ReadyScreenMountOptions }) {
  const data = getAuditLogData(props.options.locale)
  const [query, setQuery] = createSignal('')
  const [severity, setSeverity] = createSignal('all')
  const [selectedId, setSelectedId] = createSignal(data.initialEvents[0]!.id)
  const filtered = () => filterAuditEvents(data.initialEvents, query(), severity())
  const active = () => filtered().find(e => e.id === selectedId()) ?? filtered()[0]

  return (
    <section class="rs-screen" data-screen="screen-audit-log" aria-label={data.title}>
      <SolidFallback options={props.options} emptyTitle={data.emptyTitle} emptyDescription={data.emptyDescription}>
        <header class="rs-header"><div class="rs-header__text"><h3 class="rs-title">{data.title}</h3><p class="rs-subtitle">{data.subtitle}</p></div></header>
        <div class="rs-grid rs-grid--auto">
          <label class="rs-field"><span class="rs-field__label">{data.searchLabel}</span><input class="rs-input" type="search" value={query()} placeholder={data.searchPlaceholder} onInput={e => setQuery(e.currentTarget.value)} /></label>
          <label class="rs-field"><span class="rs-field__label">{data.severityLabel}</span><select class="rs-select" value={severity()} onChange={e => setSeverity(e.currentTarget.value)}><option value="all">{data.allOption}</option><For each={['info', 'warning', 'danger'] as const}>{s => <option value={s}>{data.severities[s]}</option>}</For></select></label>
        </div>
        <div class="rs-actions">
          <CopyButton text={serializeAuditCsv(filtered())} label={data.copyCsvLabel} copiedLabel={data.copiedLabel} size="sm" variant="flat" color="primary" />
          <CopyButton text={JSON.stringify(filtered(), null, 2)} label={data.copyJsonLabel} copiedLabel={data.copiedLabel} size="sm" variant="bordered" />
        </div>
        <Show when={filtered().length > 0} fallback={<EmptyState title={data.emptyTitle} description={data.emptyDescription} size="compact" headingLevel={4} />}>
          <div class="rs-table-wrap">
            <table class="rs-table">
              <thead><tr><th scope="col">{data.columns.time}</th><th scope="col">{data.columns.actor}</th><th scope="col">{data.columns.action}</th><th scope="col">{data.columns.severity}</th></tr></thead>
              <tbody>
                <For each={filtered()}>
                  {ev => (
                    <tr>
                      <td>{ev.timestamp}</td>
                      <td>{ev.actor}</td>
                      <td><button type="button" class="rs-table__row-btn" onClick={() => setSelectedId(ev.id)}>{ev.action}</button></td>
                      <td><Chip size="sm" variant="flat" color={statusColor(ev.severity)}>{data.severities[ev.severity]}</Chip></td>
                    </tr>
                  )}
                </For>
              </tbody>
            </table>
          </div>
          <Show when={active()}>
            {current => (
              <div class="rs-card">
                <h4 class="rs-title">{`${data.detailsHeading}: ${current().action}`}</h4>
                <KeyValue divided>
                  <KeyValueItem label={data.columns.actor}>{current().actor}</KeyValueItem>
                  <KeyValueItem label={data.resourceLabel}>{current().resource}</KeyValueItem>
                  <KeyValueItem label={data.ipLabel}>{current().ip}</KeyValueItem>
                  <KeyValueItem label={data.columns.time}>{current().timestamp}</KeyValueItem>
                </KeyValue>
              </div>
            )}
          </Show>
        </Show>
      </SolidFallback>
    </section>
  )
}

function SolidReportScreen(props: { options: ReadyScreenMountOptions }) {
  const data = getReportData(props.options.locale)
  const [period, setPeriod] = createSignal<ReportPeriod>('q1')
  const [printNote, setPrintNote] = createSignal('')
  const slice = () => data.byPeriod[period()]
  const totals = () => computeReportTotals(slice().rows)
  const chartLocale = props.options.locale === 'uk' ? 'uk-UA' : 'en-US'

  return (
    <section class="rs-screen" data-screen="screen-report" aria-label={data.title}>
      <SolidFallback options={props.options} emptyTitle={data.emptyTitle} emptyDescription={data.emptyDescription}>
        <article class="rs-report-sheet">
          <header class="rs-header">
            <div class="rs-header__text"><h3 class="rs-title">{`${data.title} — ${data.periods[period()]}`}</h3><p class="rs-subtitle">{data.subtitle}</p></div>
            <div class="rs-actions rs-no-print">
              <select class="rs-select" aria-label={data.periodLabel} value={period()} style={{ 'inline-size': 'auto' }} onChange={e => setPeriod(e.currentTarget.value as ReportPeriod)}>
                <For each={['q1', 'q2', 'q3'] as const}>{p => <option value={p}>{data.periods[p]}</option>}</For>
              </select>
              <Button color="primary" size="sm" onClick={() => { if (typeof window !== 'undefined' && typeof window.print === 'function') { try { window.print() } catch { /* noop */ } } setPrintNote(data.printFeedback) }}>{data.printAction}</Button>
            </div>
          </header>
          <Show when={printNote()}><p class="rs-status rs-no-print" role="status">{printNote()}</p></Show>
          <div class="rs-grid rs-grid--auto"><For each={slice().kpis}>{kpi => <Stat label={kpi.label} value={kpi.value} variant="card" tone="primary" />}</For></div>
          <div class="rs-card"><BarChart label={data.chartTitle} height={200} locale={chartLocale} categories={slice().rows.map(r => r.department)} series={[{ name: data.columns.learners, values: slice().rows.map(r => r.learners) }]} /></div>
          <div class="rs-table-wrap">
            <table class="rs-table">
              <thead><tr><th scope="col">{data.columns.department}</th><th scope="col">{data.columns.courses}</th><th scope="col">{data.columns.learners}</th><th scope="col">{data.columns.completion}</th></tr></thead>
              <tbody><For each={slice().rows}>{r => <tr><td>{r.department}</td><td>{r.courses}</td><td>{r.learners}</td><td>{r.completion}</td></tr>}</For></tbody>
              <tfoot><tr><th scope="row">{data.totalsLabel}</th><td>{totals().courses}</td><td>{totals().learners}</td><td>—</td></tr></tfoot>
            </table>
          </div>
          <footer class="rs-report-footer">{`${data.preparedByLabel}: ${data.preparedByValue}`}</footer>
        </article>
      </SolidFallback>
    </section>
  )
}

function SolidOnboardingScreen(props: { options: ReadyScreenMountOptions }) {
  const data = getOnboardingData(props.options.locale)
  const [steps, setSteps] = createSignal<readonly OnboardingStep[]>([...data.initialSteps])
  const progress = () => computeOnboardingProgress(steps())

  return (
    <section class="rs-screen" data-screen="screen-onboarding" aria-label={data.title}>
      <SolidFallback options={props.options} emptyTitle={data.emptyTitle} emptyDescription={data.emptyDescription}>
        <header class="rs-header">
          <div class="rs-header__text"><h3 class="rs-title">{data.title}</h3><p class="rs-subtitle">{data.subtitle}</p></div>
          <Button variant="bordered" size="sm" onClick={() => setSteps([...data.initialSteps])}>{data.resetAction}</Button>
        </header>
        <div class="rs-card"><Progress value={progress().percent} color={progress().allResolved ? 'success' : 'primary'} label={data.progressLabel(progress().doneCount, progress().totalCount)} showValueLabel /></div>
        <Show when={progress().allResolved}><Alert color="success" variant="flat" title={data.completeTitle}>{data.completeDescription}</Alert></Show>
        <ul class="rs-list">
          <For each={steps()}>
            {step => (
              <li class="rs-list-item">
                <div>
                  <Checkbox color="success" lineThrough checked={step.done} onValueChange={v => setSteps(prev => prev.map(s => (s.id === step.id ? { ...s, done: v, skipped: false } : s)))}>{step.title}</Checkbox>
                  <div class="rs-meta">{step.description}</div>
                </div>
                <div class="rs-actions">
                  <Chip size="sm" variant="flat" color={step.done ? 'success' : step.skipped ? 'default' : 'secondary'}>{step.done ? data.doneBadge : step.skipped ? data.skippedBadge : step.estimated}</Chip>
                  <Button color="primary" variant="flat" size="sm" disabled={step.done} onClick={() => setSteps(prev => prev.map(s => (s.id === step.id ? { ...s, done: true, skipped: false } : s)))}>{step.actionLabel}</Button>
                  <Button variant="light" size="sm" onClick={() => setSteps(prev => prev.map(s => (s.id === step.id ? { ...s, skipped: !s.skipped, done: false } : s)))}>{step.skipped ? data.undoSkipAction : data.skipAction}</Button>
                </div>
              </li>
            )}
          </For>
        </ul>
      </SolidFallback>
    </section>
  )
}

function SolidReadyScreen(props: { slug: ReadyScreenSlug; options: ReadyScreenMountOptions }) {
  return (
    <Switch>
      <Match when={props.slug === 'screen-auth'}><SolidAuthScreen options={props.options} /></Match>
      <Match when={props.slug === 'screen-list'}><SolidListScreen options={props.options} /></Match>
      <Match when={props.slug === 'screen-detail'}><SolidDetailScreen options={props.options} /></Match>
      <Match when={props.slug === 'screen-settings'}><SolidSettingsScreen options={props.options} /></Match>
      <Match when={props.slug === 'screen-members'}><SolidMembersScreen options={props.options} /></Match>
      <Match when={props.slug === 'screen-approvals'}><SolidApprovalsScreen options={props.options} /></Match>
      <Match when={props.slug === 'screen-dashboard'}><SolidDashboardScreen options={props.options} /></Match>
      <Match when={props.slug === 'screen-chat'}><SolidChatScreen options={props.options} /></Match>
      <Match when={props.slug === 'screen-files'}><SolidFilesScreen options={props.options} /></Match>
      <Match when={props.slug === 'screen-notifications'}><SolidNotificationsScreen options={props.options} /></Match>
      <Match when={props.slug === 'screen-audit-log'}><SolidAuditLogScreen options={props.options} /></Match>
      <Match when={props.slug === 'screen-report'}><SolidReportScreen options={props.options} /></Match>
      <Match when={props.slug === 'screen-onboarding'}><SolidOnboardingScreen options={props.options} /></Match>
    </Switch>
  )
}

export function mountSolidReadyScreen(
  container: HTMLElement,
  slug: ReadyScreenSlug,
  options: ReadyScreenMountOptions,
): () => void {
  return render(() => <SolidReadyScreen slug={slug} options={options} />, container)
}
