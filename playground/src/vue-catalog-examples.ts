import { defineComponent, h, onBeforeUnmount, ref, shallowRef } from 'vue'
import { Button } from '@umstack/vue/button'
import { Input } from '@umstack/vue/input'
import { Select } from '@umstack/vue/select'
import { Switch } from '@umstack/vue/switch'
import { Tabs, TabList, Tab, TabPanel } from '@umstack/vue/tabs'
import { Accordion, AccordionItem } from '@umstack/vue/accordion'
import { Alert } from '@umstack/vue/alert'
import { Badge } from '@umstack/vue/badge'
import { Slider } from '@umstack/vue/slider'
import { Progress } from '@umstack/vue/progress'
import { AspectRatio, Container, Grid, Stack } from '@umstack/vue/layout'
import { OverflowList } from '@umstack/vue/overflow-list'
import { ContainerVisibility } from '@umstack/vue/container-visibility'
import { StickySection } from '@umstack/vue/sticky-section'
import { Masonry } from '@umstack/vue/masonry'
import { SplitTabs } from '@umstack/vue/split-tabs'
import { SnapRow } from '@umstack/vue/snap-row'
import { AutoHideHeader } from '@umstack/vue/auto-hide-header'
import { Heading, Text } from '@umstack/vue/typography'
import { VisuallyHidden } from '@umstack/vue/visually-hidden'
import { Timeline, TimelineItem } from '@umstack/vue/timeline'
import { iconCheck, iconChevronRight, iconInfo } from '@umstack/icons'
import { UmIcon } from '@umstack/icons/vue'
import { KeyValue, KeyValueItem } from '@umstack/vue/key-value'
import { Banner } from '@umstack/vue/banner'
import { Carousel, CarouselSlide } from '@umstack/vue/carousel'
import { ChatMessage, ChatMessageList } from '@umstack/vue/chat-message'
import { CopyButton } from '@umstack/vue/copy-button'
import { DiffViewer, type DiffViewerView } from '@umstack/vue/diff-viewer'
import { FileViewer } from '@umstack/vue/file-viewer'
import { RelativeTime } from '@umstack/vue/relative-time'
import { Countdown } from '@umstack/vue/countdown'
import { CountUp } from '@umstack/vue/count-up'
import { Meter } from '@umstack/vue/meter'
import { StatusDot } from '@umstack/vue/status-dot'
import { ReactionBar } from '@umstack/vue/reaction-bar'
import { ResultPage, ErrorPage } from '@umstack/vue/result-page'
import { SettingsList } from '@umstack/vue/settings-list'
import { Watermark } from '@umstack/vue/watermark'
import {
  availableReactionOptions,
  fixedRelativeTargets,
  sampleReactions,
  sampleSettingsItems,
} from './small-display-example-data'
import { VueAppNavigationDemo, type VueAppNavKind } from './vue-app-navigation-examples'
import { VueFormBasicsDemo } from './vue-form-basics'
import type { FormBasicsSlug } from './remix-form-basics'
import { ImageCropper } from '@umstack/vue/image-cropper'
import { CameraCapture } from '@umstack/vue/camera-capture'
import { VoiceRecorder } from '@umstack/vue/voice-recorder'
import { BarcodeScanner } from '@umstack/vue/barcode-scanner'
import { ImageAnnotator } from '@umstack/vue/image-annotator'
import { mediaFieldsTexts, sampleAnnotations, samplePhotoUrl } from './media-fields-texts'
import { QrCode } from '@umstack/vue/qr-code'
import { ImageGallery } from '@umstack/vue/image-gallery'
import { ImageCompare } from '@umstack/vue/image-compare'
import { AudioPlayer } from '@umstack/vue/audio-player'
import { VideoPlayer } from '@umstack/vue/video-player'
import { OrgChart } from '@umstack/vue/org-chart'
import { FlowDiagram } from '@umstack/vue/flow-diagram'
import { ComparisonTable } from '@umstack/vue/comparison-table'
import { PivotTable } from '@umstack/vue/pivot-table'
import { ContextMenu } from '@umstack/vue/context-menu'
import { HoverCard } from '@umstack/vue/hover-card'
import { Menubar } from '@umstack/vue/menubar'
import { RangeSlider } from '@umstack/vue/range-slider'
import { EditableText } from '@umstack/vue/editable-text'
import { Splitter } from '@umstack/vue/splitter'
import { RichSelect } from '@umstack/vue/rich-select'
import { VirtualTable } from '@umstack/vue/virtual-table'
import { CommentThread } from '@umstack/vue/comment-thread'
import { ActivityFeed } from '@umstack/vue/activity-feed'
import { SeatMap } from '@umstack/vue/seat-map'
import { JsonViewer } from '@umstack/vue/json-viewer'
import { LogViewer } from '@umstack/vue/log-viewer'
import { CodeBlock } from '@umstack/vue/code-block'
import { MarkdownViewer } from '@umstack/vue/markdown-viewer'
import { FormulaViewer } from '@umstack/vue/formula-viewer'
import { ExpandableText } from '@umstack/vue/expandable-text'
import {
  sampleCodeSnippet,
  sampleFormulaQuadratic,
  sampleJsonPayload,
  sampleLogEntries,
  sampleLongTextEn,
  sampleMarkdownContent,
} from './code-and-text-example-data'
import { EventCalendar, moveScheduleEvent, type EventCalendarMoveEvent } from '@umstack/vue/event-calendar'
import { Timetable, moveTimetableEntry, type TimetableMoveEvent } from '@umstack/vue/timetable'
import { AgendaList, type AgendaListMoveEvent } from '@umstack/vue/agenda-list'
import { GanttChart, updateGanttTask, type GanttTaskChangeEvent } from '@umstack/vue/gantt-chart'
import { ResourcePlanner, moveResourceAllocation, type ResourceAllocationMoveEvent } from '@umstack/vue/resource-planner'
import {
  agendaLocaleLabels,
  eventCalendarLocaleLabels,
  sampleGanttData,
  samplePlannerData,
  sampleScheduleEvents,
  sampleTimetableData,
  scheduleAnchorDate,
} from './schedules-example-data'
import { TextEditor } from '@umstack/vue/text-editor'
import { MarkdownEditor } from '@umstack/vue/markdown-editor'
import { CodeField } from '@umstack/vue/code-field'
import { FormWizard, type FormWizardValues } from '@umstack/vue/form-wizard'
import { codeFieldExample, formWizardExample, markdownEditorExample, textEditorExample } from './wizard-and-editors-example-data'
import { MentionField } from '@umstack/vue/mention-field'
import { FilterBuilder, formatFilterSummary, type FilterGroup } from '@umstack/vue/filter-builder'
import { CountryPicker } from '@umstack/vue/country-picker'
import { LanguagePicker } from '@umstack/vue/language-picker'
import { TimeZonePicker } from '@umstack/vue/time-zone-picker'
import { CurrencyPicker } from '@umstack/vue/currency-picker'
import { EmojiPicker } from '@umstack/vue/emoji-picker'
import { FloatingAction } from '@umstack/vue/floating-action'
import { SidebarNav, SidebarNavGroup } from '@umstack/vue/sidebar-nav'
import { TreeSelect } from '@umstack/vue/tree-select'
import { TreeView } from '@umstack/vue/tree-view'
import { TransferList } from '@umstack/vue/transfer-list'
import { Kanban, moveKanbanCard, type KanbanMoveEvent } from '@umstack/vue/kanban'
import { saveTaskMove, taskColumns, taskLabels, taskTexts } from './kanban-example-data'
import { NavLink } from '@umstack/vue/nav-link'
import { Calendar } from '@umstack/vue/calendar'
import { ColorPicker } from '@umstack/vue/color-picker'
import { MaskedInput } from '@umstack/vue/masked-input'
import { SignaturePad } from '@umstack/vue/signature-pad'
import { PhoneField } from '@umstack/vue/phone-field'
import { MoneyField } from '@umstack/vue/money-field'
import { NaturalDateInput } from '@umstack/vue/natural-date-input'
import { MonthPicker } from '@umstack/vue/month-picker'
import { WeekPicker } from '@umstack/vue/week-picker'
import { DurationField } from '@umstack/vue/duration-field'
import { WorkingHours } from '@umstack/vue/working-hours'
import { RepeatRule } from '@umstack/vue/repeat-rule'
import { dateFieldsExample } from './date-fields-example-data'
import { DateInput } from '@umstack/vue/date-input'
import { MultiAutocomplete } from '@umstack/vue/multi-autocomplete'
import { CheckboxGroup } from '@umstack/vue/checkbox-group'
import { Checkbox } from '@umstack/vue/checkbox'
import { Pagination } from '@umstack/vue/pagination'
import { CommandPalette, type CommandItem } from '@umstack/vue/command-palette'
import { AreaChart, BarChart, CalendarHeatmap, ComboChart, DonutChart, Heatmap, LineChart, SmallMultiples, Sparkline } from '@umstack/vue/chart'
import { Histogram } from '@umstack/vue/histogram'
import { ScatterChart } from '@umstack/vue/scatter-chart'
import { Gauge } from '@umstack/vue/gauge'
import { FunnelChart } from '@umstack/vue/funnel-chart'
import { Treemap } from '@umstack/vue/treemap'
import { RadarChart } from '@umstack/vue/radar-chart'
import { SankeyChart } from '@umstack/vue/sankey-chart'
import { CandlestickChart } from '@umstack/vue/candlestick-chart'
import { SunburstChart } from '@umstack/vue/sunburst-chart'
import { LiveChart } from '@umstack/vue/live-chart'
import { InteractiveChart } from '@umstack/vue/interactive-chart'
import { FeatureHint, ProductTour, type TourEndDetails } from '@umstack/vue/product-tour'
import { ConfirmPopover } from '@umstack/vue/confirm-popover'
import { SelectionBar } from '@umstack/vue/selection-bar'
import { UnsavedChangesBar } from '@umstack/vue/unsaved-changes-bar'
import { ConnectionBar, type ConnectionStatus } from '@umstack/vue/connection-bar'
import { ShortcutSheet } from '@umstack/vue/shortcut-sheet'
import { SessionWarning } from '@umstack/vue/session-warning'
import { CookieConsent, type CookieConsentChoice } from '@umstack/vue/cookie-consent'
import { NotificationCenter } from '@umstack/vue/notification-center'
import { SwipeActions } from '@umstack/vue/swipe-actions'
import { PullToRefresh } from '@umstack/vue/pull-to-refresh'
import {
  useAnnouncer,
  useCopy,
  useDebouncedValue,
  useDisclosure,
  useDrag,
  useElementSize,
  useFocusTrap,
  useHotkey,
  useInteractOutside,
  useLongPress,
  useMediaQuery,
  usePageDrop,
  usePasteImage,
  usePresence,
  useReducedMotion,
  useRovingFocus,
  useRowSelection,
  useScrollLock,
  useSwipe,
  useVisualViewport,
} from '@umstack/vue/hooks'
import {
  accentSwatches,
  alertTones,
  calendarRange,
  campusOptions,
  cities,
  commands,
  defaultAccent,
  courseDetails,
  courseFaqItems,
  courses,
  courseTabItems,
  courseTree,
  createArchiveLoader,
  createGroupLoader,
  defaultAudience,
  facultyTree,
  inviteCode,
  milestones,
  mentionPeople,
  filterFields,
  defaultFilterGroup,
  pickerLocales,
  phoneExamples,
  enrollment,
  enrollmentChange,
  ordersCombo,
  regionalMultiples,
  trafficArea,
  revenue,
  revenueShare,
  revenueStacked,
  workload,
  applications,
  libraryVisits,
  masonryNotes,
  overflowTopics,
  snapCourseCards,
  roomLoad,
  examScoresData,
  studyScatterData,
  serverLoadGaugeData,
  admissionsFunnelData,
  budgetTreemapData,
  supplierRadarData,
  applicantFlowData,
  sharePriceData,
  universitySpendingData,
  apiLatencyLiveData,
  yearlyApplications,
  type CatalogKind,
  exportHint,
  tourSteps,
} from './catalog-example-data'
import { maskedInputCopy, rawText } from './masked-input-copy'
import { signaturePadTexts } from './signature-pad-texts'
import { transferListExample } from './transfer-list-example'
import { getContentLocale } from './i18n'
import { interactionHooksCopy } from './interaction-hooks-copy'
import { moneyExample } from './money-example'
import { naturalDateExample } from './natural-date-example'
import { ChatExample, chatExampleInitials, takeChatInput } from './chat-example'
import { diffExample } from './diff-viewer-example-data'
import { createSampleFiles } from './file-viewer-samples'
import { createDemoApp } from './vue-i18n'
import { campusGalleryItems, compareDemo, lectureMarkers, qrSampleUrl, videoCaptionTracks } from './media-viewers-example-data'
import {
  activityFeedData,
  addComment,
  commentThreadData,
  comparisonTableData,
  flowDiagramData,
  orgChartData,
  pivotTableData,
  removeComment,
  seatMapData,
} from './diagrams-and-tables-data'
import { areaControlsData, saveCourseName } from './area-controls-data'
import { richSelectData, virtualTableData } from './rich-select-and-virtual-table-data'
import { overlayDemoData } from './overlays-example-data'

const tileStyle = 'padding:0.5rem 0.75rem;border:1px solid var(--um-default-200,#e4e4e7);border-radius:var(--um-radius-medium,8px)'
const frameStyle = 'border:1px dashed var(--um-default-300,#d4d4d8);border-radius:var(--um-radius-medium,8px);padding:0.75rem'
const fabStageStyle = 'position:relative;contain:layout;transform:translateZ(0);min-block-size:9.5rem;inline-size:100%;max-inline-size:24rem;border:1px dashed var(--um-default-300,#d4d4d8);border-radius:var(--um-radius-large,12px);padding:1rem;overflow:hidden'

const CommentExample = defineComponent({
  setup() {
    const locale = getContentLocale()
    const { label, labels, comments: initial } = commentThreadData[locale]
    const comments = shallowRef(initial)
    return () => h(CommentThread, {
      label,
      labels,
      comments: comments.value,
      allowDelete: true,
      onReply: ({ parentId, body }) => { comments.value = addComment(comments.value, parentId, body, locale) },
      onDelete: id => { comments.value = removeComment(comments.value, id) },
    })
  },
})

const VueHooksDemo = defineComponent({
  setup() {
    const status = ref('Ready')
    const query = ref('')
    const wideBox = ref(false)
    const triggerRef = ref<HTMLButtonElement | null>(null)
    const panelRef = ref<HTMLDivElement | null>(null)
    const boxRef = ref<HTMLDivElement | null>(null)

    const { isOpen, toggle, close } = useDisclosure({
      onOpenChange: (open) => {
        status.value = open ? 'Quick panel opened' : 'Quick panel closed'
      },
    })
    useHotkey('mod+shift+e', () => {
      toggle()
      status.value = isOpen.value ? 'Opened via Mod+Shift+E' : 'Closed via Mod+Shift+E'
    })
    useInteractOutside(
      [panelRef, triggerRef],
      () => {
        close()
        status.value = 'Closed on outside press'
      },
      { disabled: () => !isOpen.value },
    )

    const { state: copyState, copy } = useCopy(() => inviteCode, {
      onCopy: (text) => { status.value = `Copied ${text}` },
      onCopyError: () => { status.value = 'Could not copy. Select the text and copy it yourself.' },
    })
    const debouncedQuery = useDebouncedValue(query, 200)
    const { width, height } = useElementSize(boxRef)
    const { announce } = useAnnouncer()
    const isWide = useMediaQuery('(min-width: 48rem)')
    const reducedMotion = useReducedMotion()

    return () =>
      h('div', { style: 'display:grid;gap:0.75rem;max-inline-size:32rem' }, [
        h('div', { style: 'display:flex;gap:0.5rem;flex-wrap:wrap;align-items:center' }, [
          h(
            'button',
            {
              ref: triggerRef,
              type: 'button',
              'aria-expanded': isOpen.value,
              onClick: toggle,
            },
            isOpen.value ? 'Close Vue panel' : 'Open Vue panel (Mod+Shift+E)',
          ),
          h(
            'button',
            { type: 'button', onClick: copy },
            `Copy ${inviteCode} (${copyState.value})`,
          ),
          h(
            'button',
            {
              type: 'button',
              onClick: () => {
                announce('Vue course changes saved', 'polite')
                status.value = 'Announced: Vue course changes saved'
              },
            },
            'Announce status',
          ),
        ]),
        h(
          'div',
          {
            ref: panelRef,
            hidden: !isOpen.value,
            style: `${frameStyle};background:var(--um-content1,#fff)`,
          },
          'Quick panel: press outside or Mod+Shift+E to close.',
        ),
        h('label', { style: 'display:grid;gap:0.25rem' }, [
          'Vue filter query (200 ms debounce)',
          h('input', {
            type: 'text',
            value: query.value,
            placeholder: 'Type to debounce',
            onInput: (event: Event) => {
              query.value = (event.target as HTMLInputElement).value
            },
          }),
        ]),
        h('div', { style: 'font-size:0.875rem' }, `Immediate: ${query.value || '—'} · Debounced: ${debouncedQuery.value || '—'}`),
        h('div', { style: 'display:grid;gap:0.5rem' }, [
          h(
            'button',
            {
              type: 'button',
              style: 'justify-self:start',
              onClick: () => {
                wideBox.value = !wideBox.value
                status.value = `Resized measured box to ${wideBox.value ? '280px' : '180px'}`
              },
            },
            wideBox.value ? 'Shrink measured box' : 'Expand measured box',
          ),
          h(
            'div',
            {
              ref: boxRef,
              style: `${frameStyle};inline-size:${wideBox.value ? '280px' : '180px'}`,
            },
            `Box size: ${Math.round(width.value)} × ${Math.round(height.value)} px`,
          ),
        ]),
        h(
          'div',
          { style: 'font-size:0.875rem' },
          `Viewport >= 48rem: ${isWide.value ? 'yes' : 'no'} · Motion: ${reducedMotion.value ? 'reduced' : 'standard'}`,
        ),
        h('output', { 'aria-live': 'polite' }, status.value),
      ])
  },
})

const VueInteractionHooksDemo = defineComponent({
  setup() {
    const t = interactionHooksCopy()
    const status = ref(t.ready)
    const rootRef = ref<HTMLDivElement | null>(null)
    const rovingRef = ref<HTMLDivElement | null>(null)
    const trapRef = ref<HTMLDivElement | null>(null)
    const longPressRef = ref<HTMLButtonElement | null>(null)
    const swipeRef = ref<HTMLDivElement | null>(null)
    const dragRef = ref<HTMLButtonElement | null>(null)
    const presenceRef = ref<HTMLDivElement | null>(null)
    const trapActive = ref(false)
    const scrollLocked = ref(false)
    const noticeOpen = ref(false)
    const place = ref({ x: 0, y: 0 })

    const selection = useRowSelection({ keys: t.subjects, disabledKeys: [t.closedSubject] })
    useRovingFocus(rovingRef)
    useFocusTrap(trapRef, { active: trapActive, onEscape: () => { trapActive.value = false } })
    useScrollLock(scrollLocked)
    const viewport = useVisualViewport()
    const longPress = useLongPress(longPressRef, { onLongPress: () => { status.value = t.archived } })
    useSwipe(swipeRef, { axis: 'horizontal', onSwipe: ({ direction }) => { status.value = t.swiped(t.directions[direction]) } })
    const drag = useDrag(dragRef, {
      label: t.dragName,
      labels: t.dragLabels,
      onEnd: ({ delta }) => {
        place.value = { x: place.value.x + delta.x, y: place.value.y + delta.y }
        status.value = t.dropped(delta)
      },
    })
    // The page around this demo takes files too, so this one listens on its own element.
    const files = () => ({ target: rootRef.value ?? undefined, disabled: !rootRef.value })
    const pageDrop = usePageDrop(() => ({ ...files(), accept: 'image/*,.pdf', onDrop: dropped => { status.value = t.filesDropped(dropped) } }))
    usePasteImage(() => ({ ...files(), onPaste: pasted => { status.value = t.filesPasted(pasted) } }))
    const presence = usePresence(noticeOpen, presenceRef)

    return () => {
      const offset = drag.value.dragging ? drag.value.delta : { x: 0, y: 0 }
      return h('div', { ref: rootRef, style: 'display:grid;gap:0.75rem;max-inline-size:32rem;margin-block-start:1rem;padding-block-start:1rem;border-block-start:1px solid var(--um-default-200,#e4e4e7)' }, [
        h('div', { role: 'group', 'aria-label': t.subjectsLabel, style: 'display:flex;gap:0.375rem;flex-wrap:wrap;align-items:center' }, [
          h('button', { type: 'button', onClick: selection.toggleAll }, t.selectAll),
          ...t.subjects.map(key =>
            h('button', {
              key,
              type: 'button',
              disabled: selection.isDisabled(key),
              'aria-pressed': selection.isSelected(key),
              onClick: (event: MouseEvent) => selection.toggle(key, { shiftKey: event.shiftKey }),
            }, `${selection.isSelected(key) ? '✓ ' : ''}${key}`),
          ),
          h('span', t.selected(selection.selectedCount.value)),
        ]),
        h('div', { ref: rovingRef, role: 'toolbar', 'aria-label': t.toolbar, style: 'display:flex;gap:0.375rem' }, [
          h('button', { type: 'button' }, t.bold),
          h('button', { type: 'button', disabled: true }, t.italic),
          h('button', { type: 'button' }, t.code),
        ]),
        h('div', { ref: trapRef, style: `${frameStyle};display:flex;gap:0.5rem;flex-wrap:wrap` }, [
          h('button', { type: 'button', onClick: () => { trapActive.value = !trapActive.value } }, trapActive.value ? t.trapOff : t.trapOn),
          h('button', { type: 'button', onClick: () => { scrollLocked.value = !scrollLocked.value } }, scrollLocked.value ? t.lockOff : t.lockOn),
          h('button', { ref: longPressRef, type: 'button' }, longPress.pressing.value ? t.holding : t.hold),
          h('button', { ref: dragRef, type: 'button', style: `translate:${place.value.x + offset.x}px ${place.value.y + offset.y}px` }, t.dragCard),
        ]),
        h('div', { ref: swipeRef, style: frameStyle }, t.swipe),
        h('div', { style: frameStyle }, pageDrop.dragging.value ? t.filesOver : t.filesHint),
        h('div', { style: 'display:flex;gap:0.5rem;align-items:center;flex-wrap:wrap' }, [
          h('button', { type: 'button', onClick: () => { noticeOpen.value = !noticeOpen.value } }, noticeOpen.value ? t.noticeHide : t.noticeShow),
          presence.present.value
            ? h('div', {
                ref: presenceRef,
                'data-state': presence.state.value,
                style: `${tileStyle};animation:var(--um-animation-appearance-${presence.state.value === 'closing' ? 'out' : 'in'})`,
              }, t.notice)
            : null,
        ]),
        h('span', t.viewport(viewport.value.width, viewport.value.height)),
        h('output', { 'aria-live': 'polite' }, status.value),
      ])
    }
  },
})

const ChatMessageDemo = defineComponent({
  setup() {
    const chat = new ChatExample(next => { state.value = next })
    const { text } = chat
    const state = shallowRef(chat.state)
    onBeforeUnmount(() => chat.dispose())
    const actions = (id: string, content: string, status: string | undefined, plain: boolean) => {
      if (status === 'failed') return h('button', { type: 'button', class: 'chat-example-button', onClick: () => chat.retry(id) }, text.retry)
      return plain && !status
        ? h(CopyButton, { text: content, label: text.copy, copiedLabel: text.copied, size: 'sm', variant: 'light', iconOnly: true })
        : undefined
    }

    return () => h('div', { class: 'chat-example' }, [
      h(ChatMessageList, {
        label: `Vue: ${text.conversation}`,
        labels: text.list,
        hasOlder: state.value.hasOlder,
        loadingOlder: state.value.loadingOlder,
        followOwn: true,
        onLoadOlder: () => chat.loadOlder(),
      }, () => state.value.messages.map(({ id, text: content, ...message }) => {
        const action = actions(id, content, message.status, message.variant === 'plain')
        return h(ChatMessage, { key: id, ...message }, {
          default: () => h('p', content),
          avatar: () => h('span', { class: 'chat-example-avatar' }, chatExampleInitials(message.author)),
          ...(action && { actions: () => action }),
        })
      })),
      h('form', {
        class: 'chat-example-form',
        onSubmit: (event: Event) => { if (state.value.busy) event.preventDefault(); else chat.send(takeChatInput(event)) },
      }, [
        h('input', { name: 'message', required: true, autocomplete: 'off', 'aria-label': text.input, placeholder: text.placeholder }),
        h('button', { type: 'submit', class: 'chat-example-button', disabled: state.value.busy }, text.send),
        h('button', { type: 'button', class: 'chat-example-button', onClick: () => chat.receive() }, text.receive),
      ]),
    ])
  },
})

export function mount(container: HTMLElement, kind: CatalogKind): () => void {
  const result = ref('')
  const bannerDismissed = ref(false)
  const iconSize = ref(20)
  const bannerKey = ref(0)
  const fabCount = ref(0)
  const slideIndex = ref(0)
  const diffView = ref<DiffViewerView>('split')
  const locale = getContentLocale()
  const scheduleEvents = shallowRef(sampleScheduleEvents(locale))
  const ttData = sampleTimetableData(locale)
  const ttEntries = shallowRef(ttData.entries)
  const ganttData = sampleGanttData(locale)
  const ganttTasks = shallowRef(ganttData.tasks)
  const plannerData = samplePlannerData(locale)
  const plannerAllocations = shallowRef(plannerData.allocations)
  const fileIndex = ref(0)
  const sampleFiles = kind === 'file-viewer' ? createSampleFiles() : []
  const smallDisplayTargets = fixedRelativeTargets()
  const countUpTarget = ref(12840)
  const meterUsage = ref(78)
  const settingsStatus = ref('Default settings active')
  const qrDownloads = ref(0)
  const galleryIndex = ref(0)
  const galleryOpen = ref(false)
  const comparePos = ref(50)
  const audioRate = ref(1)
  const audioMarker = ref('Introduction')
  const videoCaption = ref('English')
  const activeNav = ref('Courses')
  const calendarValue = ref(calendarRange.defaultValue)
  const dateFields = dateFieldsExample()
  const monthValue = ref(dateFields.month.defaultValue)
  const weekValue = ref(dateFields.week.defaultValue)
  const durationValue = ref(dateFields.duration.defaultValue)
  const durationMinutes = ref<number | null>(90)
  const workingHoursValue = ref(dateFields.workingHours.defaultValue)
  const repeatRuleValue = ref(dateFields.repeatRule.defaultValue)
  const accent = ref(defaultAccent)
  const iban = ref('')
  const ibanShown = ref('')
  const signature = ref('')
  const transferList = transferListExample()
  const enrolled = ref(transferList.enrolled)
  const phone = ref('')
  const phoneCountry = ref<string | undefined>('UA')
  const money = moneyExample()
  const price = ref(money.defaultPrice)
  const priceCurrency = ref(money.defaultCurrency)
  const naturalDate = naturalDateExample()
  const naturalDateValue = ref(naturalDate.defaultValue)
  const dateInputValue = ref(calendarRange.defaultValue)
  const selectedCities = ref<string[]>(['kyiv'])
  const paletteOpen = ref(false)
  const audience = ref<string[]>(defaultAudience)
  const loadGroups = createGroupLoader()
  const tourOpen = ref(false)
  const vueTourSteps = tourSteps('vue')
  const selectedFiles = ref<string[]>(['week-1'])
  const loadArchive = createArchiveLoader()
  const boardTexts = taskTexts()
  const boardColumns = ref(taskColumns())
  const boardStatus = ref(boardTexts.hint)
  const saveBoard = async (move: KanbanMoveEvent) => {
    boardStatus.value = boardTexts.saving
    const accepted = await saveTaskMove(move)
    if (accepted) boardColumns.value = moveKanbanCard(boardColumns.value, move)
    boardStatus.value = accepted ? boardTexts.saved : boardTexts.refused
  }
  const page = ref(1)
  const buttonClicks = ref(0)
  const buttonLoading = ref(false)
  const inputTitle = ref('Algorithms & Data Structures')
  const selectedCampus = ref('kyiv')
  const selectedCampusLabel = ref(campusOptions[0]!.label)
  const switchEnabled = ref(true)
  const activeTab = ref<string>(courseTabItems[0].id)
  const accordionCompact = ref(false)
  const alertToneIndex = ref(0)
  const alertKey = ref(0)
  const alertDismissed = ref(false)
  const badgeUnread = ref(3)
  const sliderHours = ref(8)
  const progressValue = ref(60)
  const progressStriped = ref(false)
  const overlayData = overlayDemoData()
  const selCount = ref(2)
  const unsavedDirty = ref(true)
  const connStatus = ref<ConnectionStatus>('offline')
  const shortcutOpen = ref(false)
  const sessionOpen = ref(false)
  const cookieOpen = ref(false)
  const notifications = ref(overlayData.notifications.map(i => ({ ...i })))
  const refreshCount = ref(0)

  const app = createDemoApp({
    render: () => {
      if (kind === 'button') {
        return h('div', { style: 'display:grid;gap:0.75rem' }, [
          h('div', { style: 'display:flex;gap:0.5rem;flex-wrap:wrap;align-items:center' }, [
            h(
              Button,
              { type: 'button', color: 'primary', variant: 'solid', onClick: () => { buttonClicks.value++ } },
              () => `Save draft (${buttonClicks.value})`,
            ),
            h(
              Button,
              {
                type: 'button',
                color: 'secondary',
                variant: 'bordered',
                loading: buttonLoading.value,
                onClick: () => { buttonLoading.value = !buttonLoading.value },
              },
              () => (buttonLoading.value ? 'Syncing' : 'Toggle loading'),
            ),
            h(
              Button,
              {
                type: 'button',
                color: 'default',
                variant: 'flat',
                onClick: () => {
                  buttonClicks.value = 0
                  buttonLoading.value = false
                },
              },
              () => 'Reset',
            ),
          ]),
          h('output', { 'aria-live': 'polite' }, `Vue clicks: ${buttonClicks.value} · Loading: ${buttonLoading.value ? 'active' : 'idle'}`),
        ])
      }

      if (kind === 'input') {
        return h('div', { style: 'display:grid;gap:0.75rem;max-inline-size:24rem' }, [
          h(Input, {
            label: 'Vue course title',
            placeholder: 'Enter a course title',
            description: 'Visible in the student syllabus.',
            variant: 'bordered',
            clearable: true,
            modelValue: inputTitle.value,
            'onUpdate:modelValue': (next: string | undefined) => { inputTitle.value = next ?? '' },
            onClear: () => { inputTitle.value = '' },
          }),
          h('output', { 'aria-live': 'polite' }, `Value: ${inputTitle.value || 'empty'} (${inputTitle.value.length} chars)`),
        ])
      }

      if (kind === 'select') {
        return h('div', { style: 'display:grid;gap:0.75rem;max-inline-size:22rem' }, [
          h(Select, {
            label: 'Vue campus',
            placeholder: 'Choose a campus',
            variant: 'bordered',
            options: campusOptions,
            value: selectedCampus.value,
            clearable: true,
            'onUpdate:value': (next: string | undefined) => { selectedCampus.value = next ?? '' },
            onSelectionChange: (nextValue: string, nextLabel: string) => {
              selectedCampus.value = nextValue
              selectedCampusLabel.value = nextLabel
            },
          }),
          h(
            'output',
            { 'aria-live': 'polite' },
            `Selected campus: ${selectedCampus.value ? `${selectedCampusLabel.value} (${selectedCampus.value})` : 'none'}`,
          ),
        ])
      }

      if (kind === 'switch') {
        return h('div', { style: 'display:grid;gap:0.75rem' }, [
          h(
            Switch,
            {
              color: 'success',
              name: 'vueNotifications',
              modelValue: switchEnabled.value,
              'onUpdate:modelValue': (checked: boolean) => { switchEnabled.value = checked },
            },
            () => 'Enable Vue course notifications',
          ),
          h('output', { 'aria-live': 'polite' }, `Notifications: ${switchEnabled.value ? 'enabled' : 'paused'}`),
        ])
      }

      if (kind === 'tabs') {
        return h('div', { style: 'display:grid;gap:0.75rem;inline-size:100%;max-inline-size:32rem' }, [
          h(Tabs, { variant: 'underlined', color: 'primary' }, () => [
            h(TabList, { ariaLabel: 'Vue course sections' }, () =>
              courseTabItems.map(item =>
                h(
                  Tab,
                  {
                    key: item.id,
                    tabId: item.id,
                    selected: activeTab.value === item.id,
                    onClick: () => { activeTab.value = item.id },
                  },
                  () => item.label,
                ),
              ),
            ),
            ...courseTabItems.map(item =>
              h(
                TabPanel,
                { key: item.id, tabId: item.id, hidden: activeTab.value !== item.id },
                () => h('p', { style: 'margin:0.75rem 0 0' }, item.body),
              ),
            ),
          ]),
          h('output', { 'aria-live': 'polite' }, `Active Vue tab: ${activeTab.value}`),
        ])
      }

      if (kind === 'accordion') {
        return h('div', { style: 'display:grid;gap:0.75rem;inline-size:100%;max-inline-size:32rem' }, [
          h('div', [
            h(
              Button,
              { type: 'button', size: 'sm', variant: 'bordered', onClick: () => { accordionCompact.value = !accordionCompact.value } },
              () => (accordionCompact.value ? 'Standard spacing' : 'Compact spacing'),
            ),
          ]),
          h(Accordion, { variant: 'splitted', selectionMode: 'single', compact: accordionCompact.value }, () =>
            courseFaqItems.map((faq, index) =>
              h(
                AccordionItem,
                { key: faq.key, title: faq.title, subtitle: faq.subtitle, defaultOpen: index === 0 },
                () => faq.body,
              ),
            ),
          ),
          h(
            'output',
            { 'aria-live': 'polite' },
            `Vue accordion density: ${accordionCompact.value ? 'compact' : 'standard'} (${courseFaqItems.length} items)`,
          ),
        ])
      }

      if (kind === 'alert') {
        const tone = alertTones[alertToneIndex.value]!
        return h('div', { style: 'display:grid;gap:0.75rem;inline-size:100%;max-inline-size:34rem' }, [
          h('div', { style: 'display:flex;gap:0.5rem;flex-wrap:wrap' },
            alertTones.map((item, index) =>
              h(
                Button,
                {
                  key: item.color,
                  type: 'button',
                  size: 'sm',
                  color: item.color,
                  variant: index === alertToneIndex.value ? 'solid' : 'bordered',
                  onClick: () => {
                    alertToneIndex.value = index
                    if (alertDismissed.value) {
                      alertDismissed.value = false
                      alertKey.value++
                    }
                  },
                },
                () => item.label,
              ),
            ),
          ),
          !alertDismissed.value
            ? h(
                Alert,
                {
                  key: alertKey.value,
                  color: tone.color,
                  variant: 'flat',
                  title: tone.title,
                  dismissible: true,
                  onDismiss: () => { alertDismissed.value = true },
                },
                () => tone.body,
              )
            : h('div', [
                h(
                  Button,
                  {
                    type: 'button',
                    size: 'sm',
                    variant: 'flat',
                    onClick: () => {
                      alertDismissed.value = false
                      alertKey.value++
                    },
                  },
                  () => 'Restore alert',
                ),
              ]),
          h(
            'output',
            { 'aria-live': 'polite' },
            `Vue alert: ${alertDismissed.value ? 'dismissed' : `${tone.label} (${tone.title})`}`,
          ),
        ])
      }

      if (kind === 'badge') {
        return h('div', { style: 'display:grid;gap:0.75rem' }, [
          h('div', { style: 'display:flex;gap:1.25rem;align-items:center;flex-wrap:wrap' }, [
            h(Badge, { content: badgeUnread.value, color: 'danger', invisible: badgeUnread.value === 0 }, () =>
              h(Button, { type: 'button', variant: 'flat', onClick: () => { badgeUnread.value++ } }, () => 'Inbox'),
            ),
            h(Badge, { dot: true, color: 'success' }, () => h('span', { style: tileStyle }, 'Live status')),
            h(Button, { type: 'button', size: 'sm', variant: 'bordered', onClick: () => { badgeUnread.value++ } }, () => '+1 unread'),
            h(Button, { type: 'button', size: 'sm', variant: 'light', onClick: () => { badgeUnread.value = 0 } }, () => 'Mark read'),
          ]),
          h('output', { 'aria-live': 'polite' }, `Vue unread notifications: ${badgeUnread.value}`),
        ])
      }

      if (kind === 'slider') {
        return h('div', { style: 'display:grid;gap:0.75rem;max-inline-size:24rem' }, [
          h(Slider, {
            label: 'Vue study hours per week',
            min: 1,
            max: 20,
            step: 1,
            color: 'primary',
            showValue: true,
            modelValue: sliderHours.value,
            'onUpdate:modelValue': (next: number | undefined) => {
              if (typeof next === 'number') sliderHours.value = next
            },
          }),
          h('output', { 'aria-live': 'polite' }, `Target workload: ${sliderHours.value} hours/week`),
        ])
      }

      if (kind === 'progress') {
        return h('div', { style: 'display:grid;gap:0.75rem;inline-size:100%;max-inline-size:28rem' }, [
          h(Progress, {
            label: 'Vue course completion',
            value: progressValue.value,
            color: progressValue.value >= 100 ? 'success' : 'primary',
            striped: progressStriped.value,
            showValueLabel: true,
          }),
          h('div', { style: 'display:flex;gap:0.5rem;flex-wrap:wrap' }, [
            h(Button, { type: 'button', size: 'sm', variant: 'bordered', onClick: () => { progressValue.value = Math.max(0, progressValue.value - 10) } }, () => '-10%'),
            h(Button, { type: 'button', size: 'sm', color: 'primary', variant: 'flat', onClick: () => { progressValue.value = Math.min(100, progressValue.value + 10) } }, () => '+10%'),
            h(Button, { type: 'button', size: 'sm', variant: 'light', onClick: () => { progressStriped.value = !progressStriped.value } }, () => (progressStriped.value ? 'Solid bar' : 'Striped bar')),
          ]),
          h('output', { 'aria-live': 'polite' }, `Vue progress: ${progressValue.value}% (${progressStriped.value ? 'striped' : 'solid'})`),
        ])
      }

      if (kind === 'hooks') return [h(VueHooksDemo), h(VueInteractionHooksDemo)]

      if (kind === 'stack') {
        return h('div', { style: 'display:grid;gap:1rem' }, [
          h('section', [
            h('p', 'Vue vertical stack'),
            h(
              Stack,
              { gap: 12 },
              () => courses.map((course) => h('div', { key: course, style: tileStyle }, course)),
            ),
          ]),
          h('section', [
            h('p', 'Vue horizontal wrapped stack'),
            h(
              Stack,
              { direction: 'horizontal', gap: 8, align: 'center', justify: 'between', wrap: true },
              () => courses.map((course) => h('div', { key: course, style: tileStyle }, course)),
            ),
          ]),
          h('output', { 'aria-live': 'polite' }, `Showing ${courses.length} courses in 2 stack layouts`),
        ])
      }

      if (kind === 'grid') {
        return h('div', { style: 'display:grid;gap:1rem' }, [
          h('section', [
            h('p', 'Vue fixed 2-column grid'),
            h(
              Grid,
              { columns: 2, gap: 12 },
              () => courses.map((course) => h('div', { key: course, style: tileStyle }, course)),
            ),
          ]),
          h('section', [
            h('p', 'Vue auto-fit grid (min 150px)'),
            h(
              Grid,
              { minItemWidth: 150, gap: 12 },
              () => courses.map((course) => h('div', { key: course, style: tileStyle }, course)),
            ),
          ]),
          h('output', { 'aria-live': 'polite' }, `Showing ${courses.length} courses in fixed and auto-fit grids`),
        ])
      }

      if (kind === 'container') {
        return h('div', { style: 'display:grid;gap:1rem' }, [
          h('section', { style: frameStyle }, [
            h('p', 'Vue small container'),
            h(Container, { size: 'sm' }, () => h('div', { style: tileStyle }, courses.join(' · '))),
          ]),
          h('section', { style: frameStyle }, [
            h('p', 'Vue medium flush container'),
            h(Container, { size: 'md', flush: true }, () =>
              h('div', { style: tileStyle }, `${courses[0]} & ${courses[1]} (flush inline edges)`),
            ),
          ]),
          h('output', { 'aria-live': 'polite' }, 'Rendered small and medium flush containers'),
        ])
      }

      if (kind === 'aspect-ratio') {
        const frames = [
          { label: 'Vue 16 / 9 thumbnail', ratio: '16 / 9', alt: 'Course catalog preview in 16 by 9 aspect ratio' },
          { label: 'Vue 4 / 3 slide', ratio: '4 / 3', alt: 'Lecture slide preview in 4 by 3 aspect ratio' },
          { label: 'Vue 1 / 1 square', ratio: 1, alt: 'Instructor portrait in square aspect ratio' },
        ]
        return h('div', { style: 'display:grid;gap:0.75rem' }, [
          h(
            Grid,
            { minItemWidth: 160, gap: 12 },
            () =>
              frames.map((frame) =>
                h('figure', { key: frame.label, style: 'margin:0;display:grid;gap:0.375rem' }, [
                  h('figcaption', frame.label),
                  h(AspectRatio, { ratio: frame.ratio }, () =>
                    h('img', { src: '/avatar-demo.svg', alt: frame.alt }),
                  ),
                ]),
              ),
          ),
          h('output', { 'aria-live': 'polite' }, 'Rendered 16/9, 4/3, and 1/1 aspect ratios'),
        ])
      }

      if (kind === 'icons') {
        const size = iconSize.value
        return h('div', { style: 'display:flex;flex-wrap:wrap;gap:1rem;align-items:center' }, [
          h('span', [h(UmIcon, { icon: iconCheck, size }), ' Saved']),
          h(UmIcon, { icon: iconInfo, size, label: 'Vue information' }),
          h('span', { dir: 'rtl' }, [h(UmIcon, { icon: iconChevronRight, size })]),
          h('button', { type: 'button', onClick: () => { iconSize.value = size === 20 ? 32 : 20 } }, 'Change icon size'),
        ])
      }

      if (kind === 'timeline') {
        return h('div', { style: 'display:grid;gap:0.75rem;max-inline-size:28rem' }, [
          h('p', 'Vue course milestones'),
          h(Timeline, { label: 'Vue course milestones' }, () =>
            milestones.map((item, index) =>
              h(
                TimelineItem,
                {
                  key: item.title,
                  title: item.title,
                  time: item.time,
                  color: item.color,
                  current: index === 1,
                },
                () => item.description,
              ),
            ),
          ),
          h('output', { 'aria-live': 'polite' }, `Current milestone: ${milestones[1].title}`),
        ])
      }

      if (kind === 'line-chart') {
        return h('div', { style: 'display:grid;gap:2rem' }, [h(LineChart, enrollment), h(LineChart, enrollmentChange)])
      }
      if (kind === 'bar-chart') {
        return h('div', { style: 'display:grid;gap:2rem' }, [h(BarChart, revenue), h(BarChart, revenueStacked), h(BarChart, revenueShare)])
      }
      if (kind === 'area-chart') return h(AreaChart, trafficArea)
      if (kind === 'combo-chart') return h(ComboChart, ordersCombo)
      if (kind === 'small-multiples') return h(SmallMultiples, regionalMultiples)
      if (kind === 'donut-chart') return h(DonutChart, workload)
      if (kind === 'sparkline') return h(Sparkline, { ...applications, dataTable: true })
      if (kind === 'heatmap') return h(Heatmap, roomLoad)
      if (kind === 'calendar-heatmap') return h(CalendarHeatmap, libraryVisits)
      if (kind === 'histogram') return h(Histogram, examScoresData)
      if (kind === 'scatter-chart') return h(ScatterChart, studyScatterData)
      if (kind === 'gauge') return h(Gauge, serverLoadGaugeData)
      if (kind === 'funnel-chart') return h(FunnelChart, admissionsFunnelData)
      if (kind === 'treemap') return h(Treemap, budgetTreemapData)
      if (kind === 'radar-chart') return h(RadarChart, supplierRadarData)
      if (kind === 'sankey-chart') return h(SankeyChart, applicantFlowData)
      if (kind === 'candlestick-chart') return h(CandlestickChart, sharePriceData)
      if (kind === 'sunburst-chart') return h(SunburstChart, universitySpendingData)
      if (kind === 'live-chart') return h(LiveChart, apiLatencyLiveData)
      if (kind === 'interactive-chart') return h(InteractiveChart, yearlyApplications)

      if (kind === 'key-value') {
        return h('div', { style: 'display:grid;gap:0.75rem;max-inline-size:28rem' }, [
          h('p', 'Vue course metadata'),
          h(KeyValue, { divided: true }, () =>
            courseDetails.map((detail) =>
              h(KeyValueItem, { key: detail.label, label: detail.label }, () => detail.value),
            ),
          ),
          h('output', { 'aria-live': 'polite' }, `${courseDetails.length} course details listed`),
        ])
      }

      if (kind === 'banner') {
        return h('div', { style: 'display:grid;gap:0.75rem;max-inline-size:32rem' }, [
          h('p', 'Vue enrollment banner'),
          h(
            Banner,
            {
              key: bannerKey.value,
              label: 'Vue enrollment notice',
              color: 'warning',
              dismissible: true,
              closeLabel: 'Dismiss Vue notice',
              onDismiss: () => {
                bannerDismissed.value = true
                result.value = 'Banner dismissed'
              },
            },
            {
              default: () => 'Fall semester enrollment closes Friday.',
              actions: () =>
                h(
                  'button',
                  {
                    type: 'button',
                    onClick: () => {
                      result.value = 'Action clicked: Review schedule'
                    },
                  },
                  'Review schedule',
                ),
            },
          ),
          bannerDismissed.value
            ? h(
                'button',
                {
                  type: 'button',
                  style: 'justify-self:start',
                  onClick: () => {
                    bannerDismissed.value = false
                    bannerKey.value++
                    result.value = 'Banner restored'
                  },
                },
                'Restore banner',
              )
            : null,
          h('output', { 'aria-live': 'polite' }, result.value || 'Banner visible'),
        ])
      }

      if (kind === 'chat-message') return h(ChatMessageDemo)

      if (kind === 'carousel') {
        return h('div', { style: 'display:grid;gap:0.75rem;inline-size:100%' }, [
          h(
            Carousel,
            {
              label: 'Vue courses',
              slidesPerView: 2,
              index: slideIndex.value,
              'onUpdate:index': (next: number) => { slideIndex.value = next },
            },
            () => courses.map((course) =>
              h(CarouselSlide, { key: course, label: course }, () => h('div', { style: tileStyle }, course)),
            ),
          ),
          h('output', `First visible course: ${courses[slideIndex.value]}`),
        ])
      }

      if (kind === 'diff-viewer') {
        const { name, oldText, newText, labels } = diffExample()
        return h('div', { style: 'display:grid;gap:0.75rem;inline-size:100%' }, [
          h(DiffViewer, {
            label: `Vue: ${name}`,
            oldText,
            newText,
            labels,
            view: diffView.value,
            'onUpdate:view': (next: DiffViewerView) => { diffView.value = next },
          }),
          h('output', `view: ${diffView.value}`),
        ])
      }

      if (kind === 'file-viewer') {
        return h('div', { style: 'display:grid;gap:0.75rem;inline-size:100%' }, [
          h(FileViewer, {
            label: 'Vue course attachments',
            files: sampleFiles,
            index: fileIndex.value,
            'onUpdate:index': (next: number) => { fileIndex.value = next },
          }),
          h('output', `Showing file ${fileIndex.value + 1}`),
        ])
      }

      if (kind === 'relative-time') {
        return h('div', { style: 'display:flex;flex-wrap:wrap;gap:1rem;align-items:center' }, [
          h(RelativeTime, { value: smallDisplayTargets.fiveMinutesAgo, locale: 'en' }),
          h(RelativeTime, { value: smallDisplayTargets.fiveMinutesAgo, locale: 'uk', numeric: 'always' }),
          h(RelativeTime, { value: smallDisplayTargets.inThreeDays, locale: 'en' }),
        ])
      }

      if (kind === 'countdown') {
        return h(Countdown, { target: smallDisplayTargets.deadlineSoon, variant: 'cards', locale: 'en' })
      }

      if (kind === 'count-up') {
        return h('div', { style: 'display:flex;flex-wrap:wrap;gap:0.75rem;align-items:center' }, [
          h('strong', { style: 'font-size:1.5rem' }, [h(CountUp, { value: countUpTarget.value, locale: 'en-US', prefix: '$' })]),
          h('button', { type: 'button', onClick: () => { countUpTarget.value = countUpTarget.value === 12840 ? 24500 : 12840 } }, 'Change target'),
        ])
      }

      if (kind === 'meter') {
        return h('div', { style: 'display:grid;gap:0.75rem;inline-size:100%' }, [
          h(Meter, {
            label: 'Course storage',
            value: meterUsage.value,
            min: 0,
            max: 100,
            low: 60,
            high: 85,
            optimum: 20,
            valueLabel: `${meterUsage.value} GB / 100 GB`,
          }),
          h('button', { type: 'button', style: 'justify-self:start', onClick: () => { meterUsage.value = meterUsage.value === 78 ? 92 : meterUsage.value === 92 ? 36 : 78 } }, 'Cycle usage'),
        ])
      }

      if (kind === 'status-dot') {
        return h('div', { style: 'display:flex;flex-wrap:wrap;gap:1rem;align-items:center' }, [
          h(StatusDot, { status: 'online', label: 'Online', pulse: true }),
          h(StatusDot, { status: 'busy', label: 'In class' }),
          h(StatusDot, { status: 'away', label: 'Away' }),
          h(StatusDot, { status: 'offline', label: 'Offline' }),
        ])
      }

      if (kind === 'reaction-bar') {
        return h(ReactionBar, { defaultReactions: sampleReactions, availableReactions: availableReactionOptions })
      }

      if (kind === 'result-page') {
        return h(ResultPage, {
          status: 'success',
          variant: 'card',
          size: 'compact',
          title: 'Grades published',
          description: 'Students can now view their final scores.',
        }, { actions: () => h('button', { type: 'button' }, 'View gradebook') })
      }

      if (kind === 'error-page') {
        return h(ErrorPage, {
          code: '404',
          variant: 'card',
          size: 'compact',
          referenceId: 'REQ-2026-404',
        }, { actions: () => h('button', { type: 'button' }, 'Back to courses') })
      }

      if (kind === 'settings-list') {
        return h('div', { style: 'display:grid;gap:0.5rem;inline-size:100%' }, [
          h(SettingsList, {
            title: 'Notifications',
            items: sampleSettingsItems,
            onItemChange: (id: string, checked: boolean) => { settingsStatus.value = `${id}: ${checked ? 'on' : 'off'}` },
          }),
          h('output', { 'aria-live': 'polite', style: 'font-size:0.875rem' }, settingsStatus.value),
        ])
      }

      if (kind === 'watermark') {
        return h(Watermark, { text: ['CONFIDENTIAL', 'olena@umstack.edu'], opacity: 0.18 }, () =>
          h('div', { style: 'padding:1.5rem;border:1px solid var(--um-divider);border-radius:var(--um-radius-medium)' }, [
            h('p', { style: 'margin:0' }, 'Internal exam draft. The watermark is a reminder, not copy protection.'),
          ]))
      }

      if (kind === 'qr-code') {
        return h('div', { style: 'display:grid;gap:0.75rem;justify-items:start' }, [
          h(QrCode, {
            value: qrSampleUrl,
            label: 'Vue course QR',
            caption: 'Course invite link',
            showDownload: true,
            onDownload: () => { qrDownloads.value++ },
          }),
          h('output', `Downloads triggered: ${qrDownloads.value}`),
        ])
      }

      if (kind === 'image-gallery') {
        return h('div', { style: 'display:grid;gap:0.75rem;inline-size:100%' }, [
          h(ImageGallery, {
            label: 'Vue campus photos',
            items: campusGalleryItems,
            index: galleryIndex.value,
            open: galleryOpen.value,
            'onUpdate:index': (next: number) => { galleryIndex.value = next },
            'onUpdate:open': (next: boolean) => { galleryOpen.value = next },
          }),
          h('output', `Active image: ${galleryIndex.value + 1} (${galleryOpen.value ? 'open' : 'closed'})`),
        ])
      }

      if (kind === 'image-compare') {
        return h('div', { style: 'display:grid;gap:0.75rem;inline-size:100%;max-inline-size:36rem' }, [
          h(ImageCompare, {
            ...compareDemo,
            label: 'Vue room comparison',
            position: comparePos.value,
            'onUpdate:position': (next: number) => { comparePos.value = next },
          }),
          h('output', `Split position: ${comparePos.value}%`),
        ])
      }

      if (kind === 'audio-player') {
        return h('div', { style: 'display:grid;gap:0.75rem;inline-size:100%;max-inline-size:38rem' }, [
          h(AudioPlayer, {
            src: '/media/demo-lecture.wav',
            title: 'Vue: Linear Algebra — Audio Notes',
            subtitle: 'Prof. Olena Koval',
            duration: 9,
            playbackRate: audioRate.value,
            markers: lectureMarkers,
            'onUpdate:playbackRate': (next: number) => { audioRate.value = next },
            onMarkerSelect: (marker: { label: string }) => { audioMarker.value = marker.label },
          }),
          h('output', `Speed: ${audioRate.value}× · Section: ${audioMarker.value}`),
        ])
      }

      if (kind === 'video-player') {
        return h('div', { style: 'display:grid;gap:0.75rem;inline-size:100%;max-inline-size:40rem' }, [
          h(VideoPlayer, {
            src: '/media/demo-video.mp4',
            poster: '/media/video-poster.svg',
            title: 'Vue: Linear Algebra — Week 1',
            duration: 9,
            tracks: videoCaptionTracks,
            showTranscript: true,
            onCaptionsChange: (enabled: boolean, track: { label: string } | null) => {
              videoCaption.value = enabled && track ? track.label : 'Off'
            },
          }),
          h('output', `Captions: ${videoCaption.value}`),
        ])
      }

      if (kind === 'json-viewer') return h(JsonViewer, { label: 'Vue API response', value: sampleJsonPayload, defaultExpandDepth: 2 })
      if (kind === 'log-viewer') return h(LogViewer, { label: 'Vue server logs', entries: sampleLogEntries })
      if (kind === 'code-block') return h(CodeBlock, { label: 'Vue code block', title: 'release-notes.ts', language: 'ts', code: sampleCodeSnippet, markedLines: '4-5' })
      if (kind === 'markdown-viewer') return h(MarkdownViewer, { label: 'Vue safe Markdown', content: sampleMarkdownContent, headingOffset: 2, openLinksInNewTab: true })
      if (kind === 'formula-viewer') return h(FormulaViewer, { label: 'Vue quadratic formula', formula: sampleFormulaQuadratic, showCopyButton: true, showSourceToggle: true })
      if (kind === 'expandable-text') return h(ExpandableText, { label: 'Vue syllabus', text: sampleLongTextEn, maxChars: 140 })

      if (kind === 'event-calendar') {
        return h(EventCalendar, {
          label: 'Vue event calendar',
          events: scheduleEvents.value,
          defaultView: 'week',
          defaultDate: scheduleAnchorDate,
          today: scheduleAnchorDate,
          locale: locale === 'uk' ? 'uk-UA' : 'en-US',
          timeZone: 'Europe/Kyiv',
          startHour: 8,
          endHour: 24,
          labels: eventCalendarLocaleLabels(locale),
          onEventMove: (move: EventCalendarMoveEvent) => {
            scheduleEvents.value = moveScheduleEvent(scheduleEvents.value, move.eventId, move)
          },
        })
      }

      if (kind === 'timetable') {
        return h(Timetable, {
          label: 'Vue timetable',
          days: ttData.days,
          periods: ttData.periods,
          entries: ttEntries.value,
          labels: ttData.labels,
          onEntryMove: (move: TimetableMoveEvent) => {
            ttEntries.value = moveTimetableEntry(ttEntries.value, move)
          },
        })
      }

      if (kind === 'agenda-list') {
        return h(AgendaList, {
          label: 'Vue agenda list',
          events: scheduleEvents.value,
          today: scheduleAnchorDate,
          locale: locale === 'uk' ? 'uk-UA' : 'en-US',
          timeZone: 'Europe/Kyiv',
          labels: agendaLocaleLabels(locale),
          onEventMove: (move: AgendaListMoveEvent) => {
            scheduleEvents.value = moveScheduleEvent(scheduleEvents.value, move.eventId, move)
          },
        })
      }

      if (kind === 'gantt-chart') {
        return h(GanttChart, {
          label: 'Vue Gantt chart',
          tasks: ganttTasks.value,
          today: '2026-09-08',
          locale: locale === 'uk' ? 'uk-UA' : 'en-US',
          labels: ganttData.labels,
          onTaskChange: (change: GanttTaskChangeEvent) => {
            ganttTasks.value = updateGanttTask(ganttTasks.value, change)
          },
        })
      }

      if (kind === 'resource-planner') {
        return h(ResourcePlanner, {
          label: 'Vue resource planner',
          resources: plannerData.resources,
          allocations: plannerAllocations.value,
          defaultView: 'day',
          defaultDate: scheduleAnchorDate,
          today: scheduleAnchorDate,
          locale: locale === 'uk' ? 'uk-UA' : 'en-US',
          timeZone: 'Europe/Kyiv',
          startHour: 8,
          endHour: 18,
          labels: plannerData.labels,
          onAllocationMove: (move: ResourceAllocationMoveEvent) => {
            plannerAllocations.value = moveResourceAllocation(plannerAllocations.value, move)
          },
        })
      }

      if (kind === 'floating-action') {
        return h('div', { style: 'display:grid;gap:0.75rem' }, [
          h('div', { style: fabStageStyle }, [
            h('p', { style: 'margin:0' }, 'Vue contained floating action'),
            h(
              FloatingAction,
              {
                label: 'Add course',
                extended: true,
                placement: 'bottom-end',
                color: 'primary',
                onClick: () => {
                  fabCount.value++
                  result.value = `Add course triggered (${fabCount.value})`
                },
              },
              { icon: () => '+' },
            ),
          ]),
          h('output', { 'aria-live': 'polite' }, result.value || 'Actions triggered: 0'),
        ])
      }

      if (kind === 'sidebar-nav') {
        const selectSection = (name: string) => (event: MouseEvent) => {
          event.preventDefault()
          activeNav.value = name
          result.value = `Active section: ${name}`
        }
        return h('div', { style: 'display:grid;gap:0.75rem;max-inline-size:18rem' }, [
          h('div', { style: frameStyle }, [
            h(SidebarNav, { label: 'Vue course workspace', collapsible: true }, () => [
              h(SidebarNavGroup, { title: 'Curriculum', defaultOpen: true }, () => [
                h(
                  NavLink,
                  {
                    href: '#/components/sidebar-nav',
                    active: activeNav.value === 'Courses',
                    onClick: selectSection('Courses'),
                  },
                  () => 'Courses',
                ),
                h(
                  NavLink,
                  {
                    href: '#/components/sidebar-nav',
                    active: activeNav.value === 'Syllabus',
                    onClick: selectSection('Syllabus'),
                  },
                  () => 'Syllabus',
                ),
              ]),
              h(SidebarNavGroup, { title: 'Administration' }, () => [
                h(
                  NavLink,
                  {
                    href: '#/components/sidebar-nav',
                    active: activeNav.value === 'Enrollment',
                    onClick: selectSection('Enrollment'),
                  },
                  () => 'Enrollment',
                ),
                h(
                  NavLink,
                  {
                    href: '#/components/sidebar-nav',
                    active: activeNav.value === 'Archive',
                    onClick: selectSection('Archive'),
                  },
                  () => 'Archive',
                ),
              ]),
            ]),
          ]),
          h('output', { 'aria-live': 'polite' }, result.value || `Active section: ${activeNav.value}`),
        ])
      }

      if (kind === 'calendar') {
        return h('div', { style: 'display:grid;gap:0.75rem' }, [
          h(Calendar, {
            label: 'Vue course calendar',
            value: calendarValue.value,
            locale: calendarRange.locale,
            min: calendarRange.min,
            max: calendarRange.max,
            description: 'Select a date between Sep 7 and Oct 30, 2026.',
            onValueChange: (next: string) => {
              calendarValue.value = next
              result.value = `Selected date: ${next}`
            },
          }),
          h('output', { 'aria-live': 'polite' }, result.value || `Selected date: ${calendarValue.value}`),
        ])
      }

      if (kind === 'color-picker') {
        return h('div', { style: 'display:grid;gap:0.75rem;max-inline-size:22rem' }, [
          h(
            'form',
            {
              style: 'display:grid;gap:0.75rem',
              onSubmit: (event: SubmitEvent) => {
                event.preventDefault()
                const submitted = new FormData(event.currentTarget as HTMLFormElement).get('accent')
                result.value = `Submitted FormData: ${String(submitted || 'empty')}`
              },
              onReset: () => {
                accent.value = defaultAccent
                result.value = `Reset color: ${defaultAccent}`
              },
            },
            [
              h(ColorPicker, {
                name: 'accent',
                label: 'Vue course color',
                description: 'Pick a swatch, open the picker, or type a color.',
                value: accent.value,
                alpha: true,
                required: true,
                swatches: accentSwatches,
                onValueChange: (next: string) => {
                  accent.value = next
                  result.value = `Value: ${next || 'empty'}`
                },
              }),
              h('div', { style: 'display:flex;gap:0.5rem' }, [
                h('button', { type: 'submit' }, 'Submit color'),
                h('button', { type: 'reset' }, 'Reset color'),
              ]),
            ],
          ),
          h('output', { 'aria-live': 'polite' }, result.value || `Value: ${accent.value}`),
        ])
      }

      if (kind === 'masked-input') {
        const copy = maskedInputCopy()
        return h(
          'form',
          {
            style: 'display:grid;gap:0.75rem;max-inline-size:26rem',
            onSubmit: (event: SubmitEvent) => {
              event.preventDefault()
              result.value = `${copy.sent}: ${rawText(new FormData(event.currentTarget as HTMLFormElement).get('iban'))}`
            },
            onReset: () => { iban.value = ibanShown.value = result.value = '' },
          },
          [
            h(MaskedInput, {
              mask: 'iban',
              name: 'iban',
              label: `Vue: ${copy.iban}`,
              description: copy.ibanHelp,
              incompleteMessage: copy.ibanShort,
              required: true,
              value: iban.value,
              onValueChange: (next: string, details: { masked: string }) => {
                iban.value = next
                ibanShown.value = details.masked
              },
            }),
            h('div', { style: 'display:flex;gap:0.5rem' }, [
              h('button', { type: 'submit' }, copy.save),
              h('button', { type: 'reset' }, copy.reset),
            ]),
            h('p', { role: 'status', style: 'margin:0' },
              `${copy.shown}: ${rawText(ibanShown.value)} · ${copy.raw}: ${rawText(iban.value)} · ${result.value || copy.nothing}`),
          ],
        )
      }

      if (kind === 'signature-pad') {
        const texts = signaturePadTexts()
        return h('div', { style: 'display:grid;gap:0.75rem;max-inline-size:30rem' }, [
          h(
            'form',
            {
              style: 'display:grid;gap:0.75rem',
              onSubmit: (event: SubmitEvent) => {
                event.preventDefault()
                result.value = texts.describe(new FormData(event.currentTarget as HTMLFormElement).get('signature'))
              },
              onReset: () => {
                signature.value = ''
                result.value = ''
              },
            },
            [
              h(SignaturePad, {
                name: 'signature',
                label: `${texts.label} (Vue)`,
                description: texts.description,
                labels: texts.labels,
                required: true,
                value: signature.value,
                onValueChange: (next: string) => { signature.value = next },
              }),
              h('div', { style: 'display:flex;flex-wrap:wrap;gap:0.5rem' }, [
                h('button', { type: 'submit' }, texts.submit),
                h('button', { type: 'reset' }, texts.reset),
              ]),
            ],
          ),
          h('output', { 'aria-live': 'polite' }, result.value || texts.describe(signature.value)),
        ])
      }

      if (kind === 'phone-field') {
        const example = phoneExamples[getContentLocale()]
        return h('div', { style: 'display:grid;gap:0.75rem;max-inline-size:22rem' }, [
          h(
            'form',
            {
              style: 'display:grid;gap:0.75rem',
              onSubmit: (event: SubmitEvent) => {
                event.preventDefault()
                result.value = String(new FormData(event.currentTarget as HTMLFormElement).get('phone'))
              },
              onReset: () => {
                phone.value = ''
                phoneCountry.value = 'UA'
                result.value = ''
              },
            },
            [
              h(PhoneField, {
                name: 'phone',
                label: `Vue: ${example.label}`,
                description: example.description,
                locale: example.locale,
                labels: example.labels,
                defaultCountry: 'UA',
                value: phone.value,
                required: true,
                onValueChange: (next: string) => { phone.value = next },
                onCountryChange: (next: string | undefined) => { phoneCountry.value = next },
              }),
              h('div', { style: 'display:flex;gap:0.5rem' }, [
                h('button', { type: 'submit' }, example.submit),
                h('button', { type: 'reset' }, example.reset),
              ]),
            ],
          ),
          h('output', { 'aria-live': 'polite' }, `${phoneCountry.value}: ${phone.value || '—'} · FormData: ${result.value || '—'}`),
        ])
      }

      if (kind === 'money-field') {
        return h(
          'form',
          {
            style: 'display:grid;gap:0.75rem;max-inline-size:22rem',
            onSubmit: (event: SubmitEvent) => {
              event.preventDefault()
              result.value = money.describeSubmission(event.currentTarget as HTMLFormElement)
            },
            onReset: () => {
              price.value = money.defaultPrice
              priceCurrency.value = money.defaultCurrency
              result.value = ''
            },
          },
          [
            h(MoneyField, {
              name: 'price',
              currencyName: 'currency',
              label: `Vue: ${money.price}`,
              description: money.priceHelp,
              locale: money.locale,
              labels: money.labels,
              currencies: money.currencies,
              value: price.value,
              currency: priceCurrency.value,
              required: true,
              'onUpdate:value': (next: string) => { price.value = next },
              'onUpdate:currency': (next: string) => { priceCurrency.value = next },
            }),
            h('div', { style: 'display:flex;gap:0.5rem' }, [
              h('button', { type: 'submit' }, money.submit),
              h('button', { type: 'reset' }, money.reset),
            ]),
            h('p', { role: 'status', style: 'margin:0' }, result.value || money.describe(price.value, priceCurrency.value)),
          ],
        )
      }

      if (kind === 'natural-date-input') {
        return h(
          'form',
          {
            style: 'display:grid;gap:0.75rem;max-inline-size:26rem',
            onSubmit: (event: SubmitEvent) => {
              event.preventDefault()
              result.value = naturalDate.describeSubmission(event.currentTarget as HTMLFormElement)
            },
            onReset: () => {
              naturalDateValue.value = naturalDate.defaultValue
              result.value = ''
            },
          },
          [
            h(NaturalDateInput, {
              name: 'deadline',
              label: `Vue: ${naturalDate.label}`,
              placeholder: naturalDate.placeholder,
              description: naturalDate.description,
              locale: naturalDate.locale,
              referenceDate: naturalDate.referenceDate,
              labels: naturalDate.labels,
              value: naturalDateValue.value,
              clearable: true,
              required: true,
              'onUpdate:value': (next: string) => { naturalDateValue.value = next },
            }),
            h('div', { style: 'display:flex;gap:0.5rem' }, [
              h('button', { type: 'submit' }, naturalDate.submit),
              h('button', { type: 'reset' }, naturalDate.reset),
            ]),
            h('p', { role: 'status', style: 'margin:0' }, result.value || naturalDate.describe(naturalDateValue.value)),
          ],
        )
      }

      if (kind === 'date-input') {
        return h('div', { style: 'display:grid;gap:0.75rem;max-inline-size:22rem' }, [
          h(
            'form',
            {
              style: 'display:grid;gap:0.75rem',
              onSubmit: (event: SubmitEvent) => {
                event.preventDefault()
                const submitted = new FormData(event.currentTarget as HTMLFormElement).get('courseDate')
                result.value = `Submitted FormData: ${String(submitted || 'empty')}`
              },
              onReset: () => {
                dateInputValue.value = calendarRange.defaultValue
                result.value = `Reset date: ${calendarRange.defaultValue}`
              },
            },
            [
              h(DateInput, {
                name: 'courseDate',
                label: 'Vue start date',
                value: dateInputValue.value,
                locale: calendarRange.locale,
                min: calendarRange.min,
                max: calendarRange.max,
                clearable: true,
                description: 'Choose a date between Sep 7 and Oct 30, 2026.',
                onValueChange: (next: string) => {
                  dateInputValue.value = next
                  result.value = `Value: ${next || 'empty'}`
                },
              }),
              h('div', { style: 'display:flex;gap:0.5rem' }, [
                h('button', { type: 'submit' }, 'Submit date'),
                h('button', { type: 'reset' }, 'Reset date'),
              ]),
            ],
          ),
          h('output', { 'aria-live': 'polite' }, result.value || `Value: ${dateInputValue.value}`),
        ])
      }

      if (kind === 'multi-autocomplete') {
        return h('div', { style: 'display:grid;gap:0.75rem;max-inline-size:22rem' }, [
          h(MultiAutocomplete, {
            items: cities,
            value: selectedCities.value,
            label: 'Vue study cities',
            placeholder: 'Filter cities',
            description: 'Choose one or more campuses.',
            clearable: true,
            onSelectionChange: (keys: string[]) => {
              selectedCities.value = keys
              result.value = `Selected: ${keys.join(', ') || 'none'}`
            },
          }),
          h('output', { 'aria-live': 'polite' }, result.value || `Selected: ${selectedCities.value.join(', ')}`),
        ])
      }

      if (kind === 'product-tour') {
        return h('div', { style: 'display:grid;gap:0.75rem;justify-items:start' }, [
          h('button', { type: 'button', onClick: () => { tourOpen.value = true } }, 'Start the Vue tour'),
          h('div', { style: 'display:flex;flex-wrap:wrap;gap:0.5rem' }, [
            h('input', { id: 'tour-vue-search', type: 'search', 'aria-label': 'Search Vue courses' }),
            h('button', { type: 'button', id: 'tour-vue-filter' }, 'Filter'),
            h('button', { type: 'button', id: 'tour-vue-create' }, 'New course'),
          ]),
          h(ProductTour, {
            steps: vueTourSteps,
            version: '2026-12',
            open: tourOpen.value,
            'onUpdate:open': (open: boolean) => { tourOpen.value = open },
            onEnd: ({ reason, version }: TourEndDetails) => { result.value = `Seen version ${version} (${reason})` },
          }),
          h('output', { 'aria-live': 'polite' }, result.value || 'Not seen yet'),
        ])
      }

      if (kind === 'feature-hint') {
        return h('div', [
          h('button', { type: 'button', id: 'hint-vue', onClick: () => { tourOpen.value = true } }, 'Export from Vue'),
          h(FeatureHint, {
            ...exportHint,
            target: '#hint-vue',
            open: tourOpen.value,
            'onUpdate:open': (open: boolean) => { tourOpen.value = open },
          }),
        ])
      }

      if (kind === 'command-palette') {
        return h('div', { style: 'display:grid;gap:0.75rem;justify-items:start' }, [
          h('button', { type: 'button', 'aria-haspopup': 'dialog', onClick: () => { paletteOpen.value = true } }, 'Open Vue commands'),
          h(CommandPalette, {
            label: 'Vue course commands',
            items: commands,
            open: paletteOpen.value,
            showRecent: true,
            allowFavorites: true,
            'onUpdate:open': (open: boolean) => { paletteOpen.value = open },
            onAction: (_value: string, item: CommandItem) => { result.value = `Ran: ${item.label}` },
          }),
          h('output', { 'aria-live': 'polite' }, result.value || 'No command yet'),
        ])
      }

      if (kind === 'transfer-list') {
        const { students, labels, text } = transferList
        return h(
          'form',
          {
            style: 'display:grid;gap:0.75rem;inline-size:100%',
            onSubmit: (event: SubmitEvent) => {
              event.preventDefault()
              const submitted = new FormData(event.currentTarget as HTMLFormElement).getAll('students')
              result.value = `${text.saved}: ${submitted.join(', ')}`
            },
            onReset: () => {
              enrolled.value = transferList.enrolled
              result.value = ''
            },
          },
          [
            h(TransferList, {
              label: `Vue: ${text.students}`,
              name: 'students',
              items: students,
              labels,
              required: true,
              reorderable: true,
              value: enrolled.value,
              'onUpdate:value': (value: string[]) => { enrolled.value = value },
            }),
            h('div', { style: 'display:flex;gap:0.5rem' }, [
              h('button', { type: 'submit' }, text.save),
              h('button', { type: 'reset' }, text.reset),
            ]),
            h('p', { role: 'status', style: 'margin:0' }, result.value),
          ],
        )
      }

      if (kind === 'tree-select') {
        return h('div', { style: 'display:grid;gap:0.75rem;max-inline-size:22rem' }, [
          h(
            'form',
            {
              style: 'display:grid;gap:0.75rem',
              onSubmit: (event: SubmitEvent) => {
                event.preventDefault()
                const submitted = new FormData(event.currentTarget as HTMLFormElement).getAll('audience')
                result.value = `Submitted: ${submitted.join(', ')}`
              },
              onReset: () => {
                audience.value = defaultAudience
                result.value = 'Reset'
              },
            },
            [
              h(TreeSelect, {
                name: 'audience',
                label: 'Vue course audience',
                items: facultyTree,
                selectionMode: 'multiple',
                searchable: true,
                clearable: true,
                required: true,
                selectedKeys: audience.value,
                loadChildren: loadGroups,
                'onUpdate:selectedKeys': (keys: string[]) => { audience.value = keys },
              }),
              h('div', { style: 'display:flex;gap:0.5rem' }, [
                h('button', { type: 'submit' }, 'Submit audience'),
                h('button', { type: 'reset' }, 'Reset audience'),
              ]),
            ],
          ),
          h('output', { 'aria-live': 'polite' }, `Value: ${audience.value.join(', ') || 'empty'}; ${result.value || 'Not submitted yet'}`),
        ])
      }

      if (kind === 'kanban') {
        return h('div', { style: 'display:grid;gap:0.75rem;min-inline-size:0' }, [
          h(Kanban, {
            label: `Vue: ${boardTexts.name}`,
            columns: boardColumns.value,
            labels: taskLabels(),
            onMove: (move: KanbanMoveEvent) => { move.waitUntil(saveBoard(move)) },
          }),
          h('output', boardStatus.value),
        ])
      }

      if (kind === 'tree-view') {
        return h('div', { style: 'display:grid;gap:0.75rem;max-inline-size:24rem' }, [
          h(TreeView, {
            label: 'Vue course files',
            items: courseTree,
            defaultExpandedKeys: ['lessons'],
            selectionMode: 'multiple',
            selectedKeys: selectedFiles.value,
            loadChildren: loadArchive,
            'onUpdate:selectedKeys': (keys: string[]) => { selectedFiles.value = keys },
          }),
          h('output', { 'aria-live': 'polite' }, `Selected: ${selectedFiles.value.join(', ') || 'none'}`),
        ])
      }

      if (kind === 'checkbox-group') {
        return h('div', { style: 'display:grid;gap:0.75rem' }, [
          h(
            'form',
            {
              style: 'display:grid;gap:0.75rem',
              onSubmit: (event: SubmitEvent) => {
                event.preventDefault()
                const values = new FormData(event.currentTarget as HTMLFormElement).getAll('cities')
                result.value = `Submitted: ${values.join(', ') || 'none'}`
              },
              onReset: () => {
                result.value = 'Form reset'
              },
            },
            [
              h(
                CheckboxGroup,
                {
                  name: 'cities',
                  label: 'Vue required cities',
                  defaultValue: ['kyiv'],
                  required: true,
                  description: 'Select at least one city.',
                },
                () => cities.map((city) => h(Checkbox, { key: city.value, value: city.value }, () => city.label)),
              ),
              h('div', { style: 'display:flex;gap:0.5rem' }, [
                h('button', { type: 'submit' }, 'Submit cities'),
                h('button', { type: 'reset' }, 'Reset cities'),
              ]),
            ],
          ),
          h('output', { 'aria-live': 'polite' }, result.value || 'Not submitted yet'),
        ])
      }

      if (kind === 'pagination') {
        return h('div', { style: 'display:grid;gap:0.75rem' }, [
          h(Pagination, {
            label: 'Vue pages',
            total: 12,
            page: page.value,
            showControls: true,
            onPageChange: (next: number) => {
              page.value = next
              result.value = `Page ${next} of 12`
            },
          }),
          h('output', { 'aria-live': 'polite' }, result.value || `Page ${page.value} of 12`),
        ])
      }

      if (
        kind === 'app-frame' || kind === 'bottom-nav' || kind === 'tab-bar' || kind === 'table-of-contents'
        || kind === 'page-header' || kind === 'account-switcher' || kind === 'navigation-progress'
        || kind === 'mega-menu' || kind === 'help-panel' || kind === 'breadcrumb'
      ) {
        return h(VueAppNavigationDemo, { kind: kind as VueAppNavKind })
      }

      if (
        kind === 'tag-input' || kind === 'repeatable-rows' || kind === 'cascading-select'
        || kind === 'password-field' || kind === 'choice-cards' || kind === 'survey-grid'
        || kind === 'rating' || kind === 'unit-field' || kind === 'ukrainian-name-field'
        || kind === 'address-field' || kind === 'consent-field' || kind === 'slug-field'
      ) {
        return h(VueFormBasicsDemo, { kind: kind as FormBasicsSlug })
      }

      if (kind === 'image-cropper' || kind === 'camera-capture' || kind === 'voice-recorder' || kind === 'barcode-scanner' || kind === 'image-annotator') {
        const texts = mediaFieldsTexts()
        const field = kind === 'image-cropper'
          ? h(ImageCropper, { name: 'avatar', label: `${texts.imageCropper.label} (Vue)`, description: texts.imageCropper.description, src: samplePhotoUrl, aspectRatio: 1, labels: texts.imageCropper.labels, required: true })
          : kind === 'camera-capture'
            ? h(CameraCapture, { name: 'photo', label: `${texts.cameraCapture.label} (Vue)`, description: texts.cameraCapture.description, labels: texts.cameraCapture.labels, required: true })
            : kind === 'voice-recorder'
              ? h(VoiceRecorder, { name: 'voice', label: `${texts.voiceRecorder.label} (Vue)`, description: texts.voiceRecorder.description, maxDuration: 120, labels: texts.voiceRecorder.labels, required: true })
              : kind === 'barcode-scanner'
                ? h(BarcodeScanner, { name: 'code', label: `${texts.barcodeScanner.label} (Vue)`, description: texts.barcodeScanner.description, placeholder: texts.barcodeScanner.placeholder, defaultValue: 'UA-2026-0042', labels: texts.barcodeScanner.labels, required: true })
                : h(ImageAnnotator, { name: 'markup', label: `${texts.imageAnnotator.label} (Vue)`, description: texts.imageAnnotator.description, src: samplePhotoUrl, defaultValue: sampleAnnotations, labels: texts.imageAnnotator.labels, required: true })
        return h('div', { style: 'display:grid;gap:0.75rem;inline-size:100%;max-inline-size:36rem' }, [
          h('form', {
            style: 'display:grid;gap:0.75rem',
            onSubmit: (event: SubmitEvent) => {
              event.preventDefault()
              const data = new FormData(event.currentTarget as HTMLFormElement)
              if (kind === 'image-cropper') result.value = texts.imageCropper.describe(data.get('avatar'))
              else if (kind === 'camera-capture') result.value = texts.cameraCapture.describe(data.get('photo'))
              else if (kind === 'voice-recorder') result.value = texts.voiceRecorder.describe(data.get('voice'))
              else if (kind === 'barcode-scanner') result.value = texts.barcodeScanner.describe(data.get('code'))
              else result.value = texts.imageAnnotator.describe(data.get('markup'))
            },
            onReset: () => { result.value = '' },
          }, [
            field,
            h('div', { style: 'display:flex;flex-wrap:wrap;gap:0.5rem' }, [
              h('button', { type: 'submit' }, texts.submit),
              h('button', { type: 'reset' }, texts.reset),
            ]),
          ]),
          h('output', { 'aria-live': 'polite' }, result.value || texts.notSubmitted),
        ])
      }

      if (kind === 'overflow-list') {
        return h('div', { style: 'display:grid;gap:0.75rem' }, [
          h(OverflowList, {
            label: 'Vue course topics',
            items: overflowTopics,
            onSelect: (_key: string, item: { label: string }) => { result.value = `Selected: ${item.label}` },
          }),
          h('output', { 'aria-live': 'polite' }, result.value || 'Selected: None'),
        ])
      }

      if (kind === 'container-visibility') {
        return h('div', { style: 'padding:0.75rem;border:1px dashed var(--um-default-300);border-radius:8px' }, [
          h(ContainerVisibility, { above: 'sm' }, { default: () => h('div', 'Vue shown at >= 480px') }),
          h(ContainerVisibility, { below: 'sm' }, { default: () => h('div', 'Vue compact below 480px') }),
        ])
      }

      if (kind === 'sticky-section') {
        return h(StickySection, { label: 'Vue checkpoints', maxHeight: 220, bordered: true }, {
          header: () => h('strong', 'Vue Sticky Header'),
          default: () => Array.from({ length: 8 }, (_, i) => h('div', { style: 'padding-block:0.5rem;display:flex;justify-content:space-between' }, [
            h('span', `Module ${i + 1}`),
            h('button', { type: 'button' }, `Inspect ${i + 1}`),
          ])),
          footer: () => h('span', 'Sticky Footer'),
        })
      }

      if (kind === 'masonry') {
        return h(Masonry, { minItemWidth: 180, gap: 12 }, {
          default: () => masonryNotes.slice(0, 4).map((note, idx) => h('article', {
            style: 'padding:0.75rem;border:1px solid var(--um-divider);border-radius:8px',
          }, [h('strong', `${idx + 1}. ${note.title}`), h('p', { style: 'margin:0.25rem 0 0;font-size:0.875rem' }, note.body)])),
        })
      }

      if (kind === 'split-tabs') {
        return h('div', { style: 'display:grid;gap:0.5rem;max-inline-size:420px' }, [
          h(SplitTabs, {
            startLabel: 'Notes',
            endLabel: 'Checklist',
            label: 'Vue split workspace',
            breakpoint: 'md',
            onActiveSideChange: (side: string) => { result.value = `Active side: ${side}` },
          }, {
            start: () => h('input', { 'aria-label': 'Vue note', value: 'Draft note', style: 'inline-size:100%' }),
            end: () => h('input', { 'aria-label': 'Vue status', value: 'Ready', style: 'inline-size:100%' }),
          }),
          h('output', { 'aria-live': 'polite' }, result.value || 'Active side: start'),
        ])
      }

      if (kind === 'snap-row') {
        return h('div', { style: 'display:grid;gap:0.5rem' }, [
          h(SnapRow, {
            label: 'Vue course strip',
            itemWidth: 200,
            gap: 12,
            onIndexChange: (next: number) => { result.value = `Active card: ${next + 1}` },
          }, {
            default: () => snapCourseCards.map(card => h('article', {
              style: 'padding:0.75rem;border:1px solid var(--um-divider);border-radius:8px',
            }, [h('strong', card.title), h('div', { style: 'font-size:0.8125rem' }, card.subtitle)])),
          }),
          h('output', { 'aria-live': 'polite' }, result.value || 'Active card: 1'),
        ])
      }

      if (kind === 'auto-hide-header') {
        return h('div', { style: 'display:grid;gap:0.5rem' }, [
          h('div', { style: 'block-size:200px;overflow-y:auto;border:1px solid var(--um-divider);border-radius:8px' }, [
            h(AutoHideHeader, {
              scrollTarget: 'nearest',
              threshold: 40,
              delta: 8,
              bordered: true,
              onHiddenChange: (hidden: boolean) => { result.value = `Header: ${hidden ? 'hidden' : 'visible'}` },
            }, {
              default: () => h('div', { style: 'display:flex;justify-content:space-between;align-items:center' }, [
                h('strong', 'Vue Reader'),
                h('button', { type: 'button' }, 'Outline'),
              ]),
            }),
            h('div', { style: 'padding:0.75rem' }, Array.from({ length: 10 }, (_, i) => h('p', `Paragraph ${i + 1}: scroll down to hide header.`))),
          ]),
          h('output', { 'aria-live': 'polite' }, result.value || 'Header: visible'),
        ])
      }

      if (kind === 'text') {
        return h('div', { style: 'display:grid;gap:0.375rem' }, [
          h(Text, { size: 'lg', weight: 'semibold' }, { default: () => 'Vue Text (lg, semibold)' }),
          h(Text, { size: 'sm', tone: 'muted' }, { default: () => 'Secondary metadata on the same scale.' }),
        ])
      }

      if (kind === 'heading') {
        return h('div', { style: 'display:grid;gap:0.375rem' }, [
          h(Heading, { level: 3, size: '2xl' }, { default: () => 'Semantic h3 rendered at 2xl' }),
          h(Heading, { level: 1, size: 'md', tone: 'muted' }, { default: () => 'Semantic h1 rendered compact' }),
        ])
      }

      if (kind === 'visually-hidden') {
        return h('div', { style: 'display:flex;gap:0.75rem;align-items:center' }, [
          h(VisuallyHidden, { focusable: true }, { default: () => h('a', { href: '#vue-skip' }, 'Skip to Vue demo') }),
          h('button', { type: 'button' }, [h('span', { 'aria-hidden': 'true' }, '\u2605'), h(VisuallyHidden, {}, { default: () => 'Bookmark item' })]),
        ])
      }
      if (kind === 'confirm-popover') {
        return h('div', { style: 'display:flex;gap:0.75rem;align-items:center;flex-wrap:wrap' }, [
          h(ConfirmPopover, {
            title: 'Delete course draft?',
            description: 'Draft changes cannot be recovered.',
            confirmLabel: 'Delete',
            cancelLabel: 'Keep',
            onConfirm: () => { result.value = 'Confirmed deletion' },
            onCancel: () => { result.value = 'Cancelled' },
          }, () => h('button', { type: 'button' }, 'Delete draft (Vue)')),
          h('output', { 'aria-live': 'polite' }, result.value || 'Click button to confirm'),
        ])
      }

      if (kind === 'selection-bar') {
        return h('div', { style: 'display:grid;gap:0.75rem' }, [
          h('div', [
            h('button', { type: 'button', onClick: () => { selCount.value = selCount.value === 0 ? 3 : selCount.value + 1 } }, `Select row (${selCount.value})`),
          ]),
          h(SelectionBar, {
            count: selCount.value,
            total: 10,
            placement: 'inline',
            actions: overlayData.selectionActions,
            onAction: (id: string) => { result.value = `Action: ${id}` },
            onSelectAll: () => { selCount.value = 10; result.value = 'Selected all 10' },
            onClear: () => { selCount.value = 0; result.value = 'Cleared selection' },
          }),
          h('output', { 'aria-live': 'polite' }, result.value || `${selCount.value} rows selected`),
        ])
      }

      if (kind === 'unsaved-changes-bar') {
        return h('div', { style: 'display:grid;gap:0.75rem' }, [
          h('div', [
            h('button', { type: 'button', onClick: () => { unsavedDirty.value = true; result.value = 'Edited draft' } }, 'Mark dirty'),
          ]),
          h(UnsavedChangesBar, {
            dirty: unsavedDirty.value,
            placement: 'inline',
            onSave: () => { unsavedDirty.value = false; result.value = 'Saved changes' },
            onDiscard: () => { unsavedDirty.value = false; result.value = 'Discarded changes' },
          }),
          h('output', { 'aria-live': 'polite' }, result.value || (unsavedDirty.value ? 'Unsaved edits pending' : 'Clean')),
        ])
      }

      if (kind === 'connection-bar') {
        return h('div', { style: 'display:grid;gap:0.75rem' }, [
          h('div', { style: 'display:flex;gap:0.5rem;flex-wrap:wrap' }, [
            h('button', { type: 'button', onClick: () => { connStatus.value = 'offline'; result.value = 'Offline' } }, 'Offline'),
            h('button', { type: 'button', onClick: () => { connStatus.value = 'reconnecting'; result.value = 'Reconnecting' } }, 'Reconnecting'),
            h('button', { type: 'button', onClick: () => { connStatus.value = 'online'; result.value = 'Back online' } }, 'Back online'),
          ]),
          h(ConnectionBar, {
            status: connStatus.value,
            placement: 'inline',
            onlineDuration: 0,
            onRetry: () => { connStatus.value = 'reconnecting'; result.value = 'Retrying...' },
          }),
          h('output', { 'aria-live': 'polite' }, result.value || `Status: ${connStatus.value}`),
        ])
      }

      if (kind === 'shortcut-sheet') {
        return h('div', { style: 'display:grid;gap:0.75rem;justify-items:start' }, [
          h('button', { type: 'button', onClick: () => { shortcutOpen.value = true } }, 'Open Vue shortcuts (?)'),
          h(ShortcutSheet, {
            groups: overlayData.shortcuts,
            open: shortcutOpen.value,
            searchable: true,
            onOpenChange: (open: boolean) => { shortcutOpen.value = open },
          }),
          h('output', { 'aria-live': 'polite' }, shortcutOpen.value ? 'Shortcut sheet open' : 'Press ? or click to open'),
        ])
      }

      if (kind === 'session-warning') {
        return h('div', { style: 'display:grid;gap:0.75rem;justify-items:start' }, [
          h('button', { type: 'button', onClick: () => { sessionOpen.value = true } }, 'Preview Vue session warning'),
          h(SessionWarning, {
            open: sessionOpen.value,
            remainingSeconds: 45,
            onExtend: () => { sessionOpen.value = false; result.value = 'Session extended' },
            onSignOut: () => { sessionOpen.value = false; result.value = 'Signed out' },
            onExpire: () => { sessionOpen.value = false; result.value = 'Session expired' },
          }),
          h('output', { 'aria-live': 'polite' }, result.value || 'Session active'),
        ])
      }

      if (kind === 'cookie-consent') {
        return h('div', { style: 'display:grid;gap:0.75rem;justify-items:start' }, [
          h('button', { type: 'button', onClick: () => { cookieOpen.value = true } }, 'Open Vue cookie choices'),
          h(CookieConsent, {
            open: cookieOpen.value,
            modal: true,
            categories: overlayData.cookieCategories,
            onOpenChange: (open: boolean) => { cookieOpen.value = open },
            onSave: (_prefs: Record<string, boolean>, choice: CookieConsentChoice) => { cookieOpen.value = false; result.value = `Saved: ${choice}` },
          }),
          h('output', { 'aria-live': 'polite' }, result.value || 'No preference saved'),
        ])
      }

      if (kind === 'notification-center') {
        const unread = notifications.value.filter(i => !i.read).length
        return h('div', { style: 'display:flex;gap:0.75rem;align-items:center;flex-wrap:wrap' }, [
          h(NotificationCenter, {
            items: notifications.value,
            dismissible: true,
            onMarkRead: (id: string, read: boolean) => {
              notifications.value = notifications.value.map(i => (i.id === id ? { ...i, read } : i))
              result.value = `Marked ${id} ${read ? 'read' : 'unread'}`
            },
            onMarkAllRead: () => {
              notifications.value = notifications.value.map(i => ({ ...i, read: true }))
              result.value = 'Marked all read'
            },
            onDismiss: (id: string) => {
              notifications.value = notifications.value.filter(i => i.id !== id)
              result.value = `Dismissed ${id}`
            },
          }),
          h('output', { 'aria-live': 'polite' }, result.value || `${unread} unread`),
        ])
      }

      if (kind === 'swipe-actions') {
        return h('div', { style: 'display:grid;gap:0.75rem;max-inline-size:26rem' }, [
          h(SwipeActions, {
            leadingActions: overlayData.swipeLeading,
            trailingActions: overlayData.swipeTrailing,
            onAction: (id: string) => { result.value = `Triggered: ${id}` },
          }, () => h('div', { style: tileStyle }, 'Algebra homework — Swipe or use menu')),
          h('output', { 'aria-live': 'polite' }, result.value || 'Swipe row or open More actions'),
        ])
      }

      if (kind === 'pull-to-refresh') {
        return h('div', { style: 'display:grid;gap:0.75rem;max-inline-size:26rem' }, [
          h(PullToRefresh, {
            showRefreshButton: true,
            onRefresh: () => { refreshCount.value++ },
          }, () => h('div', { style: tileStyle }, `Vue feed — refreshed ${refreshCount.value} time(s). Pull down or press Refresh.`)),
          h('output', { 'aria-live': 'polite' }, `Refreshes: ${refreshCount.value}`),
        ])
      }

      if (kind === 'org-chart') { const d = orgChartData[getContentLocale()]; return h(OrgChart, { label: d.label, labels: d.labels, items: d.items, searchable: true }) }
      if (kind === 'flow-diagram') { const d = flowDiagramData[getContentLocale()]; return h(FlowDiagram, { label: d.label, labels: d.labels, nodes: d.nodes, edges: d.edges, defaultSelectedNodeId: 'legal' }) }
      if (kind === 'comparison-table') { const d = comparisonTableData[getContentLocale()]; return h(ComparisonTable, { label: d.label, labels: d.labels, columns: d.columns, rows: d.rows, collapsibleGroups: true }) }
      if (kind === 'pivot-table') { const d = pivotTableData[getContentLocale()]; return h(PivotTable, { label: d.label, labels: d.labels, data: d.data, rows: d.rows, columns: d.columns, valueField: d.valueField, locale: d.locale }) }
      if (kind === 'virtual-table') { const d = virtualTableData(getContentLocale()); return h(VirtualTable, { label: d.label, columns: d.columns, rows: d.rows, selectionMode: 'multiple', maxHeight: 320 }) }
      if (kind === 'context-menu') { const d = areaControlsData[getContentLocale()]; return h(ContextMenu, { label: d.menu.label, items: d.menu.items }, { default: () => [h('p', d.menu.hint), h('button', { type: 'button' }, d.menu.files[0])] }) }
      if (kind === 'hover-card') { const d = areaControlsData[getContentLocale()]; return h('p', [`${d.card.before} `, h(HoverCard, { label: d.card.label }, { default: () => h('a', { href: '#hover-card' }, d.card.name), content: () => h('span', `${d.card.role}. ${d.card.place}.`) })]) }
      if (kind === 'menubar') return h(Menubar, areaControlsData[getContentLocale()].menubar)
      if (kind === 'range-slider') { const d = areaControlsData[getContentLocale()]; return h(RangeSlider, { ...d.range, max: 5000, step: 100, defaultValue: [1000, 3000], showValue: true }) }
      if (kind === 'editable-text') { const d = areaControlsData[getContentLocale()].editable; return h(EditableText, { label: d.label, description: d.description, defaultValue: d.value, required: true, onSave: (value: string) => saveCourseName(getContentLocale(), value) }) }
      if (kind === 'splitter') { const d = areaControlsData[getContentLocale()]; return h(Splitter, { label: d.splitter.label, defaultSize: 35, collapsible: true }, { start: () => h('strong', d.splitter.courses.join(', ')), end: () => h('p', d.splitter.text) }) }
      if (kind === 'rich-select') { const d = richSelectData[getContentLocale()]; return h(RichSelect, { label: d.label, description: d.description, placeholder: d.placeholder, options: d.options, searchable: true, clearable: true }) }
      if (kind === 'comment-thread') return h(CommentExample)
      if (kind === 'activity-feed') { const d = activityFeedData[getContentLocale()]; return h(ActivityFeed, { label: d.label, labels: d.labels, items: d.items, filterable: true, typeLabels: d.typeLabels }) }
      if (kind === 'seat-map') { const d = seatMapData[getContentLocale()]; return h(SeatMap, { label: d.label, labels: d.labels, stageLabel: d.stageLabel, items: d.items, defaultSelectedIds: ['a1'] }) }

      if (kind === 'month-picker') {
        return h('div', { style: 'display:grid;gap:0.75rem' }, [
          h(MonthPicker, {
            name: 'month', label: `Vue: ${dateFields.month.label}`, locale: dateFields.locale, labels: dateFields.month.labels,
            value: monthValue.value, min: dateFields.month.min, max: dateFields.month.max, clearable: true,
            onValueChange: (next: string) => { monthValue.value = next },
          }),
          h('output', { 'aria-live': 'polite' }, `Value: ${monthValue.value || '—'}`),
        ])
      }
      if (kind === 'week-picker') {
        return h('div', { style: 'display:grid;gap:0.75rem' }, [
          h(WeekPicker, {
            name: 'week', label: `Vue: ${dateFields.week.label}`, locale: dateFields.locale, labels: dateFields.week.labels,
            value: weekValue.value, min: dateFields.week.min, max: dateFields.week.max, clearable: true,
            onValueChange: (next: string) => { weekValue.value = next },
          }),
          h('output', { 'aria-live': 'polite' }, `Week: ${weekValue.value || '—'}`),
        ])
      }
      if (kind === 'duration-field') {
        return h('div', { style: 'display:grid;gap:0.75rem;max-inline-size:22rem' }, [
          h(DurationField, {
            name: 'duration', minutesName: 'minutes', label: `Vue: ${dateFields.duration.label}`, labels: dateFields.duration.labels,
            value: durationValue.value, step: dateFields.duration.step, clearable: true,
            onValueChange: (next: string, mins: number | null) => { durationValue.value = next; durationMinutes.value = mins },
          }),
          h('output', { 'aria-live': 'polite' }, `ISO: ${durationValue.value || '—'} · min: ${durationMinutes.value ?? '—'}`),
        ])
      }
      if (kind === 'working-hours') {
        const openDays = Object.values(workingHoursValue.value).filter(d => !d.closed).length
        return h('div', { style: 'display:grid;gap:0.75rem;max-inline-size:36rem' }, [
          h(WorkingHours, {
            name: 'hours', label: `Vue: ${dateFields.workingHours.label}`, locale: dateFields.locale, labels: dateFields.workingHours.labels,
            value: workingHoursValue.value,
            onValueChange: (next: typeof workingHoursValue.value) => { workingHoursValue.value = next },
          }),
          h('output', { 'aria-live': 'polite' }, `Open days: ${openDays} / 7`),
        ])
      }
      if (kind === 'repeat-rule') {
        return h('div', { style: 'display:grid;gap:0.75rem;max-inline-size:34rem' }, [
          h(RepeatRule, {
            name: 'rrule', label: `Vue: ${dateFields.repeatRule.label}`, locale: dateFields.locale,
            startDate: dateFields.repeatRule.startDate, value: repeatRuleValue.value,
            onValueChange: (next: string) => { repeatRuleValue.value = next },
          }),
          h('output', { 'aria-live': 'polite' }, `RRULE: ${repeatRuleValue.value}`),
        ])
      }

      if (kind === 'text-editor') {
        const ex = textEditorExample()
        if (!result.value) result.value = ex.defaultValue
        return h('div', { style: 'display:grid;gap:0.75rem;inline-size:100%' }, [
          h(TextEditor, { label: `Vue: ${ex.label}`, name: 'vue-body', value: result.value, labels: ex.labels, onValueChange: (v: string) => { result.value = v } }),
          h('output', ex.size(result.value)),
        ])
      }
      if (kind === 'markdown-editor') {
        const ex = markdownEditorExample()
        if (!result.value) result.value = ex.defaultValue
        return h('div', { style: 'display:grid;gap:0.75rem;inline-size:100%' }, [
          h(MarkdownEditor, { label: `Vue: ${ex.label}`, name: 'vue-md', value: result.value, labels: ex.labels, onValueChange: (v: string) => { result.value = v } }),
          h('output', ex.size(result.value)),
        ])
      }
      if (kind === 'code-field') {
        const ex = codeFieldExample()
        if (!result.value) result.value = ex.invalidJson
        return h(CodeField, {
          label: `Vue: ${ex.label}`,
          name: 'vue-code',
          language: 'json',
          rows: 5,
          value: result.value,
          diagnostics: ex.validateJson(result.value),
          labels: ex.labels,
          onValueChange: (v: string) => { result.value = v },
        })
      }
      if (kind === 'form-wizard') {
        const ex = formWizardExample()
        return h('div', { style: 'display:grid;gap:0.75rem;inline-size:100%' }, [
          h(FormWizard, {
            label: `Vue: ${ex.label}`,
            steps: ex.steps,
            labels: ex.labels,
            validateStep: ex.validateStep,
            draftKey: 'playground-vue-wizard',
            onComplete: (v: FormWizardValues) => { result.value = JSON.stringify(v) },
          }, {
            default: () => [
              h('div', { 'data-wizard-step': 'student', style: 'display:grid;gap:0.5rem' }, [
                h('label', [ex.fields.fullName, ' ', h('input', { name: 'fullName', required: true })]),
                h('label', [ex.fields.email, ' ', h('input', { name: 'email', type: 'email', required: true })]),
              ]),
              h('div', { 'data-wizard-step': 'course', style: 'display:grid;gap:0.5rem' }, [
                h('label', [ex.fields.group, ' ', h('input', { name: 'group', required: true })]),
              ]),
              h('div', { 'data-wizard-step': 'notes', style: 'display:grid;gap:0.5rem' }, [
                h('label', [ex.fields.notes, ' ', h('textarea', { name: 'notes', rows: 3 })]),
              ]),
            ],
          }),
          result.value ? h('output', result.value) : null,
        ])
      }

      if (kind === 'mention-field') {
        const val = ref('Review with @olena.koval')
        return h('div', { style: 'display:grid;gap:0.75rem;max-inline-size:26rem' }, [
          h(MentionField, { label: `Vue: ${pickerLocales.en.mentionLabel}`, items: mentionPeople, value: val.value, 'onUpdate:value': (next: string) => { val.value = next; result.value = next } }),
          h('output', { 'aria-live': 'polite' }, result.value || val.value),
        ])
      }
      if (kind === 'filter-builder') {
        return h('div', { style: 'display:grid;gap:0.75rem;max-inline-size:40rem' }, [
          h(FilterBuilder, {
            label: `Vue: ${pickerLocales.en.filterLabel}`,
            fields: filterFields,
            defaultValue: defaultFilterGroup,
            onValueChange: (next: FilterGroup) => { result.value = formatFilterSummary(next, filterFields) },
          }),
          h('output', { 'aria-live': 'polite' }, result.value || formatFilterSummary(defaultFilterGroup, filterFields)),
        ])
      }
      if (kind === 'country-picker') {
        return h('div', { style: 'display:grid;gap:0.75rem;max-inline-size:22rem' }, [
          h(CountryPicker, { label: `Vue: ${pickerLocales.en.countryLabel}`, preferred: ['UA', 'PL', 'DE'], defaultValue: 'UA', clearable: true, onValueChange: (v: string) => { result.value = `Country: ${v || '—'}` } }),
          h('output', { 'aria-live': 'polite' }, result.value || 'Country: UA'),
        ])
      }
      if (kind === 'language-picker') {
        return h('div', { style: 'display:grid;gap:0.75rem;max-inline-size:22rem' }, [
          h(LanguagePicker, { label: `Vue: ${pickerLocales.en.languageLabel}`, preferred: ['uk', 'en', 'pl'], defaultValue: 'uk', clearable: true, onValueChange: (v: string) => { result.value = `Language: ${v || '—'}` } }),
          h('output', { 'aria-live': 'polite' }, result.value || 'Language: uk'),
        ])
      }
      if (kind === 'time-zone-picker') {
        return h('div', { style: 'display:grid;gap:0.75rem;max-inline-size:24rem' }, [
          h(TimeZonePicker, { label: `Vue: ${pickerLocales.en.timeZoneLabel}`, preferred: ['Europe/Kyiv', 'UTC'], defaultValue: 'Europe/Kyiv', clearable: true, onValueChange: (v: string) => { result.value = `Time zone: ${v || '—'}` } }),
          h('output', { 'aria-live': 'polite' }, result.value || 'Time zone: Europe/Kyiv'),
        ])
      }
      if (kind === 'currency-picker') {
        return h('div', { style: 'display:grid;gap:0.75rem;max-inline-size:22rem' }, [
          h(CurrencyPicker, { label: `Vue: ${pickerLocales.en.currencyLabel}`, preferred: ['UAH', 'USD', 'EUR'], defaultValue: 'UAH', clearable: true, onValueChange: (v: string) => { result.value = `Currency: ${v || '—'}` } }),
          h('output', { 'aria-live': 'polite' }, result.value || 'Currency: UAH'),
        ])
      }
      if (kind === 'emoji-picker') {
        return h('div', { style: 'display:grid;gap:0.75rem;max-inline-size:22rem' }, [
          h(EmojiPicker, { label: `Vue: ${pickerLocales.en.emojiLabel}`, defaultValue: '🚀', clearable: true, onValueChange: (v: string) => { result.value = `Emoji: ${v || '—'}` } }),
          h('output', { 'aria-live': 'polite' }, result.value || 'Emoji: 🚀'),
        ])
      }

      return h('output', { 'aria-live': 'polite' }, result.value)
    },
  })

  app.mount(container)
  return () => app.unmount()
}
