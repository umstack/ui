<script lang="ts">
  import { Alert } from '@umstack/svelte/alert'
  import { BreadcrumbItem, Breadcrumbs } from '@umstack/svelte/breadcrumbs'
  import { Button } from '@umstack/svelte/button'
  import { BarChart, DonutChart, LineChart } from '@umstack/svelte/chart'
  import { ChatMessage, ChatMessageList } from '@umstack/svelte/chat-message'
  import { Checkbox } from '@umstack/svelte/checkbox'
  import { Chip } from '@umstack/svelte/chip'
  import { CopyButton } from '@umstack/svelte/copy-button'
  import { EmptyState } from '@umstack/svelte/empty-state'
  import { InputOTP } from '@umstack/svelte/input-otp'
  import { KeyValue, KeyValueItem } from '@umstack/svelte/key-value'
  import { Pagination } from '@umstack/svelte/pagination'
  import { Progress } from '@umstack/svelte/progress'
  import { Skeleton } from '@umstack/svelte/skeleton'
  import { Spinner } from '@umstack/svelte/spinner'
  import { Stat } from '@umstack/svelte/stat'
  import { Switch } from '@umstack/svelte/switch'
  import { Timeline, TimelineItem } from '@umstack/svelte/timeline'
  import { TreeView } from '@umstack/svelte/tree-view'
  import { Upload } from '@umstack/svelte/upload'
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

  let { slug, options }: { slug: ReadyScreenSlug; options: ReadyScreenMountOptions } = $props()

  const locale = $derived(options.locale)
  const chartLocale = $derived(locale === 'uk' ? 'uk-UA' : 'en-US')
  const chrome = $derived(getScreenChromeCopy(locale))

  function statusColor(status: string): SemanticColor {
    if (status === 'active' || status === 'approved' || status === 'info') return 'success'
    if (status === 'draft' || status === 'pending' || status === 'warning' || status === 'changes') return 'warning'
    if (status === 'danger' || status === 'rejected') return 'danger'
    return 'default'
  }

  const authCopy = $derived(getAuthCopy(locale))
  let authMode: AuthMode = $state('signin')
  let authEmail = $state('olena.m@northstar.example')
  let authName = $state('')
  let authPassword = $state('')
  let authConfirm = $state('')
  let authOtp = $state('')
  let authFeedback: { error: boolean; text: string } | null = $state(null)

  const listPack = $derived(getListData(locale))
  const listDepartments = $derived([...new Set(listPack.items.map(i => i.department))])
  let listQuery = $state('')
  let listStatus = $state('all')
  let listDept = $state('all')
  let listPage = $state(1)
  const listResult = $derived(filterAndPaginateCourses(listPack.items, { query: listQuery, status: listStatus, department: listDept, page: listPage, pageSize: 4 }))

  const detailData = $derived(getDetailData(locale))
  let detailTab: 'overview' | 'history' | 'notes' = $state('overview')
  let detailArchived = $state(false)
  let detailNotes: { id: string; author: string; text: string }[] = $state([])
  let detailNotesReady = $state(false)
  let detailDraft = $state('')
  let detailFeedback = $state('')
  let detailErr = $state('')
  $effect(() => {
    if (!detailNotesReady) {
      detailNotes = [...detailData.initialNotes]
      detailNotesReady = true
    }
  })

  const settingsData = $derived(getSettingsData(locale))
  let settingsSection: 'general' | 'security' = $state('general')
  let settingsSaved: SettingsValues = $state(getSettingsData('en').defaults)
  let settingsDraft: SettingsValues = $state(getSettingsData('en').defaults)
  let settingsReady = $state(false)
  let settingsMsg = $state('')
  let settingsErr = $state('')
  $effect(() => {
    if (!settingsReady) {
      settingsSaved = { ...settingsData.defaults }
      settingsDraft = { ...settingsData.defaults }
      settingsReady = true
    }
  })
  const settingsDirty = $derived(!areSettingsEqual(settingsSaved, settingsDraft))

  const membersData = $derived(getMembersData(locale))
  let membersList: TeamMember[] = $state([])
  let invitesList: TeamInvite[] = $state([])
  let membersReady = $state(false)
  let inviteEmail = $state('')
  let inviteRole: MemberRole = $state('editor')
  let membersFeedback = $state('')
  let membersErr = $state('')
  $effect(() => {
    if (!membersReady) {
      membersList = [...membersData.initialMembers]
      invitesList = [...membersData.initialInvites]
      membersReady = true
    }
  })

  const approvalsData = $derived(getApprovalsData(locale))
  let approvalItems: readonly ApprovalRequest[] = $state([])
  let approvalsReady = $state(false)
  let approvalFilter: 'all' | 'pending' | 'decided' = $state('all')
  let approvalSelected = $state('')
  let approvalNote = $state('')
  let approvalFeedback = $state('')
  let approvalErr = $state('')
  $effect(() => {
    if (!approvalsReady) {
      approvalItems = [...approvalsData.initialItems]
      approvalSelected = approvalsData.initialItems[0]!.id
      approvalsReady = true
    }
  })
  const visibleApprovals = $derived(approvalItems.filter(i => approvalFilter === 'pending' ? i.status === 'pending' : approvalFilter === 'decided' ? i.status !== 'pending' : true))
  const activeApproval = $derived(visibleApprovals.find(i => i.id === approvalSelected) ?? visibleApprovals[0])

  const dashData = $derived(getDashboardData(locale))
  let dashPeriod: DashboardPeriod = $state('7d')
  const dashSlice = $derived(dashData.datasets[dashPeriod])

  const chatData = $derived(getChatScreenData(locale))
  let chatMessages: ScreenChatMessage[] = $state([])
  let chatReady = $state(false)
  let chatDraft = $state('')
  $effect(() => {
    if (!chatReady) {
      chatMessages = [...chatData.initialMessages]
      chatReady = true
    }
  })
  function sendChat(raw: string) {
    const clean = raw.trim()
    if (!clean) return
    const reply = chatData.replyFor(clean)
    chatMessages = [
      ...chatMessages,
      { id: `cm-${chatMessages.length + 1}`, author: chatData.userAuthor, side: 'end', time: '10:25', status: 'read', text: clean },
      { id: `cm-${chatMessages.length + 2}`, author: chatData.assistantAuthor, variant: 'plain', time: '10:25', text: reply.text, sources: reply.sources },
    ]
    chatDraft = ''
  }

  const filesData = $derived(getFilesData(locale))
  let filesList: ManagedFile[] = $state([])
  let filesReady = $state(false)
  let fileFolder = $state('root')
  let fileQuery = $state('')
  let fileSelected = $state('')
  let fileFeedback = $state('')
  $effect(() => {
    if (!filesReady) {
      filesList = [...filesData.initialFiles]
      fileSelected = filesData.initialFiles[0]!.id
      filesReady = true
    }
  })
  const visibleFiles = $derived(filterFilesByFolderAndQuery(filesList, fileFolder, fileQuery))
  const activeFile = $derived(visibleFiles.find(f => f.id === fileSelected) ?? visibleFiles[0])
  function addFile(name: string) {
    const created: ManagedFile = { id: `f-${filesList.length + 1}`, folderId: fileFolder === 'root' ? 'syllabi' : fileFolder, name, kind: 'PDF document', size: '160 KB', updated: '25 Dec 2026', owner: filesData.initialFiles[0]!.owner }
    filesList = [created, ...filesList]
    fileSelected = created.id
    fileFeedback = filesData.uploadedFeedback(name)
  }

  const notifData = $derived(getNotificationsData(locale))
  let notifRows: readonly NotificationPreferenceRow[] = $state([])
  let notifReady = $state(false)
  let notifDigest = $state('daily')
  let notifMute = $state(false)
  let notifFeedback = $state('')
  const notifChannels: readonly NotificationChannel[] = ['email', 'inApp', 'digest']
  $effect(() => {
    if (!notifReady) {
      notifRows = [...notifData.initialRows]
      notifReady = true
    }
  })

  const auditData = $derived(getAuditLogData(locale))
  let auditQuery = $state('')
  let auditSeverity = $state('all')
  let auditSelected = $state('')
  const filteredAudit = $derived(filterAuditEvents(auditData.initialEvents, auditQuery, auditSeverity))
  const activeAudit = $derived(filteredAudit.find(e => e.id === auditSelected) ?? filteredAudit[0])

  const reportData = $derived(getReportData(locale))
  let reportPeriod: ReportPeriod = $state('q1')
  let reportPrintNote = $state('')
  const reportSlice = $derived(reportData.byPeriod[reportPeriod])
  const reportTotals = $derived(computeReportTotals(reportSlice.rows))

  const onboardingData = $derived(getOnboardingData(locale))
  let onboardingSteps: readonly OnboardingStep[] = $state([])
  let onboardingReady = $state(false)
  $effect(() => {
    if (!onboardingReady) {
      onboardingSteps = [...onboardingData.initialSteps]
      onboardingReady = true
    }
  })
  const onboardingProgress = $derived(computeOnboardingProgress(onboardingSteps))

  const emptyInfo = $derived.by(() => {
    switch (slug) {
      case 'screen-auth': return { title: authCopy.emptyTitle, description: authCopy.emptyDescription }
      case 'screen-list': return { title: listPack.copy.emptyTitle, description: listPack.copy.emptyDescription }
      case 'screen-detail': return { title: detailData.emptyTitle, description: detailData.emptyDescription }
      case 'screen-settings': return { title: settingsData.emptyTitle, description: settingsData.emptyDescription }
      case 'screen-members': return { title: membersData.emptyTitle, description: membersData.emptyDescription }
      case 'screen-approvals': return { title: approvalsData.emptyTitle, description: approvalsData.emptyDescription }
      case 'screen-dashboard': return { title: dashData.emptyTitle, description: dashData.emptyDescription }
      case 'screen-chat': return { title: chatData.emptyTitle, description: chatData.emptyDescription }
      case 'screen-files': return { title: filesData.emptyTitle, description: filesData.emptyDescription }
      case 'screen-notifications': return { title: notifData.emptyTitle, description: notifData.emptyDescription }
      case 'screen-audit-log': return { title: auditData.emptyTitle, description: auditData.emptyDescription }
      case 'screen-report': return { title: reportData.emptyTitle, description: reportData.emptyDescription }
      case 'screen-onboarding': return { title: onboardingData.emptyTitle, description: onboardingData.emptyDescription }
    }
  })

  function decideApproval(next: 'approved' | 'changes' | 'rejected') {
    if (!activeApproval) return
    const res = applyApprovalDecision(approvalItems, activeApproval.id, next, approvalNote, locale)
    approvalItems = res.items
    approvalErr = res.error ?? ''
    approvalFeedback = res.feedback ?? ''
    if (!res.error) approvalNote = ''
  }
</script>

<section class="rs-screen" data-screen={slug} aria-label={slug}>
  {#if options.viewState === 'loading'}
    <div class="rs-skeleton-stack" role="status" aria-busy="true">
      <div class="rs-actions">
        <Spinner size="sm" color="primary" label={chrome.loadingText} />
        <span class="rs-status">{chrome.loadingText}</span>
      </div>
      <Skeleton />
      <Skeleton />
    </div>
  {:else if options.viewState === 'error'}
    <Alert color="danger" variant="flat" title={chrome.errorTitle}>{chrome.errorDescription}</Alert>
    <div class="rs-actions">
      <Button color="danger" variant="flat" size="sm" onclick={() => options.onRequestState('ready')}>{chrome.retryAction}</Button>
    </div>
  {:else if options.viewState === 'empty'}
    <EmptyState title={emptyInfo.title} description={emptyInfo.description} headingLevel={3}>
      <Button color="primary" variant="flat" onclick={() => options.onRequestState('ready')}>{chrome.emptyRestoreAction}</Button>
    </EmptyState>
  {:else if slug === 'screen-auth'}
    <header class="rs-header"><div class="rs-header__text"><h3 class="rs-title">{authCopy.title}</h3><p class="rs-subtitle">{authCopy.subtitle}</p></div></header>
    <div class="rs-card rs-card--narrow">
      <div class="rs-tabs-bar" role="tablist" aria-label={authCopy.title}>
        {#each (['signin', 'signup', 'reset', 'code'] as const) as k (k)}
          <button type="button" role="tab" class="rs-tab-btn" aria-selected={authMode === k} onclick={() => { authMode = k; authFeedback = null }}>{authCopy.tabs[k]}</button>
        {/each}
      </div>
      <form class="rs-form" novalidate onsubmit={(e) => {
        e.preventDefault()
        const res = validateAuthSubmission({ mode: authMode, email: authEmail, name: authName, password: authPassword, confirmPassword: authConfirm, otp: authOtp }, locale)
        authFeedback = { error: !res.valid, text: res.message }
      }}>
        {#if authMode === 'signup'}
          <label class="rs-field"><span class="rs-field__label">{authCopy.nameLabel}</span><input class="rs-input" name="name" bind:value={authName} placeholder={authCopy.namePlaceholder} /></label>
        {/if}
        {#if authMode !== 'code'}
          <label class="rs-field"><span class="rs-field__label">{authCopy.emailLabel}</span><input class="rs-input" name="email" type="email" bind:value={authEmail} placeholder={authCopy.emailPlaceholder} /></label>
          <label class="rs-field"><span class="rs-field__label">{authCopy.passwordLabel}</span><input class="rs-input" name="password" type="password" autocomplete="off" bind:value={authPassword} /></label>
        {/if}
        {#if authMode === 'reset'}
          <label class="rs-field"><span class="rs-field__label">{authCopy.confirmPasswordLabel}</span><input class="rs-input" name="confirmPassword" type="password" autocomplete="off" bind:value={authConfirm} /></label>
        {/if}
        {#if authMode === 'signin'}
          <Checkbox name="remember" color="primary">{authCopy.rememberLabel}</Checkbox>
        {/if}
        {#if authMode === 'code'}
          <label class="rs-field"><span class="rs-field__label">{authCopy.otpLabel}</span><input class="rs-input" name="otp" inputmode="numeric" maxlength={6} placeholder="482910" bind:value={authOtp} /><span class="rs-meta">{authCopy.otpHint}</span></label>
          <InputOTP length={6} value={authOtp} onComplete={(val) => { authOtp = val }} />
        {/if}
        <Button type="submit" color="primary" variant="solid" fullWidth>{authCopy.submitLabels[authMode]}</Button>
      </form>
      {#if authFeedback}
        <Alert color={authFeedback.error ? 'danger' : 'success'} variant="flat">{authFeedback.text}</Alert>
      {/if}
    </div>
  {:else if slug === 'screen-list'}
    <header class="rs-header"><div class="rs-header__text"><h3 class="rs-title">{listPack.copy.title}</h3><p class="rs-subtitle">{listPack.copy.subtitle}</p></div></header>
    <div class="rs-grid rs-grid--auto">
      <label class="rs-field"><span class="rs-field__label">{listPack.copy.searchLabel}</span><input class="rs-input" type="search" bind:value={listQuery} oninput={() => { listPage = 1 }} placeholder={listPack.copy.searchPlaceholder} /></label>
      <label class="rs-field"><span class="rs-field__label">{listPack.copy.statusLabel}</span><select class="rs-select" bind:value={listStatus} onchange={() => { listPage = 1 }}><option value="all">{listPack.copy.allOption}</option>{#each (['active', 'draft', 'archived'] as const) as k (k)}<option value={k}>{listPack.copy.statuses[k]}</option>{/each}</select></label>
      <label class="rs-field"><span class="rs-field__label">{listPack.copy.departmentLabel}</span><select class="rs-select" bind:value={listDept} onchange={() => { listPage = 1 }}><option value="all">{listPack.copy.allOption}</option>{#each listDepartments as d (d)}<option value={d}>{d}</option>{/each}</select></label>
    </div>
    <p class="rs-status" role="status" aria-live="polite">{listPack.copy.summary(listResult.filtered.length, listPack.items.length)}</p>
    {#if listResult.filtered.length === 0}
      <EmptyState title={listPack.copy.noMatchesTitle} description={listPack.copy.noMatchesDescription} size="compact" headingLevel={4}>
        <Button color="primary" variant="flat" size="sm" onclick={() => { listQuery = ''; listStatus = 'all'; listDept = 'all'; listPage = 1 }}>{listPack.copy.clearFilters}</Button>
      </EmptyState>
    {:else}
      <div class="rs-table-wrap">
        <table class="rs-table">
          <thead><tr><th scope="col">{listPack.copy.columns.course}</th><th scope="col">{listPack.copy.columns.department}</th><th scope="col">{listPack.copy.columns.instructor}</th><th scope="col">{listPack.copy.columns.enrolled}</th><th scope="col">{listPack.copy.columns.status}</th></tr></thead>
          <tbody>
            {#each listResult.pageItems as item (item.id)}
              <tr>
                <td><strong>{item.title}</strong><div class="rs-meta">{item.code}</div></td>
                <td>{item.department}</td>
                <td>{item.instructor}</td>
                <td>{item.enrolled}</td>
                <td><Chip size="sm" variant="flat" color={statusColor(item.status)}>{listPack.copy.statuses[item.status]}</Chip></td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
      <Pagination total={listResult.totalPages} page={listResult.page} showControls color="primary" label={listPack.copy.title} onPageChange={(p) => { listPage = p }} />
    {/if}
  {:else if slug === 'screen-detail'}
    <Breadcrumbs size="sm">
      {#each detailData.breadcrumbs as label, i (label)}
        <BreadcrumbItem isCurrent={i === detailData.breadcrumbs.length - 1}>{label}</BreadcrumbItem>
      {/each}
    </Breadcrumbs>
    <header class="rs-header">
      <div class="rs-header__text"><h3 class="rs-title">{detailData.code} · {detailData.title}</h3><p class="rs-subtitle">{detailData.summary}</p></div>
      <div class="rs-actions">
        <Chip color={detailArchived ? 'default' : 'success'} variant="flat" size="sm">{detailArchived ? detailData.statusArchived : detailData.statusActive}</Chip>
        <Button color="primary" size="sm" onclick={() => { detailFeedback = detailData.publishedFeedback }}>{detailData.primaryAction}</Button>
        <Button color={detailArchived ? 'success' : 'danger'} variant="flat" size="sm" onclick={() => { detailArchived = !detailArchived; detailFeedback = detailData.archivedFeedback }}>{detailArchived ? detailData.restoreAction : detailData.archiveAction}</Button>
      </div>
    </header>
    {#if detailFeedback}<Alert color="success" variant="flat">{detailFeedback}</Alert>{/if}
    <div class="rs-tabs-bar" role="tablist" aria-label={detailData.title}>
      {#each (['overview', 'history', 'notes'] as const) as k (k)}
        <button type="button" role="tab" class="rs-tab-btn" aria-selected={detailTab === k} onclick={() => { detailTab = k }}>{detailData.tabs[k]}</button>
      {/each}
    </div>
    <div class="rs-card" role="tabpanel">
      {#if detailTab === 'overview'}
        <KeyValue divided>{#each detailData.metadata as entry (entry.label)}<KeyValueItem label={entry.label}>{entry.value}</KeyValueItem>{/each}</KeyValue>
      {:else if detailTab === 'history'}
        <Timeline label={detailData.tabs.history}>{#each detailData.history as item (item.id)}<TimelineItem title={item.title} time={item.time}>{item.detail}</TimelineItem>{/each}</Timeline>
      {:else}
        <ul class="rs-list">{#each detailNotes as note (note.id)}<li class="rs-list-item"><div><strong>{note.author}</strong><p class="rs-status">{note.text}</p></div></li>{/each}</ul>
        <form class="rs-form" onsubmit={(e) => {
          e.preventDefault()
          if (!detailDraft.trim()) { detailErr = detailData.noteEmptyError; return }
          detailNotes = [{ id: `n-${detailNotes.length + 1}`, author: detailData.metadata[0]!.value, text: detailDraft.trim() }, ...detailNotes]
          detailDraft = ''; detailErr = ''
        }}>
          <label class="rs-field"><span class="rs-field__label">{detailData.noteLabel}</span><textarea class="rs-textarea" bind:value={detailDraft} placeholder={detailData.notePlaceholder}></textarea></label>
          {#if detailErr}<p class="rs-status rs-status--error" role="alert">{detailErr}</p>{/if}
          <div class="rs-actions"><Button type="submit" color="primary" size="sm">{detailData.addNoteAction}</Button></div>
        </form>
      {/if}
    </div>
  {:else if slug === 'screen-settings'}
    <header class="rs-header">
      <div class="rs-header__text"><h3 class="rs-title">{settingsData.title}</h3><p class="rs-subtitle">{settingsData.subtitle}</p></div>
      <Chip color={settingsDirty ? 'warning' : 'success'} variant="flat" size="sm">{settingsDirty ? settingsData.unsavedBadge : settingsData.savedBadge}</Chip>
    </header>
    <div class="rs-tabs-bar" role="tablist" aria-label={settingsData.title}>
      {#each (['general', 'security'] as const) as k (k)}
        <button type="button" role="tab" class="rs-tab-btn" aria-selected={settingsSection === k} onclick={() => { settingsSection = k }}>{settingsData.sections[k]}</button>
      {/each}
    </div>
    {#if settingsErr}<Alert color="danger" variant="flat">{settingsErr}</Alert>{/if}
    {#if settingsMsg}<Alert color="success" variant="flat">{settingsMsg}</Alert>{/if}
    <form class="rs-card rs-form" onsubmit={(e) => {
      e.preventDefault()
      if (!settingsDraft.workspaceName.trim()) { settingsErr = settingsData.invalidNameError; settingsMsg = ''; return }
      const next = { ...settingsDraft, workspaceName: settingsDraft.workspaceName.trim() }
      settingsSaved = next; settingsDraft = { ...next }; settingsErr = ''; settingsMsg = settingsData.savedMessage
    }}>
      {#if settingsSection === 'general'}
        <label class="rs-field"><span class="rs-field__label">{settingsData.fields.workspaceName}</span><input class="rs-input" value={settingsDraft.workspaceName} oninput={(e) => { settingsDraft = { ...settingsDraft, workspaceName: (e.currentTarget as HTMLInputElement).value }; settingsMsg = '' }} /></label>
        <label class="rs-field"><span class="rs-field__label">{settingsData.fields.supportEmail}</span><input class="rs-input" type="email" value={settingsDraft.supportEmail} oninput={(e) => { settingsDraft = { ...settingsDraft, supportEmail: (e.currentTarget as HTMLInputElement).value }; settingsMsg = '' }} /></label>
        <label class="rs-field"><span class="rs-field__label">{settingsData.fields.timezone}</span><select class="rs-select" value={settingsDraft.timezone} onchange={(e) => { settingsDraft = { ...settingsDraft, timezone: (e.currentTarget as HTMLSelectElement).value }; settingsMsg = '' }}>{#each settingsData.timezones as tz (tz.value)}<option value={tz.value}>{tz.label}</option>{/each}</select></label>
        <Switch color="primary" checked={settingsDraft.publicCatalog} onValueChange={(v) => { settingsDraft = { ...settingsDraft, publicCatalog: v }; settingsMsg = '' }}>{settingsData.fields.publicCatalog}</Switch>
      {:else}
        <Switch color="primary" checked={settingsDraft.autoArchive} onValueChange={(v) => { settingsDraft = { ...settingsDraft, autoArchive: v }; settingsMsg = '' }}>{settingsData.fields.autoArchive}</Switch>
        <Switch color="success" checked={settingsDraft.enforceTwoFactor} onValueChange={(v) => { settingsDraft = { ...settingsDraft, enforceTwoFactor: v }; settingsMsg = '' }}>{settingsData.fields.enforceTwoFactor}</Switch>
      {/if}
      <div class="rs-actions">
        <Button type="submit" color="primary" size="sm">{settingsData.saveAction}</Button>
        <Button type="button" variant="bordered" size="sm" disabled={!settingsDirty} onclick={() => { settingsDraft = { ...settingsSaved }; settingsErr = ''; settingsMsg = settingsData.resetMessage }}>{settingsData.resetAction}</Button>
      </div>
    </form>
  {:else if slug === 'screen-members'}
    <header class="rs-header"><div class="rs-header__text"><h3 class="rs-title">{membersData.title}</h3><p class="rs-subtitle">{membersData.subtitle}</p></div></header>
    {#if membersErr}<Alert color="danger" variant="flat">{membersErr}</Alert>{/if}
    {#if membersFeedback}<Alert color="success" variant="flat">{membersFeedback}</Alert>{/if}
    <form class="rs-card rs-form" onsubmit={(e) => {
      e.preventDefault()
      const err = validateNewInvite(inviteEmail, membersList, invitesList, locale)
      if (err) { membersErr = err; membersFeedback = ''; return }
      const clean = inviteEmail.trim()
      invitesList = [{ id: `i-${Date.now()}`, email: clean, role: inviteRole, inviteUrl: `https://northstar.example/invite/demo-${invitesList.length + 7042}` }, ...invitesList]
      inviteEmail = ''; membersErr = ''; membersFeedback = membersData.invitedFeedback(clean)
    }}>
      <h4 class="rs-title">{membersData.inviteHeading}</h4>
      <div class="rs-grid rs-grid--auto">
        <label class="rs-field"><span class="rs-field__label">{membersData.emailLabel}</span><input class="rs-input" type="email" bind:value={inviteEmail} placeholder={membersData.emailPlaceholder} /></label>
        <label class="rs-field"><span class="rs-field__label">{membersData.roleLabel}</span><select class="rs-select" bind:value={inviteRole}>{#each (['editor', 'reviewer', 'viewer'] as const) as r (r)}<option value={r}>{membersData.roles[r]}</option>{/each}</select></label>
      </div>
      <div class="rs-actions"><Button type="submit" color="primary" size="sm">{membersData.inviteAction}</Button></div>
    </form>
    <div class="rs-card">
      <h4 class="rs-title">{membersData.membersHeading}</h4>
      <ul class="rs-list">
        {#each membersList as member (member.id)}
          <li class="rs-list-item">
            <div><strong>{member.name}</strong><div class="rs-meta">{member.email}</div></div>
            <select class="rs-select" aria-label={`${member.name} — ${membersData.roleLabel}`} value={member.role} style="inline-size: auto" onchange={(e) => {
              const next = (e.currentTarget as HTMLSelectElement).value as MemberRole
              membersList = membersList.map(m => (m.id === member.id ? { ...m, role: next } : m))
              membersFeedback = membersData.roleChangedFeedback(member.name, membersData.roles[next]); membersErr = ''
            }}>{#each (['owner', 'editor', 'reviewer', 'viewer'] as const) as r (r)}<option value={r}>{membersData.roles[r]}</option>{/each}</select>
          </li>
        {/each}
      </ul>
    </div>
    <div class="rs-card">
      <h4 class="rs-title">{membersData.pendingHeading}</h4>
      <ul class="rs-list">
        {#each invitesList as invite (invite.id)}
          <li class="rs-list-item">
            <div><strong>{invite.email}</strong><div class="rs-meta">{membersData.roles[invite.role]}</div></div>
            <div class="rs-actions">
              <CopyButton text={invite.inviteUrl} label={membersData.copyLinkLabel} copiedLabel={membersData.copiedLabel} size="sm" variant="flat" />
              <Button color="danger" variant="light" size="sm" onclick={() => { invitesList = invitesList.filter(i => i.id !== invite.id); membersFeedback = membersData.revokedFeedback(invite.email) }}>{membersData.revokeAction}</Button>
            </div>
          </li>
        {/each}
      </ul>
    </div>
  {:else if slug === 'screen-approvals'}
    <header class="rs-header"><div class="rs-header__text"><h3 class="rs-title">{approvalsData.title}</h3><p class="rs-subtitle">{approvalsData.subtitle}</p></div></header>
    {#if approvalFeedback}<Alert color="success" variant="flat">{approvalFeedback}</Alert>{/if}
    <div class="rs-tabs-bar" role="tablist" aria-label={approvalsData.title}>
      {#each (['all', 'pending', 'decided'] as const) as k (k)}
        <button type="button" role="tab" class="rs-tab-btn" aria-selected={approvalFilter === k} onclick={() => { approvalFilter = k }}>{approvalsData.filters[k]}</button>
      {/each}
    </div>
    <div class="rs-split rs-split--wide-list">
      <ul class="rs-list">
        {#each visibleApprovals as item (item.id)}
          <li>
            <button type="button" class={`rs-list-item rs-list-item--selectable${item.id === activeApproval?.id ? ' rs-list-item--active' : ''}`} aria-pressed={item.id === activeApproval?.id} onclick={() => { approvalSelected = item.id; approvalErr = '' }}>
              <div><strong>{item.title}</strong><div class="rs-meta">{item.requester} · {item.submittedAt}</div></div>
              <Chip size="sm" variant="flat" color={statusColor(item.status)}>{approvalsData.statuses[item.status]}</Chip>
            </button>
          </li>
        {/each}
      </ul>
      <div class="rs-card">
        {#if activeApproval}
          <h4 class="rs-title">{activeApproval.title}</h4>
          <p class="rs-status">{activeApproval.summary}</p>
          <KeyValue divided>
            <KeyValueItem label={approvalsData.fields.requester}>{activeApproval.requester}</KeyValueItem>
            <KeyValueItem label={approvalsData.fields.category}>{activeApproval.category}</KeyValueItem>
            <KeyValueItem label={approvalsData.fields.submitted}>{activeApproval.submittedAt}</KeyValueItem>
            <KeyValueItem label={approvalsData.fields.impact}>{activeApproval.amount}</KeyValueItem>
          </KeyValue>
          <label class="rs-field"><span class="rs-field__label">{approvalsData.noteLabel}</span><textarea class="rs-textarea" bind:value={approvalNote} placeholder={approvalsData.notePlaceholder}></textarea></label>
          {#if approvalErr}<Alert color="danger" variant="flat">{approvalErr}</Alert>{/if}
          <div class="rs-actions">
            <Button color="success" size="sm" onclick={() => decideApproval('approved')}>{approvalsData.approveAction}</Button>
            <Button color="warning" variant="flat" size="sm" onclick={() => decideApproval('changes')}>{approvalsData.changesAction}</Button>
            <Button color="danger" variant="flat" size="sm" onclick={() => decideApproval('rejected')}>{approvalsData.rejectAction}</Button>
          </div>
        {:else}
          <EmptyState title={approvalsData.emptyTitle} description={approvalsData.emptyDescription} size="compact" headingLevel={4} />
        {/if}
      </div>
    </div>
  {:else if slug === 'screen-dashboard'}
    <header class="rs-header">
      <div class="rs-header__text"><h3 class="rs-title">{dashData.title}</h3><p class="rs-subtitle">{dashData.subtitle}</p></div>
      <select class="rs-select" aria-label={dashData.periodLabel} bind:value={dashPeriod} style="inline-size: auto">
        {#each (['7d', '30d', '90d'] as const) as p (p)}<option value={p}>{dashData.periods[p]}</option>{/each}
      </select>
    </header>
    <Alert color="warning" variant="flat" title={dashData.alertTitle}>{dashData.alertBody}</Alert>
    <div class="rs-grid rs-grid--auto">{#each dashSlice.kpis as kpi (kpi.label)}<Stat label={kpi.label} value={kpi.value} trend={kpi.trend} direction={kpi.direction} tone={kpi.tone} variant="card" />{/each}</div>
    <div class="rs-grid rs-grid--charts">
      <div class="rs-card"><LineChart label={dashData.lineChartTitle} height={220} locale={chartLocale} categories={[...dashSlice.categories]} series={dashSlice.lineSeries.map(s => ({ name: s.name, values: [...s.values] }))} /></div>
      <div class="rs-card"><BarChart label={dashData.barChartTitle} height={220} locale={chartLocale} categories={[...dashSlice.barCategories]} series={dashSlice.barSeries.map(s => ({ name: s.name, values: [...s.values] }))} /></div>
      <div class="rs-card"><DonutChart label={dashData.donutChartTitle} locale={chartLocale} items={dashSlice.donutSlices.map(s => ({ label: s.name, value: s.value }))} /></div>
    </div>
  {:else if slug === 'screen-chat'}
    <header class="rs-header">
      <div class="rs-header__text"><h3 class="rs-title">{chatData.title}</h3><p class="rs-subtitle">{chatData.subtitle}</p></div>
      <Button variant="bordered" size="sm" onclick={() => { chatMessages = [] }}>{chatData.clearAction}</Button>
    </header>
    {#if chatMessages.length > 0}
      <div class="rs-card">
        <ChatMessageList label={chatData.listLabel}>
          {#each chatMessages as msg (msg.id)}
            {#snippet copyAction()}
              <CopyButton text={msg.text} label={chatData.copyLabel} copiedLabel={chatData.copiedLabel} size="sm" variant="light" iconOnly />
            {/snippet}
            <ChatMessage author={msg.author} time={msg.time} side={msg.side} variant={msg.variant} status={msg.status} sources={msg.sources ? [...msg.sources] : undefined} actions={msg.variant === 'plain' ? copyAction : undefined}>
              <p>{msg.text}</p>
            </ChatMessage>
          {/each}
        </ChatMessageList>
      </div>
    {:else}
      <EmptyState title={chatData.emptyTitle} description={chatData.emptyDescription} size="compact" headingLevel={4} />
    {/if}
    <div class="rs-actions">{#each chatData.prompts as p (p)}<Button size="sm" variant="flat" color="secondary" onclick={() => sendChat(p)}>{p}</Button>{/each}</div>
    <form class="rs-chat-form" onsubmit={(e) => { e.preventDefault(); sendChat(chatDraft) }}>
      <input class="rs-input" name="question" bind:value={chatDraft} aria-label={chatData.inputLabel} placeholder={chatData.inputPlaceholder} />
      <Button type="submit" color="primary">{chatData.sendAction}</Button>
    </form>
  {:else if slug === 'screen-files'}
    <header class="rs-header">
      <div class="rs-header__text"><h3 class="rs-title">{filesData.title}</h3><p class="rs-subtitle">{filesData.subtitle}</p></div>
      <Button color="primary" variant="flat" size="sm" onclick={() => addFile(`course-notes-${filesList.length + 1}.pdf`)}>{filesData.addDemoFileAction}</Button>
    </header>
    {#if fileFeedback}<Alert color="success" variant="flat">{fileFeedback}</Alert>{/if}
    <div class="rs-split">
      <div class="rs-card">
        <TreeView label={filesData.treeLabel} selectionMode="single" items={filesData.folders.map(f => ({ value: f.id, label: f.label, children: f.children?.map(c => ({ value: c.id, label: c.label })) }))} expandedKeys={['root']} selectedKeys={[fileFolder]} onSelectionChange={(keys) => { if (keys[0]) fileFolder = keys[0] }} />
      </div>
      <div class="rs-grid">
        <input class="rs-input" type="search" bind:value={fileQuery} aria-label={filesData.searchLabel} placeholder={filesData.searchPlaceholder} />
        <Upload label={filesData.uploadLabel} hint={filesData.uploadHint} multiple />
        {#if visibleFiles.length > 0}
          <ul class="rs-list">
            {#each visibleFiles as file (file.id)}
              <li><button type="button" class={`rs-list-item rs-list-item--selectable${file.id === activeFile?.id ? ' rs-list-item--active' : ''}`} aria-pressed={file.id === activeFile?.id} onclick={() => { fileSelected = file.id }}><div><strong>{file.name}</strong><div class="rs-meta">{file.kind} · {file.size}</div></div><Chip size="sm" variant="flat">{file.folderId}</Chip></button></li>
            {/each}
          </ul>
        {:else}
          <EmptyState title={filesData.emptyTitle} description={filesData.emptyDescription} size="compact" headingLevel={4} />
        {/if}
        {#if activeFile}
          <div class="rs-card">
            <h4 class="rs-title">{filesData.detailsHeading}: {activeFile.name}</h4>
            <KeyValue divided>
              <KeyValueItem label={filesData.fields.kind}>{activeFile.kind}</KeyValueItem>
              <KeyValueItem label={filesData.fields.size}>{activeFile.size}</KeyValueItem>
              <KeyValueItem label={filesData.fields.updated}>{activeFile.updated}</KeyValueItem>
              <KeyValueItem label={filesData.fields.owner}>{activeFile.owner}</KeyValueItem>
            </KeyValue>
          </div>
        {/if}
      </div>
    </div>
  {:else if slug === 'screen-notifications'}
    <header class="rs-header"><div class="rs-header__text"><h3 class="rs-title">{notifData.title}</h3><p class="rs-subtitle">{notifData.subtitle}</p></div></header>
    {#if notifFeedback}<Alert color="success" variant="flat">{notifFeedback}</Alert>{/if}
    <div class="rs-card">
      <div class="rs-actions" style="justify-content: space-between">
        <Switch color="warning" checked={notifMute} onValueChange={(v) => { notifMute = v; notifFeedback = '' }}>{notifData.muteAllLabel}</Switch>
        <label class="rs-toolbar__label">{notifData.digestLabel}<select class="rs-select" bind:value={notifDigest} onchange={() => { notifFeedback = '' }} style="inline-size: auto">{#each notifData.digestOptions as o (o.value)}<option value={o.value}>{o.label}</option>{/each}</select></label>
      </div>
    </div>
    <div class="rs-table-wrap">
      <table class="rs-table">
        <thead><tr><th scope="col">{notifData.title}</th>{#each notifChannels as ch (ch)}<th scope="col">{notifData.channels[ch]}</th>{/each}</tr></thead>
        <tbody>
          {#each notifRows as row (row.id)}
            <tr>
              <td><strong>{row.label}</strong><div class="rs-meta">{row.description}</div></td>
              {#each notifChannels as ch (ch)}
                <td><Switch size="sm" color="primary" checked={row[ch] && !(notifMute && row.id !== 'security')} disabled={notifMute && row.id !== 'security'} ariaLabel={`${row.label} — ${notifData.channels[ch]}`} onValueChange={(v) => { notifRows = toggleNotificationCell(notifRows, row.id, ch, v); notifFeedback = '' }} /></td>
              {/each}
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
    <div class="rs-actions">
      <Button color="primary" size="sm" onclick={() => { notifFeedback = notifData.savedFeedback(countEnabledNotifications(notifRows, notifMute)) }}>{notifData.saveAction}</Button>
      <Button variant="bordered" size="sm" onclick={() => { notifRows = [...notifData.initialRows]; notifMute = false; notifDigest = 'daily'; notifFeedback = '' }}>{notifData.resetAction}</Button>
    </div>
  {:else if slug === 'screen-audit-log'}
    <header class="rs-header"><div class="rs-header__text"><h3 class="rs-title">{auditData.title}</h3><p class="rs-subtitle">{auditData.subtitle}</p></div></header>
    <div class="rs-grid rs-grid--auto">
      <label class="rs-field"><span class="rs-field__label">{auditData.searchLabel}</span><input class="rs-input" type="search" bind:value={auditQuery} placeholder={auditData.searchPlaceholder} /></label>
      <label class="rs-field"><span class="rs-field__label">{auditData.severityLabel}</span><select class="rs-select" bind:value={auditSeverity}><option value="all">{auditData.allOption}</option>{#each (['info', 'warning', 'danger'] as const) as s (s)}<option value={s}>{auditData.severities[s]}</option>{/each}</select></label>
    </div>
    <div class="rs-actions">
      <CopyButton text={serializeAuditCsv(filteredAudit)} label={auditData.copyCsvLabel} copiedLabel={auditData.copiedLabel} size="sm" variant="flat" color="primary" />
      <CopyButton text={JSON.stringify(filteredAudit, null, 2)} label={auditData.copyJsonLabel} copiedLabel={auditData.copiedLabel} size="sm" variant="bordered" />
    </div>
    {#if filteredAudit.length === 0}
      <EmptyState title={auditData.emptyTitle} description={auditData.emptyDescription} size="compact" headingLevel={4} />
    {:else}
      <div class="rs-table-wrap">
        <table class="rs-table">
          <thead><tr><th scope="col">{auditData.columns.time}</th><th scope="col">{auditData.columns.actor}</th><th scope="col">{auditData.columns.action}</th><th scope="col">{auditData.columns.severity}</th></tr></thead>
          <tbody>
            {#each filteredAudit as ev (ev.id)}
              <tr>
                <td>{ev.timestamp}</td>
                <td>{ev.actor}</td>
                <td><button type="button" class="rs-table__row-btn" onclick={() => { auditSelected = ev.id }}>{ev.action}</button></td>
                <td><Chip size="sm" variant="flat" color={statusColor(ev.severity)}>{auditData.severities[ev.severity]}</Chip></td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
      {#if activeAudit}
        <div class="rs-card">
          <h4 class="rs-title">{auditData.detailsHeading}: {activeAudit.action}</h4>
          <KeyValue divided>
            <KeyValueItem label={auditData.columns.actor}>{activeAudit.actor}</KeyValueItem>
            <KeyValueItem label={auditData.resourceLabel}>{activeAudit.resource}</KeyValueItem>
            <KeyValueItem label={auditData.ipLabel}>{activeAudit.ip}</KeyValueItem>
            <KeyValueItem label={auditData.columns.time}>{activeAudit.timestamp}</KeyValueItem>
          </KeyValue>
        </div>
      {/if}
    {/if}
  {:else if slug === 'screen-report'}
    <article class="rs-report-sheet">
      <header class="rs-header">
        <div class="rs-header__text"><h3 class="rs-title">{reportData.title} — {reportData.periods[reportPeriod]}</h3><p class="rs-subtitle">{reportData.subtitle}</p></div>
        <div class="rs-actions rs-no-print">
          <select class="rs-select" aria-label={reportData.periodLabel} bind:value={reportPeriod} style="inline-size: auto">
            {#each (['q1', 'q2', 'q3'] as const) as p (p)}<option value={p}>{reportData.periods[p]}</option>{/each}
          </select>
          <Button color="primary" size="sm" onclick={() => { if (typeof window !== 'undefined' && typeof window.print === 'function') { try { window.print() } catch { /* noop */ } } reportPrintNote = reportData.printFeedback }}>{reportData.printAction}</Button>
        </div>
      </header>
      {#if reportPrintNote}<p class="rs-status rs-no-print" role="status">{reportPrintNote}</p>{/if}
      <div class="rs-grid rs-grid--auto">{#each reportSlice.kpis as kpi (kpi.label)}<Stat label={kpi.label} value={kpi.value} variant="card" tone="primary" />{/each}</div>
      <div class="rs-card"><BarChart label={reportData.chartTitle} height={200} locale={chartLocale} categories={reportSlice.rows.map(r => r.department)} series={[{ name: reportData.columns.learners, values: reportSlice.rows.map(r => r.learners) }]} /></div>
      <div class="rs-table-wrap">
        <table class="rs-table">
          <thead><tr><th scope="col">{reportData.columns.department}</th><th scope="col">{reportData.columns.courses}</th><th scope="col">{reportData.columns.learners}</th><th scope="col">{reportData.columns.completion}</th></tr></thead>
          <tbody>{#each reportSlice.rows as r (r.department)}<tr><td>{r.department}</td><td>{r.courses}</td><td>{r.learners}</td><td>{r.completion}</td></tr>{/each}</tbody>
          <tfoot><tr><th scope="row">{reportData.totalsLabel}</th><td>{reportTotals.courses}</td><td>{reportTotals.learners}</td><td>—</td></tr></tfoot>
        </table>
      </div>
      <footer class="rs-report-footer">{reportData.preparedByLabel}: {reportData.preparedByValue}</footer>
    </article>
  {:else}
    <header class="rs-header">
      <div class="rs-header__text"><h3 class="rs-title">{onboardingData.title}</h3><p class="rs-subtitle">{onboardingData.subtitle}</p></div>
      <Button variant="bordered" size="sm" onclick={() => { onboardingSteps = [...onboardingData.initialSteps] }}>{onboardingData.resetAction}</Button>
    </header>
    <div class="rs-card"><Progress value={onboardingProgress.percent} color={onboardingProgress.allResolved ? 'success' : 'primary'} label={onboardingData.progressLabel(onboardingProgress.doneCount, onboardingProgress.totalCount)} showValueLabel /></div>
    {#if onboardingProgress.allResolved}<Alert color="success" variant="flat" title={onboardingData.completeTitle}>{onboardingData.completeDescription}</Alert>{/if}
    <ul class="rs-list">
      {#each onboardingSteps as step (step.id)}
        <li class="rs-list-item">
          <div>
            <Checkbox color="success" lineThrough checked={step.done} onValueChange={(v) => { onboardingSteps = onboardingSteps.map(s => (s.id === step.id ? { ...s, done: v, skipped: false } : s)) }}>{step.title}</Checkbox>
            <div class="rs-meta">{step.description}</div>
          </div>
          <div class="rs-actions">
            <Chip size="sm" variant="flat" color={step.done ? 'success' : step.skipped ? 'default' : 'secondary'}>{step.done ? onboardingData.doneBadge : step.skipped ? onboardingData.skippedBadge : step.estimated}</Chip>
            <Button color="primary" variant="flat" size="sm" disabled={step.done} onclick={() => { onboardingSteps = onboardingSteps.map(s => (s.id === step.id ? { ...s, done: true, skipped: false } : s)) }}>{step.actionLabel}</Button>
            <Button variant="light" size="sm" onclick={() => { onboardingSteps = onboardingSteps.map(s => (s.id === step.id ? { ...s, skipped: !s.skipped, done: false } : s)) }}>{step.skipped ? onboardingData.undoSkipAction : onboardingData.skipAction}</Button>
          </div>
        </li>
      {/each}
    </ul>
  {/if}
</section>
