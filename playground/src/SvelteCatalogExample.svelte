<script lang="ts">
  import { Button } from '@umstack/svelte/button'
  import { Input } from '@umstack/svelte/input'
  import { Select } from '@umstack/svelte/select'
  import { Switch } from '@umstack/svelte/switch'
  import { Tabs, TabList, Tab, TabPanel } from '@umstack/svelte/tabs'
  import { Accordion, AccordionItem } from '@umstack/svelte/accordion'
  import { Alert } from '@umstack/svelte/alert'
  import { Badge } from '@umstack/svelte/badge'
  import { Slider } from '@umstack/svelte/slider'
  import { Progress } from '@umstack/svelte/progress'
  import { AspectRatio, Container, Grid, Stack } from '@umstack/svelte/layout'
  import { OverflowList } from '@umstack/svelte/overflow-list'
  import { ContainerVisibility } from '@umstack/svelte/container-visibility'
  import { StickySection } from '@umstack/svelte/sticky-section'
  import { Masonry } from '@umstack/svelte/masonry'
  import { SplitTabs } from '@umstack/svelte/split-tabs'
  import { SnapRow } from '@umstack/svelte/snap-row'
  import { AutoHideHeader } from '@umstack/svelte/auto-hide-header'
  import { Heading, Text } from '@umstack/svelte/typography'
  import { VisuallyHidden } from '@umstack/svelte/visually-hidden'
  import { Timeline, TimelineItem } from '@umstack/svelte/timeline'
  import { iconCheck, iconChevronRight, iconInfo } from '@umstack/icons'
  import { umIcon } from '@umstack/icons/svelte'
  import { KeyValue, KeyValueItem } from '@umstack/svelte/key-value'
  import { Banner } from '@umstack/svelte/banner'
  import { Carousel, CarouselSlide } from '@umstack/svelte/carousel'
  import { DiffViewer, type DiffViewerView } from '@umstack/svelte/diff-viewer'
  import { FileViewer } from '@umstack/svelte/file-viewer'
  import { RelativeTime } from '@umstack/svelte/relative-time'
  import { Countdown } from '@umstack/svelte/countdown'
  import { CountUp } from '@umstack/svelte/count-up'
  import { Meter } from '@umstack/svelte/meter'
  import { StatusDot } from '@umstack/svelte/status-dot'
  import { ReactionBar } from '@umstack/svelte/reaction-bar'
  import { ResultPage, ErrorPage } from '@umstack/svelte/result-page'
  import { SettingsList } from '@umstack/svelte/settings-list'
  import { Watermark } from '@umstack/svelte/watermark'
  import {
    availableReactionOptions,
    fixedRelativeTargets,
    sampleReactions,
    sampleSettingsItems,
  } from './small-display-example-data'
  import SvelteFormBasics from './SvelteFormBasics.svelte'
  import { ImageCropper } from '@umstack/svelte/image-cropper'
  import { CameraCapture } from '@umstack/svelte/camera-capture'
  import { VoiceRecorder } from '@umstack/svelte/voice-recorder'
  import { BarcodeScanner } from '@umstack/svelte/barcode-scanner'
  import { ImageAnnotator } from '@umstack/svelte/image-annotator'
  import { mediaFieldsTexts, sampleAnnotations, samplePhotoUrl } from './media-fields-texts'
  import { QrCode } from '@umstack/svelte/qr-code'
  import { ImageGallery } from '@umstack/svelte/image-gallery'
  import { ImageCompare } from '@umstack/svelte/image-compare'
  import { AudioPlayer } from '@umstack/svelte/audio-player'
  import { VideoPlayer } from '@umstack/svelte/video-player'
  import { OrgChart } from '@umstack/svelte/org-chart'
  import { FlowDiagram } from '@umstack/svelte/flow-diagram'
  import { ComparisonTable } from '@umstack/svelte/comparison-table'
  import { PivotTable } from '@umstack/svelte/pivot-table'
  import { ContextMenu } from '@umstack/svelte/context-menu'
  import { HoverCard } from '@umstack/svelte/hover-card'
  import { Menubar } from '@umstack/svelte/menubar'
  import { RangeSlider } from '@umstack/svelte/range-slider'
  import { EditableText } from '@umstack/svelte/editable-text'
  import { Splitter } from '@umstack/svelte/splitter'
  import { RichSelect } from '@umstack/svelte/rich-select'
  import { VirtualTable } from '@umstack/svelte/virtual-table'
  import { CommentThread } from '@umstack/svelte/comment-thread'
  import { ActivityFeed } from '@umstack/svelte/activity-feed'
  import { SeatMap } from '@umstack/svelte/seat-map'
  import { JsonViewer } from '@umstack/svelte/json-viewer'
  import { LogViewer } from '@umstack/svelte/log-viewer'
  import { CodeBlock } from '@umstack/svelte/code-block'
  import { MarkdownViewer } from '@umstack/svelte/markdown-viewer'
  import { FormulaViewer } from '@umstack/svelte/formula-viewer'
  import { ExpandableText } from '@umstack/svelte/expandable-text'
  import {
    sampleCodeSnippet,
    sampleFormulaQuadratic,
    sampleJsonPayload,
    sampleLogEntries,
    sampleLongTextEn,
    sampleMarkdownContent,
  } from './code-and-text-example-data'
  import { EventCalendar, moveScheduleEvent } from '@umstack/svelte/event-calendar'
  import { Timetable, moveTimetableEntry } from '@umstack/svelte/timetable'
  import { AgendaList } from '@umstack/svelte/agenda-list'
  import { GanttChart, updateGanttTask } from '@umstack/svelte/gantt-chart'
  import { ResourcePlanner, moveResourceAllocation } from '@umstack/svelte/resource-planner'
  import {
    agendaLocaleLabels,
    eventCalendarLocaleLabels,
    sampleGanttData,
    samplePlannerData,
    sampleScheduleEvents,
    sampleTimetableData,
    scheduleAnchorDate,
  } from './schedules-example-data'
  import { TextEditor } from '@umstack/svelte/text-editor'
  import { MarkdownEditor } from '@umstack/svelte/markdown-editor'
  import { CodeField } from '@umstack/svelte/code-field'
  import { FormWizard } from '@umstack/svelte/form-wizard'
  import { codeFieldExample, formWizardExample, markdownEditorExample, textEditorExample } from './wizard-and-editors-example-data'
  import { MentionField } from '@umstack/svelte/mention-field'
  import { FilterBuilder, formatFilterSummary } from '@umstack/svelte/filter-builder'
  import { CountryPicker } from '@umstack/svelte/country-picker'
  import { LanguagePicker } from '@umstack/svelte/language-picker'
  import { TimeZonePicker } from '@umstack/svelte/time-zone-picker'
  import { CurrencyPicker } from '@umstack/svelte/currency-picker'
  import { EmojiPicker } from '@umstack/svelte/emoji-picker'
  import { FloatingAction } from '@umstack/svelte/floating-action'
  import { SidebarNav, SidebarNavGroup } from '@umstack/svelte/sidebar-nav'
  import { TreeSelect } from '@umstack/svelte/tree-select'
  import { TreeView } from '@umstack/svelte/tree-view'
  import { TransferList } from '@umstack/svelte/transfer-list'
  import { Kanban, moveKanbanCard, type KanbanMove } from '@umstack/svelte/kanban'
  import { saveTaskMove, taskColumns, taskLabels, taskTexts } from './kanban-example-data'
  import { NavLink } from '@umstack/svelte/nav-link'
  import { Calendar } from '@umstack/svelte/calendar'
  import { ColorPicker } from '@umstack/svelte/color-picker'
  import { MaskedInput } from '@umstack/svelte/masked-input'
  import { SignaturePad } from '@umstack/svelte/signature-pad'
  import { PhoneField } from '@umstack/svelte/phone-field'
  import { MoneyField } from '@umstack/svelte/money-field'
  import { NaturalDateInput } from '@umstack/svelte/natural-date-input'
  import { MonthPicker } from '@umstack/svelte/month-picker'
  import { WeekPicker } from '@umstack/svelte/week-picker'
  import { DurationField } from '@umstack/svelte/duration-field'
  import { WorkingHours } from '@umstack/svelte/working-hours'
  import { RepeatRule } from '@umstack/svelte/repeat-rule'
  import { dateFieldsExample } from './date-fields-example-data'
  import { DateInput } from '@umstack/svelte/date-input'
  import { MultiAutocomplete } from '@umstack/svelte/multi-autocomplete'
  import { CheckboxGroup } from '@umstack/svelte/checkbox-group'
  import { Checkbox } from '@umstack/svelte/checkbox'
  import { Pagination } from '@umstack/svelte/pagination'
  import { CommandPalette } from '@umstack/svelte/command-palette'
  import { AreaChart, BarChart, CalendarHeatmap, ComboChart, DonutChart, Heatmap, LineChart, SmallMultiples, Sparkline } from '@umstack/svelte/chart'
  import { Histogram } from '@umstack/svelte/histogram'
  import { ScatterChart } from '@umstack/svelte/scatter-chart'
  import { Gauge } from '@umstack/svelte/gauge'
  import { FunnelChart } from '@umstack/svelte/funnel-chart'
  import { Treemap } from '@umstack/svelte/treemap'
  import { RadarChart } from '@umstack/svelte/radar-chart'
  import { SankeyChart } from '@umstack/svelte/sankey-chart'
  import { CandlestickChart } from '@umstack/svelte/candlestick-chart'
  import { SunburstChart } from '@umstack/svelte/sunburst-chart'
  import { LiveChart } from '@umstack/svelte/live-chart'
  import { InteractiveChart } from '@umstack/svelte/interactive-chart'
  import { FeatureHint, ProductTour } from '@umstack/svelte/product-tour'
  import { ConfirmPopover } from '@umstack/svelte/confirm-popover'
  import { SelectionBar } from '@umstack/svelte/selection-bar'
  import { UnsavedChangesBar } from '@umstack/svelte/unsaved-changes-bar'
  import { ConnectionBar, type ConnectionStatus } from '@umstack/svelte/connection-bar'
  import { ShortcutSheet } from '@umstack/svelte/shortcut-sheet'
  import { SessionWarning } from '@umstack/svelte/session-warning'
  import { CookieConsent } from '@umstack/svelte/cookie-consent'
  import { NotificationCenter } from '@umstack/svelte/notification-center'
  import { SwipeActions } from '@umstack/svelte/swipe-actions'
  import { PullToRefresh } from '@umstack/svelte/pull-to-refresh'
  import {
    useAnnouncer,
    useCopy,
    useDebouncedValue,
    useDisclosure,
    useElementSize,
    useHotkey,
    useInteractOutside,
    useMediaQuery,
    useReducedMotion,
  } from '@umstack/svelte/hooks'
  import SvelteChatMessageExample from './SvelteChatMessageExample.svelte'
  import SvelteAppNavigationExample from './SvelteAppNavigationExample.svelte'
  import SvelteInteractionHooksExample from './SvelteInteractionHooksExample.svelte'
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
  import { moneyExample } from './money-example'
  import { naturalDateExample } from './natural-date-example'
  import { diffExample } from './diff-viewer-example-data'
  import { createSampleFiles } from './file-viewer-samples'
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

  let { kind }: { kind: CatalogKind } = $props()
  const smallDisplayTargets = fixedRelativeTargets()
  let countUpTarget = $state(12840)
  let meterUsage = $state(78)
  let settingsStatus = $state('Default settings active')
  const locale = getContentLocale()
  const orgDemo = orgChartData[locale]
  const flowDemo = flowDiagramData[locale]
  const compDemo = comparisonTableData[locale]
  const pivotDemo = pivotTableData[locale]
  const richDemo = richSelectData[locale]
  const areaDemo = areaControlsData[locale]
  const commentDemo = commentThreadData[locale]
  let comments = $state.raw(commentDemo.comments)
  const activityDemo = activityFeedData[locale]
  const seatDemo = seatMapData[locale]

  const tileStyle = 'padding:0.5rem 0.75rem;border:1px solid var(--um-default-200,#e4e4e7);border-radius:var(--um-radius-medium,8px)'
  const frameStyle = 'border:1px dashed var(--um-default-300,#d4d4d8);border-radius:var(--um-radius-medium,8px);padding:0.75rem'
  const fabStageStyle = 'position:relative;contain:layout;transform:translateZ(0);min-block-size:9.5rem;inline-size:100%;max-inline-size:24rem;border:1px dashed var(--um-default-300,#d4d4d8);border-radius:var(--um-radius-large,12px);padding:1rem;overflow:hidden'

  const aspectFrames = [
    { label: 'Svelte 16 / 9 thumbnail', ratio: '16 / 9', alt: 'Course catalog preview in 16 by 9 aspect ratio' },
    { label: 'Svelte 4 / 3 slide', ratio: '4 / 3', alt: 'Lecture slide preview in 4 by 3 aspect ratio' },
    { label: 'Svelte 1 / 1 square', ratio: 1, alt: 'Instructor portrait in square aspect ratio' },
  ]

  let result = $state('')
  let bannerDismissed = $state(false)
  let iconSize = $state(20)
  let bannerKey = $state(0)
  let fabCount = $state(0)
  let slideIndex = $state(0)
  let diffView: DiffViewerView = $state('split')
  const diff = diffExample()
  let fileIndex = $state(0)
  const sampleFiles = createSampleFiles()
  const scheduleLocale = getContentLocale()
  let scheduleEvents = $state(sampleScheduleEvents(scheduleLocale))
  const ttData = sampleTimetableData(scheduleLocale)
  let ttEntries = $state(ttData.entries)
  const ganttData = sampleGanttData(scheduleLocale)
  let ganttTasks = $state(ganttData.tasks)
  const plannerData = samplePlannerData(scheduleLocale)
  let plannerAllocations = $state(plannerData.allocations)
  let activeNav = $state('Courses')
  let calendarValue = $state(calendarRange.defaultValue)
  let accent = $state(defaultAccent)
  const maskCopy = maskedInputCopy()
  let iban = $state('')
  let ibanShown = $state('')
  let signature = $state('')
  const signatureTexts = signaturePadTexts()
  const mediaTexts = mediaFieldsTexts()
  const transferList = transferListExample()
  let enrolled = $state(transferList.enrolled)
  let phone = $state('')
  let phoneCountry = $state<string | undefined>('UA')
  const phoneExample = phoneExamples[getContentLocale()]
  const money = moneyExample()
  let price = $state(money.defaultPrice)
  let priceCurrency = $state(money.defaultCurrency)
  const naturalDate = naturalDateExample()
  let naturalDateValue = $state(naturalDate.defaultValue)
  const dateFields = dateFieldsExample()
  let monthValue = $state(dateFields.month.defaultValue)
  let weekValue = $state(dateFields.week.defaultValue)
  let durationValue = $state(dateFields.duration.defaultValue)
  let durationMinutes = $state<number | null>(90)
  let workingHoursValue = $state(dateFields.workingHours.defaultValue)
  let repeatRuleValue = $state(dateFields.repeatRule.defaultValue)
  let dateInputValue = $state(calendarRange.defaultValue)
  let selectedCities = $state<string[]>(['kyiv'])
  let audience = $state(defaultAudience)
  const loadGroups = createGroupLoader()
  let selectedFiles = $state(['week-1'])
  const loadArchive = createArchiveLoader()
  const boardTexts = taskTexts()
  let boardColumns = $state.raw(taskColumns())
  let boardStatus = $state(boardTexts.hint)
  async function saveBoard(move: KanbanMove) {
    boardStatus = boardTexts.saving
    const accepted = await saveTaskMove(move)
    if (accepted) boardColumns = moveKanbanCard(boardColumns, move)
    boardStatus = accepted ? boardTexts.saved : boardTexts.refused
  }
  let page = $state(1)
  let qrDownloads = $state(0)
  let galleryIndex = $state(0)
  let galleryOpen = $state(false)
  let comparePos = $state(50)
  let audioRate = $state(1)
  let audioMarker = $state('Introduction')
  let videoCaption = $state('English')
  let buttonClicks = $state(0)
  let buttonLoading = $state(false)
  let inputTitle = $state('Algorithms & Data Structures')
  let selectedCampus = $state('kyiv')
  let selectedCampusLabel = $state(campusOptions[0]!.label)
  let switchEnabled = $state(true)
  let activeTab = $state<string>(courseTabItems[0].id)
  let accordionCompact = $state(false)
  let alertToneIndex = $state(0)
  let alertTone = $derived(alertTones[alertToneIndex]!)
  let alertKey = $state(0)
  let alertDismissed = $state(false)
  let badgeUnread = $state(3)
  let sliderHours = $state(8)
  let progressValue = $state(60)
  let progressStriped = $state(false)

  function bindTabClicks(node: HTMLElement) {
    const handle = (event: MouseEvent) => {
      const key = (event.target as Element | null)?.closest<HTMLElement>('button[role="tab"][data-key]')?.dataset.key
      if (key) activeTab = key
    }
    node.addEventListener('click', handle)
    return () => node.removeEventListener('click', handle)
  }
  let paletteOpen = $state(false)
  let tourOpen = $state(false)
  const svelteTourSteps = tourSteps('svelte')
  const overlayData = overlayDemoData()
  let selCount = $state(2)
  let unsavedDirty = $state(true)
  let connStatus = $state<ConnectionStatus>('offline')
  let shortcutOpen = $state(false)
  let sessionOpen = $state(false)
  let cookieOpen = $state(false)
  let notifications = $state(overlayData.notifications.map((i) => ({ ...i })))
  let refreshCount = $state(0)

  let hookStatus = $state('Ready')
  let hookQuery = $state('')
  let wideBox = $state(false)
  let triggerEl: HTMLButtonElement | undefined = $state()
  let panelEl: HTMLDivElement | undefined = $state()

  const disclosure = useDisclosure({
    onOpenChange: (open) => {
      hookStatus = open ? 'Quick panel opened' : 'Quick panel closed'
    },
  })
  useHotkey(
    'mod+shift+e',
    () => {
      disclosure.toggle()
      hookStatus = $disclosure ? 'Opened via Mod+Shift+E' : 'Closed via Mod+Shift+E'
    },
    () => ({ disabled: kind !== 'hooks' }),
  )
  useInteractOutside(
    () => [panelEl, triggerEl],
    () => {
      disclosure.close()
      hookStatus = 'Closed on outside press'
    },
    () => ({ disabled: kind !== 'hooks' || !$disclosure }),
  )
  const clipboard = useCopy(
    () => inviteCode,
    () => ({
      disabled: kind !== 'hooks',
      onCopy: (text) => { hookStatus = `Copied ${text}` },
      onCopyError: () => { hookStatus = 'Could not copy. Select the text and copy it yourself.' },
    }),
  )
  const debouncedQuery = useDebouncedValue(() => hookQuery, 200)
  const boxSize = useElementSize()
  const announcer = useAnnouncer()
  const isWide = useMediaQuery('(min-width: 48rem)')
  const reducedMotion = useReducedMotion()


  const teEx = textEditorExample()
  let teValue = $state(teEx.defaultValue)
  const mdEx = markdownEditorExample()
  let mdValue = $state(mdEx.defaultValue)
  const cfEx = codeFieldExample()
  let cfValue = $state(cfEx.invalidJson)
  const fwEx = formWizardExample()
  let fwDone = $state('')

  function selectSection(name: string) {
    return (event: MouseEvent) => {
      event.preventDefault()
      activeNav = name
      result = `Active section: ${name}`
    }
  }
</script>

{#if kind === 'button'}
  <div style="display:grid;gap:0.75rem">
    <div style="display:flex;gap:0.5rem;flex-wrap:wrap;align-items:center">
      <Button type="button" color="primary" variant="solid" onclick={() => { buttonClicks++ }}>
        Save draft ({buttonClicks})
      </Button>
      <Button type="button" color="secondary" variant="bordered" loading={buttonLoading} onclick={() => { buttonLoading = !buttonLoading }}>
        {buttonLoading ? 'Syncing' : 'Toggle loading'}
      </Button>
      <Button
        type="button"
        color="default"
        variant="flat"
        onclick={() => {
          buttonClicks = 0
          buttonLoading = false
        }}
      >
        Reset
      </Button>
    </div>
    <output aria-live="polite">Svelte clicks: {buttonClicks} · Loading: {buttonLoading ? 'active' : 'idle'}</output>
  </div>
{:else if kind === 'input'}
  <div style="display:grid;gap:0.75rem;max-inline-size:24rem">
    <Input
      label="Svelte course title"
      placeholder="Enter a course title"
      description="Visible in the student syllabus."
      variant="bordered"
      clearable
      bind:value={inputTitle}
      onClear={() => { inputTitle = '' }}
    />
    <output aria-live="polite">Value: {inputTitle || 'empty'} ({inputTitle.length} chars)</output>
  </div>
{:else if kind === 'select'}
  <div style="display:grid;gap:0.75rem;max-inline-size:22rem">
    <Select
      label="Svelte campus"
      placeholder="Choose a campus"
      variant="bordered"
      options={campusOptions}
      bind:value={selectedCampus}
      clearable
      onSelectionChange={(nextValue, nextLabel) => {
        selectedCampus = nextValue
        selectedCampusLabel = nextLabel
      }}
    />
    <output aria-live="polite">
      Selected campus: {selectedCampus ? `${selectedCampusLabel} (${selectedCampus})` : 'none'}
    </output>
  </div>
{:else if kind === 'switch'}
  <div style="display:grid;gap:0.75rem">
    <Switch color="success" name="svelteNotifications" bind:checked={switchEnabled}>
      Enable Svelte course notifications
    </Switch>
    <output aria-live="polite">Notifications: {switchEnabled ? 'enabled' : 'paused'}</output>
  </div>
{:else if kind === 'tabs'}
  <div {@attach bindTabClicks} style="display:grid;gap:0.75rem;inline-size:100%;max-inline-size:32rem">
    <Tabs variant="underlined" color="primary">
      <TabList ariaLabel="Svelte course sections">
        {#each courseTabItems as tab (tab.id)}
          <Tab tabId={tab.id} selected={activeTab === tab.id}>{tab.label}</Tab>
        {/each}
      </TabList>
      {#each courseTabItems as tab (tab.id)}
        <TabPanel tabId={tab.id} hidden={activeTab !== tab.id}>
          <p style="margin:0.75rem 0 0">{tab.body}</p>
        </TabPanel>
      {/each}
    </Tabs>
    <output aria-live="polite">Active Svelte tab: {activeTab}</output>
  </div>
{:else if kind === 'accordion'}
  <div style="display:grid;gap:0.75rem;inline-size:100%;max-inline-size:32rem">
    <div>
      <Button type="button" size="sm" variant="bordered" onclick={() => { accordionCompact = !accordionCompact }}>
        {accordionCompact ? 'Standard spacing' : 'Compact spacing'}
      </Button>
    </div>
    <Accordion variant="splitted" selectionMode="single" compact={accordionCompact}>
      {#each courseFaqItems as faq, index (faq.key)}
        <AccordionItem title={faq.title} subtitle={faq.subtitle} defaultOpen={index === 0}>
          {faq.body}
        </AccordionItem>
      {/each}
    </Accordion>
    <output aria-live="polite">
      Svelte accordion density: {accordionCompact ? 'compact' : 'standard'} ({courseFaqItems.length} items)
    </output>
  </div>
{:else if kind === 'alert'}
  <div style="display:grid;gap:0.75rem;inline-size:100%;max-inline-size:34rem">
    <div style="display:flex;gap:0.5rem;flex-wrap:wrap">
      {#each alertTones as item, index (item.color)}
        <Button
          type="button"
          size="sm"
          color={item.color}
          variant={index === alertToneIndex ? 'solid' : 'bordered'}
          onclick={() => {
            alertToneIndex = index
            if (alertDismissed) {
              alertDismissed = false
              alertKey++
            }
          }}
        >
          {item.label}
        </Button>
      {/each}
    </div>
    {#if !alertDismissed}
      {#key alertKey}
        <Alert color={alertTone.color} variant="flat" title={alertTone.title} dismissible onDismiss={() => { alertDismissed = true }}>
          {alertTone.body}
        </Alert>
      {/key}
    {:else}
      <div>
        <Button
          type="button"
          size="sm"
          variant="flat"
          onclick={() => {
            alertDismissed = false
            alertKey++
          }}
        >
          Restore alert
        </Button>
      </div>
    {/if}
    <output aria-live="polite">
      Svelte alert: {alertDismissed ? 'dismissed' : `${alertTone.label} (${alertTone.title})`}
    </output>
  </div>
{:else if kind === 'badge'}
  <div style="display:grid;gap:0.75rem">
    <div style="display:flex;gap:1.25rem;align-items:center;flex-wrap:wrap">
      <Badge content={badgeUnread} color="danger" invisible={badgeUnread === 0}>
        <Button type="button" variant="flat" onclick={() => { badgeUnread++ }}>Inbox</Button>
      </Badge>
      <Badge dot color="success">
        <span style={tileStyle}>Live status</span>
      </Badge>
      <Button type="button" size="sm" variant="bordered" onclick={() => { badgeUnread++ }}>+1 unread</Button>
      <Button type="button" size="sm" variant="light" onclick={() => { badgeUnread = 0 }}>Mark read</Button>
    </div>
    <output aria-live="polite">Svelte unread notifications: {badgeUnread}</output>
  </div>
{:else if kind === 'slider'}
  <div style="display:grid;gap:0.75rem;max-inline-size:24rem">
    <Slider
      label="Svelte study hours per week"
      min={1}
      max={20}
      step={1}
      color="primary"
      showValue
      bind:value={sliderHours}
    />
    <output aria-live="polite">Target workload: {sliderHours} hours/week</output>
  </div>
{:else if kind === 'progress'}
  <div style="display:grid;gap:0.75rem;inline-size:100%;max-inline-size:28rem">
    <Progress
      label="Svelte course completion"
      value={progressValue}
      color={progressValue >= 100 ? 'success' : 'primary'}
      striped={progressStriped}
      showValueLabel
    />
    <div style="display:flex;gap:0.5rem;flex-wrap:wrap">
      <Button type="button" size="sm" variant="bordered" onclick={() => { progressValue = Math.max(0, progressValue - 10) }}>-10%</Button>
      <Button type="button" size="sm" color="primary" variant="flat" onclick={() => { progressValue = Math.min(100, progressValue + 10) }}>+10%</Button>
      <Button type="button" size="sm" variant="light" onclick={() => { progressStriped = !progressStriped }}>
        {progressStriped ? 'Solid bar' : 'Striped bar'}
      </Button>
    </div>
    <output aria-live="polite">
      Svelte progress: {progressValue}% ({progressStriped ? 'striped' : 'solid'})
    </output>
  </div>
{:else if kind === 'stack'}
  <div style="display:grid;gap:1rem">
    <section>
      <p>Svelte vertical stack</p>
      <Stack gap={12}>
        {#each courses as course (course)}
          <div style={tileStyle}>{course}</div>
        {/each}
      </Stack>
    </section>
    <section>
      <p>Svelte horizontal wrapped stack</p>
      <Stack direction="horizontal" gap={8} align="center" justify="between" wrap>
        {#each courses as course (course)}
          <div style={tileStyle}>{course}</div>
        {/each}
      </Stack>
    </section>
    <output aria-live="polite">Showing {courses.length} courses in 2 stack layouts</output>
  </div>
{:else if kind === 'grid'}
  <div style="display:grid;gap:1rem">
    <section>
      <p>Svelte fixed 2-column grid</p>
      <Grid columns={2} gap={12}>
        {#each courses as course (course)}
          <div style={tileStyle}>{course}</div>
        {/each}
      </Grid>
    </section>
    <section>
      <p>Svelte auto-fit grid (min 150px)</p>
      <Grid minItemWidth={150} gap={12}>
        {#each courses as course (course)}
          <div style={tileStyle}>{course}</div>
        {/each}
      </Grid>
    </section>
    <output aria-live="polite">Showing {courses.length} courses in fixed and auto-fit grids</output>
  </div>
{:else if kind === 'container'}
  <div style="display:grid;gap:1rem">
    <section style={frameStyle}>
      <p>Svelte small container</p>
      <Container size="sm">
        <div style={tileStyle}>{courses.join(' · ')}</div>
      </Container>
    </section>
    <section style={frameStyle}>
      <p>Svelte medium flush container</p>
      <Container size="md" flush>
        <div style={tileStyle}>{courses[0]} &amp; {courses[1]} (flush inline edges)</div>
      </Container>
    </section>
    <output aria-live="polite">Rendered small and medium flush containers</output>
  </div>
{:else if kind === 'aspect-ratio'}
  <div style="display:grid;gap:0.75rem">
    <Grid minItemWidth={160} gap={12}>
      {#each aspectFrames as frame (frame.label)}
        <figure style="margin:0;display:grid;gap:0.375rem">
          <figcaption>{frame.label}</figcaption>
          <AspectRatio ratio={frame.ratio}>
            <img src="/avatar-demo.svg" alt={frame.alt} />
          </AspectRatio>
        </figure>
      {/each}
    </Grid>
    <output aria-live="polite">Rendered 16/9, 4/3, and 1/1 aspect ratios</output>
  </div>
{:else if kind === 'icons'}
  <div style="display:flex;flex-wrap:wrap;gap:1rem;align-items:center">
    <span><span {@attach umIcon({ icon: iconCheck, size: iconSize })}></span> Saved</span>
    <span {@attach umIcon({ icon: iconInfo, size: iconSize, label: 'Svelte information' })}></span>
    <span dir="rtl" {@attach umIcon({ icon: iconChevronRight, size: iconSize })}></span>
    <button type="button" onclick={() => { iconSize = iconSize === 20 ? 32 : 20 }}>Change icon size</button>
  </div>
{:else if kind === 'timeline'}
  <div style="display:grid;gap:0.75rem;max-inline-size:28rem">
    <p>Svelte course milestones</p>
    <Timeline label="Svelte course milestones">
      {#each milestones as item, index (item.title)}
        <TimelineItem title={item.title} time={item.time} color={item.color} current={index === 1}>
          {item.description}
        </TimelineItem>
      {/each}
    </Timeline>
    <output aria-live="polite">Current milestone: {milestones[1].title}</output>
  </div>
{:else if kind === 'line-chart'}
  <div style="display:grid;gap:2rem">
    <LineChart {...enrollment} />
    <LineChart {...enrollmentChange} />
  </div>
{:else if kind === 'bar-chart'}
  <div style="display:grid;gap:2rem">
    <BarChart {...revenue} />
    <BarChart {...revenueStacked} />
    <BarChart {...revenueShare} />
  </div>
{:else if kind === 'area-chart'}
  <AreaChart {...trafficArea} />
{:else if kind === 'combo-chart'}
  <ComboChart {...ordersCombo} />
{:else if kind === 'small-multiples'}
  <SmallMultiples {...regionalMultiples} />
{:else if kind === 'donut-chart'}
  <DonutChart {...workload} />
{:else if kind === 'sparkline'}
  <Sparkline {...applications} dataTable />
{:else if kind === 'heatmap'}
  <Heatmap {...roomLoad} />
{:else if kind === 'calendar-heatmap'}
  <CalendarHeatmap {...libraryVisits} />
{:else if kind === 'histogram'}
  <Histogram {...examScoresData} />
{:else if kind === 'scatter-chart'}
  <ScatterChart {...studyScatterData} />
{:else if kind === 'gauge'}
  <Gauge {...serverLoadGaugeData} />
{:else if kind === 'funnel-chart'}
  <FunnelChart {...admissionsFunnelData} />
{:else if kind === 'treemap'}
  <Treemap {...budgetTreemapData} />
{:else if kind === 'radar-chart'}
  <RadarChart {...supplierRadarData} />
{:else if kind === 'sankey-chart'}
  <SankeyChart {...applicantFlowData} />
{:else if kind === 'candlestick-chart'}
  <CandlestickChart {...sharePriceData} />
{:else if kind === 'sunburst-chart'}
  <SunburstChart {...universitySpendingData} />
{:else if kind === 'live-chart'}
  <LiveChart {...apiLatencyLiveData} />
{:else if kind === 'interactive-chart'}
  <InteractiveChart {...yearlyApplications} />
{:else if kind === 'key-value'}
  <div style="display:grid;gap:0.75rem;max-inline-size:28rem">
    <p>Svelte course metadata</p>
    <KeyValue divided>
      {#each courseDetails as detail (detail.label)}
        <KeyValueItem label={detail.label}>{detail.value}</KeyValueItem>
      {/each}
    </KeyValue>
    <output aria-live="polite">{courseDetails.length} course details listed</output>
  </div>
{:else if kind === 'banner'}
  <div style="display:grid;gap:0.75rem;max-inline-size:32rem">
    <p>Svelte enrollment banner</p>
    {#key bannerKey}
      <Banner
        label="Svelte enrollment notice"
        color="warning"
        dismissible
        closeLabel="Dismiss Svelte notice"
        onDismiss={() => {
          bannerDismissed = true
          result = 'Banner dismissed'
        }}
      >
        Fall semester enrollment closes Friday.
        {#snippet actions()}
          <button
            type="button"
            onclick={() => {
              result = 'Action clicked: Review schedule'
            }}
          >Review schedule</button>
        {/snippet}
      </Banner>
    {/key}
    {#if bannerDismissed}
      <button
        type="button"
        style="justify-self:start"
        onclick={() => {
          bannerDismissed = false
          bannerKey++
          result = 'Banner restored'
        }}
      >Restore banner</button>
    {/if}
    <output aria-live="polite">{result || 'Banner visible'}</output>
  </div>
{:else if kind === 'chat-message'}
  <SvelteChatMessageExample />
{:else if kind === 'carousel'}
  <div style="display:grid;gap:0.75rem;inline-size:100%">
    <Carousel label="Svelte courses" slidesPerView={2} index={slideIndex} onIndexChange={(next) => { slideIndex = next }}>
      {#each courses as course (course)}
        <CarouselSlide label={course}><div style={tileStyle}>{course}</div></CarouselSlide>
      {/each}
    </Carousel>
    <output>First visible course: {courses[slideIndex]}</output>
  </div>
{:else if kind === 'diff-viewer'}
  <div style="display:grid;gap:0.75rem;inline-size:100%">
    <DiffViewer
      label={`Svelte: ${diff.name}`}
      oldText={diff.oldText}
      newText={diff.newText}
      labels={diff.labels}
      view={diffView}
      onViewChange={(next) => { diffView = next }}
    />
    <output>view: {diffView}</output>
  </div>
{:else if kind === 'file-viewer'}
  <div style="display:grid;gap:0.75rem;inline-size:100%">
    <FileViewer label="Svelte course attachments" files={sampleFiles} index={fileIndex} onIndexChange={(next) => { fileIndex = next }} />
    <output>Showing file {fileIndex + 1}</output>
  </div>
{:else if kind === 'relative-time'}
  <div style="display:flex;flex-wrap:wrap;gap:1rem;align-items:center">
    <RelativeTime value={smallDisplayTargets.fiveMinutesAgo} locale="en" />
    <RelativeTime value={smallDisplayTargets.fiveMinutesAgo} locale="uk" numeric="always" />
    <RelativeTime value={smallDisplayTargets.inThreeDays} locale="en" />
  </div>
{:else if kind === 'countdown'}
  <Countdown target={smallDisplayTargets.deadlineSoon} variant="cards" locale="en" />
{:else if kind === 'count-up'}
  <div style="display:flex;flex-wrap:wrap;gap:0.75rem;align-items:center">
    <strong style="font-size:1.5rem"><CountUp value={countUpTarget} locale="en-US" prefix="$" /></strong>
    <button type="button" onclick={() => { countUpTarget = countUpTarget === 12840 ? 24500 : 12840 }}>Change target</button>
  </div>
{:else if kind === 'meter'}
  <div style="display:grid;gap:0.75rem;inline-size:100%">
    <Meter label="Course storage" value={meterUsage} min={0} max={100} low={60} high={85} optimum={20} valueLabel={`${meterUsage} GB / 100 GB`} />
    <button type="button" style="justify-self:start" onclick={() => { meterUsage = meterUsage === 78 ? 92 : meterUsage === 92 ? 36 : 78 }}>Cycle usage</button>
  </div>
{:else if kind === 'status-dot'}
  <div style="display:flex;flex-wrap:wrap;gap:1rem;align-items:center">
    <StatusDot status="online" label="Online" pulse />
    <StatusDot status="busy" label="In class" />
    <StatusDot status="away" label="Away" />
    <StatusDot status="offline" label="Offline" />
  </div>
{:else if kind === 'reaction-bar'}
  <ReactionBar defaultReactions={sampleReactions} availableReactions={availableReactionOptions} />
{:else if kind === 'result-page'}
  <ResultPage status="success" variant="card" size="compact" title="Grades published" description="Students can now view their final scores.">
    <button type="button">View gradebook</button>
  </ResultPage>
{:else if kind === 'error-page'}
  <ErrorPage code="404" variant="card" size="compact" referenceId="REQ-2026-404">
    <button type="button">Back to courses</button>
  </ErrorPage>
{:else if kind === 'settings-list'}
  <div style="display:grid;gap:0.5rem;inline-size:100%">
    <SettingsList title="Notifications" items={sampleSettingsItems} onItemChange={(id, checked) => { settingsStatus = `${id}: ${checked ? 'on' : 'off'}` }} />
    <output aria-live="polite" style="font-size:0.875rem">{settingsStatus}</output>
  </div>
{:else if kind === 'watermark'}
  <Watermark text={['CONFIDENTIAL', 'olena@umstack.edu']} opacity={0.18}>
    <div style="padding:1.5rem;border:1px solid var(--um-divider);border-radius:var(--um-radius-medium)">
      <p style="margin:0">Internal exam draft. The watermark is a reminder, not copy protection.</p>
    </div>
  </Watermark>
{:else if kind === 'qr-code'}
  <div style="display:grid;gap:0.75rem;justify-items:start">
    <QrCode value={qrSampleUrl} label="Svelte course QR" caption="Course invite link" showDownload onDownload={() => { qrDownloads++ }} />
    <output>Downloads triggered: {qrDownloads}</output>
  </div>
{:else if kind === 'image-gallery'}
  <div style="display:grid;gap:0.75rem;inline-size:100%">
    <ImageGallery label="Svelte campus photos" items={campusGalleryItems} index={galleryIndex} open={galleryOpen} onIndexChange={(next) => { galleryIndex = next }} onOpenChange={(next) => { galleryOpen = next }} />
    <output>Active image: {galleryIndex + 1} ({galleryOpen ? 'open' : 'closed'})</output>
  </div>
{:else if kind === 'image-compare'}
  <div style="display:grid;gap:0.75rem;inline-size:100%;max-inline-size:36rem">
    <ImageCompare {...compareDemo} label="Svelte room comparison" position={comparePos} onPositionChange={(next) => { comparePos = next }} />
    <output>Split position: {comparePos}%</output>
  </div>
{:else if kind === 'audio-player'}
  <div style="display:grid;gap:0.75rem;inline-size:100%;max-inline-size:38rem">
    <AudioPlayer
      src="/media/demo-lecture.wav"
      title="Svelte: Linear Algebra — Audio Notes"
      subtitle="Prof. Olena Koval"
      duration={9}
      playbackRate={audioRate}
      markers={lectureMarkers}
      onPlaybackRateChange={(next) => { audioRate = next }}
      onMarkerSelect={(marker) => { audioMarker = marker.label }}
    />
    <output>Speed: {audioRate}× · Section: {audioMarker}</output>
  </div>
{:else if kind === 'video-player'}
  <div style="display:grid;gap:0.75rem;inline-size:100%;max-inline-size:40rem">
    <VideoPlayer
      src="/media/demo-video.mp4"
      poster="/media/video-poster.svg"
      title="Svelte: Linear Algebra — Week 1"
      duration={9}
      tracks={videoCaptionTracks}
      showTranscript
      onCaptionsChange={(enabled, track) => { videoCaption = enabled && track ? track.label : 'Off' }}
    />
    <output>Captions: {videoCaption}</output>
  </div>
{:else if kind === 'org-chart'}
  <OrgChart label={orgDemo.label} labels={orgDemo.labels} items={orgDemo.items} searchable />
{:else if kind === 'flow-diagram'}
  <FlowDiagram label={flowDemo.label} labels={flowDemo.labels} nodes={flowDemo.nodes} edges={flowDemo.edges} defaultSelectedNodeId="legal" />
{:else if kind === 'comparison-table'}
  <ComparisonTable label={compDemo.label} labels={compDemo.labels} columns={compDemo.columns} rows={compDemo.rows} collapsibleGroups />
{:else if kind === 'pivot-table'}
  <PivotTable label={pivotDemo.label} labels={pivotDemo.labels} data={pivotDemo.data} rows={pivotDemo.rows} columns={pivotDemo.columns} valueField={pivotDemo.valueField} locale={pivotDemo.locale} />
{:else if kind === 'virtual-table'}
  <VirtualTable {...virtualTableData(locale)} selectionMode="multiple" maxHeight={320} />
{:else if kind === 'context-menu'}
  <ContextMenu label={areaDemo.menu.label} items={areaDemo.menu.items}><p>{areaDemo.menu.hint}</p><button type="button">{areaDemo.menu.files[0]}</button></ContextMenu>
{:else if kind === 'hover-card'}
  <p>{areaDemo.card.before} <HoverCard label={areaDemo.card.label}><a href="#hover-card">{areaDemo.card.name}</a>{#snippet content()}<span>{areaDemo.card.role}. {areaDemo.card.place}.</span>{/snippet}</HoverCard></p>
{:else if kind === 'menubar'}
  <Menubar {...areaDemo.menubar} />
{:else if kind === 'range-slider'}
  <RangeSlider {...areaDemo.range} max={5000} step={100} defaultValue={[1000, 3000]} showValue />
{:else if kind === 'editable-text'}
  <EditableText label={areaDemo.editable.label} description={areaDemo.editable.description} defaultValue={areaDemo.editable.value} required onSave={value => saveCourseName(locale, value)} />
{:else if kind === 'splitter'}
  <Splitter label={areaDemo.splitter.label} defaultSize={35} collapsible>
    {#snippet start()}<strong>{areaDemo.splitter.courses.join(', ')}</strong>{/snippet}
    {#snippet end()}<p>{areaDemo.splitter.text}</p>{/snippet}
  </Splitter>
{:else if kind === 'rich-select'}
  <RichSelect label={richDemo.label} description={richDemo.description} placeholder={richDemo.placeholder} options={richDemo.options} searchable clearable />
{:else if kind === 'comment-thread'}
  <CommentThread
    label={commentDemo.label}
    labels={commentDemo.labels}
    {comments}
    onReply={({ parentId, body }) => { comments = addComment(comments, parentId, body, locale) }}
    onDelete={id => { comments = removeComment(comments, id) }}
  />
{:else if kind === 'activity-feed'}
  <ActivityFeed label={activityDemo.label} labels={activityDemo.labels} items={activityDemo.items} filterable typeLabels={activityDemo.typeLabels} />
{:else if kind === 'seat-map'}
  <SeatMap label={seatDemo.label} labels={seatDemo.labels} stageLabel={seatDemo.stageLabel} items={seatDemo.items} defaultSelectedIds={['a1']} />
{:else if kind === 'json-viewer'}
  <JsonViewer label="Svelte API response" value={sampleJsonPayload} defaultExpandDepth={2} />
{:else if kind === 'log-viewer'}
  <LogViewer label="Svelte server logs" entries={sampleLogEntries} />
{:else if kind === 'code-block'}
  <CodeBlock label="Svelte code block" title="release-notes.ts" language="ts" code={sampleCodeSnippet} markedLines="4-5" />
{:else if kind === 'markdown-viewer'}
  <MarkdownViewer label="Svelte safe Markdown" content={sampleMarkdownContent} headingOffset={2} openLinksInNewTab />
{:else if kind === 'formula-viewer'}
  <FormulaViewer label="Svelte quadratic formula" formula={sampleFormulaQuadratic} showCopyButton showSourceToggle />
{:else if kind === 'expandable-text'}
  <ExpandableText label="Svelte syllabus" text={sampleLongTextEn} maxChars={140} />
{:else if kind === 'event-calendar'}
  <EventCalendar
    label="Svelte event calendar"
    events={scheduleEvents}
    defaultView="week"
    defaultDate={scheduleAnchorDate}
    today={scheduleAnchorDate}
    locale={scheduleLocale === 'uk' ? 'uk-UA' : 'en-US'}
    timeZone="Europe/Kyiv"
    startHour={8}
    endHour={24}
    labels={eventCalendarLocaleLabels(scheduleLocale)}
    onEventMove={(move) => { scheduleEvents = moveScheduleEvent(scheduleEvents, move.eventId, move) }}
  />
{:else if kind === 'timetable'}
  <Timetable
    label="Svelte timetable"
    days={ttData.days}
    periods={ttData.periods}
    entries={ttEntries}
    labels={ttData.labels}
    onEntryMove={(move) => { ttEntries = moveTimetableEntry(ttEntries, move) }}
  />
{:else if kind === 'agenda-list'}
  <AgendaList
    label="Svelte agenda list"
    events={scheduleEvents}
    today={scheduleAnchorDate}
    locale={scheduleLocale === 'uk' ? 'uk-UA' : 'en-US'}
    timeZone="Europe/Kyiv"
    labels={agendaLocaleLabels(scheduleLocale)}
    onEventMove={(move) => { scheduleEvents = moveScheduleEvent(scheduleEvents, move.eventId, move) }}
  />
{:else if kind === 'gantt-chart'}
  <GanttChart
    label="Svelte Gantt chart"
    tasks={ganttTasks}
    today="2026-09-08"
    locale={scheduleLocale === 'uk' ? 'uk-UA' : 'en-US'}
    labels={ganttData.labels}
    onTaskChange={(change) => { ganttTasks = updateGanttTask(ganttTasks, change) }}
  />
{:else if kind === 'resource-planner'}
  <ResourcePlanner
    label="Svelte resource planner"
    resources={plannerData.resources}
    allocations={plannerAllocations}
    defaultView="day"
    defaultDate={scheduleAnchorDate}
    today={scheduleAnchorDate}
    locale={scheduleLocale === 'uk' ? 'uk-UA' : 'en-US'}
    timeZone="Europe/Kyiv"
    startHour={8}
    endHour={18}
    labels={plannerData.labels}
    onAllocationMove={(move) => { plannerAllocations = moveResourceAllocation(plannerAllocations, move) }}
  />
{:else if kind === 'floating-action'}
  <div style="display:grid;gap:0.75rem">
    <div style={fabStageStyle}>
      <p style="margin:0">Svelte contained floating action</p>
      <FloatingAction
        label="Add course"
        extended
        placement="bottom-end"
        color="primary"
        onclick={() => {
          fabCount++
          result = `Add course triggered (${fabCount})`
        }}
      >
        {#snippet icon()}+{/snippet}
      </FloatingAction>
    </div>
    <output aria-live="polite">{result || 'Actions triggered: 0'}</output>
  </div>
{:else if kind === 'sidebar-nav'}
  <div style="display:grid;gap:0.75rem;max-inline-size:18rem">
    <div style={frameStyle}>
      <SidebarNav label="Svelte course workspace" collapsible>
        <SidebarNavGroup title="Curriculum" defaultOpen>
          <NavLink
            href="#/components/sidebar-nav"
            active={activeNav === 'Courses'}
            onClick={selectSection('Courses')}
          >Courses</NavLink>
          <NavLink
            href="#/components/sidebar-nav"
            active={activeNav === 'Syllabus'}
            onClick={selectSection('Syllabus')}
          >Syllabus</NavLink>
        </SidebarNavGroup>
        <SidebarNavGroup title="Administration">
          <NavLink
            href="#/components/sidebar-nav"
            active={activeNav === 'Enrollment'}
            onClick={selectSection('Enrollment')}
          >Enrollment</NavLink>
          <NavLink
            href="#/components/sidebar-nav"
            active={activeNav === 'Archive'}
            onClick={selectSection('Archive')}
          >Archive</NavLink>
        </SidebarNavGroup>
      </SidebarNav>
    </div>
    <output aria-live="polite">{result || `Active section: ${activeNav}`}</output>
  </div>
{:else if kind === 'calendar'}
  <div style="display:grid;gap:0.75rem">
    <Calendar
      label="Svelte course calendar"
      value={calendarValue}
      locale={calendarRange.locale}
      min={calendarRange.min}
      max={calendarRange.max}
      description="Select a date between Sep 7 and Oct 30, 2026."
      onValueChange={(next) => {
        calendarValue = next
        result = `Selected date: ${next}`
      }}
    />
    <output aria-live="polite">{result || `Selected date: ${calendarValue}`}</output>
  </div>
{:else if kind === 'color-picker'}
  <div style="display:grid;gap:0.75rem;max-inline-size:22rem">
    <form
      style="display:grid;gap:0.75rem"
      onsubmit={(event) => {
        event.preventDefault()
        const submitted = new FormData(event.currentTarget).get('accent')
        result = `Submitted FormData: ${String(submitted || 'empty')}`
      }}
      onreset={() => {
        accent = defaultAccent
        result = `Reset color: ${defaultAccent}`
      }}
    >
      <ColorPicker
        name="accent"
        label="Svelte course color"
        description="Pick a swatch, open the picker, or type a color."
        value={accent}
        alpha
        required
        swatches={accentSwatches}
        onValueChange={(next) => {
          accent = next
          result = `Value: ${next || 'empty'}`
        }}
      />
      <div style="display:flex;gap:0.5rem">
        <button type="submit">Submit color</button>
        <button type="reset">Reset color</button>
      </div>
    </form>
    <output aria-live="polite">{result || `Value: ${accent}`}</output>
  </div>
{:else if kind === 'masked-input'}
  <form
    style="display:grid;gap:0.75rem;max-inline-size:26rem"
    onsubmit={(event) => {
      event.preventDefault()
      result = `${maskCopy.sent}: ${rawText(new FormData(event.currentTarget).get('iban'))}`
    }}
    onreset={() => { iban = ibanShown = result = '' }}
  >
    <MaskedInput
      mask="iban"
      name="iban"
      label={`Svelte: ${maskCopy.iban}`}
      description={maskCopy.ibanHelp}
      incompleteMessage={maskCopy.ibanShort}
      required
      value={iban}
      onValueChange={(next, details) => {
        iban = next
        ibanShown = details.masked
      }}
    />
    <div style="display:flex;gap:0.5rem">
      <button type="submit">{maskCopy.save}</button>
      <button type="reset">{maskCopy.reset}</button>
    </div>
    <p role="status" style="margin:0">{maskCopy.shown}: {rawText(ibanShown)} · {maskCopy.raw}: {rawText(iban)} · {result || maskCopy.nothing}</p>
  </form>
{:else if kind === 'signature-pad'}
  <div style="display:grid;gap:0.75rem;max-inline-size:30rem">
    <form
      style="display:grid;gap:0.75rem"
      onsubmit={(event) => {
        event.preventDefault()
        result = signatureTexts.describe(new FormData(event.currentTarget).get('signature'))
      }}
      onreset={() => {
        signature = ''
        result = ''
      }}
    >
      <SignaturePad
        name="signature"
        label={`${signatureTexts.label} (Svelte)`}
        description={signatureTexts.description}
        labels={signatureTexts.labels}
        required
        value={signature}
        onValueChange={(next) => { signature = next }}
      />
      <div style="display:flex;flex-wrap:wrap;gap:0.5rem">
        <button type="submit">{signatureTexts.submit}</button>
        <button type="reset">{signatureTexts.reset}</button>
      </div>
    </form>
    <output aria-live="polite">{result || signatureTexts.describe(signature)}</output>
  </div>
{:else if kind === 'phone-field'}
  <div style="display:grid;gap:0.75rem;max-inline-size:22rem">
    <form
      style="display:grid;gap:0.75rem"
      onsubmit={(event) => {
        event.preventDefault()
        result = String(new FormData(event.currentTarget).get('phone'))
      }}
      onreset={() => {
        phone = ''
        phoneCountry = 'UA'
        result = ''
      }}
    >
      <PhoneField
        name="phone"
        label={`Svelte: ${phoneExample.label}`}
        description={phoneExample.description}
        locale={phoneExample.locale}
        labels={phoneExample.labels}
        defaultCountry="UA"
        value={phone}
        required
        onValueChange={(next) => { phone = next }}
        onCountryChange={(next) => { phoneCountry = next }}
      />
      <div style="display:flex;gap:0.5rem">
        <button type="submit">{phoneExample.submit}</button>
        <button type="reset">{phoneExample.reset}</button>
      </div>
    </form>
    <output aria-live="polite">{phoneCountry}: {phone || '—'} · FormData: {result || '—'}</output>
  </div>
{:else if kind === 'money-field'}
  <form
    style="display:grid;gap:0.75rem;max-inline-size:22rem"
    onsubmit={(event) => {
      event.preventDefault()
      result = money.describeSubmission(event.currentTarget)
    }}
    onreset={() => {
      price = money.defaultPrice
      priceCurrency = money.defaultCurrency
      result = ''
    }}
  >
    <MoneyField
      name="price"
      currencyName="currency"
      label={`Svelte: ${money.price}`}
      description={money.priceHelp}
      locale={money.locale}
      labels={money.labels}
      currencies={money.currencies}
      value={price}
      currency={priceCurrency}
      required
      onValueChange={(next) => { price = next }}
      onCurrencyChange={(next) => { priceCurrency = next }}
    />
    <div style="display:flex;gap:0.5rem">
      <button type="submit">{money.submit}</button>
      <button type="reset">{money.reset}</button>
    </div>
    <!-- Not an output element: a form reset replaces its text node, and later updates would be lost. -->
    <p role="status" style="margin:0">{result || money.describe(price, priceCurrency)}</p>
  </form>
{:else if kind === 'natural-date-input'}
  <form
    style="display:grid;gap:0.75rem;max-inline-size:26rem"
    onsubmit={(event) => {
      event.preventDefault()
      result = naturalDate.describeSubmission(event.currentTarget)
    }}
    onreset={() => {
      naturalDateValue = naturalDate.defaultValue
      result = ''
    }}
  >
    <NaturalDateInput
      name="deadline"
      label={`Svelte: ${naturalDate.label}`}
      placeholder={naturalDate.placeholder}
      description={naturalDate.description}
      locale={naturalDate.locale}
      referenceDate={naturalDate.referenceDate}
      labels={naturalDate.labels}
      value={naturalDateValue}
      clearable
      required
      onValueChange={(next) => { naturalDateValue = next }}
    />
    <div style="display:flex;gap:0.5rem">
      <button type="submit">{naturalDate.submit}</button>
      <button type="reset">{naturalDate.reset}</button>
    </div>
    <p role="status" style="margin:0">{result || naturalDate.describe(naturalDateValue)}</p>
  </form>
{:else if kind === 'date-input'}
  <div style="display:grid;gap:0.75rem;max-inline-size:22rem">
    <form
      style="display:grid;gap:0.75rem"
      onsubmit={(event) => {
        event.preventDefault()
        const submitted = new FormData(event.currentTarget).get('courseDate')
        result = `Submitted FormData: ${String(submitted || 'empty')}`
      }}
      onreset={() => {
        dateInputValue = calendarRange.defaultValue
        result = `Reset date: ${calendarRange.defaultValue}`
      }}
    >
      <DateInput
        name="courseDate"
        label="Svelte start date"
        value={dateInputValue}
        locale={calendarRange.locale}
        min={calendarRange.min}
        max={calendarRange.max}
        clearable
        description="Choose a date between Sep 7 and Oct 30, 2026."
        onValueChange={(next) => {
          dateInputValue = next
          result = `Value: ${next || 'empty'}`
        }}
      />
      <div style="display:flex;gap:0.5rem">
        <button type="submit">Submit date</button>
        <button type="reset">Reset date</button>
      </div>
    </form>
    <output aria-live="polite">{result || `Value: ${dateInputValue}`}</output>
  </div>
{:else if kind === 'multi-autocomplete'}
  <div style="display:grid;gap:0.75rem;max-inline-size:22rem">
    <MultiAutocomplete
      items={cities}
      value={selectedCities}
      label="Svelte study cities"
      placeholder="Filter cities"
      description="Choose one or more campuses."
      clearable
      onSelectionChange={(keys) => {
        selectedCities = keys
        result = `Selected: ${keys.join(', ') || 'none'}`
      }}
    />
    <output aria-live="polite">{result || `Selected: ${selectedCities.join(', ')}`}</output>
  </div>
{:else if kind === 'product-tour'}
  <div style="display:grid;gap:0.75rem;justify-items:start">
    <button type="button" onclick={() => { tourOpen = true }}>Start the Svelte tour</button>
    <div style="display:flex;flex-wrap:wrap;gap:0.5rem">
      <input id="tour-svelte-search" type="search" aria-label="Search Svelte courses" />
      <button type="button" id="tour-svelte-filter">Filter</button>
      <button type="button" id="tour-svelte-create">New course</button>
    </div>
    <ProductTour
      steps={svelteTourSteps}
      version="2026-12"
      bind:open={tourOpen}
      onEnd={({ reason, version }) => { result = `Seen version ${version} (${reason})` }}
    />
    <output aria-live="polite">{result || 'Not seen yet'}</output>
  </div>
{:else if kind === 'feature-hint'}
  <div>
    <button type="button" id="hint-svelte" onclick={() => { tourOpen = true }}>Export from Svelte</button>
    <FeatureHint {...exportHint} target="#hint-svelte" bind:open={tourOpen} />
  </div>
{:else if kind === 'command-palette'}
  <div style="display:grid;gap:0.75rem;justify-items:start">
    <button type="button" aria-haspopup="dialog" onclick={() => { paletteOpen = true }}>Open Svelte commands</button>
    <CommandPalette
      label="Svelte course commands"
      items={commands}
      showRecent
      allowFavorites
      bind:open={paletteOpen}
      onAction={(_, item) => { result = `Ran: ${item.label}` }}
    />
    <output aria-live="polite">{result || 'No command yet'}</output>
  </div>
{:else if kind === 'transfer-list'}
  <form
    style="display:grid;gap:0.75rem;inline-size:100%"
    onsubmit={(event) => {
      event.preventDefault()
      result = `${transferList.text.saved}: ${new FormData(event.currentTarget).getAll('students').join(', ')}`
    }}
    onreset={() => {
      enrolled = transferList.enrolled
      result = ''
    }}
  >
    <TransferList
      label={`Svelte: ${transferList.text.students}`}
      name="students"
      items={transferList.students}
      labels={transferList.labels}
      required
      reorderable
      value={enrolled}
      onValueChange={(next) => { enrolled = next }}
    />
    <div style="display:flex;gap:0.5rem">
      <button type="submit">{transferList.text.save}</button>
      <button type="reset">{transferList.text.reset}</button>
    </div>
    <p role="status" style="margin:0">{result}</p>
  </form>
{:else if kind === 'tree-select'}
  <div style="display:grid;gap:0.75rem;max-inline-size:22rem">
    <form
      style="display:grid;gap:0.75rem"
      onsubmit={(event) => {
        event.preventDefault()
        result = `Submitted: ${new FormData(event.currentTarget).getAll('audience').join(', ')}`
      }}
      onreset={() => {
        audience = defaultAudience
        result = 'Reset'
      }}
    >
      <TreeSelect
        name="audience"
        label="Svelte course audience"
        items={facultyTree}
        selectionMode="multiple"
        searchable
        clearable
        required
        loadChildren={loadGroups}
        bind:selectedKeys={audience}
      />
      <div style="display:flex;gap:0.5rem">
        <button type="submit">Submit audience</button>
        <button type="reset">Reset audience</button>
      </div>
    </form>
    <output aria-live="polite">Value: {audience.join(', ') || 'empty'}; {result || 'Not submitted yet'}</output>
  </div>
{:else if kind === 'kanban'}
  <div style="display:grid;gap:0.75rem;min-inline-size:0">
    <Kanban label={`Svelte: ${boardTexts.name}`} columns={boardColumns} labels={taskLabels()} onMove={saveBoard} />
    <output>{boardStatus}</output>
  </div>
{:else if kind === 'tree-view'}
  <div style="display:grid;gap:0.75rem;max-inline-size:24rem">
    <TreeView
      label="Svelte course files"
      items={courseTree}
      defaultExpandedKeys={['lessons']}
      selectionMode="multiple"
      loadChildren={loadArchive}
      bind:selectedKeys={selectedFiles}
    />
    <output aria-live="polite">Selected: {selectedFiles.join(', ') || 'none'}</output>
  </div>
{:else if kind === 'checkbox-group'}
  <div style="display:grid;gap:0.75rem">
    <form
      style="display:grid;gap:0.75rem"
      onsubmit={(event) => {
        event.preventDefault()
        const values = new FormData(event.currentTarget).getAll('cities')
        result = `Submitted: ${values.join(', ') || 'none'}`
      }}
      onreset={() => {
        result = 'Form reset'
      }}
    >
      <CheckboxGroup
        name="cities"
        label="Svelte required cities"
        defaultValue={['kyiv']}
        required
        description="Select at least one city."
      >
        {#each cities as city (city.value)}
          <Checkbox value={city.value}>{city.label}</Checkbox>
        {/each}
      </CheckboxGroup>
      <div style="display:flex;gap:0.5rem">
        <button type="submit">Submit cities</button>
        <button type="reset">Reset cities</button>
      </div>
    </form>
    <output aria-live="polite">{result || 'Not submitted yet'}</output>
  </div>
{:else if kind === 'pagination'}
  <div style="display:grid;gap:0.75rem">
    <Pagination
      label="Svelte pages"
      total={12}
      {page}
      showControls
      onPageChange={(next) => {
        page = next
        result = `Page ${next} of 12`
      }}
    />
    <output aria-live="polite">{result || `Page ${page} of 12`}</output>
  </div>
{:else if kind === 'hooks'}
  <div style="display:grid;gap:0.75rem;max-inline-size:32rem">
    <div style="display:flex;gap:0.5rem;flex-wrap:wrap;align-items:center">
      <button
        bind:this={triggerEl}
        type="button"
        aria-expanded={$disclosure}
        onclick={disclosure.toggle}
      >{$disclosure ? 'Close Svelte panel' : 'Open Svelte panel (Mod+Shift+E)'}</button>
      <button type="button" onclick={clipboard.copy}>Copy {inviteCode} ({$clipboard})</button>
      <button
        type="button"
        onclick={() => {
          announcer.announce('Svelte course changes saved', 'polite')
          hookStatus = 'Announced: Svelte course changes saved'
        }}
      >Announce status</button>
    </div>
    <div
      bind:this={panelEl}
      hidden={!$disclosure}
      style={`${frameStyle};background:var(--um-content1,#fff)`}
    >
      Quick panel: press outside or Mod+Shift+E to close.
    </div>
    <label style="display:grid;gap:0.25rem">
      Svelte filter query (200 ms debounce)
      <input type="text" bind:value={hookQuery} placeholder="Type to debounce" />
    </label>
    <div style="font-size:0.875rem">
      Immediate: {hookQuery || '—'} · Debounced: {$debouncedQuery || '—'}
    </div>
    <div style="display:grid;gap:0.5rem">
      <button
        type="button"
        style="justify-self:start"
        onclick={() => {
          wideBox = !wideBox
          hookStatus = `Resized measured box to ${wideBox ? '280px' : '180px'}`
        }}
      >{wideBox ? 'Shrink measured box' : 'Expand measured box'}</button>
      <div
        {@attach boxSize.attach}
        style={`${frameStyle};inline-size:${wideBox ? '280px' : '180px'}`}
      >
        Box size: {Math.round($boxSize.width)} × {Math.round($boxSize.height)} px
      </div>
    </div>
    <div style="font-size:0.875rem">
      Viewport &gt;= 48rem: {$isWide ? 'yes' : 'no'} · Motion: {$reducedMotion ? 'reduced' : 'standard'}
    </div>
    <output aria-live="polite">{hookStatus}</output>
  </div>
{:else if kind === 'tag-input' || kind === 'repeatable-rows' || kind === 'cascading-select' || kind === 'password-field' || kind === 'choice-cards' || kind === 'survey-grid' || kind === 'rating' || kind === 'unit-field' || kind === 'ukrainian-name-field' || kind === 'address-field' || kind === 'consent-field' || kind === 'slug-field'}
  <SvelteFormBasics {kind} />
  <SvelteInteractionHooksExample />
{:else if kind === 'app-frame' || kind === 'bottom-nav' || kind === 'tab-bar' || kind === 'table-of-contents' || kind === 'page-header' || kind === 'account-switcher' || kind === 'navigation-progress' || kind === 'mega-menu' || kind === 'help-panel' || kind === 'breadcrumb'}
  <SvelteAppNavigationExample {kind} />
{:else if kind === 'image-cropper' || kind === 'camera-capture' || kind === 'voice-recorder' || kind === 'barcode-scanner' || kind === 'image-annotator'}
  <div style="display:grid;gap:0.75rem;inline-size:100%;max-inline-size:36rem">
    <form
      style="display:grid;gap:0.75rem"
      onsubmit={event => {
        event.preventDefault()
        const data = new FormData(event.currentTarget)
        if (kind === 'image-cropper') result = mediaTexts.imageCropper.describe(data.get('avatar'))
        else if (kind === 'camera-capture') result = mediaTexts.cameraCapture.describe(data.get('photo'))
        else if (kind === 'voice-recorder') result = mediaTexts.voiceRecorder.describe(data.get('voice'))
        else if (kind === 'barcode-scanner') result = mediaTexts.barcodeScanner.describe(data.get('code'))
        else result = mediaTexts.imageAnnotator.describe(data.get('markup'))
      }}
      onreset={() => { result = '' }}
    >
      {#if kind === 'image-cropper'}
        <ImageCropper name="avatar" label={`${mediaTexts.imageCropper.label} (Svelte)`} description={mediaTexts.imageCropper.description} src={samplePhotoUrl} aspectRatio={1} labels={mediaTexts.imageCropper.labels} required />
      {:else if kind === 'camera-capture'}
        <CameraCapture name="photo" label={`${mediaTexts.cameraCapture.label} (Svelte)`} description={mediaTexts.cameraCapture.description} labels={mediaTexts.cameraCapture.labels} required />
      {:else if kind === 'voice-recorder'}
        <VoiceRecorder name="voice" label={`${mediaTexts.voiceRecorder.label} (Svelte)`} description={mediaTexts.voiceRecorder.description} maxDuration={120} labels={mediaTexts.voiceRecorder.labels} required />
      {:else if kind === 'barcode-scanner'}
        <BarcodeScanner name="code" label={`${mediaTexts.barcodeScanner.label} (Svelte)`} description={mediaTexts.barcodeScanner.description} placeholder={mediaTexts.barcodeScanner.placeholder} defaultValue="UA-2026-0042" labels={mediaTexts.barcodeScanner.labels} required />
      {:else}
        <ImageAnnotator name="markup" label={`${mediaTexts.imageAnnotator.label} (Svelte)`} description={mediaTexts.imageAnnotator.description} src={samplePhotoUrl} defaultValue={sampleAnnotations} labels={mediaTexts.imageAnnotator.labels} required />
      {/if}
      <div style="display:flex;flex-wrap:wrap;gap:0.5rem">
        <button type="submit">{mediaTexts.submit}</button>
        <button type="reset">{mediaTexts.reset}</button>
      </div>
    </form>
    <output aria-live="polite">{result || mediaTexts.notSubmitted}</output>
  </div>
{:else if kind === 'overflow-list'}
  <div style="display:grid;gap:0.75rem">
    <OverflowList label="Svelte course topics" items={overflowTopics} onSelect={(_key, item) => { hookStatus = `Selected: ${item.label}` }} />
    <output aria-live="polite">{hookStatus || 'Selected: None'}</output>
  </div>
{:else if kind === 'container-visibility'}
  <div style="padding:0.75rem;border:1px dashed var(--um-default-300);border-radius:8px">
    <ContainerVisibility above="sm"><div>Svelte shown at &ge; 480px</div></ContainerVisibility>
    <ContainerVisibility below="sm"><div>Svelte compact below 480px</div></ContainerVisibility>
  </div>
{:else if kind === 'sticky-section'}
  <StickySection label="Svelte checkpoints" maxHeight={220} bordered>
    {#snippet header()}<strong>Svelte Sticky Header</strong>{/snippet}
    {#each Array.from({ length: 8 }, (_, i) => i) as i}
      <div style="padding-block:0.5rem;display:flex;justify-content:space-between">
        <span>Module {i + 1}</span>
        <button type="button">Inspect {i + 1}</button>
      </div>
    {/each}
    {#snippet footer()}<span>Sticky Footer</span>{/snippet}
  </StickySection>
{:else if kind === 'masonry'}
  <Masonry minItemWidth={180} gap={12}>
    {#each masonryNotes.slice(0, 4) as note, idx}
      <article style="padding:0.75rem;border:1px solid var(--um-divider);border-radius:8px">
        <strong>{idx + 1}. {note.title}</strong>
        <p style="margin:0.25rem 0 0;font-size:0.875rem">{note.body}</p>
      </article>
    {/each}
  </Masonry>
{:else if kind === 'split-tabs'}
  <div style="display:grid;gap:0.5rem;max-inline-size:420px">
    <SplitTabs startLabel="Notes" endLabel="Checklist" label="Svelte split workspace" breakpoint="md" onActiveSideChange={side => { hookStatus = `Active side: ${side}` }}>
      {#snippet start()}<input aria-label="Svelte note" value="Draft note" style="inline-size:100%" />{/snippet}
      {#snippet end()}<input aria-label="Svelte status" value="Ready" style="inline-size:100%" />{/snippet}
    </SplitTabs>
    <output aria-live="polite">{hookStatus || 'Active side: start'}</output>
  </div>
{:else if kind === 'snap-row'}
  <div style="display:grid;gap:0.5rem">
    <SnapRow label="Svelte course strip" itemWidth={200} gap={12} onIndexChange={next => { hookStatus = `Active card: ${next + 1}` }}>
      {#each snapCourseCards as card}
        <article style="padding:0.75rem;border:1px solid var(--um-divider);border-radius:8px">
          <strong>{card.title}</strong>
          <div style="font-size:0.8125rem">{card.subtitle}</div>
        </article>
      {/each}
    </SnapRow>
    <output aria-live="polite">{hookStatus || 'Active card: 1'}</output>
  </div>
{:else if kind === 'auto-hide-header'}
  <div style="display:grid;gap:0.5rem">
    <div style="block-size:200px;overflow-y:auto;border:1px solid var(--um-divider);border-radius:8px">
      <AutoHideHeader scrollTarget="nearest" threshold={40} delta={8} bordered onHiddenChange={hidden => { hookStatus = `Header: ${hidden ? 'hidden' : 'visible'}` }}>
        <div style="display:flex;justify-content:space-between;align-items:center">
          <strong>Svelte Reader</strong>
          <button type="button">Outline</button>
        </div>
      </AutoHideHeader>
      <div style="padding:0.75rem">
        {#each Array.from({ length: 10 }, (_, i) => i) as i}
          <p>Paragraph {i + 1}: scroll down to hide header.</p>
        {/each}
      </div>
    </div>
    <output aria-live="polite">{hookStatus || 'Header: visible'}</output>
  </div>
{:else if kind === 'text'}
  <div style="display:grid;gap:0.375rem">
    <Text size="lg" weight="semibold">Svelte Text (lg, semibold)</Text>
    <Text size="sm" tone="muted">Secondary metadata on the same scale.</Text>
  </div>
{:else if kind === 'heading'}
  <div style="display:grid;gap:0.375rem">
    <Heading level={3} size="2xl">Semantic h3 rendered at 2xl</Heading>
    <Heading level={1} size="md" tone="muted">Semantic h1 rendered compact</Heading>
  </div>
{:else if kind === 'visually-hidden'}
  <div style="display:flex;gap:0.75rem;align-items:center">
    <VisuallyHidden focusable><a href="#svelte-skip">Skip to Svelte demo</a></VisuallyHidden>
    <button type="button"><span aria-hidden="true">&#9733;</span><VisuallyHidden>Bookmark item</VisuallyHidden></button>
  </div>
{:else if kind === 'month-picker'}
  <div style="display:grid;gap:0.75rem">
    <MonthPicker name="month" label={`Svelte: ${dateFields.month.label}`} locale={dateFields.locale} labels={dateFields.month.labels} value={monthValue} min={dateFields.month.min} max={dateFields.month.max} clearable onValueChange={next => { monthValue = next }} />
    <output aria-live="polite">Value: {monthValue || '—'}</output>
  </div>
{:else if kind === 'week-picker'}
  <div style="display:grid;gap:0.75rem">
    <WeekPicker name="week" label={`Svelte: ${dateFields.week.label}`} locale={dateFields.locale} labels={dateFields.week.labels} value={weekValue} min={dateFields.week.min} max={dateFields.week.max} clearable onValueChange={next => { weekValue = next }} />
    <output aria-live="polite">Week: {weekValue || '—'}</output>
  </div>
{:else if kind === 'duration-field'}
  <div style="display:grid;gap:0.75rem;max-inline-size:22rem">
    <DurationField name="duration" minutesName="minutes" label={`Svelte: ${dateFields.duration.label}`} labels={dateFields.duration.labels} value={durationValue} step={dateFields.duration.step} clearable onValueChange={(next, mins) => { durationValue = next; durationMinutes = mins }} />
    <output aria-live="polite">ISO: {durationValue || '—'} · min: {durationMinutes ?? '—'}</output>
  </div>
{:else if kind === 'working-hours'}
  <div style="display:grid;gap:0.75rem;max-inline-size:36rem">
    <WorkingHours name="hours" label={`Svelte: ${dateFields.workingHours.label}`} locale={dateFields.locale} labels={dateFields.workingHours.labels} value={workingHoursValue} onValueChange={next => { workingHoursValue = next }} />
    <output aria-live="polite">Open days: {Object.values(workingHoursValue).filter(d => !d.closed).length} / 7</output>
  </div>
{:else if kind === 'repeat-rule'}
  <div style="display:grid;gap:0.75rem;max-inline-size:34rem">
    <RepeatRule name="rrule" label={`Svelte: ${dateFields.repeatRule.label}`} locale={dateFields.locale} startDate={dateFields.repeatRule.startDate} value={repeatRuleValue} onValueChange={next => { repeatRuleValue = next }} />
    <output aria-live="polite">RRULE: {repeatRuleValue}</output>
  </div>
{:else if kind === 'confirm-popover'}
  <div style="display:flex;gap:0.75rem;align-items:center;flex-wrap:wrap">
    <ConfirmPopover
      title="Delete course draft?"
      description="Draft changes cannot be recovered."
      confirmLabel="Delete"
      cancelLabel="Keep"
      onConfirm={() => { result = 'Confirmed deletion' }}
      onCancel={() => { result = 'Cancelled' }}
    >
      <button type="button">Delete draft (Svelte)</button>
    </ConfirmPopover>
    <output aria-live="polite">{result || 'Click button to confirm'}</output>
  </div>
{:else if kind === 'selection-bar'}
  <div style="display:grid;gap:0.75rem">
    <div>
      <button type="button" onclick={() => { selCount = selCount === 0 ? 3 : selCount + 1 }}>
        Select row ({selCount})
      </button>
    </div>
    <SelectionBar
      count={selCount}
      total={10}
      placement="inline"
      actions={overlayData.selectionActions}
      onAction={(id) => { result = `Action: ${id}` }}
      onSelectAll={() => { selCount = 10; result = 'Selected all 10' }}
      onClear={() => { selCount = 0; result = 'Cleared selection' }}
    />
    <output aria-live="polite">{result || `${selCount} rows selected`}</output>
  </div>
{:else if kind === 'unsaved-changes-bar'}
  <div style="display:grid;gap:0.75rem">
    <div>
      <button type="button" onclick={() => { unsavedDirty = true; result = 'Edited draft' }}>Mark dirty</button>
    </div>
    <UnsavedChangesBar
      dirty={unsavedDirty}
      placement="inline"
      onSave={() => { unsavedDirty = false; result = 'Saved changes' }}
      onDiscard={() => { unsavedDirty = false; result = 'Discarded changes' }}
    />
    <output aria-live="polite">{result || (unsavedDirty ? 'Unsaved edits pending' : 'Clean')}</output>
  </div>
{:else if kind === 'connection-bar'}
  <div style="display:grid;gap:0.75rem">
    <div style="display:flex;gap:0.5rem;flex-wrap:wrap">
      <button type="button" onclick={() => { connStatus = 'offline'; result = 'Offline' }}>Offline</button>
      <button type="button" onclick={() => { connStatus = 'reconnecting'; result = 'Reconnecting' }}>Reconnecting</button>
      <button type="button" onclick={() => { connStatus = 'online'; result = 'Back online' }}>Back online</button>
    </div>
    <ConnectionBar
      status={connStatus}
      placement="inline"
      onlineDuration={0}
      onRetry={() => { connStatus = 'reconnecting'; result = 'Retrying...' }}
    />
    <output aria-live="polite">{result || `Status: ${connStatus}`}</output>
  </div>
{:else if kind === 'shortcut-sheet'}
  <div style="display:grid;gap:0.75rem;justify-items:start">
    <button type="button" onclick={() => { shortcutOpen = true }}>Open Svelte shortcuts (?)</button>
    <ShortcutSheet
      groups={overlayData.shortcuts}
      open={shortcutOpen}
      searchable
      onOpenChange={(open) => { shortcutOpen = open }}
    />
    <output aria-live="polite">{shortcutOpen ? 'Shortcut sheet open' : 'Press ? or click to open'}</output>
  </div>
{:else if kind === 'session-warning'}
  <div style="display:grid;gap:0.75rem;justify-items:start">
    <button type="button" onclick={() => { sessionOpen = true }}>Preview Svelte session warning</button>
    <SessionWarning
      open={sessionOpen}
      remainingSeconds={45}
      onExtend={() => { sessionOpen = false; result = 'Session extended' }}
      onSignOut={() => { sessionOpen = false; result = 'Signed out' }}
      onExpire={() => { sessionOpen = false; result = 'Session expired' }}
    />
    <output aria-live="polite">{result || 'Session active'}</output>
  </div>
{:else if kind === 'cookie-consent'}
  <div style="display:grid;gap:0.75rem;justify-items:start">
    <button type="button" onclick={() => { cookieOpen = true }}>Open Svelte cookie choices</button>
    <CookieConsent
      open={cookieOpen}
      modal
      categories={overlayData.cookieCategories}
      onOpenChange={(open) => { cookieOpen = open }}
      onSave={(_prefs, choice) => { cookieOpen = false; result = `Saved: ${choice}` }}
    />
    <output aria-live="polite">{result || 'No preference saved'}</output>
  </div>
{:else if kind === 'notification-center'}
  <div style="display:flex;gap:0.75rem;align-items:center;flex-wrap:wrap">
    <NotificationCenter
      items={notifications}
      dismissible
      onMarkRead={(id, read) => {
        notifications = notifications.map((i) => (i.id === id ? { ...i, read } : i))
        result = `Marked ${id} ${read ? 'read' : 'unread'}`
      }}
      onMarkAllRead={() => {
        notifications = notifications.map((i) => ({ ...i, read: true }))
        result = 'Marked all read'
      }}
      onDismiss={(id) => {
        notifications = notifications.filter((i) => i.id !== id)
        result = `Dismissed ${id}`
      }}
    />
    <output aria-live="polite">{result || `${notifications.filter((i) => !i.read).length} unread`}</output>
  </div>
{:else if kind === 'swipe-actions'}
  <div style="display:grid;gap:0.75rem;max-inline-size:26rem">
    <SwipeActions
      leadingActions={overlayData.swipeLeading}
      trailingActions={overlayData.swipeTrailing}
      onAction={(id) => { result = `Triggered: ${id}` }}
    >
      <div style={tileStyle}>Algebra homework — Swipe or use menu</div>
    </SwipeActions>
    <output aria-live="polite">{result || 'Swipe row or open More actions'}</output>
  </div>
{:else if kind === 'pull-to-refresh'}
  <div style="display:grid;gap:0.75rem;max-inline-size:26rem">
    <PullToRefresh showRefreshButton onRefresh={() => { refreshCount++ }}>
      <div style={tileStyle}>Svelte feed — refreshed {refreshCount} time(s). Pull down or press Refresh.</div>
    </PullToRefresh>
    <output aria-live="polite">Refreshes: {refreshCount}</output>
  </div>
{:else if kind === 'text-editor'}
  <div style="display:grid;gap:0.75rem;inline-size:100%">
    <TextEditor label={`Svelte: ${teEx.label}`} name="svelte-body" value={teValue} labels={teEx.labels} onValueChange={(v) => { teValue = v }} />
    <output>{teEx.size(teValue)}</output>
  </div>
{:else if kind === 'markdown-editor'}
  <div style="display:grid;gap:0.75rem;inline-size:100%">
    <MarkdownEditor label={`Svelte: ${mdEx.label}`} name="svelte-md" value={mdValue} labels={mdEx.labels} onValueChange={(v) => { mdValue = v }} />
    <output>{mdEx.size(mdValue)}</output>
  </div>
{:else if kind === 'code-field'}
  <CodeField label={`Svelte: ${cfEx.label}`} name="svelte-code" language="json" rows={5} value={cfValue} diagnostics={cfEx.validateJson(cfValue)} labels={cfEx.labels} onValueChange={(v) => { cfValue = v }} />
{:else if kind === 'form-wizard'}
  <div style="display:grid;gap:0.75rem;inline-size:100%">
    <FormWizard label={`Svelte: ${fwEx.label}`} steps={fwEx.steps} labels={fwEx.labels} validateStep={fwEx.validateStep} draftKey="playground-svelte-wizard" onComplete={(v) => { fwDone = JSON.stringify(v) }}>
      <div data-wizard-step="student" style="display:grid;gap:0.5rem">
        <label>{fwEx.fields.fullName} <input name="fullName" required /></label>
        <label>{fwEx.fields.email} <input name="email" type="email" required /></label>
      </div>
      <div data-wizard-step="course" style="display:grid;gap:0.5rem">
        <label>{fwEx.fields.group} <input name="group" required /></label>
      </div>
      <div data-wizard-step="notes" style="display:grid;gap:0.5rem">
        <label>{fwEx.fields.notes} <textarea name="notes" rows={3}></textarea></label>
      </div>
    </FormWizard>
    {#if fwDone}<output>{fwDone}</output>{/if}
  </div>
{:else if kind === 'mention-field'}
  <div style="display:grid;gap:0.75rem;max-inline-size:26rem">
    <MentionField label={`Svelte: ${pickerLocales.en.mentionLabel}`} items={mentionPeople} defaultValue="Review with @olena.koval" onValueChange={v => { result = v }} />
    <output aria-live="polite">{result || 'Review with @olena.koval'}</output>
  </div>
{:else if kind === 'filter-builder'}
  <div style="display:grid;gap:0.75rem;max-inline-size:40rem">
    <FilterBuilder label={`Svelte: ${pickerLocales.en.filterLabel}`} fields={filterFields} defaultValue={defaultFilterGroup} onValueChange={g => { result = formatFilterSummary(g, filterFields) }} />
    <output aria-live="polite">{result || formatFilterSummary(defaultFilterGroup, filterFields)}</output>
  </div>
{:else if kind === 'country-picker'}
  <div style="display:grid;gap:0.75rem;max-inline-size:22rem">
    <CountryPicker label={`Svelte: ${pickerLocales.en.countryLabel}`} preferred={['UA', 'PL', 'DE']} defaultValue="UA" clearable onValueChange={v => { result = `Country: ${v || '—'}` }} />
    <output aria-live="polite">{result || 'Country: UA'}</output>
  </div>
{:else if kind === 'language-picker'}
  <div style="display:grid;gap:0.75rem;max-inline-size:22rem">
    <LanguagePicker label={`Svelte: ${pickerLocales.en.languageLabel}`} preferred={['uk', 'en', 'pl']} defaultValue="uk" clearable onValueChange={v => { result = `Language: ${v || '—'}` }} />
    <output aria-live="polite">{result || 'Language: uk'}</output>
  </div>
{:else if kind === 'time-zone-picker'}
  <div style="display:grid;gap:0.75rem;max-inline-size:24rem">
    <TimeZonePicker label={`Svelte: ${pickerLocales.en.timeZoneLabel}`} preferred={['Europe/Kyiv', 'UTC']} defaultValue="Europe/Kyiv" clearable onValueChange={v => { result = `Time zone: ${v || '—'}` }} />
    <output aria-live="polite">{result || 'Time zone: Europe/Kyiv'}</output>
  </div>
{:else if kind === 'currency-picker'}
  <div style="display:grid;gap:0.75rem;max-inline-size:22rem">
    <CurrencyPicker label={`Svelte: ${pickerLocales.en.currencyLabel}`} preferred={['UAH', 'USD', 'EUR']} defaultValue="UAH" clearable onValueChange={v => { result = `Currency: ${v || '—'}` }} />
    <output aria-live="polite">{result || 'Currency: UAH'}</output>
  </div>
{:else if kind === 'emoji-picker'}
  <div style="display:grid;gap:0.75rem;max-inline-size:22rem">
    <EmojiPicker label={`Svelte: ${pickerLocales.en.emojiLabel}`} defaultValue="🚀" clearable onValueChange={v => { result = `Emoji: ${v || '—'}` }} />
    <output aria-live="polite">{result || 'Emoji: 🚀'}</output>
  </div>
{/if}
