/** @jsxImportSource react */
import { useState, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { Alert } from '@umstack/react/alert'
import { BreadcrumbItem, Breadcrumbs } from '@umstack/react/breadcrumbs'
import { Button } from '@umstack/react/button'
import { BarChart, DonutChart, LineChart } from '@umstack/react/chart'
import { ChatMessage, ChatMessageList } from '@umstack/react/chat-message'
import { Checkbox } from '@umstack/react/checkbox'
import { Chip } from '@umstack/react/chip'
import { CopyButton } from '@umstack/react/copy-button'
import { EmptyState } from '@umstack/react/empty-state'
import { InputOTP } from '@umstack/react/input-otp'
import { KeyValue, KeyValueItem } from '@umstack/react/key-value'
import { Pagination } from '@umstack/react/pagination'
import { Progress } from '@umstack/react/progress'
import { Skeleton } from '@umstack/react/skeleton'
import { Spinner } from '@umstack/react/spinner'
import { Stat } from '@umstack/react/stat'
import { Switch } from '@umstack/react/switch'
import { Timeline, TimelineItem } from '@umstack/react/timeline'
import { TreeView } from '@umstack/react/tree-view'
import { Upload } from '@umstack/react/upload'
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

function ScreenFallback({
  options,
  emptyTitle,
  emptyDescription,
  children,
}: {
  options: ReadyScreenMountOptions
  emptyTitle: string
  emptyDescription: string
  children: ReactNode
}) {
  const chrome = getScreenChromeCopy(options.locale)
  if (options.viewState === 'loading') {
    return (
      <div className="rs-skeleton-stack" role="status" aria-busy="true">
        <div className="rs-actions">
          <Spinner size="sm" color="primary" label={chrome.loadingText} />
          <span className="rs-status">{chrome.loadingText}</span>
        </div>
        <Skeleton className="rs-skel" />
        <Skeleton className="rs-skel" />
      </div>
    )
  }
  if (options.viewState === 'error') {
    return (
      <>
        <Alert color="danger" variant="flat" title={chrome.errorTitle}>{chrome.errorDescription}</Alert>
        <div className="rs-actions">
          <Button color="danger" variant="flat" size="sm" onClick={() => options.onRequestState('ready')}>{chrome.retryAction}</Button>
        </div>
      </>
    )
  }
  if (options.viewState === 'empty') {
    return (
      <EmptyState
        title={emptyTitle}
        description={emptyDescription}
        headingLevel={3}
        action={<Button color="primary" variant="flat" onClick={() => options.onRequestState('ready')}>{chrome.emptyRestoreAction}</Button>}
      />
    )
  }
  return <>{children}</>
}

function ReactAuthScreen({ options }: { options: ReadyScreenMountOptions }) {
  const copy = getAuthCopy(options.locale)
  const [mode, setMode] = useState<AuthMode>('signin')
  const [email, setEmail] = useState(copy.emailPlaceholder)
  const [name, setName] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [otp, setOtp] = useState('')
  const [feedback, setFeedback] = useState<{ error: boolean; text: string } | null>(null)

  return (
    <section className="rs-screen" data-screen="screen-auth" aria-label={copy.title}>
      <ScreenFallback options={options} emptyTitle={copy.emptyTitle} emptyDescription={copy.emptyDescription}>
        <header className="rs-header"><div className="rs-header__text"><h3 className="rs-title">{copy.title}</h3><p className="rs-subtitle">{copy.subtitle}</p></div></header>
        <div className="rs-card rs-card--narrow">
          <div className="rs-tabs-bar" role="tablist" aria-label={copy.title}>
            {(['signin', 'signup', 'reset', 'code'] as const).map(k => (
              <button key={k} type="button" role="tab" className="rs-tab-btn" aria-selected={mode === k} onClick={() => { setMode(k); setFeedback(null) }}>{copy.tabs[k]}</button>
            ))}
          </div>
          <form className="rs-form" noValidate onSubmit={e => {
            e.preventDefault()
            const res = validateAuthSubmission({ mode, email, name, password, confirmPassword, otp }, options.locale)
            setFeedback({ error: !res.valid, text: res.message })
          }}>
            {mode === 'signup' && (
              <label className="rs-field"><span className="rs-field__label">{copy.nameLabel}</span><input className="rs-input" name="name" value={name} placeholder={copy.namePlaceholder} onChange={e => setName(e.target.value)} /></label>
            )}
            {mode !== 'code' && (
              <>
                <label className="rs-field"><span className="rs-field__label">{copy.emailLabel}</span><input className="rs-input" name="email" type="email" value={email} placeholder={copy.emailPlaceholder} onChange={e => setEmail(e.target.value)} /></label>
                <label className="rs-field"><span className="rs-field__label">{copy.passwordLabel}</span><input className="rs-input" name="password" type="password" autoComplete="off" value={password} onChange={e => setPassword(e.target.value)} /></label>
              </>
            )}
            {mode === 'reset' && (
              <label className="rs-field"><span className="rs-field__label">{copy.confirmPasswordLabel}</span><input className="rs-input" name="confirmPassword" type="password" autoComplete="off" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} /></label>
            )}
            {mode === 'signin' && <Checkbox name="remember" color="primary">{copy.rememberLabel}</Checkbox>}
            {mode === 'code' && (
              <>
                <label className="rs-field"><span className="rs-field__label">{copy.otpLabel}</span><input className="rs-input" name="otp" inputMode="numeric" maxLength={6} placeholder="482910" value={otp} onChange={e => setOtp(e.target.value)} /><span className="rs-meta">{copy.otpHint}</span></label>
                <InputOTP length={6} value={otp} aria-label={copy.otpLabel} onChange={setOtp} />
              </>
            )}
            <Button type="submit" color="primary" variant="solid" fullWidth>{copy.submitLabels[mode]}</Button>
          </form>
          {feedback && <Alert color={feedback.error ? 'danger' : 'success'} variant="flat">{feedback.text}</Alert>}
        </div>
      </ScreenFallback>
    </section>
  )
}

function ReactListScreen({ options }: { options: ReadyScreenMountOptions }) {
  const { copy, items } = getListData(options.locale)
  const departments = [...new Set(items.map(i => i.department))]
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState('all')
  const [department, setDepartment] = useState('all')
  const [page, setPage] = useState(1)
  const res = filterAndPaginateCourses(items, { query, status, department, page, pageSize: 4 })

  return (
    <section className="rs-screen" data-screen="screen-list" aria-label={copy.title}>
      <ScreenFallback options={options} emptyTitle={copy.emptyTitle} emptyDescription={copy.emptyDescription}>
        <header className="rs-header"><div className="rs-header__text"><h3 className="rs-title">{copy.title}</h3><p className="rs-subtitle">{copy.subtitle}</p></div></header>
        <div className="rs-grid rs-grid--auto">
          <label className="rs-field"><span className="rs-field__label">{copy.searchLabel}</span><input className="rs-input" type="search" value={query} placeholder={copy.searchPlaceholder} onChange={e => { setQuery(e.target.value); setPage(1) }} /></label>
          <label className="rs-field"><span className="rs-field__label">{copy.statusLabel}</span><select className="rs-select" value={status} onChange={e => { setStatus(e.target.value); setPage(1) }}><option value="all">{copy.allOption}</option>{(['active', 'draft', 'archived'] as const).map(k => <option key={k} value={k}>{copy.statuses[k]}</option>)}</select></label>
          <label className="rs-field"><span className="rs-field__label">{copy.departmentLabel}</span><select className="rs-select" value={department} onChange={e => { setDepartment(e.target.value); setPage(1) }}><option value="all">{copy.allOption}</option>{departments.map(d => <option key={d} value={d}>{d}</option>)}</select></label>
        </div>
        <p className="rs-status" role="status" aria-live="polite">{copy.summary(res.filtered.length, items.length)}</p>
        {res.filtered.length === 0 ? (
          <EmptyState title={copy.noMatchesTitle} description={copy.noMatchesDescription} size="compact" headingLevel={4} action={<Button color="primary" variant="flat" size="sm" onClick={() => { setQuery(''); setStatus('all'); setDepartment('all'); setPage(1) }}>{copy.clearFilters}</Button>} />
        ) : (
          <>
            <div className="rs-table-wrap">
              <table className="rs-table">
                <thead><tr><th scope="col">{copy.columns.course}</th><th scope="col">{copy.columns.department}</th><th scope="col">{copy.columns.instructor}</th><th scope="col">{copy.columns.enrolled}</th><th scope="col">{copy.columns.status}</th></tr></thead>
                <tbody>
                  {res.pageItems.map(item => (
                    <tr key={item.id}>
                      <td><strong>{item.title}</strong><div className="rs-meta">{item.code}</div></td>
                      <td>{item.department}</td>
                      <td>{item.instructor}</td>
                      <td>{item.enrolled}</td>
                      <td><Chip size="sm" variant="flat" color={statusColor(item.status)}>{copy.statuses[item.status]}</Chip></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination total={res.totalPages} page={res.page} showControls color="primary" label={copy.title} onPageChange={setPage} />
          </>
        )}
      </ScreenFallback>
    </section>
  )
}

function ReactDetailScreen({ options }: { options: ReadyScreenMountOptions }) {
  const data = getDetailData(options.locale)
  const [tab, setTab] = useState<'overview' | 'history' | 'notes'>('overview')
  const [archived, setArchived] = useState(false)
  const [notes, setNotes] = useState(() => [...data.initialNotes])
  const [draft, setDraft] = useState('')
  const [feedback, setFeedback] = useState('')
  const [error, setError] = useState('')

  return (
    <section className="rs-screen" data-screen="screen-detail" aria-label={data.title}>
      <ScreenFallback options={options} emptyTitle={data.emptyTitle} emptyDescription={data.emptyDescription}>
        <Breadcrumbs size="sm">{data.breadcrumbs.map((label, i) => <BreadcrumbItem key={label} isCurrent={i === data.breadcrumbs.length - 1}>{label}</BreadcrumbItem>)}</Breadcrumbs>
        <header className="rs-header">
          <div className="rs-header__text"><h3 className="rs-title">{`${data.code} · ${data.title}`}</h3><p className="rs-subtitle">{data.summary}</p></div>
          <div className="rs-actions">
            <Chip color={archived ? 'default' : 'success'} variant="flat" size="sm">{archived ? data.statusArchived : data.statusActive}</Chip>
            <Button color="primary" size="sm" onClick={() => setFeedback(data.publishedFeedback)}>{data.primaryAction}</Button>
            <Button color={archived ? 'success' : 'danger'} variant="flat" size="sm" onClick={() => { setArchived(a => !a); setFeedback(data.archivedFeedback) }}>{archived ? data.restoreAction : data.archiveAction}</Button>
          </div>
        </header>
        {feedback && <Alert color="success" variant="flat">{feedback}</Alert>}
        <div className="rs-tabs-bar" role="tablist" aria-label={data.title}>
          {(['overview', 'history', 'notes'] as const).map(k => (
            <button key={k} type="button" role="tab" className="rs-tab-btn" aria-selected={tab === k} onClick={() => setTab(k)}>{data.tabs[k]}</button>
          ))}
        </div>
        <div className="rs-card" role="tabpanel">
          {tab === 'overview' && <KeyValue divided>{data.metadata.map(entry => <KeyValueItem key={entry.label} label={entry.label}>{entry.value}</KeyValueItem>)}</KeyValue>}
          {tab === 'history' && <Timeline label={data.tabs.history}>{data.history.map(item => <TimelineItem key={item.id} title={item.title} time={item.time}>{item.detail}</TimelineItem>)}</Timeline>}
          {tab === 'notes' && (
            <>
              <ul className="rs-list">{notes.map(note => <li key={note.id} className="rs-list-item"><div><strong>{note.author}</strong><p className="rs-status">{note.text}</p></div></li>)}</ul>
              <form className="rs-form" onSubmit={e => {
                e.preventDefault()
                if (!draft.trim()) { setError(data.noteEmptyError); return }
                setNotes(prev => [{ id: `n-${prev.length + 1}`, author: data.metadata[0]!.value, text: draft.trim() }, ...prev])
                setDraft('')
                setError('')
              }}>
                <label className="rs-field"><span className="rs-field__label">{data.noteLabel}</span><textarea className="rs-textarea" value={draft} placeholder={data.notePlaceholder} onChange={e => setDraft(e.target.value)} /></label>
                {error && <p className="rs-status rs-status--error" role="alert">{error}</p>}
                <div className="rs-actions"><Button type="submit" color="primary" size="sm">{data.addNoteAction}</Button></div>
              </form>
            </>
          )}
        </div>
      </ScreenFallback>
    </section>
  )
}

function ReactSettingsScreen({ options }: { options: ReadyScreenMountOptions }) {
  const data = getSettingsData(options.locale)
  const [section, setSection] = useState<'general' | 'security'>('general')
  const [saved, setSaved] = useState<SettingsValues>(() => ({ ...data.defaults }))
  const [draft, setDraft] = useState<SettingsValues>(() => ({ ...data.defaults }))
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const dirty = !areSettingsEqual(saved, draft)

  return (
    <section className="rs-screen" data-screen="screen-settings" aria-label={data.title}>
      <ScreenFallback options={options} emptyTitle={data.emptyTitle} emptyDescription={data.emptyDescription}>
        <header className="rs-header">
          <div className="rs-header__text"><h3 className="rs-title">{data.title}</h3><p className="rs-subtitle">{data.subtitle}</p></div>
          <Chip color={dirty ? 'warning' : 'success'} variant="flat" size="sm">{dirty ? data.unsavedBadge : data.savedBadge}</Chip>
        </header>
        <div className="rs-tabs-bar" role="tablist" aria-label={data.title}>
          {(['general', 'security'] as const).map(k => (
            <button key={k} type="button" role="tab" className="rs-tab-btn" aria-selected={section === k} onClick={() => setSection(k)}>{data.sections[k]}</button>
          ))}
        </div>
        {error && <Alert color="danger" variant="flat">{error}</Alert>}
        {message && <Alert color="success" variant="flat">{message}</Alert>}
        <form className="rs-card rs-form" onSubmit={e => {
          e.preventDefault()
          if (!draft.workspaceName.trim()) { setError(data.invalidNameError); setMessage(''); return }
          const next = { ...draft, workspaceName: draft.workspaceName.trim() }
          setSaved(next); setDraft(next); setError(''); setMessage(data.savedMessage)
        }}>
          {section === 'general' ? (
            <>
              <label className="rs-field"><span className="rs-field__label">{data.fields.workspaceName}</span><input className="rs-input" value={draft.workspaceName} onChange={e => { setDraft(d => ({ ...d, workspaceName: e.target.value })); setMessage('') }} /></label>
              <label className="rs-field"><span className="rs-field__label">{data.fields.supportEmail}</span><input className="rs-input" type="email" value={draft.supportEmail} onChange={e => { setDraft(d => ({ ...d, supportEmail: e.target.value })); setMessage('') }} /></label>
              <label className="rs-field"><span className="rs-field__label">{data.fields.timezone}</span><select className="rs-select" value={draft.timezone} onChange={e => { setDraft(d => ({ ...d, timezone: e.target.value })); setMessage('') }}>{data.timezones.map(tz => <option key={tz.value} value={tz.value}>{tz.label}</option>)}</select></label>
              <Switch color="primary" checked={draft.publicCatalog} onChange={e => { setDraft(d => ({ ...d, publicCatalog: e.target.checked })); setMessage('') }}>{data.fields.publicCatalog}</Switch>
            </>
          ) : (
            <>
              <Switch color="primary" checked={draft.autoArchive} onChange={e => { setDraft(d => ({ ...d, autoArchive: e.target.checked })); setMessage('') }}>{data.fields.autoArchive}</Switch>
              <Switch color="success" checked={draft.enforceTwoFactor} onChange={e => { setDraft(d => ({ ...d, enforceTwoFactor: e.target.checked })); setMessage('') }}>{data.fields.enforceTwoFactor}</Switch>
            </>
          )}
          <div className="rs-actions">
            <Button type="submit" color="primary" size="sm">{data.saveAction}</Button>
            <Button type="button" variant="bordered" size="sm" disabled={!dirty} onClick={() => { setDraft({ ...saved }); setError(''); setMessage(data.resetMessage) }}>{data.resetAction}</Button>
          </div>
        </form>
      </ScreenFallback>
    </section>
  )
}

function ReactMembersScreen({ options }: { options: ReadyScreenMountOptions }) {
  const data = getMembersData(options.locale)
  const [members, setMembers] = useState<TeamMember[]>(() => [...data.initialMembers])
  const [invites, setInvites] = useState<TeamInvite[]>(() => [...data.initialInvites])
  const [email, setEmail] = useState('')
  const [role, setRole] = useState<MemberRole>('editor')
  const [feedback, setFeedback] = useState('')
  const [error, setError] = useState('')

  return (
    <section className="rs-screen" data-screen="screen-members" aria-label={data.title}>
      <ScreenFallback options={options} emptyTitle={data.emptyTitle} emptyDescription={data.emptyDescription}>
        <header className="rs-header"><div className="rs-header__text"><h3 className="rs-title">{data.title}</h3><p className="rs-subtitle">{data.subtitle}</p></div></header>
        {error && <Alert color="danger" variant="flat">{error}</Alert>}
        {feedback && <Alert color="success" variant="flat">{feedback}</Alert>}
        <form className="rs-card rs-form" onSubmit={e => {
          e.preventDefault()
          const err = validateNewInvite(email, members, invites, options.locale)
          if (err) { setError(err); setFeedback(''); return }
          const clean = email.trim()
          setInvites(prev => [{ id: `i-${Date.now()}`, email: clean, role, inviteUrl: `https://northstar.example/invite/demo-${prev.length + 7042}` }, ...prev])
          setEmail(''); setError(''); setFeedback(data.invitedFeedback(clean))
        }}>
          <h4 className="rs-title">{data.inviteHeading}</h4>
          <div className="rs-grid rs-grid--auto">
            <label className="rs-field"><span className="rs-field__label">{data.emailLabel}</span><input className="rs-input" type="email" value={email} placeholder={data.emailPlaceholder} onChange={e => setEmail(e.target.value)} /></label>
            <label className="rs-field"><span className="rs-field__label">{data.roleLabel}</span><select className="rs-select" value={role} onChange={e => setRole(e.target.value as MemberRole)}>{(['editor', 'reviewer', 'viewer'] as const).map(r => <option key={r} value={r}>{data.roles[r]}</option>)}</select></label>
          </div>
          <div className="rs-actions"><Button type="submit" color="primary" size="sm">{data.inviteAction}</Button></div>
        </form>
        <div className="rs-card">
          <h4 className="rs-title">{data.membersHeading}</h4>
          <ul className="rs-list">
            {members.map(member => (
              <li key={member.id} className="rs-list-item">
                <div><strong>{member.name}</strong><div className="rs-meta">{member.email}</div></div>
                <select className="rs-select" aria-label={`${member.name} — ${data.roleLabel}`} value={member.role} style={{ inlineSize: 'auto' }} onChange={e => {
                  const next = e.target.value as MemberRole
                  setMembers(prev => prev.map(m => (m.id === member.id ? { ...m, role: next } : m)))
                  setFeedback(data.roleChangedFeedback(member.name, data.roles[next]))
                  setError('')
                }}>{(['owner', 'editor', 'reviewer', 'viewer'] as const).map(r => <option key={r} value={r}>{data.roles[r]}</option>)}</select>
              </li>
            ))}
          </ul>
        </div>
        <div className="rs-card">
          <h4 className="rs-title">{data.pendingHeading}</h4>
          <ul className="rs-list">
            {invites.map(invite => (
              <li key={invite.id} className="rs-list-item">
                <div><strong>{invite.email}</strong><div className="rs-meta">{data.roles[invite.role]}</div></div>
                <div className="rs-actions">
                  <CopyButton text={invite.inviteUrl} label={data.copyLinkLabel} copiedLabel={data.copiedLabel} size="sm" variant="flat" />
                  <Button color="danger" variant="light" size="sm" onClick={() => { setInvites(prev => prev.filter(i => i.id !== invite.id)); setFeedback(data.revokedFeedback(invite.email)) }}>{data.revokeAction}</Button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </ScreenFallback>
    </section>
  )
}

function ReactApprovalsScreen({ options }: { options: ReadyScreenMountOptions }) {
  const data = getApprovalsData(options.locale)
  const [items, setItems] = useState<readonly ApprovalRequest[]>(() => [...data.initialItems])
  const [filter, setFilter] = useState<'all' | 'pending' | 'decided'>('all')
  const [selectedId, setSelectedId] = useState(data.initialItems[0]!.id)
  const [note, setNote] = useState('')
  const [error, setError] = useState('')
  const [feedback, setFeedback] = useState('')

  const visible = items.filter(i => filter === 'pending' ? i.status === 'pending' : filter === 'decided' ? i.status !== 'pending' : true)
  const active = visible.find(i => i.id === selectedId) ?? visible[0]
  const decide = (next: 'approved' | 'changes' | 'rejected') => {
    if (!active) return
    const res = applyApprovalDecision(items, active.id, next, note, options.locale)
    setItems(res.items); setError(res.error ?? ''); setFeedback(res.feedback ?? '')
    if (!res.error) setNote('')
  }

  return (
    <section className="rs-screen" data-screen="screen-approvals" aria-label={data.title}>
      <ScreenFallback options={options} emptyTitle={data.emptyTitle} emptyDescription={data.emptyDescription}>
        <header className="rs-header"><div className="rs-header__text"><h3 className="rs-title">{data.title}</h3><p className="rs-subtitle">{data.subtitle}</p></div></header>
        {feedback && <Alert color="success" variant="flat">{feedback}</Alert>}
        <div className="rs-tabs-bar" role="tablist" aria-label={data.title}>
          {(['all', 'pending', 'decided'] as const).map(k => (
            <button key={k} type="button" role="tab" className="rs-tab-btn" aria-selected={filter === k} onClick={() => setFilter(k)}>{data.filters[k]}</button>
          ))}
        </div>
        <div className="rs-split rs-split--wide-list">
          <ul className="rs-list">
            {visible.map(item => (
              <li key={item.id}>
                <button type="button" className={`rs-list-item rs-list-item--selectable${item.id === active?.id ? ' rs-list-item--active' : ''}`} aria-pressed={item.id === active?.id} onClick={() => { setSelectedId(item.id); setError('') }}>
                  <div><strong>{item.title}</strong><div className="rs-meta">{`${item.requester} · ${item.submittedAt}`}</div></div>
                  <Chip size="sm" variant="flat" color={statusColor(item.status)}>{data.statuses[item.status]}</Chip>
                </button>
              </li>
            ))}
          </ul>
          <div className="rs-card">
            {active ? (
              <>
                <h4 className="rs-title">{active.title}</h4>
                <p className="rs-status">{active.summary}</p>
                <KeyValue divided>
                  <KeyValueItem label={data.fields.requester}>{active.requester}</KeyValueItem>
                  <KeyValueItem label={data.fields.category}>{active.category}</KeyValueItem>
                  <KeyValueItem label={data.fields.submitted}>{active.submittedAt}</KeyValueItem>
                  <KeyValueItem label={data.fields.impact}>{active.amount}</KeyValueItem>
                </KeyValue>
                <label className="rs-field"><span className="rs-field__label">{data.noteLabel}</span><textarea className="rs-textarea" value={note} placeholder={data.notePlaceholder} onChange={e => setNote(e.target.value)} /></label>
                {error && <Alert color="danger" variant="flat">{error}</Alert>}
                <div className="rs-actions">
                  <Button color="success" size="sm" onClick={() => decide('approved')}>{data.approveAction}</Button>
                  <Button color="warning" variant="flat" size="sm" onClick={() => decide('changes')}>{data.changesAction}</Button>
                  <Button color="danger" variant="flat" size="sm" onClick={() => decide('rejected')}>{data.rejectAction}</Button>
                </div>
              </>
            ) : <EmptyState title={data.emptyTitle} description={data.emptyDescription} size="compact" headingLevel={4} />}
          </div>
        </div>
      </ScreenFallback>
    </section>
  )
}

function ReactDashboardScreen({ options }: { options: ReadyScreenMountOptions }) {
  const data = getDashboardData(options.locale)
  const [period, setPeriod] = useState<DashboardPeriod>('7d')
  const ds = data.datasets[period]
  const chartLocale = options.locale === 'uk' ? 'uk-UA' : 'en-US'

  return (
    <section className="rs-screen" data-screen="screen-dashboard" aria-label={data.title}>
      <ScreenFallback options={options} emptyTitle={data.emptyTitle} emptyDescription={data.emptyDescription}>
        <header className="rs-header">
          <div className="rs-header__text"><h3 className="rs-title">{data.title}</h3><p className="rs-subtitle">{data.subtitle}</p></div>
          <select className="rs-select" aria-label={data.periodLabel} value={period} style={{ inlineSize: 'auto' }} onChange={e => setPeriod(e.target.value as DashboardPeriod)}>
            {(['7d', '30d', '90d'] as const).map(p => <option key={p} value={p}>{data.periods[p]}</option>)}
          </select>
        </header>
        <Alert color="warning" variant="flat" title={data.alertTitle}>{data.alertBody}</Alert>
        <div className="rs-grid rs-grid--auto">{ds.kpis.map(kpi => <Stat key={kpi.label} label={kpi.label} value={kpi.value} trend={kpi.trend} direction={kpi.direction} tone={kpi.tone} variant="card" />)}</div>
        <div className="rs-grid rs-grid--charts">
          <div className="rs-card"><LineChart label={data.lineChartTitle} height={220} locale={chartLocale} categories={[...ds.categories]} series={ds.lineSeries.map(s => ({ name: s.name, values: [...s.values] }))} /></div>
          <div className="rs-card"><BarChart label={data.barChartTitle} height={220} locale={chartLocale} categories={[...ds.barCategories]} series={ds.barSeries.map(s => ({ name: s.name, values: [...s.values] }))} /></div>
          <div className="rs-card"><DonutChart label={data.donutChartTitle} locale={chartLocale} items={ds.donutSlices.map(s => ({ label: s.name, value: s.value }))} /></div>
        </div>
      </ScreenFallback>
    </section>
  )
}

function ReactChatScreen({ options }: { options: ReadyScreenMountOptions }) {
  const data = getChatScreenData(options.locale)
  const [messages, setMessages] = useState<ScreenChatMessage[]>(() => [...data.initialMessages])
  const [draft, setDraft] = useState('')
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
    <section className="rs-screen" data-screen="screen-chat" aria-label={data.title}>
      <ScreenFallback options={options} emptyTitle={data.emptyTitle} emptyDescription={data.emptyDescription}>
        <header className="rs-header">
          <div className="rs-header__text"><h3 className="rs-title">{data.title}</h3><p className="rs-subtitle">{data.subtitle}</p></div>
          <Button variant="bordered" size="sm" onClick={() => setMessages([])}>{data.clearAction}</Button>
        </header>
        {messages.length > 0 ? (
          <div className="rs-card">
            <ChatMessageList label={data.listLabel}>
              {messages.map(msg => (
                <ChatMessage key={msg.id} author={msg.author} time={msg.time} side={msg.side} variant={msg.variant} status={msg.status} sources={msg.sources ? [...msg.sources] : undefined} actions={msg.variant === 'plain' ? <CopyButton text={msg.text} label={data.copyLabel} copiedLabel={data.copiedLabel} size="sm" variant="light" iconOnly /> : undefined}>
                  <p>{msg.text}</p>
                </ChatMessage>
              ))}
            </ChatMessageList>
          </div>
        ) : <EmptyState title={data.emptyTitle} description={data.emptyDescription} size="compact" headingLevel={4} />}
        <div className="rs-actions">{data.prompts.map(p => <Button key={p} size="sm" variant="flat" color="secondary" onClick={() => send(p)}>{p}</Button>)}</div>
        <form className="rs-chat-form" onSubmit={e => { e.preventDefault(); send(draft) }}>
          <input className="rs-input" name="question" value={draft} aria-label={data.inputLabel} placeholder={data.inputPlaceholder} onChange={e => setDraft(e.target.value)} />
          <Button type="submit" color="primary">{data.sendAction}</Button>
        </form>
      </ScreenFallback>
    </section>
  )
}

function ReactFilesScreen({ options }: { options: ReadyScreenMountOptions }) {
  const data = getFilesData(options.locale)
  const [files, setFiles] = useState<ManagedFile[]>(() => [...data.initialFiles])
  const [folderId, setFolderId] = useState('root')
  const [query, setQuery] = useState('')
  const [selectedId, setSelectedId] = useState(data.initialFiles[0]!.id)
  const [feedback, setFeedback] = useState('')
  const visible = filterFilesByFolderAndQuery(files, folderId, query)
  const active = visible.find(f => f.id === selectedId) ?? visible[0]
  const addFile = (name: string) => {
    const created: ManagedFile = { id: `f-${files.length + 1}`, folderId: folderId === 'root' ? 'syllabi' : folderId, name, kind: 'PDF document', size: '160 KB', updated: '25 Dec 2026', owner: data.initialFiles[0]!.owner }
    setFiles(prev => [created, ...prev]); setSelectedId(created.id); setFeedback(data.uploadedFeedback(name))
  }

  return (
    <section className="rs-screen" data-screen="screen-files" aria-label={data.title}>
      <ScreenFallback options={options} emptyTitle={data.emptyTitle} emptyDescription={data.emptyDescription}>
        <header className="rs-header">
          <div className="rs-header__text"><h3 className="rs-title">{data.title}</h3><p className="rs-subtitle">{data.subtitle}</p></div>
          <Button color="primary" variant="flat" size="sm" onClick={() => addFile(`course-notes-${files.length + 1}.pdf`)}>{data.addDemoFileAction}</Button>
        </header>
        {feedback && <Alert color="success" variant="flat">{feedback}</Alert>}
        <div className="rs-split">
          <div className="rs-card">
            <TreeView label={data.treeLabel} selectionMode="single" items={data.folders.map(f => ({ value: f.id, label: f.label, children: f.children?.map(c => ({ value: c.id, label: c.label })) }))} expandedKeys={['root']} selectedKeys={[folderId]} onSelectionChange={keys => { if (keys[0]) setFolderId(keys[0]) }} />
          </div>
          <div className="rs-grid">
            <input className="rs-input" type="search" value={query} aria-label={data.searchLabel} placeholder={data.searchPlaceholder} onChange={e => setQuery(e.target.value)} />
            <Upload label={data.uploadLabel} hint={data.uploadHint} multiple onFilesChange={incoming => { if (incoming[0]) addFile(incoming[0].name) }} />
            {visible.length > 0 ? (
              <ul className="rs-list">
                {visible.map(file => (
                  <li key={file.id}><button type="button" className={`rs-list-item rs-list-item--selectable${file.id === active?.id ? ' rs-list-item--active' : ''}`} aria-pressed={file.id === active?.id} onClick={() => setSelectedId(file.id)}><div><strong>{file.name}</strong><div className="rs-meta">{`${file.kind} · ${file.size}`}</div></div><Chip size="sm" variant="flat">{file.folderId}</Chip></button></li>
                ))}
              </ul>
            ) : <EmptyState title={data.emptyTitle} description={data.emptyDescription} size="compact" headingLevel={4} />}
            {active && (
              <div className="rs-card">
                <h4 className="rs-title">{`${data.detailsHeading}: ${active.name}`}</h4>
                <KeyValue divided>
                  <KeyValueItem label={data.fields.kind}>{active.kind}</KeyValueItem>
                  <KeyValueItem label={data.fields.size}>{active.size}</KeyValueItem>
                  <KeyValueItem label={data.fields.updated}>{active.updated}</KeyValueItem>
                  <KeyValueItem label={data.fields.owner}>{active.owner}</KeyValueItem>
                </KeyValue>
              </div>
            )}
          </div>
        </div>
      </ScreenFallback>
    </section>
  )
}

function ReactNotificationsScreen({ options }: { options: ReadyScreenMountOptions }) {
  const data = getNotificationsData(options.locale)
  const [rows, setRows] = useState<readonly NotificationPreferenceRow[]>(() => [...data.initialRows])
  const [digest, setDigest] = useState('daily')
  const [muteAll, setMuteAll] = useState(false)
  const [feedback, setFeedback] = useState('')
  const channels: readonly NotificationChannel[] = ['email', 'inApp', 'digest']

  return (
    <section className="rs-screen" data-screen="screen-notifications" aria-label={data.title}>
      <ScreenFallback options={options} emptyTitle={data.emptyTitle} emptyDescription={data.emptyDescription}>
        <header className="rs-header"><div className="rs-header__text"><h3 className="rs-title">{data.title}</h3><p className="rs-subtitle">{data.subtitle}</p></div></header>
        {feedback && <Alert color="success" variant="flat">{feedback}</Alert>}
        <div className="rs-card">
          <div className="rs-actions" style={{ justifyContent: 'space-between' }}>
            <Switch color="warning" checked={muteAll} onChange={e => { setMuteAll(e.target.checked); setFeedback('') }}>{data.muteAllLabel}</Switch>
            <label className="rs-toolbar__label">{data.digestLabel}<select className="rs-select" value={digest} style={{ inlineSize: 'auto' }} onChange={e => { setDigest(e.target.value); setFeedback('') }}>{data.digestOptions.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}</select></label>
          </div>
        </div>
        <div className="rs-table-wrap">
          <table className="rs-table">
            <thead><tr><th scope="col">{data.title}</th>{channels.map(ch => <th key={ch} scope="col">{data.channels[ch]}</th>)}</tr></thead>
            <tbody>
              {rows.map(row => (
                <tr key={row.id}>
                  <td><strong>{row.label}</strong><div className="rs-meta">{row.description}</div></td>
                  {channels.map(ch => {
                    const disabled = muteAll && row.id !== 'security'
                    return <td key={ch}><Switch size="sm" color="primary" checked={row[ch] && !disabled} disabled={disabled} aria-label={`${row.label} — ${data.channels[ch]}`} onChange={e => { setRows(prev => toggleNotificationCell(prev, row.id, ch, e.target.checked)); setFeedback('') }} /></td>
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="rs-actions">
          <Button color="primary" size="sm" onClick={() => setFeedback(data.savedFeedback(countEnabledNotifications(rows, muteAll)))}>{data.saveAction}</Button>
          <Button variant="bordered" size="sm" onClick={() => { setRows([...data.initialRows]); setMuteAll(false); setDigest('daily'); setFeedback('') }}>{data.resetAction}</Button>
        </div>
      </ScreenFallback>
    </section>
  )
}

function ReactAuditLogScreen({ options }: { options: ReadyScreenMountOptions }) {
  const data = getAuditLogData(options.locale)
  const [query, setQuery] = useState('')
  const [severity, setSeverity] = useState('all')
  const [selectedId, setSelectedId] = useState(data.initialEvents[0]!.id)
  const filtered = filterAuditEvents(data.initialEvents, query, severity)
  const active = filtered.find(e => e.id === selectedId) ?? filtered[0]

  return (
    <section className="rs-screen" data-screen="screen-audit-log" aria-label={data.title}>
      <ScreenFallback options={options} emptyTitle={data.emptyTitle} emptyDescription={data.emptyDescription}>
        <header className="rs-header"><div className="rs-header__text"><h3 className="rs-title">{data.title}</h3><p className="rs-subtitle">{data.subtitle}</p></div></header>
        <div className="rs-grid rs-grid--auto">
          <label className="rs-field"><span className="rs-field__label">{data.searchLabel}</span><input className="rs-input" type="search" value={query} placeholder={data.searchPlaceholder} onChange={e => setQuery(e.target.value)} /></label>
          <label className="rs-field"><span className="rs-field__label">{data.severityLabel}</span><select className="rs-select" value={severity} onChange={e => setSeverity(e.target.value)}><option value="all">{data.allOption}</option>{(['info', 'warning', 'danger'] as const).map(s => <option key={s} value={s}>{data.severities[s]}</option>)}</select></label>
        </div>
        <div className="rs-actions">
          <CopyButton text={serializeAuditCsv(filtered)} label={data.copyCsvLabel} copiedLabel={data.copiedLabel} size="sm" variant="flat" color="primary" />
          <CopyButton text={JSON.stringify(filtered, null, 2)} label={data.copyJsonLabel} copiedLabel={data.copiedLabel} size="sm" variant="bordered" />
        </div>
        {filtered.length === 0 ? <EmptyState title={data.emptyTitle} description={data.emptyDescription} size="compact" headingLevel={4} /> : (
          <>
            <div className="rs-table-wrap">
              <table className="rs-table">
                <thead><tr><th scope="col">{data.columns.time}</th><th scope="col">{data.columns.actor}</th><th scope="col">{data.columns.action}</th><th scope="col">{data.columns.severity}</th></tr></thead>
                <tbody>
                  {filtered.map(ev => (
                    <tr key={ev.id}>
                      <td>{ev.timestamp}</td>
                      <td>{ev.actor}</td>
                      <td><button type="button" className="rs-table__row-btn" onClick={() => setSelectedId(ev.id)}>{ev.action}</button></td>
                      <td><Chip size="sm" variant="flat" color={statusColor(ev.severity)}>{data.severities[ev.severity]}</Chip></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {active && (
              <div className="rs-card">
                <h4 className="rs-title">{`${data.detailsHeading}: ${active.action}`}</h4>
                <KeyValue divided>
                  <KeyValueItem label={data.columns.actor}>{active.actor}</KeyValueItem>
                  <KeyValueItem label={data.resourceLabel}>{active.resource}</KeyValueItem>
                  <KeyValueItem label={data.ipLabel}>{active.ip}</KeyValueItem>
                  <KeyValueItem label={data.columns.time}>{active.timestamp}</KeyValueItem>
                </KeyValue>
              </div>
            )}
          </>
        )}
      </ScreenFallback>
    </section>
  )
}

function ReactReportScreen({ options }: { options: ReadyScreenMountOptions }) {
  const data = getReportData(options.locale)
  const [period, setPeriod] = useState<ReportPeriod>('q1')
  const [printNote, setPrintNote] = useState('')
  const slice = data.byPeriod[period]
  const totals = computeReportTotals(slice.rows)
  const chartLocale = options.locale === 'uk' ? 'uk-UA' : 'en-US'

  return (
    <section className="rs-screen" data-screen="screen-report" aria-label={data.title}>
      <ScreenFallback options={options} emptyTitle={data.emptyTitle} emptyDescription={data.emptyDescription}>
        <article className="rs-report-sheet">
          <header className="rs-header">
            <div className="rs-header__text"><h3 className="rs-title">{`${data.title} — ${data.periods[period]}`}</h3><p className="rs-subtitle">{data.subtitle}</p></div>
            <div className="rs-actions rs-no-print">
              <select className="rs-select" aria-label={data.periodLabel} value={period} style={{ inlineSize: 'auto' }} onChange={e => setPeriod(e.target.value as ReportPeriod)}>
                {(['q1', 'q2', 'q3'] as const).map(p => <option key={p} value={p}>{data.periods[p]}</option>)}
              </select>
              <Button color="primary" size="sm" onClick={() => { if (typeof window !== 'undefined' && typeof window.print === 'function') { try { window.print() } catch { /* noop */ } } setPrintNote(data.printFeedback) }}>{data.printAction}</Button>
            </div>
          </header>
          {printNote && <p className="rs-status rs-no-print" role="status">{printNote}</p>}
          <div className="rs-grid rs-grid--auto">{slice.kpis.map(kpi => <Stat key={kpi.label} label={kpi.label} value={kpi.value} variant="card" tone="primary" />)}</div>
          <div className="rs-card"><BarChart label={data.chartTitle} height={200} locale={chartLocale} categories={slice.rows.map(r => r.department)} series={[{ name: data.columns.learners, values: slice.rows.map(r => r.learners) }]} /></div>
          <div className="rs-table-wrap">
            <table className="rs-table">
              <thead><tr><th scope="col">{data.columns.department}</th><th scope="col">{data.columns.courses}</th><th scope="col">{data.columns.learners}</th><th scope="col">{data.columns.completion}</th></tr></thead>
              <tbody>{slice.rows.map(r => <tr key={r.department}><td>{r.department}</td><td>{r.courses}</td><td>{r.learners}</td><td>{r.completion}</td></tr>)}</tbody>
              <tfoot><tr><th scope="row">{data.totalsLabel}</th><td>{totals.courses}</td><td>{totals.learners}</td><td>—</td></tr></tfoot>
            </table>
          </div>
          <footer className="rs-report-footer">{`${data.preparedByLabel}: ${data.preparedByValue}`}</footer>
        </article>
      </ScreenFallback>
    </section>
  )
}

function ReactOnboardingScreen({ options }: { options: ReadyScreenMountOptions }) {
  const data = getOnboardingData(options.locale)
  const [steps, setSteps] = useState<readonly OnboardingStep[]>(() => [...data.initialSteps])
  const progress = computeOnboardingProgress(steps)

  return (
    <section className="rs-screen" data-screen="screen-onboarding" aria-label={data.title}>
      <ScreenFallback options={options} emptyTitle={data.emptyTitle} emptyDescription={data.emptyDescription}>
        <header className="rs-header">
          <div className="rs-header__text"><h3 className="rs-title">{data.title}</h3><p className="rs-subtitle">{data.subtitle}</p></div>
          <Button variant="bordered" size="sm" onClick={() => setSteps([...data.initialSteps])}>{data.resetAction}</Button>
        </header>
        <div className="rs-card"><Progress value={progress.percent} color={progress.allResolved ? 'success' : 'primary'} label={data.progressLabel(progress.doneCount, progress.totalCount)} showValueLabel /></div>
        {progress.allResolved && <Alert color="success" variant="flat" title={data.completeTitle}>{data.completeDescription}</Alert>}
        <ul className="rs-list">
          {steps.map(step => (
            <li key={step.id} className="rs-list-item">
              <div>
                <Checkbox color="success" lineThrough checked={step.done} onValueChange={v => setSteps(prev => prev.map(s => (s.id === step.id ? { ...s, done: v, skipped: false } : s)))}>{step.title}</Checkbox>
                <div className="rs-meta">{step.description}</div>
              </div>
              <div className="rs-actions">
                <Chip size="sm" variant="flat" color={step.done ? 'success' : step.skipped ? 'default' : 'secondary'}>{step.done ? data.doneBadge : step.skipped ? data.skippedBadge : step.estimated}</Chip>
                <Button color="primary" variant="flat" size="sm" disabled={step.done} onClick={() => setSteps(prev => prev.map(s => (s.id === step.id ? { ...s, done: true, skipped: false } : s)))}>{step.actionLabel}</Button>
                <Button variant="light" size="sm" onClick={() => setSteps(prev => prev.map(s => (s.id === step.id ? { ...s, skipped: !s.skipped, done: false } : s)))}>{step.skipped ? data.undoSkipAction : data.skipAction}</Button>
              </div>
            </li>
          ))}
        </ul>
      </ScreenFallback>
    </section>
  )
}

function ReactReadyScreen({ slug, options }: { slug: ReadyScreenSlug; options: ReadyScreenMountOptions }) {
  switch (slug) {
    case 'screen-auth': return <ReactAuthScreen options={options} />
    case 'screen-list': return <ReactListScreen options={options} />
    case 'screen-detail': return <ReactDetailScreen options={options} />
    case 'screen-settings': return <ReactSettingsScreen options={options} />
    case 'screen-members': return <ReactMembersScreen options={options} />
    case 'screen-approvals': return <ReactApprovalsScreen options={options} />
    case 'screen-dashboard': return <ReactDashboardScreen options={options} />
    case 'screen-chat': return <ReactChatScreen options={options} />
    case 'screen-files': return <ReactFilesScreen options={options} />
    case 'screen-notifications': return <ReactNotificationsScreen options={options} />
    case 'screen-audit-log': return <ReactAuditLogScreen options={options} />
    case 'screen-report': return <ReactReportScreen options={options} />
    case 'screen-onboarding': return <ReactOnboardingScreen options={options} />
  }
}

export function mountReactReadyScreen(
  container: HTMLElement,
  slug: ReadyScreenSlug,
  options: ReadyScreenMountOptions,
): () => void {
  const root = createRoot(container)
  root.render(<ReactReadyScreen slug={slug} options={options} />)
  return () => root.unmount()
}
