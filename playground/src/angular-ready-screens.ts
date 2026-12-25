import '@angular/compiler'
import {
  Component,
  createComponent,
  provideZonelessChangeDetection,
  signal,
  computed,
} from '@angular/core'
import { createApplication } from '@angular/platform-browser'
import { UmAlert } from '@umstack/angular/alert'
import { UmBreadcrumbItem, UmBreadcrumbs } from '@umstack/angular/breadcrumbs'
import { UmButton } from '@umstack/angular/button'
import { UmBarChart, UmDonutChart, UmLineChart } from '@umstack/angular/chart'
import { UmChatMessage, UmChatMessageList } from '@umstack/angular/chat-message'
import { UmCheckbox } from '@umstack/angular/checkbox'
import { UmChip } from '@umstack/angular/chip'
import { UmCopyButton } from '@umstack/angular/copy-button'
import { UmEmptyState } from '@umstack/angular/empty-state'
import { UmInputOtp } from '@umstack/angular/input-otp'
import { UmKeyValue, UmKeyValueItem } from '@umstack/angular/key-value'
import { UmPagination } from '@umstack/angular/pagination'
import { UmProgress } from '@umstack/angular/progress'
import { UmSkeleton } from '@umstack/angular/skeleton'
import { UmSpinner } from '@umstack/angular/spinner'
import { UmStat } from '@umstack/angular/stat'
import { UmSwitch } from '@umstack/angular/switch'
import { UmTimeline, UmTimelineItem } from '@umstack/angular/timeline'
import { UmTreeView } from '@umstack/angular/tree-view'
import { UmUpload } from '@umstack/angular/upload'
import type { SemanticColor } from '@umstack/core'
import { keepWebElementsOut } from './angular-renderer'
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
  READY_SCREEN_SLUGS,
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

export const angularReadyScreenSlugs: readonly ReadyScreenSlug[] = READY_SCREEN_SLUGS

class AngularReadyScreenComponent {
  readonly slug = signal<ReadyScreenSlug>('screen-auth')
  readonly options = signal<ReadyScreenMountOptions>({ locale: 'en', viewState: 'ready', onRequestState() {} })

  readonly authModes: readonly AuthMode[] = ['signin', 'signup', 'reset', 'code']
  readonly courseStatuses = ['active', 'draft', 'archived'] as const
  readonly detailTabs = ['overview', 'history', 'notes'] as const
  readonly settingsSections = ['general', 'security'] as const
  readonly assignableRoles: readonly MemberRole[] = ['editor', 'reviewer', 'viewer']
  readonly allRoles: readonly MemberRole[] = ['owner', 'editor', 'reviewer', 'viewer']
  readonly approvalFilters = ['all', 'pending', 'decided'] as const
  readonly dashPeriods: readonly DashboardPeriod[] = ['7d', '30d', '90d']
  readonly notifChannels: readonly NotificationChannel[] = ['email', 'inApp', 'digest']
  readonly auditSeverities = ['info', 'warning', 'danger'] as const
  readonly reportPeriods: readonly ReportPeriod[] = ['q1', 'q2', 'q3']

  readonly chrome = computed(() => getScreenChromeCopy(this.options().locale))
  readonly chartLocale = computed(() => (this.options().locale === 'uk' ? 'uk-UA' : 'en-US'))

  readonly authCopy = computed(() => getAuthCopy(this.options().locale))
  readonly authMode = signal<AuthMode>('signin')
  readonly authEmail = signal('olena.m@northstar.example')
  readonly authName = signal('')
  readonly authPassword = signal('')
  readonly authConfirm = signal('')
  readonly authOtp = signal('')
  readonly authFeedback = signal<{ error: boolean; text: string } | null>(null)

  readonly listPack = computed(() => getListData(this.options().locale))
  readonly listDepartments = computed(() => [...new Set(this.listPack().items.map(i => i.department))])
  readonly listQuery = signal('')
  readonly listStatus = signal('all')
  readonly listDept = signal('all')
  readonly listPage = signal(1)
  readonly listResult = computed(() => filterAndPaginateCourses(this.listPack().items, { query: this.listQuery(), status: this.listStatus(), department: this.listDept(), page: this.listPage(), pageSize: 4 }))

  readonly detailData = computed(() => getDetailData(this.options().locale))
  readonly detailTab = signal<'overview' | 'history' | 'notes'>('overview')
  readonly detailArchived = signal(false)
  readonly detailNotes = signal<{ id: string; author: string; text: string }[]>([...getDetailData('en').initialNotes])
  readonly detailDraft = signal('')
  readonly detailFeedback = signal('')
  readonly detailErr = signal('')

  readonly settingsData = computed(() => getSettingsData(this.options().locale))
  readonly settingsSection = signal<'general' | 'security'>('general')
  readonly settingsSaved = signal<SettingsValues>({ ...getSettingsData('en').defaults })
  readonly settingsDraft = signal<SettingsValues>({ ...getSettingsData('en').defaults })
  readonly settingsMsg = signal('')
  readonly settingsErr = signal('')
  readonly settingsDirty = computed(() => !areSettingsEqual(this.settingsSaved(), this.settingsDraft()))

  readonly membersData = computed(() => getMembersData(this.options().locale))
  readonly membersList = signal<TeamMember[]>([...getMembersData('en').initialMembers])
  readonly invitesList = signal<TeamInvite[]>([...getMembersData('en').initialInvites])
  readonly inviteEmail = signal('')
  readonly inviteRole = signal<MemberRole>('editor')
  readonly membersFeedback = signal('')
  readonly membersErr = signal('')

  readonly approvalsData = computed(() => getApprovalsData(this.options().locale))
  readonly approvalItems = signal<readonly ApprovalRequest[]>([...getApprovalsData('en').initialItems])
  readonly approvalFilter = signal<'all' | 'pending' | 'decided'>('all')
  readonly approvalSelected = signal(getApprovalsData('en').initialItems[0]!.id)
  readonly approvalNote = signal('')
  readonly approvalFeedback = signal('')
  readonly approvalErr = signal('')
  readonly visibleApprovals = computed(() => this.approvalItems().filter(i => this.approvalFilter() === 'pending' ? i.status === 'pending' : this.approvalFilter() === 'decided' ? i.status !== 'pending' : true))
  readonly activeApproval = computed(() => this.visibleApprovals().find(i => i.id === this.approvalSelected()) ?? this.visibleApprovals()[0])

  readonly dashData = computed(() => getDashboardData(this.options().locale))
  readonly dashPeriod = signal<DashboardPeriod>('7d')
  readonly dashSlice = computed(() => this.dashData().datasets[this.dashPeriod()])
  readonly dashLineCategories = computed(() => [...this.dashSlice().categories])
  readonly dashLineSeries = computed(() => this.dashSlice().lineSeries.map(s => ({ name: s.name, values: [...s.values] })))
  readonly dashBarCategories = computed(() => [...this.dashSlice().barCategories])
  readonly dashBarSeries = computed(() => this.dashSlice().barSeries.map(s => ({ name: s.name, values: [...s.values] })))
  readonly dashDonutItems = computed(() => this.dashSlice().donutSlices.map(s => ({ label: s.name, value: s.value })))

  readonly chatData = computed(() => getChatScreenData(this.options().locale))
  readonly chatMessages = signal<ScreenChatMessage[]>([...getChatScreenData('en').initialMessages])
  readonly chatDraft = signal('')

  readonly filesData = computed(() => getFilesData(this.options().locale))
  readonly filesList = signal<ManagedFile[]>([...getFilesData('en').initialFiles])
  readonly fileFolder = signal('root')
  readonly fileQuery = signal('')
  readonly fileSelected = signal(getFilesData('en').initialFiles[0]!.id)
  readonly fileFeedback = signal('')
  readonly folderTreeItems = computed(() => this.filesData().folders.map(f => ({ value: f.id, label: f.label, children: f.children?.map(c => ({ value: c.id, label: c.label })) })))
  readonly visibleFiles = computed(() => filterFilesByFolderAndQuery(this.filesList(), this.fileFolder(), this.fileQuery()))
  readonly activeFile = computed(() => this.visibleFiles().find(f => f.id === this.fileSelected()) ?? this.visibleFiles()[0])

  readonly notifData = computed(() => getNotificationsData(this.options().locale))
  readonly notifRows = signal<readonly NotificationPreferenceRow[]>([...getNotificationsData('en').initialRows])
  readonly notifDigest = signal('daily')
  readonly notifMute = signal(false)
  readonly notifFeedback = signal('')

  readonly auditData = computed(() => getAuditLogData(this.options().locale))
  readonly auditQuery = signal('')
  readonly auditSeverity = signal('all')
  readonly auditSelected = signal(getAuditLogData('en').initialEvents[0]!.id)
  readonly filteredAudit = computed(() => filterAuditEvents(this.auditData().initialEvents, this.auditQuery(), this.auditSeverity()))
  readonly activeAudit = computed(() => this.filteredAudit().find(e => e.id === this.auditSelected()) ?? this.filteredAudit()[0])
  readonly auditCsv = computed(() => serializeAuditCsv(this.filteredAudit()))
  readonly auditJson = computed(() => JSON.stringify(this.filteredAudit(), null, 2))

  readonly reportData = computed(() => getReportData(this.options().locale))
  readonly reportPeriod = signal<ReportPeriod>('q1')
  readonly reportPrintNote = signal('')
  readonly reportSlice = computed(() => this.reportData().byPeriod[this.reportPeriod()])
  readonly reportTotals = computed(() => computeReportTotals(this.reportSlice().rows))
  readonly reportChartCategories = computed(() => this.reportSlice().rows.map(r => r.department))
  readonly reportChartSeries = computed(() => [{ name: this.reportData().columns.learners, values: this.reportSlice().rows.map(r => r.learners) }])

  readonly onboardingData = computed(() => getOnboardingData(this.options().locale))
  readonly onboardingSteps = signal<readonly OnboardingStep[]>([...getOnboardingData('en').initialSteps])
  readonly onboardingProgress = computed(() => computeOnboardingProgress(this.onboardingSteps()))

  readonly emptyInfo = computed(() => {
    switch (this.slug()) {
      case 'screen-auth': return { title: this.authCopy().emptyTitle, description: this.authCopy().emptyDescription }
      case 'screen-list': return { title: this.listPack().copy.emptyTitle, description: this.listPack().copy.emptyDescription }
      case 'screen-detail': return { title: this.detailData().emptyTitle, description: this.detailData().emptyDescription }
      case 'screen-settings': return { title: this.settingsData().emptyTitle, description: this.settingsData().emptyDescription }
      case 'screen-members': return { title: this.membersData().emptyTitle, description: this.membersData().emptyDescription }
      case 'screen-approvals': return { title: this.approvalsData().emptyTitle, description: this.approvalsData().emptyDescription }
      case 'screen-dashboard': return { title: this.dashData().emptyTitle, description: this.dashData().emptyDescription }
      case 'screen-chat': return { title: this.chatData().emptyTitle, description: this.chatData().emptyDescription }
      case 'screen-files': return { title: this.filesData().emptyTitle, description: this.filesData().emptyDescription }
      case 'screen-notifications': return { title: this.notifData().emptyTitle, description: this.notifData().emptyDescription }
      case 'screen-audit-log': return { title: this.auditData().emptyTitle, description: this.auditData().emptyDescription }
      case 'screen-report': return { title: this.reportData().emptyTitle, description: this.reportData().emptyDescription }
      case 'screen-onboarding': return { title: this.onboardingData().emptyTitle, description: this.onboardingData().emptyDescription }
    }
  })

  configure(slug: ReadyScreenSlug, options: ReadyScreenMountOptions): void {
    this.slug.set(slug)
    this.options.set(options)
    const loc = options.locale
    this.detailNotes.set([...getDetailData(loc).initialNotes])
    const sd = getSettingsData(loc).defaults
    this.settingsSaved.set({ ...sd })
    this.settingsDraft.set({ ...sd })
    this.membersList.set([...getMembersData(loc).initialMembers])
    this.invitesList.set([...getMembersData(loc).initialInvites])
    this.approvalItems.set([...getApprovalsData(loc).initialItems])
    this.chatMessages.set([...getChatScreenData(loc).initialMessages])
    this.filesList.set([...getFilesData(loc).initialFiles])
    this.notifRows.set([...getNotificationsData(loc).initialRows])
    this.onboardingSteps.set([...getOnboardingData(loc).initialSteps])
  }

  inputValue(event: Event): string {
    return (event.target as HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement).value
  }

  statusColor(status: string): SemanticColor {
    if (status === 'active' || status === 'approved' || status === 'info') return 'success'
    if (status === 'draft' || status === 'pending' || status === 'warning' || status === 'changes') return 'warning'
    if (status === 'danger' || status === 'rejected') return 'danger'
    return 'default'
  }

  setAuthMode(mode: AuthMode) { this.authMode.set(mode); this.authFeedback.set(null) }
  submitAuth(event: Event) {
    event.preventDefault()
    const res = validateAuthSubmission({ mode: this.authMode(), email: this.authEmail(), name: this.authName(), password: this.authPassword(), confirmPassword: this.authConfirm(), otp: this.authOtp() }, this.options().locale)
    this.authFeedback.set({ error: !res.valid, text: res.message })
  }

  onListQuery(event: Event) { this.listQuery.set(this.inputValue(event)); this.listPage.set(1) }
  onListStatus(event: Event) { this.listStatus.set(this.inputValue(event)); this.listPage.set(1) }
  onListDept(event: Event) { this.listDept.set(this.inputValue(event)); this.listPage.set(1) }
  clearListFilters() { this.listQuery.set(''); this.listStatus.set('all'); this.listDept.set('all'); this.listPage.set(1) }

  toggleDetailArchive() { this.detailArchived.update(a => !a); this.detailFeedback.set(this.detailData().archivedFeedback) }
  addDetailNote(event: Event) {
    event.preventDefault()
    if (!this.detailDraft().trim()) { this.detailErr.set(this.detailData().noteEmptyError); return }
    this.detailNotes.update(prev => [{ id: `n-${prev.length + 1}`, author: this.detailData().metadata[0]!.value, text: this.detailDraft().trim() }, ...prev])
    this.detailDraft.set(''); this.detailErr.set('')
  }

  patchSettings(patch: Partial<SettingsValues>) { this.settingsDraft.update(d => ({ ...d, ...patch })); this.settingsMsg.set('') }
  saveSettings(event: Event) {
    event.preventDefault()
    if (!this.settingsDraft().workspaceName.trim()) { this.settingsErr.set(this.settingsData().invalidNameError); this.settingsMsg.set(''); return }
    const next = { ...this.settingsDraft(), workspaceName: this.settingsDraft().workspaceName.trim() }
    this.settingsSaved.set(next); this.settingsDraft.set({ ...next }); this.settingsErr.set(''); this.settingsMsg.set(this.settingsData().savedMessage)
  }
  resetSettings() { this.settingsDraft.set({ ...this.settingsSaved() }); this.settingsErr.set(''); this.settingsMsg.set(this.settingsData().resetMessage) }

  onInviteRole(event: Event) { this.inviteRole.set(this.inputValue(event) as MemberRole) }
  submitInvite(event: Event) {
    event.preventDefault()
    const err = validateNewInvite(this.inviteEmail(), this.membersList(), this.invitesList(), this.options().locale)
    if (err) { this.membersErr.set(err); this.membersFeedback.set(''); return }
    const clean = this.inviteEmail().trim()
    this.invitesList.update(prev => [{ id: `i-${Date.now()}`, email: clean, role: this.inviteRole(), inviteUrl: `https://northstar.example/invite/demo-${prev.length + 7042}` }, ...prev])
    this.inviteEmail.set(''); this.membersErr.set(''); this.membersFeedback.set(this.membersData().invitedFeedback(clean))
  }
  changeMemberRole(id: string, name: string, event: Event) {
    const next = this.inputValue(event) as MemberRole
    this.membersList.update(prev => prev.map(m => (m.id === id ? { ...m, role: next } : m)))
    this.membersFeedback.set(this.membersData().roleChangedFeedback(name, this.membersData().roles[next]))
    this.membersErr.set('')
  }
  revokeInvite(id: string, email: string) {
    this.invitesList.update(prev => prev.filter(i => i.id !== id))
    this.membersFeedback.set(this.membersData().revokedFeedback(email))
  }

  selectApproval(id: string) { this.approvalSelected.set(id); this.approvalErr.set('') }
  decideApproval(next: 'approved' | 'changes' | 'rejected') {
    const active = this.activeApproval()
    if (!active) return
    const res = applyApprovalDecision(this.approvalItems(), active.id, next, this.approvalNote(), this.options().locale)
    this.approvalItems.set(res.items); this.approvalErr.set(res.error ?? ''); this.approvalFeedback.set(res.feedback ?? '')
    if (!res.error) this.approvalNote.set('')
  }

  onDashPeriod(event: Event) { this.dashPeriod.set(this.inputValue(event) as DashboardPeriod) }

  copySources(sources: readonly { readonly title: string; readonly url: string }[]) {
    return sources.map(s => ({ title: s.title, url: s.url }))
  }
  sendChat(raw: string) {
    const clean = raw.trim()
    if (!clean) return
    const data = this.chatData()
    const reply = data.replyFor(clean)
    this.chatMessages.update(prev => [
      ...prev,
      { id: `cm-${prev.length + 1}`, author: data.userAuthor, side: 'end', time: '10:25', status: 'read', text: clean },
      { id: `cm-${prev.length + 2}`, author: data.assistantAuthor, variant: 'plain', time: '10:25', text: reply.text, sources: reply.sources },
    ])
    this.chatDraft.set('')
  }
  submitChat(event: Event) { event.preventDefault(); this.sendChat(this.chatDraft()) }

  onFolderSelect(keys: string[]) { if (keys[0]) this.fileFolder.set(keys[0]) }
  addDemoFile() {
    const list = this.filesList()
    const name = `course-notes-${list.length + 1}.pdf`
    const created: ManagedFile = { id: `f-${list.length + 1}`, folderId: this.fileFolder() === 'root' ? 'syllabi' : this.fileFolder(), name, kind: 'PDF document', size: '160 KB', updated: '25 Dec 2026', owner: this.filesData().initialFiles[0]!.owner }
    this.filesList.set([created, ...list]); this.fileSelected.set(created.id); this.fileFeedback.set(this.filesData().uploadedFeedback(name))
  }

  onNotifMute(v: boolean) { this.notifMute.set(v); this.notifFeedback.set('') }
  toggleNotif(id: string, ch: NotificationChannel, v: boolean) { this.notifRows.update(prev => toggleNotificationCell(prev, id, ch, v)); this.notifFeedback.set('') }
  saveNotif() { this.notifFeedback.set(this.notifData().savedFeedback(countEnabledNotifications(this.notifRows(), this.notifMute()))) }
  resetNotif() { this.notifRows.set([...this.notifData().initialRows]); this.notifMute.set(false); this.notifDigest.set('daily'); this.notifFeedback.set('') }

  onReportPeriod(event: Event) { this.reportPeriod.set(this.inputValue(event) as ReportPeriod) }
  printReport() {
    if (typeof window !== 'undefined' && typeof window.print === 'function') {
      try { window.print() } catch { /* noop */ }
    }
    this.reportPrintNote.set(this.reportData().printFeedback)
  }

  resetOnboarding() { this.onboardingSteps.set([...this.onboardingData().initialSteps]) }
  setStepDone(id: string, done: boolean) { this.onboardingSteps.update(prev => prev.map(s => (s.id === id ? { ...s, done, skipped: false } : s))) }
  toggleStepSkip(id: string) { this.onboardingSteps.update(prev => prev.map(s => (s.id === id ? { ...s, skipped: !s.skipped, done: false } : s))) }
}

Component({
  selector: 'um-ready-screen-demo',
  standalone: true,
  imports: [
    UmAlert,
    UmBreadcrumbs,
    UmBreadcrumbItem,
    UmButton,
    UmLineChart,
    UmBarChart,
    UmDonutChart,
    UmChatMessageList,
    UmChatMessage,
    UmCheckbox,
    UmChip,
    UmCopyButton,
    UmEmptyState,
    UmInputOtp,
    UmKeyValue,
    UmKeyValueItem,
    UmPagination,
    UmProgress,
    UmSkeleton,
    UmSpinner,
    UmStat,
    UmSwitch,
    UmTimeline,
    UmTimelineItem,
    UmTreeView,
    UmUpload,
  ],
  template: `
    <section class="rs-screen" [attr.data-screen]="slug()" [attr.aria-label]="slug()">
      @if (options().viewState === 'loading') {
        <div class="rs-skeleton-stack" role="status" aria-busy="true">
          <div class="rs-actions">
            <um-spinner size="sm" color="primary" [label]="chrome().loadingText" />
            <span class="rs-status">{{ chrome().loadingText }}</span>
          </div>
          <um-skeleton class="rs-skel" />
          <um-skeleton class="rs-skel" />
        </div>
      } @else if (options().viewState === 'error') {
        <um-alert color="danger" variant="flat" [title]="chrome().errorTitle">{{ chrome().errorDescription }}</um-alert>
        <div class="rs-actions">
          <um-btn color="danger" variant="flat" size="sm" (click)="options().onRequestState('ready')">{{ chrome().retryAction }}</um-btn>
        </div>
      } @else if (options().viewState === 'empty') {
        <um-empty-state [title]="emptyInfo().title" [description]="emptyInfo().description" [headingLevel]="3">
          <um-btn action color="primary" variant="flat" (click)="options().onRequestState('ready')">{{ chrome().emptyRestoreAction }}</um-btn>
        </um-empty-state>
      } @else {
        @switch (slug()) {
          @case ('screen-auth') {
            <header class="rs-header"><div class="rs-header__text"><h3 class="rs-title">{{ authCopy().title }}</h3><p class="rs-subtitle">{{ authCopy().subtitle }}</p></div></header>
            <div class="rs-card rs-card--narrow">
              <div class="rs-tabs-bar" role="tablist" [attr.aria-label]="authCopy().title">
                @for (k of authModes; track k) {
                  <button type="button" role="tab" class="rs-tab-btn" [attr.aria-selected]="authMode() === k" (click)="setAuthMode(k)">{{ authCopy().tabs[k] }}</button>
                }
              </div>
              <form class="rs-form" novalidate (submit)="submitAuth($event)">
                @if (authMode() === 'signup') {
                  <label class="rs-field"><span class="rs-field__label">{{ authCopy().nameLabel }}</span><input class="rs-input" name="name" [value]="authName()" [placeholder]="authCopy().namePlaceholder" (input)="authName.set(inputValue($event))" /></label>
                }
                @if (authMode() !== 'code') {
                  <label class="rs-field"><span class="rs-field__label">{{ authCopy().emailLabel }}</span><input class="rs-input" name="email" type="email" [value]="authEmail()" [placeholder]="authCopy().emailPlaceholder" (input)="authEmail.set(inputValue($event))" /></label>
                  <label class="rs-field"><span class="rs-field__label">{{ authCopy().passwordLabel }}</span><input class="rs-input" name="password" type="password" autocomplete="off" [value]="authPassword()" (input)="authPassword.set(inputValue($event))" /></label>
                }
                @if (authMode() === 'reset') {
                  <label class="rs-field"><span class="rs-field__label">{{ authCopy().confirmPasswordLabel }}</span><input class="rs-input" name="confirmPassword" type="password" autocomplete="off" [value]="authConfirm()" (input)="authConfirm.set(inputValue($event))" /></label>
                }
                @if (authMode() === 'signin') {
                  <um-checkbox name="remember" color="primary">{{ authCopy().rememberLabel }}</um-checkbox>
                }
                @if (authMode() === 'code') {
                  <label class="rs-field"><span class="rs-field__label">{{ authCopy().otpLabel }}</span><input class="rs-input" name="otp" inputmode="numeric" maxlength="6" placeholder="482910" [value]="authOtp()" (input)="authOtp.set(inputValue($event))" /><span class="rs-meta">{{ authCopy().otpHint }}</span></label>
                  <um-input-otp [length]="6" [value]="authOtp()" [ariaLabel]="authCopy().otpLabel" (complete)="authOtp.set($event)" />
                }
                <um-btn type="submit" color="primary" variant="solid" [fullWidth]="true">{{ authCopy().submitLabels[authMode()] }}</um-btn>
              </form>
              @if (authFeedback(); as fb) {
                <um-alert [color]="fb.error ? 'danger' : 'success'" variant="flat">{{ fb.text }}</um-alert>
              }
            </div>
          }

          @case ('screen-list') {
            <header class="rs-header"><div class="rs-header__text"><h3 class="rs-title">{{ listPack().copy.title }}</h3><p class="rs-subtitle">{{ listPack().copy.subtitle }}</p></div></header>
            <div class="rs-grid rs-grid--auto">
              <label class="rs-field"><span class="rs-field__label">{{ listPack().copy.searchLabel }}</span><input class="rs-input" type="search" [value]="listQuery()" [placeholder]="listPack().copy.searchPlaceholder" (input)="onListQuery($event)" /></label>
              <label class="rs-field"><span class="rs-field__label">{{ listPack().copy.statusLabel }}</span><select class="rs-select" [value]="listStatus()" (change)="onListStatus($event)"><option value="all">{{ listPack().copy.allOption }}</option>@for (k of courseStatuses; track k) { <option [value]="k">{{ listPack().copy.statuses[k] }}</option> }</select></label>
              <label class="rs-field"><span class="rs-field__label">{{ listPack().copy.departmentLabel }}</span><select class="rs-select" [value]="listDept()" (change)="onListDept($event)"><option value="all">{{ listPack().copy.allOption }}</option>@for (d of listDepartments(); track d) { <option [value]="d">{{ d }}</option> }</select></label>
            </div>
            <p class="rs-status" role="status" aria-live="polite">{{ listPack().copy.summary(listResult().filtered.length, listPack().items.length) }}</p>
            @if (listResult().filtered.length === 0) {
              <um-empty-state [title]="listPack().copy.noMatchesTitle" [description]="listPack().copy.noMatchesDescription" size="compact" [headingLevel]="4">
                <um-btn action color="primary" variant="flat" size="sm" (click)="clearListFilters()">{{ listPack().copy.clearFilters }}</um-btn>
              </um-empty-state>
            } @else {
              <div class="rs-table-wrap">
                <table class="rs-table">
                  <thead><tr><th scope="col">{{ listPack().copy.columns.course }}</th><th scope="col">{{ listPack().copy.columns.department }}</th><th scope="col">{{ listPack().copy.columns.instructor }}</th><th scope="col">{{ listPack().copy.columns.enrolled }}</th><th scope="col">{{ listPack().copy.columns.status }}</th></tr></thead>
                  <tbody>
                    @for (item of listResult().pageItems; track item.id) {
                      <tr>
                        <td><strong>{{ item.title }}</strong><div class="rs-meta">{{ item.code }}</div></td>
                        <td>{{ item.department }}</td>
                        <td>{{ item.instructor }}</td>
                        <td>{{ item.enrolled }}</td>
                        <td><um-chip size="sm" variant="flat" [color]="statusColor(item.status)">{{ listPack().copy.statuses[item.status] }}</um-chip></td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>
              <um-pagination [total]="listResult().totalPages" [page]="listResult().page" [showControls]="true" color="primary" [label]="listPack().copy.title" (pageChange)="listPage.set($event)" />
            }
          }

          @case ('screen-detail') {
            <um-breadcrumbs size="sm">
              @for (crumb of detailData().breadcrumbs; track crumb; let last = $last) {
                <um-breadcrumb-item [isCurrent]="last">{{ crumb }}</um-breadcrumb-item>
              }
            </um-breadcrumbs>
            <header class="rs-header">
              <div class="rs-header__text"><h3 class="rs-title">{{ detailData().code }} · {{ detailData().title }}</h3><p class="rs-subtitle">{{ detailData().summary }}</p></div>
              <div class="rs-actions">
                <um-chip [color]="detailArchived() ? 'default' : 'success'" variant="flat" size="sm">{{ detailArchived() ? detailData().statusArchived : detailData().statusActive }}</um-chip>
                <um-btn color="primary" size="sm" (click)="detailFeedback.set(detailData().publishedFeedback)">{{ detailData().primaryAction }}</um-btn>
                <um-btn [color]="detailArchived() ? 'success' : 'danger'" variant="flat" size="sm" (click)="toggleDetailArchive()">{{ detailArchived() ? detailData().restoreAction : detailData().archiveAction }}</um-btn>
              </div>
            </header>
            @if (detailFeedback()) { <um-alert color="success" variant="flat">{{ detailFeedback() }}</um-alert> }
            <div class="rs-tabs-bar" role="tablist" [attr.aria-label]="detailData().title">
              @for (k of detailTabs; track k) {
                <button type="button" role="tab" class="rs-tab-btn" [attr.aria-selected]="detailTab() === k" (click)="detailTab.set(k)">{{ detailData().tabs[k] }}</button>
              }
            </div>
            <div class="rs-card" role="tabpanel">
              @if (detailTab() === 'overview') {
                <dl um-key-value [divided]="true">
                  @for (entry of detailData().metadata; track entry.label) {
                    <div um-key-value-item [label]="entry.label">{{ entry.value }}</div>
                  }
                </dl>
              } @else if (detailTab() === 'history') {
                <ol um-timeline [label]="detailData().tabs.history">
                  @for (item of detailData().history; track item.id) {
                    <li um-timeline-item [title]="item.title" [time]="item.time">{{ item.detail }}</li>
                  }
                </ol>
              } @else {
                <ul class="rs-list">
                  @for (note of detailNotes(); track note.id) {
                    <li class="rs-list-item"><div><strong>{{ note.author }}</strong><p class="rs-status">{{ note.text }}</p></div></li>
                  }
                </ul>
                <form class="rs-form" (submit)="addDetailNote($event)">
                  <label class="rs-field"><span class="rs-field__label">{{ detailData().noteLabel }}</span><textarea class="rs-textarea" [value]="detailDraft()" [placeholder]="detailData().notePlaceholder" (input)="detailDraft.set(inputValue($event))"></textarea></label>
                  @if (detailErr()) { <p class="rs-status rs-status--error" role="alert">{{ detailErr() }}</p> }
                  <div class="rs-actions"><um-btn type="submit" color="primary" size="sm">{{ detailData().addNoteAction }}</um-btn></div>
                </form>
              }
            </div>
          }

          @case ('screen-settings') {
            <header class="rs-header">
              <div class="rs-header__text"><h3 class="rs-title">{{ settingsData().title }}</h3><p class="rs-subtitle">{{ settingsData().subtitle }}</p></div>
              <um-chip [color]="settingsDirty() ? 'warning' : 'success'" variant="flat" size="sm">{{ settingsDirty() ? settingsData().unsavedBadge : settingsData().savedBadge }}</um-chip>
            </header>
            <div class="rs-tabs-bar" role="tablist" [attr.aria-label]="settingsData().title">
              @for (k of settingsSections; track k) {
                <button type="button" role="tab" class="rs-tab-btn" [attr.aria-selected]="settingsSection() === k" (click)="settingsSection.set(k)">{{ settingsData().sections[k] }}</button>
              }
            </div>
            @if (settingsErr()) { <um-alert color="danger" variant="flat">{{ settingsErr() }}</um-alert> }
            @if (settingsMsg()) { <um-alert color="success" variant="flat">{{ settingsMsg() }}</um-alert> }
            <form class="rs-card rs-form" (submit)="saveSettings($event)">
              @if (settingsSection() === 'general') {
                <label class="rs-field"><span class="rs-field__label">{{ settingsData().fields.workspaceName }}</span><input class="rs-input" [value]="settingsDraft().workspaceName" (input)="patchSettings({ workspaceName: inputValue($event) })" /></label>
                <label class="rs-field"><span class="rs-field__label">{{ settingsData().fields.supportEmail }}</span><input class="rs-input" type="email" [value]="settingsDraft().supportEmail" (input)="patchSettings({ supportEmail: inputValue($event) })" /></label>
                <label class="rs-field"><span class="rs-field__label">{{ settingsData().fields.timezone }}</span><select class="rs-select" [value]="settingsDraft().timezone" (change)="patchSettings({ timezone: inputValue($event) })">@for (tz of settingsData().timezones; track tz.value) { <option [value]="tz.value">{{ tz.label }}</option> }</select></label>
                <um-switch color="primary" [checked]="settingsDraft().publicCatalog" (checkedChange)="patchSettings({ publicCatalog: !!$event })">{{ settingsData().fields.publicCatalog }}</um-switch>
              } @else {
                <um-switch color="primary" [checked]="settingsDraft().autoArchive" (checkedChange)="patchSettings({ autoArchive: !!$event })">{{ settingsData().fields.autoArchive }}</um-switch>
                <um-switch color="success" [checked]="settingsDraft().enforceTwoFactor" (checkedChange)="patchSettings({ enforceTwoFactor: !!$event })">{{ settingsData().fields.enforceTwoFactor }}</um-switch>
              }
              <div class="rs-actions">
                <um-btn type="submit" color="primary" size="sm">{{ settingsData().saveAction }}</um-btn>
                <um-btn type="button" variant="bordered" size="sm" [disabled]="!settingsDirty()" (click)="resetSettings()">{{ settingsData().resetAction }}</um-btn>
              </div>
            </form>
          }

          @case ('screen-members') {
            <header class="rs-header"><div class="rs-header__text"><h3 class="rs-title">{{ membersData().title }}</h3><p class="rs-subtitle">{{ membersData().subtitle }}</p></div></header>
            @if (membersErr()) { <um-alert color="danger" variant="flat">{{ membersErr() }}</um-alert> }
            @if (membersFeedback()) { <um-alert color="success" variant="flat">{{ membersFeedback() }}</um-alert> }
            <form class="rs-card rs-form" (submit)="submitInvite($event)">
              <h4 class="rs-title">{{ membersData().inviteHeading }}</h4>
              <div class="rs-grid rs-grid--auto">
                <label class="rs-field"><span class="rs-field__label">{{ membersData().emailLabel }}</span><input class="rs-input" type="email" [value]="inviteEmail()" [placeholder]="membersData().emailPlaceholder" (input)="inviteEmail.set(inputValue($event))" /></label>
                <label class="rs-field"><span class="rs-field__label">{{ membersData().roleLabel }}</span><select class="rs-select" [value]="inviteRole()" (change)="onInviteRole($event)">@for (r of assignableRoles; track r) { <option [value]="r">{{ membersData().roles[r] }}</option> }</select></label>
              </div>
              <div class="rs-actions"><um-btn type="submit" color="primary" size="sm">{{ membersData().inviteAction }}</um-btn></div>
            </form>
            <div class="rs-card">
              <h4 class="rs-title">{{ membersData().membersHeading }}</h4>
              <ul class="rs-list">
                @for (member of membersList(); track member.id) {
                  <li class="rs-list-item">
                    <div><strong>{{ member.name }}</strong><div class="rs-meta">{{ member.email }}</div></div>
                    <select class="rs-select" [attr.aria-label]="member.name + ' — ' + membersData().roleLabel" [value]="member.role" style="inline-size: auto" (change)="changeMemberRole(member.id, member.name, $event)">
                      @for (r of allRoles; track r) { <option [value]="r">{{ membersData().roles[r] }}</option> }
                    </select>
                  </li>
                }
              </ul>
            </div>
            <div class="rs-card">
              <h4 class="rs-title">{{ membersData().pendingHeading }}</h4>
              <ul class="rs-list">
                @for (invite of invitesList(); track invite.id) {
                  <li class="rs-list-item">
                    <div><strong>{{ invite.email }}</strong><div class="rs-meta">{{ membersData().roles[invite.role] }}</div></div>
                    <div class="rs-actions">
                      <um-copy-button [text]="invite.inviteUrl" [label]="membersData().copyLinkLabel" [copiedLabel]="membersData().copiedLabel" size="sm" variant="flat" />
                      <um-btn color="danger" variant="light" size="sm" (click)="revokeInvite(invite.id, invite.email)">{{ membersData().revokeAction }}</um-btn>
                    </div>
                  </li>
                }
              </ul>
            </div>
          }

          @case ('screen-approvals') {
            <header class="rs-header"><div class="rs-header__text"><h3 class="rs-title">{{ approvalsData().title }}</h3><p class="rs-subtitle">{{ approvalsData().subtitle }}</p></div></header>
            @if (approvalFeedback()) { <um-alert color="success" variant="flat">{{ approvalFeedback() }}</um-alert> }
            <div class="rs-tabs-bar" role="tablist" [attr.aria-label]="approvalsData().title">
              @for (k of approvalFilters; track k) {
                <button type="button" role="tab" class="rs-tab-btn" [attr.aria-selected]="approvalFilter() === k" (click)="approvalFilter.set(k)">{{ approvalsData().filters[k] }}</button>
              }
            </div>
            <div class="rs-split rs-split--wide-list">
              <ul class="rs-list">
                @for (item of visibleApprovals(); track item.id) {
                  <li>
                    <button type="button" class="rs-list-item rs-list-item--selectable" [class.rs-list-item--active]="item.id === activeApproval()?.id" [attr.aria-pressed]="item.id === activeApproval()?.id" (click)="selectApproval(item.id)">
                      <div><strong>{{ item.title }}</strong><div class="rs-meta">{{ item.requester }} · {{ item.submittedAt }}</div></div>
                      <um-chip size="sm" variant="flat" [color]="statusColor(item.status)">{{ approvalsData().statuses[item.status] }}</um-chip>
                    </button>
                  </li>
                }
              </ul>
              <div class="rs-card">
                @if (activeApproval(); as active) {
                  <h4 class="rs-title">{{ active.title }}</h4>
                  <p class="rs-status">{{ active.summary }}</p>
                  <dl um-key-value [divided]="true">
                    <div um-key-value-item [label]="approvalsData().fields.requester">{{ active.requester }}</div>
                    <div um-key-value-item [label]="approvalsData().fields.category">{{ active.category }}</div>
                    <div um-key-value-item [label]="approvalsData().fields.submitted">{{ active.submittedAt }}</div>
                    <div um-key-value-item [label]="approvalsData().fields.impact">{{ active.amount }}</div>
                  </dl>
                  <label class="rs-field"><span class="rs-field__label">{{ approvalsData().noteLabel }}</span><textarea class="rs-textarea" [value]="approvalNote()" [placeholder]="approvalsData().notePlaceholder" (input)="approvalNote.set(inputValue($event))"></textarea></label>
                  @if (approvalErr()) { <um-alert color="danger" variant="flat">{{ approvalErr() }}</um-alert> }
                  <div class="rs-actions">
                    <um-btn color="success" size="sm" (click)="decideApproval('approved')">{{ approvalsData().approveAction }}</um-btn>
                    <um-btn color="warning" variant="flat" size="sm" (click)="decideApproval('changes')">{{ approvalsData().changesAction }}</um-btn>
                    <um-btn color="danger" variant="flat" size="sm" (click)="decideApproval('rejected')">{{ approvalsData().rejectAction }}</um-btn>
                  </div>
                } @else {
                  <um-empty-state [title]="approvalsData().emptyTitle" [description]="approvalsData().emptyDescription" size="compact" [headingLevel]="4" />
                }
              </div>
            </div>
          }

          @case ('screen-dashboard') {
            <header class="rs-header">
              <div class="rs-header__text"><h3 class="rs-title">{{ dashData().title }}</h3><p class="rs-subtitle">{{ dashData().subtitle }}</p></div>
              <select class="rs-select" [attr.aria-label]="dashData().periodLabel" [value]="dashPeriod()" style="inline-size: auto" (change)="onDashPeriod($event)">
                @for (p of dashPeriods; track p) { <option [value]="p">{{ dashData().periods[p] }}</option> }
              </select>
            </header>
            <um-alert color="warning" variant="flat" [title]="dashData().alertTitle">{{ dashData().alertBody }}</um-alert>
            <div class="rs-grid rs-grid--auto">
              @for (kpi of dashSlice().kpis; track kpi.label) {
                <um-stat [label]="kpi.label" [value]="kpi.value" [trend]="kpi.trend" [direction]="kpi.direction" [tone]="kpi.tone" variant="card" />
              }
            </div>
            <div class="rs-grid rs-grid--charts">
              <div class="rs-card"><um-line-chart [label]="dashData().lineChartTitle" [height]="220" [locale]="chartLocale()" [categories]="dashLineCategories()" [series]="dashLineSeries()" /></div>
              <div class="rs-card"><um-bar-chart [label]="dashData().barChartTitle" [height]="220" [locale]="chartLocale()" [categories]="dashBarCategories()" [series]="dashBarSeries()" /></div>
              <div class="rs-card"><um-donut-chart [label]="dashData().donutChartTitle" [locale]="chartLocale()" [items]="dashDonutItems()" /></div>
            </div>
          }

          @case ('screen-chat') {
            <header class="rs-header">
              <div class="rs-header__text"><h3 class="rs-title">{{ chatData().title }}</h3><p class="rs-subtitle">{{ chatData().subtitle }}</p></div>
              <um-btn variant="bordered" size="sm" (click)="chatMessages.set([])">{{ chatData().clearAction }}</um-btn>
            </header>
            @if (chatMessages().length > 0) {
              <div class="rs-card">
                <um-chat-message-list [label]="chatData().listLabel">
                  @for (msg of chatMessages(); track msg.id) {
                    <um-chat-message [author]="msg.author" [time]="msg.time" [side]="msg.side ?? 'start'" [variant]="msg.variant ?? 'bubble'" [status]="msg.status" [sources]="msg.sources ? copySources(msg.sources) : undefined">
                      <p>{{ msg.text }}</p>
                      @if (msg.variant === 'plain') {
                        <um-copy-button actions [text]="msg.text" [label]="chatData().copyLabel" [copiedLabel]="chatData().copiedLabel" size="sm" variant="light" [iconOnly]="true" />
                      }
                    </um-chat-message>
                  }
                </um-chat-message-list>
              </div>
            } @else {
              <um-empty-state [title]="chatData().emptyTitle" [description]="chatData().emptyDescription" size="compact" [headingLevel]="4" />
            }
            <div class="rs-actions">
              @for (p of chatData().prompts; track p) {
                <um-btn size="sm" variant="flat" color="secondary" (click)="sendChat(p)">{{ p }}</um-btn>
              }
            </div>
            <form class="rs-chat-form" (submit)="submitChat($event)">
              <input class="rs-input" name="question" [value]="chatDraft()" [attr.aria-label]="chatData().inputLabel" [placeholder]="chatData().inputPlaceholder" (input)="chatDraft.set(inputValue($event))" />
              <um-btn type="submit" color="primary">{{ chatData().sendAction }}</um-btn>
            </form>
          }

          @case ('screen-files') {
            <header class="rs-header">
              <div class="rs-header__text"><h3 class="rs-title">{{ filesData().title }}</h3><p class="rs-subtitle">{{ filesData().subtitle }}</p></div>
              <um-btn color="primary" variant="flat" size="sm" (click)="addDemoFile()">{{ filesData().addDemoFileAction }}</um-btn>
            </header>
            @if (fileFeedback()) { <um-alert color="success" variant="flat">{{ fileFeedback() }}</um-alert> }
            <div class="rs-split">
              <div class="rs-card">
                <um-tree-view [label]="filesData().treeLabel" selectionMode="single" [items]="folderTreeItems()" [expandedKeys]="['root']" [selectedKeys]="[fileFolder()]" (selectedKeysChange)="onFolderSelect($event)" />
              </div>
              <div class="rs-grid">
                <input class="rs-input" type="search" [value]="fileQuery()" [attr.aria-label]="filesData().searchLabel" [placeholder]="filesData().searchPlaceholder" (input)="fileQuery.set(inputValue($event))" />
                <um-upload [label]="filesData().uploadLabel" [hint]="filesData().uploadHint" [multiple]="true" />
                @if (visibleFiles().length > 0) {
                  <ul class="rs-list">
                    @for (file of visibleFiles(); track file.id) {
                      <li><button type="button" class="rs-list-item rs-list-item--selectable" [class.rs-list-item--active]="file.id === activeFile()?.id" [attr.aria-pressed]="file.id === activeFile()?.id" (click)="fileSelected.set(file.id)"><div><strong>{{ file.name }}</strong><div class="rs-meta">{{ file.kind }} · {{ file.size }}</div></div><um-chip size="sm" variant="flat">{{ file.folderId }}</um-chip></button></li>
                    }
                  </ul>
                } @else {
                  <um-empty-state [title]="filesData().emptyTitle" [description]="filesData().emptyDescription" size="compact" [headingLevel]="4" />
                }
                @if (activeFile(); as active) {
                  <div class="rs-card">
                    <h4 class="rs-title">{{ filesData().detailsHeading }}: {{ active.name }}</h4>
                    <dl um-key-value [divided]="true">
                      <div um-key-value-item [label]="filesData().fields.kind">{{ active.kind }}</div>
                      <div um-key-value-item [label]="filesData().fields.size">{{ active.size }}</div>
                      <div um-key-value-item [label]="filesData().fields.updated">{{ active.updated }}</div>
                      <div um-key-value-item [label]="filesData().fields.owner">{{ active.owner }}</div>
                    </dl>
                  </div>
                }
              </div>
            </div>
          }

          @case ('screen-notifications') {
            <header class="rs-header"><div class="rs-header__text"><h3 class="rs-title">{{ notifData().title }}</h3><p class="rs-subtitle">{{ notifData().subtitle }}</p></div></header>
            @if (notifFeedback()) { <um-alert color="success" variant="flat">{{ notifFeedback() }}</um-alert> }
            <div class="rs-card">
              <div class="rs-actions" style="justify-content: space-between">
                <um-switch color="warning" [checked]="notifMute()" (checkedChange)="onNotifMute(!!$event)">{{ notifData().muteAllLabel }}</um-switch>
                <label class="rs-toolbar__label">{{ notifData().digestLabel }}<select class="rs-select" [value]="notifDigest()" style="inline-size: auto" (change)="notifDigest.set(inputValue($event)); notifFeedback.set('')">@for (o of notifData().digestOptions; track o.value) { <option [value]="o.value">{{ o.label }}</option> }</select></label>
              </div>
            </div>
            <div class="rs-table-wrap">
              <table class="rs-table">
                <thead><tr><th scope="col">{{ notifData().title }}</th>@for (ch of notifChannels; track ch) { <th scope="col">{{ notifData().channels[ch] }}</th> }</tr></thead>
                <tbody>
                  @for (row of notifRows(); track row.id) {
                    <tr>
                      <td><strong>{{ row.label }}</strong><div class="rs-meta">{{ row.description }}</div></td>
                      @for (ch of notifChannels; track ch) {
                        <td><um-switch size="sm" color="primary" [checked]="row[ch] && !(notifMute() && row.id !== 'security')" [disabled]="notifMute() && row.id !== 'security'" [ariaLabel]="row.label + ' — ' + notifData().channels[ch]" (checkedChange)="toggleNotif(row.id, ch, !!$event)" /></td>
                      }
                    </tr>
                  }
                </tbody>
              </table>
            </div>
            <div class="rs-actions">
              <um-btn color="primary" size="sm" (click)="saveNotif()">{{ notifData().saveAction }}</um-btn>
              <um-btn variant="bordered" size="sm" (click)="resetNotif()">{{ notifData().resetAction }}</um-btn>
            </div>
          }

          @case ('screen-audit-log') {
            <header class="rs-header"><div class="rs-header__text"><h3 class="rs-title">{{ auditData().title }}</h3><p class="rs-subtitle">{{ auditData().subtitle }}</p></div></header>
            <div class="rs-grid rs-grid--auto">
              <label class="rs-field"><span class="rs-field__label">{{ auditData().searchLabel }}</span><input class="rs-input" type="search" [value]="auditQuery()" [placeholder]="auditData().searchPlaceholder" (input)="auditQuery.set(inputValue($event))" /></label>
              <label class="rs-field"><span class="rs-field__label">{{ auditData().severityLabel }}</span><select class="rs-select" [value]="auditSeverity()" (change)="auditSeverity.set(inputValue($event))"><option value="all">{{ auditData().allOption }}</option>@for (s of auditSeverities; track s) { <option [value]="s">{{ auditData().severities[s] }}</option> }</select></label>
            </div>
            <div class="rs-actions">
              <um-copy-button [text]="auditCsv()" [label]="auditData().copyCsvLabel" [copiedLabel]="auditData().copiedLabel" size="sm" variant="flat" color="primary" />
              <um-copy-button [text]="auditJson()" [label]="auditData().copyJsonLabel" [copiedLabel]="auditData().copiedLabel" size="sm" variant="bordered" />
            </div>
            @if (filteredAudit().length === 0) {
              <um-empty-state [title]="auditData().emptyTitle" [description]="auditData().emptyDescription" size="compact" [headingLevel]="4" />
            } @else {
              <div class="rs-table-wrap">
                <table class="rs-table">
                  <thead><tr><th scope="col">{{ auditData().columns.time }}</th><th scope="col">{{ auditData().columns.actor }}</th><th scope="col">{{ auditData().columns.action }}</th><th scope="col">{{ auditData().columns.severity }}</th></tr></thead>
                  <tbody>
                    @for (ev of filteredAudit(); track ev.id) {
                      <tr>
                        <td>{{ ev.timestamp }}</td>
                        <td>{{ ev.actor }}</td>
                        <td><button type="button" class="rs-table__row-btn" (click)="auditSelected.set(ev.id)">{{ ev.action }}</button></td>
                        <td><um-chip size="sm" variant="flat" [color]="statusColor(ev.severity)">{{ auditData().severities[ev.severity] }}</um-chip></td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>
              @if (activeAudit(); as active) {
                <div class="rs-card">
                  <h4 class="rs-title">{{ auditData().detailsHeading }}: {{ active.action }}</h4>
                  <dl um-key-value [divided]="true">
                    <div um-key-value-item [label]="auditData().columns.actor">{{ active.actor }}</div>
                    <div um-key-value-item [label]="auditData().resourceLabel">{{ active.resource }}</div>
                    <div um-key-value-item [label]="auditData().ipLabel">{{ active.ip }}</div>
                    <div um-key-value-item [label]="auditData().columns.time">{{ active.timestamp }}</div>
                  </dl>
                </div>
              }
            }
          }

          @case ('screen-report') {
            <article class="rs-report-sheet">
              <header class="rs-header">
                <div class="rs-header__text"><h3 class="rs-title">{{ reportData().title }} — {{ reportData().periods[reportPeriod()] }}</h3><p class="rs-subtitle">{{ reportData().subtitle }}</p></div>
                <div class="rs-actions rs-no-print">
                  <select class="rs-select" [attr.aria-label]="reportData().periodLabel" [value]="reportPeriod()" style="inline-size: auto" (change)="onReportPeriod($event)">
                    @for (p of reportPeriods; track p) { <option [value]="p">{{ reportData().periods[p] }}</option> }
                  </select>
                  <um-btn color="primary" size="sm" (click)="printReport()">{{ reportData().printAction }}</um-btn>
                </div>
              </header>
              @if (reportPrintNote()) { <p class="rs-status rs-no-print" role="status">{{ reportPrintNote() }}</p> }
              <div class="rs-grid rs-grid--auto">@for (kpi of reportSlice().kpis; track kpi.label) { <um-stat [label]="kpi.label" [value]="kpi.value" variant="card" tone="primary" /> }</div>
              <div class="rs-card"><um-bar-chart [label]="reportData().chartTitle" [height]="200" [locale]="chartLocale()" [categories]="reportChartCategories()" [series]="reportChartSeries()" /></div>
              <div class="rs-table-wrap">
                <table class="rs-table">
                  <thead><tr><th scope="col">{{ reportData().columns.department }}</th><th scope="col">{{ reportData().columns.courses }}</th><th scope="col">{{ reportData().columns.learners }}</th><th scope="col">{{ reportData().columns.completion }}</th></tr></thead>
                  <tbody>@for (r of reportSlice().rows; track r.department) { <tr><td>{{ r.department }}</td><td>{{ r.courses }}</td><td>{{ r.learners }}</td><td>{{ r.completion }}</td></tr> }</tbody>
                  <tfoot><tr><th scope="row">{{ reportData().totalsLabel }}</th><td>{{ reportTotals().courses }}</td><td>{{ reportTotals().learners }}</td><td>—</td></tr></tfoot>
                </table>
              </div>
              <footer class="rs-report-footer">{{ reportData().preparedByLabel }}: {{ reportData().preparedByValue }}</footer>
            </article>
          }

          @default {
            <header class="rs-header">
              <div class="rs-header__text"><h3 class="rs-title">{{ onboardingData().title }}</h3><p class="rs-subtitle">{{ onboardingData().subtitle }}</p></div>
              <um-btn variant="bordered" size="sm" (click)="resetOnboarding()">{{ onboardingData().resetAction }}</um-btn>
            </header>
            <div class="rs-card"><um-progress [value]="onboardingProgress().percent" [color]="onboardingProgress().allResolved ? 'success' : 'primary'" [label]="onboardingData().progressLabel(onboardingProgress().doneCount, onboardingProgress().totalCount)" [showValueLabel]="true" /></div>
            @if (onboardingProgress().allResolved) { <um-alert color="success" variant="flat" [title]="onboardingData().completeTitle">{{ onboardingData().completeDescription }}</um-alert> }
            <ul class="rs-list">
              @for (step of onboardingSteps(); track step.id) {
                <li class="rs-list-item">
                  <div>
                    <um-checkbox color="success" [lineThrough]="true" [checked]="step.done" (valueChange)="setStepDone(step.id, $event)">{{ step.title }}</um-checkbox>
                    <div class="rs-meta">{{ step.description }}</div>
                  </div>
                  <div class="rs-actions">
                    <um-chip size="sm" variant="flat" [color]="step.done ? 'success' : step.skipped ? 'default' : 'secondary'">{{ step.done ? onboardingData().doneBadge : step.skipped ? onboardingData().skippedBadge : step.estimated }}</um-chip>
                    <um-btn color="primary" variant="flat" size="sm" [disabled]="step.done" (click)="setStepDone(step.id, true)">{{ step.actionLabel }}</um-btn>
                    <um-btn variant="light" size="sm" (click)="toggleStepSkip(step.id)">{{ step.skipped ? onboardingData().undoSkipAction : onboardingData().skipAction }}</um-btn>
                  </div>
                </li>
              }
            </ul>
          }
        }
      }
    </section>
  `,
})(AngularReadyScreenComponent)

export async function mountAngularReadyScreen(
  container: HTMLElement,
  slug: ReadyScreenSlug,
  options: ReadyScreenMountOptions,
): Promise<() => void> {
  const host = document.createElement('div')
  container.replaceChildren(host)
  const app = await createApplication({ providers: [provideZonelessChangeDetection()] })
  keepWebElementsOut(app.injector)
  const ref = createComponent(AngularReadyScreenComponent, {
    environmentInjector: app.injector,
    hostElement: host,
  })
  ref.instance.configure(slug, options)
  app.attachView(ref.hostView)
  ref.changeDetectorRef.detectChanges()
  return () => {
    ref.destroy()
    app.destroy()
    host.remove()
  }
}
