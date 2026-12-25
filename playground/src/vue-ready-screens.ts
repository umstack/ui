import { createApp, defineComponent, h, ref, type PropType, type VNode } from 'vue'
import { Alert } from '@umstack/vue/alert'
import { BreadcrumbItem, Breadcrumbs } from '@umstack/vue/breadcrumbs'
import { Button } from '@umstack/vue/button'
import { BarChart, DonutChart, LineChart } from '@umstack/vue/chart'
import { ChatMessage, ChatMessageList } from '@umstack/vue/chat-message'
import { Checkbox } from '@umstack/vue/checkbox'
import { Chip } from '@umstack/vue/chip'
import { CopyButton } from '@umstack/vue/copy-button'
import { EmptyState } from '@umstack/vue/empty-state'
import { InputOTP } from '@umstack/vue/input-otp'
import { KeyValue, KeyValueItem } from '@umstack/vue/key-value'
import { Pagination } from '@umstack/vue/pagination'
import { Progress } from '@umstack/vue/progress'
import { Skeleton } from '@umstack/vue/skeleton'
import { Spinner } from '@umstack/vue/spinner'
import { Stat } from '@umstack/vue/stat'
import { Switch } from '@umstack/vue/switch'
import { Timeline, TimelineItem } from '@umstack/vue/timeline'
import { TreeView } from '@umstack/vue/tree-view'
import { Upload } from '@umstack/vue/upload'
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
): VNode | VNode[] | null {
  const chrome = getScreenChromeCopy(options.locale)
  if (options.viewState === 'loading') {
    return h('div', { class: 'rs-skeleton-stack', role: 'status', 'aria-busy': 'true' }, [
      h('div', { class: 'rs-actions' }, [
        h(Spinner, { size: 'sm', color: 'primary', label: chrome.loadingText }),
        h('span', { class: 'rs-status' }, chrome.loadingText),
      ]),
      h(Skeleton, { class: 'rs-skel' }),
      h(Skeleton, { class: 'rs-skel' }),
    ])
  }
  if (options.viewState === 'error') {
    return [
      h(Alert, { color: 'danger', variant: 'flat', title: chrome.errorTitle }, () => chrome.errorDescription),
      h('div', { class: 'rs-actions' }, [
        h(Button, { color: 'danger', variant: 'flat', size: 'sm', onClick: () => options.onRequestState('ready') }, () => chrome.retryAction),
      ]),
    ]
  }
  if (options.viewState === 'empty') {
    return h(EmptyState, { title: emptyTitle, description: emptyDescription, headingLevel: 3 }, {
      action: () => h(Button, { color: 'primary', variant: 'flat', onClick: () => options.onRequestState('ready') }, () => chrome.emptyRestoreAction),
    })
  }
  return null
}

const VueReadyScreen = defineComponent({
  name: 'VueReadyScreen',
  props: {
    slug: { type: String as PropType<ReadyScreenSlug>, required: true },
    options: { type: Object as PropType<ReadyScreenMountOptions>, required: true },
  },
  setup(props) {
    const { locale } = props.options
    const chartLocale = locale === 'uk' ? 'uk-UA' : 'en-US'

    const authCopy = getAuthCopy(locale)
    const authMode = ref<AuthMode>('signin')
    const authEmail = ref(authCopy.emailPlaceholder)
    const authName = ref('')
    const authPassword = ref('')
    const authConfirm = ref('')
    const authOtp = ref('')
    const authFeedback = ref<{ error: boolean; text: string } | null>(null)

    const listQuery = ref('')
    const listStatus = ref('all')
    const listDept = ref('all')
    const listPage = ref(1)

    const detailData = getDetailData(locale)
    const detailTab = ref<'overview' | 'history' | 'notes'>('overview')
    const detailArchived = ref(false)
    const detailNotes = ref([...detailData.initialNotes])
    const detailDraft = ref('')
    const detailFeedback = ref('')
    const detailErr = ref('')

    const settingsData = getSettingsData(locale)
    const settingsSection = ref<'general' | 'security'>('general')
    const settingsSaved = ref<SettingsValues>({ ...settingsData.defaults })
    const settingsDraft = ref<SettingsValues>({ ...settingsData.defaults })
    const settingsMsg = ref('')
    const settingsErr = ref('')

    const membersData = getMembersData(locale)
    const membersList = ref<TeamMember[]>([...membersData.initialMembers])
    const invitesList = ref<TeamInvite[]>([...membersData.initialInvites])
    const inviteEmail = ref('')
    const inviteRole = ref<MemberRole>('editor')
    const membersFeedback = ref('')
    const membersErr = ref('')

    const approvalsData = getApprovalsData(locale)
    const approvalItems = ref<readonly ApprovalRequest[]>([...approvalsData.initialItems])
    const approvalFilter = ref<'all' | 'pending' | 'decided'>('all')
    const approvalSelected = ref(approvalsData.initialItems[0]!.id)
    const approvalNote = ref('')
    const approvalFeedback = ref('')
    const approvalErr = ref('')

    const dashPeriod = ref<DashboardPeriod>('7d')

    const chatData = getChatScreenData(locale)
    const chatMessages = ref<ScreenChatMessage[]>([...chatData.initialMessages])
    const chatDraft = ref('')

    const filesData = getFilesData(locale)
    const filesList = ref<ManagedFile[]>([...filesData.initialFiles])
    const fileFolder = ref('root')
    const fileQuery = ref('')
    const fileSelected = ref(filesData.initialFiles[0]!.id)
    const fileFeedback = ref('')

    const notifData = getNotificationsData(locale)
    const notifRows = ref<readonly NotificationPreferenceRow[]>([...notifData.initialRows])
    const notifDigest = ref('daily')
    const notifMute = ref(false)
    const notifFeedback = ref('')

    const auditData = getAuditLogData(locale)
    const auditQuery = ref('')
    const auditSeverity = ref('all')
    const auditSelected = ref(auditData.initialEvents[0]!.id)

    const reportPeriod = ref<ReportPeriod>('q1')
    const reportPrintNote = ref('')

    const onboardingData = getOnboardingData(locale)
    const onboardingSteps = ref<readonly OnboardingStep[]>([...onboardingData.initialSteps])

    return () => {
      const { slug, options } = props

      if (slug === 'screen-auth') {
        const fb = renderFallback(options, authCopy.emptyTitle, authCopy.emptyDescription)
        return h('section', { class: 'rs-screen', 'data-screen': slug, 'aria-label': authCopy.title }, fb ?? [
          h('header', { class: 'rs-header' }, [h('div', { class: 'rs-header__text' }, [h('h3', { class: 'rs-title' }, authCopy.title), h('p', { class: 'rs-subtitle' }, authCopy.subtitle)])]),
          h('div', { class: 'rs-card rs-card--narrow' }, [
            h('div', { class: 'rs-tabs-bar', role: 'tablist', 'aria-label': authCopy.title }, (['signin', 'signup', 'reset', 'code'] as const).map(k =>
              h('button', { key: k, type: 'button', role: 'tab', class: 'rs-tab-btn', 'aria-selected': String(authMode.value === k), onClick: () => { authMode.value = k; authFeedback.value = null } }, authCopy.tabs[k]),
            )),
            h('form', {
              class: 'rs-form',
              novalidate: true,
              onSubmit: (e: Event) => {
                e.preventDefault()
                const res = validateAuthSubmission({ mode: authMode.value, email: authEmail.value, name: authName.value, password: authPassword.value, confirmPassword: authConfirm.value, otp: authOtp.value }, locale)
                authFeedback.value = { error: !res.valid, text: res.message }
              },
            }, [
              authMode.value === 'signup' ? h('label', { class: 'rs-field' }, [h('span', { class: 'rs-field__label' }, authCopy.nameLabel), h('input', { class: 'rs-input', name: 'name', value: authName.value, placeholder: authCopy.namePlaceholder, onInput: (e: Event) => { authName.value = (e.target as HTMLInputElement).value } })]) : null,
              authMode.value !== 'code' ? h('label', { class: 'rs-field' }, [h('span', { class: 'rs-field__label' }, authCopy.emailLabel), h('input', { class: 'rs-input', name: 'email', type: 'email', value: authEmail.value, placeholder: authCopy.emailPlaceholder, onInput: (e: Event) => { authEmail.value = (e.target as HTMLInputElement).value } })]) : null,
              authMode.value !== 'code' ? h('label', { class: 'rs-field' }, [h('span', { class: 'rs-field__label' }, authCopy.passwordLabel), h('input', { class: 'rs-input', name: 'password', type: 'password', autocomplete: 'off', value: authPassword.value, onInput: (e: Event) => { authPassword.value = (e.target as HTMLInputElement).value } })]) : null,
              authMode.value === 'reset' ? h('label', { class: 'rs-field' }, [h('span', { class: 'rs-field__label' }, authCopy.confirmPasswordLabel), h('input', { class: 'rs-input', name: 'confirmPassword', type: 'password', autocomplete: 'off', value: authConfirm.value, onInput: (e: Event) => { authConfirm.value = (e.target as HTMLInputElement).value } })]) : null,
              authMode.value === 'signin' ? h(Checkbox, { name: 'remember', color: 'primary' }, () => authCopy.rememberLabel) : null,
              authMode.value === 'code' ? h('label', { class: 'rs-field' }, [h('span', { class: 'rs-field__label' }, authCopy.otpLabel), h('input', { class: 'rs-input', name: 'otp', inputmode: 'numeric', maxlength: 6, placeholder: '482910', value: authOtp.value, onInput: (e: Event) => { authOtp.value = (e.target as HTMLInputElement).value } }), h('span', { class: 'rs-meta' }, authCopy.otpHint)]) : null,
              authMode.value === 'code' ? h(InputOTP, { length: 6, 'aria-label': authCopy.otpLabel, onComplete: (v: string) => { authOtp.value = v } }) : null,
              h(Button, { type: 'submit', color: 'primary', variant: 'solid', fullWidth: true }, () => authCopy.submitLabels[authMode.value]),
            ]),
            authFeedback.value ? h(Alert, { color: authFeedback.value.error ? 'danger' : 'success', variant: 'flat' }, () => authFeedback.value!.text) : null,
          ]),
        ])
      }

      if (slug === 'screen-list') {
        const { copy, items } = getListData(locale)
        const fb = renderFallback(options, copy.emptyTitle, copy.emptyDescription)
        const departments = [...new Set(items.map(i => i.department))]
        const res = filterAndPaginateCourses(items, { query: listQuery.value, status: listStatus.value, department: listDept.value, page: listPage.value, pageSize: 4 })
        return h('section', { class: 'rs-screen', 'data-screen': slug, 'aria-label': copy.title }, fb ?? [
          h('header', { class: 'rs-header' }, [h('div', { class: 'rs-header__text' }, [h('h3', { class: 'rs-title' }, copy.title), h('p', { class: 'rs-subtitle' }, copy.subtitle)])]),
          h('div', { class: 'rs-grid rs-grid--auto' }, [
            h('label', { class: 'rs-field' }, [h('span', { class: 'rs-field__label' }, copy.searchLabel), h('input', { class: 'rs-input', type: 'search', value: listQuery.value, placeholder: copy.searchPlaceholder, onInput: (e: Event) => { listQuery.value = (e.target as HTMLInputElement).value; listPage.value = 1 } })]),
            h('label', { class: 'rs-field' }, [h('span', { class: 'rs-field__label' }, copy.statusLabel), h('select', { class: 'rs-select', value: listStatus.value, onChange: (e: Event) => { listStatus.value = (e.target as HTMLSelectElement).value; listPage.value = 1 } }, [h('option', { value: 'all' }, copy.allOption), ...(['active', 'draft', 'archived'] as const).map(k => h('option', { key: k, value: k }, copy.statuses[k]))])]),
            h('label', { class: 'rs-field' }, [h('span', { class: 'rs-field__label' }, copy.departmentLabel), h('select', { class: 'rs-select', value: listDept.value, onChange: (e: Event) => { listDept.value = (e.target as HTMLSelectElement).value; listPage.value = 1 } }, [h('option', { value: 'all' }, copy.allOption), ...departments.map(d => h('option', { key: d, value: d }, d))])]),
          ]),
          h('p', { class: 'rs-status', role: 'status', 'aria-live': 'polite' }, copy.summary(res.filtered.length, items.length)),
          res.filtered.length === 0
            ? h(EmptyState, { title: copy.noMatchesTitle, description: copy.noMatchesDescription, size: 'compact', headingLevel: 4 }, { action: () => h(Button, { color: 'primary', variant: 'flat', size: 'sm', onClick: () => { listQuery.value = ''; listStatus.value = 'all'; listDept.value = 'all'; listPage.value = 1 } }, () => copy.clearFilters) })
            : [
                h('div', { class: 'rs-table-wrap' }, [
                  h('table', { class: 'rs-table' }, [
                    h('thead', [h('tr', [h('th', { scope: 'col' }, copy.columns.course), h('th', { scope: 'col' }, copy.columns.department), h('th', { scope: 'col' }, copy.columns.instructor), h('th', { scope: 'col' }, copy.columns.enrolled), h('th', { scope: 'col' }, copy.columns.status)])]),
                    h('tbody', res.pageItems.map(item => h('tr', { key: item.id }, [
                      h('td', [h('strong', item.title), h('div', { class: 'rs-meta' }, item.code)]),
                      h('td', item.department),
                      h('td', item.instructor),
                      h('td', String(item.enrolled)),
                      h('td', [h(Chip, { size: 'sm', variant: 'flat', color: statusColor(item.status) }, () => copy.statuses[item.status])]),
                    ]))),
                  ]),
                ]),
                h(Pagination, { total: res.totalPages, page: res.page, showControls: true, color: 'primary', label: copy.title, onPageChange: (p: number) => { listPage.value = p } }),
              ],
        ])
      }

      if (slug === 'screen-detail') {
        const fb = renderFallback(options, detailData.emptyTitle, detailData.emptyDescription)
        return h('section', { class: 'rs-screen', 'data-screen': slug, 'aria-label': detailData.title }, fb ?? [
          h(Breadcrumbs, { size: 'sm' }, () => detailData.breadcrumbs.map((label, i) => h(BreadcrumbItem, { key: label, isCurrent: i === detailData.breadcrumbs.length - 1 }, () => label))),
          h('header', { class: 'rs-header' }, [
            h('div', { class: 'rs-header__text' }, [h('h3', { class: 'rs-title' }, `${detailData.code} · ${detailData.title}`), h('p', { class: 'rs-subtitle' }, detailData.summary)]),
            h('div', { class: 'rs-actions' }, [
              h(Chip, { color: detailArchived.value ? 'default' : 'success', variant: 'flat', size: 'sm' }, () => detailArchived.value ? detailData.statusArchived : detailData.statusActive),
              h(Button, { color: 'primary', size: 'sm', onClick: () => { detailFeedback.value = detailData.publishedFeedback } }, () => detailData.primaryAction),
              h(Button, { color: detailArchived.value ? 'success' : 'danger', variant: 'flat', size: 'sm', onClick: () => { detailArchived.value = !detailArchived.value; detailFeedback.value = detailData.archivedFeedback } }, () => detailArchived.value ? detailData.restoreAction : detailData.archiveAction),
            ]),
          ]),
          detailFeedback.value ? h(Alert, { color: 'success', variant: 'flat' }, () => detailFeedback.value) : null,
          h('div', { class: 'rs-tabs-bar', role: 'tablist', 'aria-label': detailData.title }, (['overview', 'history', 'notes'] as const).map(k =>
            h('button', { key: k, type: 'button', role: 'tab', class: 'rs-tab-btn', 'aria-selected': String(detailTab.value === k), onClick: () => { detailTab.value = k } }, detailData.tabs[k]),
          )),
          h('div', { class: 'rs-card', role: 'tabpanel' }, [
            detailTab.value === 'overview' ? h(KeyValue, { divided: true }, () => detailData.metadata.map(entry => h(KeyValueItem, { key: entry.label, label: entry.label }, () => entry.value))) : null,
            detailTab.value === 'history' ? h(Timeline, { label: detailData.tabs.history }, () => detailData.history.map(item => h(TimelineItem, { key: item.id, title: item.title, time: item.time }, () => item.detail))) : null,
            detailTab.value === 'notes' ? [
              h('ul', { class: 'rs-list' }, detailNotes.value.map(note => h('li', { key: note.id, class: 'rs-list-item' }, [h('div', [h('strong', note.author), h('p', { class: 'rs-status' }, note.text)])]))),
              h('form', {
                class: 'rs-form',
                onSubmit: (e: Event) => {
                  e.preventDefault()
                  if (!detailDraft.value.trim()) { detailErr.value = detailData.noteEmptyError; return }
                  detailNotes.value = [{ id: `n-${detailNotes.value.length + 1}`, author: detailData.metadata[0]!.value, text: detailDraft.value.trim() }, ...detailNotes.value]
                  detailDraft.value = ''; detailErr.value = ''
                },
              }, [
                h('label', { class: 'rs-field' }, [h('span', { class: 'rs-field__label' }, detailData.noteLabel), h('textarea', { class: 'rs-textarea', value: detailDraft.value, placeholder: detailData.notePlaceholder, onInput: (e: Event) => { detailDraft.value = (e.target as HTMLTextAreaElement).value } })]),
                detailErr.value ? h('p', { class: 'rs-status rs-status--error', role: 'alert' }, detailErr.value) : null,
                h('div', { class: 'rs-actions' }, [h(Button, { type: 'submit', color: 'primary', size: 'sm' }, () => detailData.addNoteAction)]),
              ]),
            ] : null,
          ]),
        ])
      }

      if (slug === 'screen-settings') {
        const fb = renderFallback(options, settingsData.emptyTitle, settingsData.emptyDescription)
        const dirty = !areSettingsEqual(settingsSaved.value, settingsDraft.value)
        return h('section', { class: 'rs-screen', 'data-screen': slug, 'aria-label': settingsData.title }, fb ?? [
          h('header', { class: 'rs-header' }, [
            h('div', { class: 'rs-header__text' }, [h('h3', { class: 'rs-title' }, settingsData.title), h('p', { class: 'rs-subtitle' }, settingsData.subtitle)]),
            h(Chip, { color: dirty ? 'warning' : 'success', variant: 'flat', size: 'sm' }, () => dirty ? settingsData.unsavedBadge : settingsData.savedBadge),
          ]),
          h('div', { class: 'rs-tabs-bar', role: 'tablist', 'aria-label': settingsData.title }, (['general', 'security'] as const).map(k =>
            h('button', { key: k, type: 'button', role: 'tab', class: 'rs-tab-btn', 'aria-selected': String(settingsSection.value === k), onClick: () => { settingsSection.value = k } }, settingsData.sections[k]),
          )),
          settingsErr.value ? h(Alert, { color: 'danger', variant: 'flat' }, () => settingsErr.value) : null,
          settingsMsg.value ? h(Alert, { color: 'success', variant: 'flat' }, () => settingsMsg.value) : null,
          h('form', {
            class: 'rs-card rs-form',
            onSubmit: (e: Event) => {
              e.preventDefault()
              if (!settingsDraft.value.workspaceName.trim()) { settingsErr.value = settingsData.invalidNameError; settingsMsg.value = ''; return }
              const next = { ...settingsDraft.value, workspaceName: settingsDraft.value.workspaceName.trim() }
              settingsSaved.value = next; settingsDraft.value = { ...next }; settingsErr.value = ''; settingsMsg.value = settingsData.savedMessage
            },
          }, [
            settingsSection.value === 'general' ? [
              h('label', { class: 'rs-field' }, [h('span', { class: 'rs-field__label' }, settingsData.fields.workspaceName), h('input', { class: 'rs-input', value: settingsDraft.value.workspaceName, onInput: (e: Event) => { settingsDraft.value = { ...settingsDraft.value, workspaceName: (e.target as HTMLInputElement).value }; settingsMsg.value = '' } })]),
              h('label', { class: 'rs-field' }, [h('span', { class: 'rs-field__label' }, settingsData.fields.supportEmail), h('input', { class: 'rs-input', type: 'email', value: settingsDraft.value.supportEmail, onInput: (e: Event) => { settingsDraft.value = { ...settingsDraft.value, supportEmail: (e.target as HTMLInputElement).value }; settingsMsg.value = '' } })]),
              h('label', { class: 'rs-field' }, [h('span', { class: 'rs-field__label' }, settingsData.fields.timezone), h('select', { class: 'rs-select', value: settingsDraft.value.timezone, onChange: (e: Event) => { settingsDraft.value = { ...settingsDraft.value, timezone: (e.target as HTMLSelectElement).value }; settingsMsg.value = '' } }, settingsData.timezones.map(tz => h('option', { key: tz.value, value: tz.value }, tz.label)))]),
              h(Switch, { color: 'primary', modelValue: settingsDraft.value.publicCatalog, 'onUpdate:modelValue': (v: boolean) => { settingsDraft.value = { ...settingsDraft.value, publicCatalog: v }; settingsMsg.value = '' } }, () => settingsData.fields.publicCatalog),
            ] : [
              h(Switch, { color: 'primary', modelValue: settingsDraft.value.autoArchive, 'onUpdate:modelValue': (v: boolean) => { settingsDraft.value = { ...settingsDraft.value, autoArchive: v }; settingsMsg.value = '' } }, () => settingsData.fields.autoArchive),
              h(Switch, { color: 'success', modelValue: settingsDraft.value.enforceTwoFactor, 'onUpdate:modelValue': (v: boolean) => { settingsDraft.value = { ...settingsDraft.value, enforceTwoFactor: v }; settingsMsg.value = '' } }, () => settingsData.fields.enforceTwoFactor),
            ],
            h('div', { class: 'rs-actions' }, [
              h(Button, { type: 'submit', color: 'primary', size: 'sm' }, () => settingsData.saveAction),
              h(Button, { type: 'button', variant: 'bordered', size: 'sm', disabled: !dirty, onClick: () => { settingsDraft.value = { ...settingsSaved.value }; settingsErr.value = ''; settingsMsg.value = settingsData.resetMessage } }, () => settingsData.resetAction),
            ]),
          ]),
        ])
      }

      if (slug === 'screen-members') {
        const fb = renderFallback(options, membersData.emptyTitle, membersData.emptyDescription)
        return h('section', { class: 'rs-screen', 'data-screen': slug, 'aria-label': membersData.title }, fb ?? [
          h('header', { class: 'rs-header' }, [h('div', { class: 'rs-header__text' }, [h('h3', { class: 'rs-title' }, membersData.title), h('p', { class: 'rs-subtitle' }, membersData.subtitle)])]),
          membersErr.value ? h(Alert, { color: 'danger', variant: 'flat' }, () => membersErr.value) : null,
          membersFeedback.value ? h(Alert, { color: 'success', variant: 'flat' }, () => membersFeedback.value) : null,
          h('form', {
            class: 'rs-card rs-form',
            onSubmit: (e: Event) => {
              e.preventDefault()
              const err = validateNewInvite(inviteEmail.value, membersList.value, invitesList.value, locale)
              if (err) { membersErr.value = err; membersFeedback.value = ''; return }
              const clean = inviteEmail.value.trim()
              invitesList.value = [{ id: `i-${Date.now()}`, email: clean, role: inviteRole.value, inviteUrl: `https://northstar.example/invite/demo-${invitesList.value.length + 7042}` }, ...invitesList.value]
              inviteEmail.value = ''; membersErr.value = ''; membersFeedback.value = membersData.invitedFeedback(clean)
            },
          }, [
            h('h4', { class: 'rs-title' }, membersData.inviteHeading),
            h('div', { class: 'rs-grid rs-grid--auto' }, [
              h('label', { class: 'rs-field' }, [h('span', { class: 'rs-field__label' }, membersData.emailLabel), h('input', { class: 'rs-input', type: 'email', value: inviteEmail.value, placeholder: membersData.emailPlaceholder, onInput: (e: Event) => { inviteEmail.value = (e.target as HTMLInputElement).value } })]),
              h('label', { class: 'rs-field' }, [h('span', { class: 'rs-field__label' }, membersData.roleLabel), h('select', { class: 'rs-select', value: inviteRole.value, onChange: (e: Event) => { inviteRole.value = (e.target as HTMLSelectElement).value as MemberRole } }, (['editor', 'reviewer', 'viewer'] as const).map(r => h('option', { key: r, value: r }, membersData.roles[r])))]),
            ]),
            h('div', { class: 'rs-actions' }, [h(Button, { type: 'submit', color: 'primary', size: 'sm' }, () => membersData.inviteAction)]),
          ]),
          h('div', { class: 'rs-card' }, [
            h('h4', { class: 'rs-title' }, membersData.membersHeading),
            h('ul', { class: 'rs-list' }, membersList.value.map(member => h('li', { key: member.id, class: 'rs-list-item' }, [
              h('div', [h('strong', member.name), h('div', { class: 'rs-meta' }, member.email)]),
              h('select', { class: 'rs-select', 'aria-label': `${member.name} — ${membersData.roleLabel}`, value: member.role, style: 'inline-size: auto', onChange: (e: Event) => { const next = (e.target as HTMLSelectElement).value as MemberRole; membersList.value = membersList.value.map(m => (m.id === member.id ? { ...m, role: next } : m)); membersFeedback.value = membersData.roleChangedFeedback(member.name, membersData.roles[next]); membersErr.value = '' } }, (['owner', 'editor', 'reviewer', 'viewer'] as const).map(r => h('option', { key: r, value: r }, membersData.roles[r]))),
            ]))),
          ]),
          h('div', { class: 'rs-card' }, [
            h('h4', { class: 'rs-title' }, membersData.pendingHeading),
            h('ul', { class: 'rs-list' }, invitesList.value.map(invite => h('li', { key: invite.id, class: 'rs-list-item' }, [
              h('div', [h('strong', invite.email), h('div', { class: 'rs-meta' }, membersData.roles[invite.role])]),
              h('div', { class: 'rs-actions' }, [
                h(CopyButton, { text: invite.inviteUrl, label: membersData.copyLinkLabel, copiedLabel: membersData.copiedLabel, size: 'sm', variant: 'flat' }),
                h(Button, { color: 'danger', variant: 'light', size: 'sm', onClick: () => { invitesList.value = invitesList.value.filter(i => i.id !== invite.id); membersFeedback.value = membersData.revokedFeedback(invite.email) } }, () => membersData.revokeAction),
              ]),
            ]))),
          ]),
        ])
      }

      if (slug === 'screen-approvals') {
        const fb = renderFallback(options, approvalsData.emptyTitle, approvalsData.emptyDescription)
        const visible = approvalItems.value.filter(i => approvalFilter.value === 'pending' ? i.status === 'pending' : approvalFilter.value === 'decided' ? i.status !== 'pending' : true)
        const active = visible.find(i => i.id === approvalSelected.value) ?? visible[0]
        const decide = (next: 'approved' | 'changes' | 'rejected') => {
          if (!active) return
          const res = applyApprovalDecision(approvalItems.value, active.id, next, approvalNote.value, locale)
          approvalItems.value = res.items; approvalErr.value = res.error ?? ''; approvalFeedback.value = res.feedback ?? ''
          if (!res.error) approvalNote.value = ''
        }
        return h('section', { class: 'rs-screen', 'data-screen': slug, 'aria-label': approvalsData.title }, fb ?? [
          h('header', { class: 'rs-header' }, [h('div', { class: 'rs-header__text' }, [h('h3', { class: 'rs-title' }, approvalsData.title), h('p', { class: 'rs-subtitle' }, approvalsData.subtitle)])]),
          approvalFeedback.value ? h(Alert, { color: 'success', variant: 'flat' }, () => approvalFeedback.value) : null,
          h('div', { class: 'rs-tabs-bar', role: 'tablist', 'aria-label': approvalsData.title }, (['all', 'pending', 'decided'] as const).map(k =>
            h('button', { key: k, type: 'button', role: 'tab', class: 'rs-tab-btn', 'aria-selected': String(approvalFilter.value === k), onClick: () => { approvalFilter.value = k } }, approvalsData.filters[k]),
          )),
          h('div', { class: 'rs-split rs-split--wide-list' }, [
            h('ul', { class: 'rs-list' }, visible.map(item => h('li', { key: item.id }, [
              h('button', { type: 'button', class: `rs-list-item rs-list-item--selectable${item.id === active?.id ? ' rs-list-item--active' : ''}`, 'aria-pressed': String(item.id === active?.id), onClick: () => { approvalSelected.value = item.id; approvalErr.value = '' } }, [
                h('div', [h('strong', item.title), h('div', { class: 'rs-meta' }, `${item.requester} · ${item.submittedAt}`)]),
                h(Chip, { size: 'sm', variant: 'flat', color: statusColor(item.status) }, () => approvalsData.statuses[item.status]),
              ]),
            ]))),
            h('div', { class: 'rs-card' }, active ? [
              h('h4', { class: 'rs-title' }, active.title),
              h('p', { class: 'rs-status' }, active.summary),
              h(KeyValue, { divided: true }, () => [
                h(KeyValueItem, { label: approvalsData.fields.requester }, () => active.requester),
                h(KeyValueItem, { label: approvalsData.fields.category }, () => active.category),
                h(KeyValueItem, { label: approvalsData.fields.submitted }, () => active.submittedAt),
                h(KeyValueItem, { label: approvalsData.fields.impact }, () => active.amount),
              ]),
              h('label', { class: 'rs-field' }, [h('span', { class: 'rs-field__label' }, approvalsData.noteLabel), h('textarea', { class: 'rs-textarea', value: approvalNote.value, placeholder: approvalsData.notePlaceholder, onInput: (e: Event) => { approvalNote.value = (e.target as HTMLTextAreaElement).value } })]),
              approvalErr.value ? h(Alert, { color: 'danger', variant: 'flat' }, () => approvalErr.value) : null,
              h('div', { class: 'rs-actions' }, [
                h(Button, { color: 'success', size: 'sm', onClick: () => decide('approved') }, () => approvalsData.approveAction),
                h(Button, { color: 'warning', variant: 'flat', size: 'sm', onClick: () => decide('changes') }, () => approvalsData.changesAction),
                h(Button, { color: 'danger', variant: 'flat', size: 'sm', onClick: () => decide('rejected') }, () => approvalsData.rejectAction),
              ]),
            ] : [h(EmptyState, { title: approvalsData.emptyTitle, description: approvalsData.emptyDescription, size: 'compact', headingLevel: 4 })]),
          ]),
        ])
      }

      if (slug === 'screen-dashboard') {
        const data = getDashboardData(locale)
        const fb = renderFallback(options, data.emptyTitle, data.emptyDescription)
        const ds = data.datasets[dashPeriod.value]
        return h('section', { class: 'rs-screen', 'data-screen': slug, 'aria-label': data.title }, fb ?? [
          h('header', { class: 'rs-header' }, [
            h('div', { class: 'rs-header__text' }, [h('h3', { class: 'rs-title' }, data.title), h('p', { class: 'rs-subtitle' }, data.subtitle)]),
            h('select', { class: 'rs-select', 'aria-label': data.periodLabel, value: dashPeriod.value, style: 'inline-size: auto', onChange: (e: Event) => { dashPeriod.value = (e.target as HTMLSelectElement).value as DashboardPeriod } }, (['7d', '30d', '90d'] as const).map(p => h('option', { key: p, value: p }, data.periods[p]))),
          ]),
          h(Alert, { color: 'warning', variant: 'flat', title: data.alertTitle }, () => data.alertBody),
          h('div', { class: 'rs-grid rs-grid--auto' }, ds.kpis.map(kpi => h(Stat, { key: kpi.label, label: kpi.label, value: kpi.value, trend: kpi.trend, direction: kpi.direction, tone: kpi.tone, variant: 'card' }))),
          h('div', { class: 'rs-grid rs-grid--charts' }, [
            h('div', { class: 'rs-card' }, [h(LineChart, { label: data.lineChartTitle, height: 220, locale: chartLocale, categories: [...ds.categories], series: ds.lineSeries.map(s => ({ name: s.name, values: [...s.values] })) })]),
            h('div', { class: 'rs-card' }, [h(BarChart, { label: data.barChartTitle, height: 220, locale: chartLocale, categories: [...ds.barCategories], series: ds.barSeries.map(s => ({ name: s.name, values: [...s.values] })) })]),
            h('div', { class: 'rs-card' }, [h(DonutChart, { label: data.donutChartTitle, locale: chartLocale, items: ds.donutSlices.map(s => ({ label: s.name, value: s.value })) })]),
          ]),
        ])
      }

      if (slug === 'screen-chat') {
        const fb = renderFallback(options, chatData.emptyTitle, chatData.emptyDescription)
        const send = (raw: string) => {
          const clean = raw.trim()
          if (!clean) return
          const reply = chatData.replyFor(clean)
          chatMessages.value = [
            ...chatMessages.value,
            { id: `cm-${chatMessages.value.length + 1}`, author: chatData.userAuthor, side: 'end', time: '10:25', status: 'read', text: clean },
            { id: `cm-${chatMessages.value.length + 2}`, author: chatData.assistantAuthor, variant: 'plain', time: '10:25', text: reply.text, sources: reply.sources },
          ]
          chatDraft.value = ''
        }
        return h('section', { class: 'rs-screen', 'data-screen': slug, 'aria-label': chatData.title }, fb ?? [
          h('header', { class: 'rs-header' }, [
            h('div', { class: 'rs-header__text' }, [h('h3', { class: 'rs-title' }, chatData.title), h('p', { class: 'rs-subtitle' }, chatData.subtitle)]),
            h(Button, { variant: 'bordered', size: 'sm', onClick: () => { chatMessages.value = [] } }, () => chatData.clearAction),
          ]),
          chatMessages.value.length > 0
            ? h('div', { class: 'rs-card' }, [h(ChatMessageList, { label: chatData.listLabel }, () => chatMessages.value.map(msg =>
                h(ChatMessage, { key: msg.id, author: msg.author, time: msg.time, side: msg.side, variant: msg.variant, status: msg.status, sources: msg.sources ? [...msg.sources] : undefined }, {
                  default: () => h('p', msg.text),
                  actions: msg.variant === 'plain' ? () => h(CopyButton, { text: msg.text, label: chatData.copyLabel, copiedLabel: chatData.copiedLabel, size: 'sm', variant: 'light', iconOnly: true }) : undefined,
                }),
              ))])
            : h(EmptyState, { title: chatData.emptyTitle, description: chatData.emptyDescription, size: 'compact', headingLevel: 4 }),
          h('div', { class: 'rs-actions' }, chatData.prompts.map(p => h(Button, { key: p, size: 'sm', variant: 'flat', color: 'secondary', onClick: () => send(p) }, () => p))),
          h('form', { class: 'rs-chat-form', onSubmit: (e: Event) => { e.preventDefault(); send(chatDraft.value) } }, [
            h('input', { class: 'rs-input', name: 'question', value: chatDraft.value, 'aria-label': chatData.inputLabel, placeholder: chatData.inputPlaceholder, onInput: (e: Event) => { chatDraft.value = (e.target as HTMLInputElement).value } }),
            h(Button, { type: 'submit', color: 'primary' }, () => chatData.sendAction),
          ]),
        ])
      }

      if (slug === 'screen-files') {
        const fb = renderFallback(options, filesData.emptyTitle, filesData.emptyDescription)
        const visible = filterFilesByFolderAndQuery(filesList.value, fileFolder.value, fileQuery.value)
        const active = visible.find(f => f.id === fileSelected.value) ?? visible[0]
        const addFile = (name: string) => {
          const created: ManagedFile = { id: `f-${filesList.value.length + 1}`, folderId: fileFolder.value === 'root' ? 'syllabi' : fileFolder.value, name, kind: 'PDF document', size: '160 KB', updated: '25 Dec 2026', owner: filesData.initialFiles[0]!.owner }
          filesList.value = [created, ...filesList.value]; fileSelected.value = created.id; fileFeedback.value = filesData.uploadedFeedback(name)
        }
        return h('section', { class: 'rs-screen', 'data-screen': slug, 'aria-label': filesData.title }, fb ?? [
          h('header', { class: 'rs-header' }, [
            h('div', { class: 'rs-header__text' }, [h('h3', { class: 'rs-title' }, filesData.title), h('p', { class: 'rs-subtitle' }, filesData.subtitle)]),
            h(Button, { color: 'primary', variant: 'flat', size: 'sm', onClick: () => addFile(`course-notes-${filesList.value.length + 1}.pdf`) }, () => filesData.addDemoFileAction),
          ]),
          fileFeedback.value ? h(Alert, { color: 'success', variant: 'flat' }, () => fileFeedback.value) : null,
          h('div', { class: 'rs-split' }, [
            h('div', { class: 'rs-card' }, [h(TreeView, { label: filesData.treeLabel, selectionMode: 'single', items: filesData.folders.map(f => ({ value: f.id, label: f.label, children: f.children?.map(c => ({ value: c.id, label: c.label })) })), expandedKeys: ['root'], selectedKeys: [fileFolder.value], onSelectionChange: (keys: string[]) => { if (keys[0]) fileFolder.value = keys[0] } })]),
            h('div', { class: 'rs-grid' }, [
              h('input', { class: 'rs-input', type: 'search', value: fileQuery.value, 'aria-label': filesData.searchLabel, placeholder: filesData.searchPlaceholder, onInput: (e: Event) => { fileQuery.value = (e.target as HTMLInputElement).value } }),
              h(Upload, { label: filesData.uploadLabel, hint: filesData.uploadHint, multiple: true, onFilesChange: (incoming: File[]) => { if (incoming[0]) addFile(incoming[0].name) } }),
              visible.length > 0
                ? h('ul', { class: 'rs-list' }, visible.map(file => h('li', { key: file.id }, [h('button', { type: 'button', class: `rs-list-item rs-list-item--selectable${file.id === active?.id ? ' rs-list-item--active' : ''}`, 'aria-pressed': String(file.id === active?.id), onClick: () => { fileSelected.value = file.id } }, [h('div', [h('strong', file.name), h('div', { class: 'rs-meta' }, `${file.kind} · ${file.size}`)]), h(Chip, { size: 'sm', variant: 'flat' }, () => file.folderId)])])))
                : h(EmptyState, { title: filesData.emptyTitle, description: filesData.emptyDescription, size: 'compact', headingLevel: 4 }),
              active ? h('div', { class: 'rs-card' }, [
                h('h4', { class: 'rs-title' }, `${filesData.detailsHeading}: ${active.name}`),
                h(KeyValue, { divided: true }, () => [
                  h(KeyValueItem, { label: filesData.fields.kind }, () => active.kind),
                  h(KeyValueItem, { label: filesData.fields.size }, () => active.size),
                  h(KeyValueItem, { label: filesData.fields.updated }, () => active.updated),
                  h(KeyValueItem, { label: filesData.fields.owner }, () => active.owner),
                ]),
              ]) : null,
            ]),
          ]),
        ])
      }

      if (slug === 'screen-notifications') {
        const fb = renderFallback(options, notifData.emptyTitle, notifData.emptyDescription)
        const channels: readonly NotificationChannel[] = ['email', 'inApp', 'digest']
        return h('section', { class: 'rs-screen', 'data-screen': slug, 'aria-label': notifData.title }, fb ?? [
          h('header', { class: 'rs-header' }, [h('div', { class: 'rs-header__text' }, [h('h3', { class: 'rs-title' }, notifData.title), h('p', { class: 'rs-subtitle' }, notifData.subtitle)])]),
          notifFeedback.value ? h(Alert, { color: 'success', variant: 'flat' }, () => notifFeedback.value) : null,
          h('div', { class: 'rs-card' }, [
            h('div', { class: 'rs-actions', style: 'justify-content: space-between' }, [
              h(Switch, { color: 'warning', modelValue: notifMute.value, 'onUpdate:modelValue': (v: boolean) => { notifMute.value = v; notifFeedback.value = '' } }, () => notifData.muteAllLabel),
              h('label', { class: 'rs-toolbar__label' }, [notifData.digestLabel, h('select', { class: 'rs-select', value: notifDigest.value, style: 'inline-size: auto', onChange: (e: Event) => { notifDigest.value = (e.target as HTMLSelectElement).value; notifFeedback.value = '' } }, notifData.digestOptions.map(o => h('option', { key: o.value, value: o.value }, o.label)))]),
            ]),
          ]),
          h('div', { class: 'rs-table-wrap' }, [
            h('table', { class: 'rs-table' }, [
              h('thead', [h('tr', [h('th', { scope: 'col' }, notifData.title), ...channels.map(ch => h('th', { key: ch, scope: 'col' }, notifData.channels[ch]))])]),
              h('tbody', notifRows.value.map(row => h('tr', { key: row.id }, [
                h('td', [h('strong', row.label), h('div', { class: 'rs-meta' }, row.description)]),
                ...channels.map(ch => {
                  const disabled = notifMute.value && row.id !== 'security'
                  return h('td', { key: ch }, [h(Switch, { size: 'sm', color: 'primary', modelValue: row[ch] && !disabled, disabled, 'aria-label': `${row.label} — ${notifData.channels[ch]}`, 'onUpdate:modelValue': (v: boolean) => { notifRows.value = toggleNotificationCell(notifRows.value, row.id, ch, v); notifFeedback.value = '' } })])
                }),
              ]))),
            ]),
          ]),
          h('div', { class: 'rs-actions' }, [
            h(Button, { color: 'primary', size: 'sm', onClick: () => { notifFeedback.value = notifData.savedFeedback(countEnabledNotifications(notifRows.value, notifMute.value)) } }, () => notifData.saveAction),
            h(Button, { variant: 'bordered', size: 'sm', onClick: () => { notifRows.value = [...notifData.initialRows]; notifMute.value = false; notifDigest.value = 'daily'; notifFeedback.value = '' } }, () => notifData.resetAction),
          ]),
        ])
      }

      if (slug === 'screen-audit-log') {
        const fb = renderFallback(options, auditData.emptyTitle, auditData.emptyDescription)
        const filtered = filterAuditEvents(auditData.initialEvents, auditQuery.value, auditSeverity.value)
        const active = filtered.find(e => e.id === auditSelected.value) ?? filtered[0]
        return h('section', { class: 'rs-screen', 'data-screen': slug, 'aria-label': auditData.title }, fb ?? [
          h('header', { class: 'rs-header' }, [h('div', { class: 'rs-header__text' }, [h('h3', { class: 'rs-title' }, auditData.title), h('p', { class: 'rs-subtitle' }, auditData.subtitle)])]),
          h('div', { class: 'rs-grid rs-grid--auto' }, [
            h('label', { class: 'rs-field' }, [h('span', { class: 'rs-field__label' }, auditData.searchLabel), h('input', { class: 'rs-input', type: 'search', value: auditQuery.value, placeholder: auditData.searchPlaceholder, onInput: (e: Event) => { auditQuery.value = (e.target as HTMLInputElement).value } })]),
            h('label', { class: 'rs-field' }, [h('span', { class: 'rs-field__label' }, auditData.severityLabel), h('select', { class: 'rs-select', value: auditSeverity.value, onChange: (e: Event) => { auditSeverity.value = (e.target as HTMLSelectElement).value } }, [h('option', { value: 'all' }, auditData.allOption), ...(['info', 'warning', 'danger'] as const).map(s => h('option', { key: s, value: s }, auditData.severities[s]))])]),
          ]),
          h('div', { class: 'rs-actions' }, [
            h(CopyButton, { text: serializeAuditCsv(filtered), label: auditData.copyCsvLabel, copiedLabel: auditData.copiedLabel, size: 'sm', variant: 'flat', color: 'primary' }),
            h(CopyButton, { text: JSON.stringify(filtered, null, 2), label: auditData.copyJsonLabel, copiedLabel: auditData.copiedLabel, size: 'sm', variant: 'bordered' }),
          ]),
          filtered.length === 0
            ? h(EmptyState, { title: auditData.emptyTitle, description: auditData.emptyDescription, size: 'compact', headingLevel: 4 })
            : [
                h('div', { class: 'rs-table-wrap' }, [
                  h('table', { class: 'rs-table' }, [
                    h('thead', [h('tr', [h('th', { scope: 'col' }, auditData.columns.time), h('th', { scope: 'col' }, auditData.columns.actor), h('th', { scope: 'col' }, auditData.columns.action), h('th', { scope: 'col' }, auditData.columns.severity)])]),
                    h('tbody', filtered.map(ev => h('tr', { key: ev.id }, [
                      h('td', ev.timestamp),
                      h('td', ev.actor),
                      h('td', [h('button', { type: 'button', class: 'rs-table__row-btn', onClick: () => { auditSelected.value = ev.id } }, ev.action)]),
                      h('td', [h(Chip, { size: 'sm', variant: 'flat', color: statusColor(ev.severity) }, () => auditData.severities[ev.severity])]),
                    ]))),
                  ]),
                ]),
                active ? h('div', { class: 'rs-card' }, [
                  h('h4', { class: 'rs-title' }, `${auditData.detailsHeading}: ${active.action}`),
                  h(KeyValue, { divided: true }, () => [
                    h(KeyValueItem, { label: auditData.columns.actor }, () => active.actor),
                    h(KeyValueItem, { label: auditData.resourceLabel }, () => active.resource),
                    h(KeyValueItem, { label: auditData.ipLabel }, () => active.ip),
                    h(KeyValueItem, { label: auditData.columns.time }, () => active.timestamp),
                  ]),
                ]) : null,
              ],
        ])
      }

      if (slug === 'screen-report') {
        const data = getReportData(locale)
        const fb = renderFallback(options, data.emptyTitle, data.emptyDescription)
        const slice = data.byPeriod[reportPeriod.value]
        const totals = computeReportTotals(slice.rows)
        return h('section', { class: 'rs-screen', 'data-screen': slug, 'aria-label': data.title }, fb ?? [
          h('article', { class: 'rs-report-sheet' }, [
            h('header', { class: 'rs-header' }, [
              h('div', { class: 'rs-header__text' }, [h('h3', { class: 'rs-title' }, `${data.title} — ${data.periods[reportPeriod.value]}`), h('p', { class: 'rs-subtitle' }, data.subtitle)]),
              h('div', { class: 'rs-actions rs-no-print' }, [
                h('select', { class: 'rs-select', 'aria-label': data.periodLabel, value: reportPeriod.value, style: 'inline-size: auto', onChange: (e: Event) => { reportPeriod.value = (e.target as HTMLSelectElement).value as ReportPeriod } }, (['q1', 'q2', 'q3'] as const).map(p => h('option', { key: p, value: p }, data.periods[p]))),
                h(Button, { color: 'primary', size: 'sm', onClick: () => { if (typeof window !== 'undefined' && typeof window.print === 'function') { try { window.print() } catch { /* noop */ } } reportPrintNote.value = data.printFeedback } }, () => data.printAction),
              ]),
            ]),
            reportPrintNote.value ? h('p', { class: 'rs-status rs-no-print', role: 'status' }, reportPrintNote.value) : null,
            h('div', { class: 'rs-grid rs-grid--auto' }, slice.kpis.map(kpi => h(Stat, { key: kpi.label, label: kpi.label, value: kpi.value, variant: 'card', tone: 'primary' }))),
            h('div', { class: 'rs-card' }, [h(BarChart, { label: data.chartTitle, height: 200, locale: chartLocale, categories: slice.rows.map(r => r.department), series: [{ name: data.columns.learners, values: slice.rows.map(r => r.learners) }] })]),
            h('div', { class: 'rs-table-wrap' }, [
              h('table', { class: 'rs-table' }, [
                h('thead', [h('tr', [h('th', { scope: 'col' }, data.columns.department), h('th', { scope: 'col' }, data.columns.courses), h('th', { scope: 'col' }, data.columns.learners), h('th', { scope: 'col' }, data.columns.completion)])]),
                h('tbody', slice.rows.map(r => h('tr', { key: r.department }, [h('td', r.department), h('td', String(r.courses)), h('td', String(r.learners)), h('td', r.completion)]))),
                h('tfoot', [h('tr', [h('th', { scope: 'row' }, data.totalsLabel), h('td', String(totals.courses)), h('td', String(totals.learners)), h('td', '—')])]),
              ]),
            ]),
            h('footer', { class: 'rs-report-footer' }, `${data.preparedByLabel}: ${data.preparedByValue}`),
          ]),
        ])
      }

      const fb = renderFallback(options, onboardingData.emptyTitle, onboardingData.emptyDescription)
      const progress = computeOnboardingProgress(onboardingSteps.value)
      return h('section', { class: 'rs-screen', 'data-screen': slug, 'aria-label': onboardingData.title }, fb ?? [
        h('header', { class: 'rs-header' }, [
          h('div', { class: 'rs-header__text' }, [h('h3', { class: 'rs-title' }, onboardingData.title), h('p', { class: 'rs-subtitle' }, onboardingData.subtitle)]),
          h(Button, { variant: 'bordered', size: 'sm', onClick: () => { onboardingSteps.value = [...onboardingData.initialSteps] } }, () => onboardingData.resetAction),
        ]),
        h('div', { class: 'rs-card' }, [h(Progress, { value: progress.percent, color: progress.allResolved ? 'success' : 'primary', label: onboardingData.progressLabel(progress.doneCount, progress.totalCount), showValueLabel: true })]),
        progress.allResolved ? h(Alert, { color: 'success', variant: 'flat', title: onboardingData.completeTitle }, () => onboardingData.completeDescription) : null,
        h('ul', { class: 'rs-list' }, onboardingSteps.value.map(step => h('li', { key: step.id, class: 'rs-list-item' }, [
          h('div', [
            h(Checkbox, { color: 'success', lineThrough: true, modelValue: step.done, 'onUpdate:modelValue': (v: boolean) => { onboardingSteps.value = onboardingSteps.value.map(s => (s.id === step.id ? { ...s, done: v, skipped: false } : s)) } }, () => step.title),
            h('div', { class: 'rs-meta' }, step.description),
          ]),
          h('div', { class: 'rs-actions' }, [
            h(Chip, { size: 'sm', variant: 'flat', color: step.done ? 'success' : step.skipped ? 'default' : 'secondary' }, () => step.done ? onboardingData.doneBadge : step.skipped ? onboardingData.skippedBadge : step.estimated),
            h(Button, { color: 'primary', variant: 'flat', size: 'sm', disabled: step.done, onClick: () => { onboardingSteps.value = onboardingSteps.value.map(s => (s.id === step.id ? { ...s, done: true, skipped: false } : s)) } }, () => step.actionLabel),
            h(Button, { variant: 'light', size: 'sm', onClick: () => { onboardingSteps.value = onboardingSteps.value.map(s => (s.id === step.id ? { ...s, skipped: !s.skipped, done: false } : s)) } }, () => step.skipped ? onboardingData.undoSkipAction : onboardingData.skipAction),
          ]),
        ]))),
      ])
    }
  },
})

export function mountVueReadyScreen(
  container: HTMLElement,
  slug: ReadyScreenSlug,
  options: ReadyScreenMountOptions,
): () => void {
  const app = createApp(VueReadyScreen, { slug, options })
  app.mount(container)
  return () => app.unmount()
}
