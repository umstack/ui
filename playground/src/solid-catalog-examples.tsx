/** @jsxImportSource @solidjs/web */
import { createSignal, For, Match, onCleanup, Show, Switch } from 'solid-js'
import { render, type JSX } from '@solidjs/web'
import { Button } from '@umstack/solid/button'
import { Input } from '@umstack/solid/input'
import { Select } from '@umstack/solid/select'
import { Switch as ToggleSwitch } from '@umstack/solid/switch'
import { Tabs, TabList, Tab, TabPanel } from '@umstack/solid/tabs'
import { Accordion, AccordionItem } from '@umstack/solid/accordion'
import { Alert } from '@umstack/solid/alert'
import { Badge } from '@umstack/solid/badge'
import { Slider } from '@umstack/solid/slider'
import { Progress } from '@umstack/solid/progress'
import { PlaygroundSolidI18n } from './solid-i18n'
import { AspectRatio, Container, Grid, Stack } from '@umstack/solid/layout'
import { iconCheck, iconChevronRight, iconInfo } from '@umstack/icons'
import { UmIcon } from '@umstack/icons/solid'
import { OverflowList } from '@umstack/solid/overflow-list'
import { ContainerVisibility } from '@umstack/solid/container-visibility'
import { StickySection } from '@umstack/solid/sticky-section'
import { Masonry } from '@umstack/solid/masonry'
import { SplitTabs } from '@umstack/solid/split-tabs'
import { SnapRow } from '@umstack/solid/snap-row'
import { AutoHideHeader } from '@umstack/solid/auto-hide-header'
import { Heading, Text } from '@umstack/solid/typography'
import { VisuallyHidden } from '@umstack/solid/visually-hidden'
import { Timeline, TimelineItem } from '@umstack/solid/timeline'
import { KeyValue, KeyValueItem } from '@umstack/solid/key-value'
import { Banner } from '@umstack/solid/banner'
import { Carousel, CarouselSlide } from '@umstack/solid/carousel'
import { ChatMessage, ChatMessageList } from '@umstack/solid/chat-message'
import { CopyButton } from '@umstack/solid/copy-button'
import { DiffViewer, type DiffViewerView } from '@umstack/solid/diff-viewer'
import { FileViewer } from '@umstack/solid/file-viewer'
import { RelativeTime } from '@umstack/solid/relative-time'
import { Countdown } from '@umstack/solid/countdown'
import { CountUp } from '@umstack/solid/count-up'
import { Meter } from '@umstack/solid/meter'
import { StatusDot } from '@umstack/solid/status-dot'
import { ReactionBar } from '@umstack/solid/reaction-bar'
import { ResultPage, ErrorPage } from '@umstack/solid/result-page'
import { SettingsList } from '@umstack/solid/settings-list'
import { Watermark } from '@umstack/solid/watermark'
import {
  availableReactionOptions,
  fixedRelativeTargets,
  sampleReactions,
  sampleSettingsItems,
} from './small-display-example-data'
import {
  SolidAccountSwitcherDemo,
  SolidAppFrameDemo,
  SolidBottomNavDemo,
  SolidBreadcrumbOverflowDemo,
  SolidHelpPanelDemo,
  SolidMegaMenuDemo,
  SolidNavigationProgressDemo,
  SolidPageHeaderDemo,
  SolidTabBarDemo,
  SolidTableOfContentsDemo,
} from './solid-app-navigation-examples'
import { SolidFormBasicsDemo } from './solid-form-basics'
import { ImageCropper } from '@umstack/solid/image-cropper'
import { CameraCapture } from '@umstack/solid/camera-capture'
import { VoiceRecorder } from '@umstack/solid/voice-recorder'
import { BarcodeScanner } from '@umstack/solid/barcode-scanner'
import { ImageAnnotator } from '@umstack/solid/image-annotator'
import { mediaFieldsTexts, sampleAnnotations, samplePhotoUrl } from './media-fields-texts'
import { QrCode } from '@umstack/solid/qr-code'
import { ImageGallery } from '@umstack/solid/image-gallery'
import { ImageCompare } from '@umstack/solid/image-compare'
import { AudioPlayer } from '@umstack/solid/audio-player'
import { VideoPlayer } from '@umstack/solid/video-player'
import { OrgChart } from '@umstack/solid/org-chart'
import { FlowDiagram } from '@umstack/solid/flow-diagram'
import { ComparisonTable } from '@umstack/solid/comparison-table'
import { PivotTable } from '@umstack/solid/pivot-table'
import { ContextMenu } from '@umstack/solid/context-menu'
import { HoverCard } from '@umstack/solid/hover-card'
import { Menubar } from '@umstack/solid/menubar'
import { RangeSlider } from '@umstack/solid/range-slider'
import { EditableText } from '@umstack/solid/editable-text'
import { Splitter } from '@umstack/solid/splitter'
import { RichSelect } from '@umstack/solid/rich-select'
import { VirtualTable } from '@umstack/solid/virtual-table'
import { CommentThread } from '@umstack/solid/comment-thread'
import { ActivityFeed } from '@umstack/solid/activity-feed'
import { SeatMap } from '@umstack/solid/seat-map'
import { JsonViewer } from '@umstack/solid/json-viewer'
import { LogViewer } from '@umstack/solid/log-viewer'
import { CodeBlock } from '@umstack/solid/code-block'
import { MarkdownViewer } from '@umstack/solid/markdown-viewer'
import { FormulaViewer } from '@umstack/solid/formula-viewer'
import { ExpandableText } from '@umstack/solid/expandable-text'
import {
  sampleCodeSnippet,
  sampleFormulaQuadratic,
  sampleJsonPayload,
  sampleLogEntries,
  sampleLongTextEn,
  sampleMarkdownContent,
} from './code-and-text-example-data'
import { EventCalendar, moveScheduleEvent } from '@umstack/solid/event-calendar'
import { Timetable, moveTimetableEntry } from '@umstack/solid/timetable'
import { AgendaList } from '@umstack/solid/agenda-list'
import { GanttChart, updateGanttTask } from '@umstack/solid/gantt-chart'
import { ResourcePlanner, moveResourceAllocation } from '@umstack/solid/resource-planner'
import {
  agendaLocaleLabels,
  eventCalendarLocaleLabels,
  sampleGanttData,
  samplePlannerData,
  sampleScheduleEvents,
  sampleTimetableData,
  scheduleAnchorDate,
} from './schedules-example-data'
import { TextEditor } from '@umstack/solid/text-editor'
import { MarkdownEditor } from '@umstack/solid/markdown-editor'
import { CodeField } from '@umstack/solid/code-field'
import { FormWizard } from '@umstack/solid/form-wizard'
import { codeFieldExample, formWizardExample, markdownEditorExample, textEditorExample } from './wizard-and-editors-example-data'
import { MentionField } from '@umstack/solid/mention-field'
import { FilterBuilder, formatFilterSummary } from '@umstack/solid/filter-builder'
import { CountryPicker } from '@umstack/solid/country-picker'
import { LanguagePicker } from '@umstack/solid/language-picker'
import { TimeZonePicker } from '@umstack/solid/time-zone-picker'
import { CurrencyPicker } from '@umstack/solid/currency-picker'
import { EmojiPicker } from '@umstack/solid/emoji-picker'
import { FloatingAction } from '@umstack/solid/floating-action'
import { SidebarNav, SidebarNavGroup } from '@umstack/solid/sidebar-nav'
import { TreeSelect } from '@umstack/solid/tree-select'
import { TreeView } from '@umstack/solid/tree-view'
import { TransferList } from '@umstack/solid/transfer-list'
import { Kanban, moveKanbanCard } from '@umstack/solid/kanban'
import { saveTaskMove, taskColumns, taskLabels, taskTexts } from './kanban-example-data'
import { NavLink } from '@umstack/solid/nav-link'
import { Calendar } from '@umstack/solid/calendar'
import { ColorPicker } from '@umstack/solid/color-picker'
import { MaskedInput } from '@umstack/solid/masked-input'
import { SignaturePad } from '@umstack/solid/signature-pad'
import { PhoneField } from '@umstack/solid/phone-field'
import { MoneyField } from '@umstack/solid/money-field'
import { NaturalDateInput } from '@umstack/solid/natural-date-input'
import { MonthPicker } from '@umstack/solid/month-picker'
import { WeekPicker } from '@umstack/solid/week-picker'
import { DurationField } from '@umstack/solid/duration-field'
import { WorkingHours } from '@umstack/solid/working-hours'
import { RepeatRule } from '@umstack/solid/repeat-rule'
import { dateFieldsExample } from './date-fields-example-data'
import { DateInput } from '@umstack/solid/date-input'
import { MultiAutocomplete } from '@umstack/solid/multi-autocomplete'
import { CheckboxGroup } from '@umstack/solid/checkbox-group'
import { Checkbox } from '@umstack/solid/checkbox'
import { Pagination } from '@umstack/solid/pagination'
import { CommandPalette } from '@umstack/solid/command-palette'
import { AreaChart, BarChart, CalendarHeatmap, ComboChart, DonutChart, Heatmap, LineChart, SmallMultiples, Sparkline } from '@umstack/solid/chart'
import { Histogram } from '@umstack/solid/histogram'
import { ScatterChart } from '@umstack/solid/scatter-chart'
import { Gauge } from '@umstack/solid/gauge'
import { FunnelChart } from '@umstack/solid/funnel-chart'
import { Treemap } from '@umstack/solid/treemap'
import { RadarChart } from '@umstack/solid/radar-chart'
import { SankeyChart } from '@umstack/solid/sankey-chart'
import { CandlestickChart } from '@umstack/solid/candlestick-chart'
import { SunburstChart } from '@umstack/solid/sunburst-chart'
import { LiveChart } from '@umstack/solid/live-chart'
import { InteractiveChart } from '@umstack/solid/interactive-chart'
import { FeatureHint, ProductTour } from '@umstack/solid/product-tour'
import { ConfirmPopover } from '@umstack/solid/confirm-popover'
import { SelectionBar } from '@umstack/solid/selection-bar'
import { UnsavedChangesBar } from '@umstack/solid/unsaved-changes-bar'
import { ConnectionBar, type ConnectionStatus } from '@umstack/solid/connection-bar'
import { ShortcutSheet } from '@umstack/solid/shortcut-sheet'
import { SessionWarning } from '@umstack/solid/session-warning'
import { CookieConsent } from '@umstack/solid/cookie-consent'
import { NotificationCenter } from '@umstack/solid/notification-center'
import { SwipeActions } from '@umstack/solid/swipe-actions'
import { PullToRefresh } from '@umstack/solid/pull-to-refresh'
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
} from '@umstack/solid/hooks'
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
import { naturalDateExample } from './natural-date-example'
import { interactionHooksCopy } from './interaction-hooks-copy'
import { moneyExample } from './money-example'
import { ChatExample, chatExampleInitials, takeChatInput } from './chat-example'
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

const tileStyle: JSX.CSSProperties = {
  padding: '0.5rem 0.75rem',
  'border-radius': 'var(--um-radius-medium, 8px)',
  border: '1px solid var(--um-default-200, #e4e4e7)',
  background: 'var(--um-content1, #ffffff)',
  'font-size': '0.875rem',
}

const frameStyle: JSX.CSSProperties = {
  border: '1px dashed var(--um-default-300, #d4d4d8)',
  'border-radius': 'var(--um-radius-medium, 8px)',
  padding: '0.75rem',
  background: 'var(--um-default-50, transparent)',
}

const fabStageStyle: JSX.CSSProperties = {
  position: 'relative',
  contain: 'layout',
  transform: 'translateZ(0)',
  'min-block-size': '10.5rem',
  'inline-size': '100%',
  'max-inline-size': '26rem',
  border: '1px dashed var(--um-default-300, #d4d4d8)',
  'border-radius': 'var(--um-radius-large, 12px)',
  padding: '1rem',
  background: 'var(--um-content1, #ffffff)',
  overflow: 'hidden',
}

function IconsDemo() {
  const [size, setSize] = createSignal(20)
  return (
    <div style="display:flex;flex-wrap:wrap;gap:1rem;align-items:center">
      <span><UmIcon icon={iconCheck} size={size()} /> Saved</span>
      <UmIcon icon={iconInfo} size={size()} label="Solid information" />
      <span dir="rtl"><UmIcon icon={iconChevronRight} size={size()} /></span>
      <button type="button" onClick={() => setSize(size() === 20 ? 32 : 20)}>Change icon size</button>
    </div>
  )
}

function StackDemo() {
  return (
    <div style={{ display: 'flex', 'flex-direction': 'column', gap: '0.75rem' }}>
      <p style={{ margin: 0, 'font-weight': 600 }}>Solid vertical stack (gap 8)</p>
      <div style={frameStyle}>
        <Stack gap={8}>
          <For each={courses}>{course => <div style={tileStyle}>{course}</div>}</For>
        </Stack>
      </div>
      <p style={{ margin: 0, 'font-weight': 600 }}>Solid horizontal wrap stack (justify between)</p>
      <div style={frameStyle}>
        <Stack direction="horizontal" gap={12} align="center" justify="between" wrap>
          <For each={courses}>{course => <div style={tileStyle}>{course}</div>}</For>
        </Stack>
      </div>
      <output aria-live="polite">Showing 2 Solid stack variants with {courses.length} courses.</output>
    </div>
  )
}

function GridDemo() {
  return (
    <div style={{ display: 'flex', 'flex-direction': 'column', gap: '0.75rem' }}>
      <p style={{ margin: 0, 'font-weight': 600 }}>Solid 2-column grid</p>
      <Grid columns={2} gap={12}>
        <For each={courses}>{course => <div style={tileStyle}>{course}</div>}</For>
      </Grid>
      <p style={{ margin: 0, 'font-weight': 600 }}>Solid auto-fit grid (minItemWidth 140)</p>
      <Grid minItemWidth={140} gap={8}>
        <For each={courses}>{course => <div style={tileStyle}>{course}</div>}</For>
      </Grid>
      <output aria-live="polite">Showing 2 Solid grid variants with {courses.length} courses.</output>
    </div>
  )
}

function ContainerDemo() {
  return (
    <div style={{ display: 'flex', 'flex-direction': 'column', gap: '0.75rem' }}>
      <p style={{ margin: 0, 'font-weight': 600 }}>Solid container variants (sm, md, md flush)</p>
      <div style={frameStyle}>
        <Container size="sm">
          <div style={tileStyle}>size=&quot;sm&quot;: {courses.slice(0, 2).join(' · ')}</div>
        </Container>
      </div>
      <div style={frameStyle}>
        <Container size="md">
          <div style={tileStyle}>size=&quot;md&quot;: {courses.join(' · ')}</div>
        </Container>
      </div>
      <div style={frameStyle}>
        <Container size="md" flush>
          <div style={tileStyle}>size=&quot;md&quot; flush: {courses.join(' · ')}</div>
        </Container>
      </div>
      <output aria-live="polite">Showing 3 Solid container variants.</output>
    </div>
  )
}

function AspectRatioDemo() {
  const variants = [
    { label: '16 / 9', ratio: '16 / 9' as const, alt: `${courses[0]} course cover in 16 by 9 frame` },
    { label: '4 / 3', ratio: '4 / 3' as const, alt: `${courses[1]} lecture slide in 4 by 3 frame` },
    { label: '1 / 1', ratio: 1 as const, alt: `${courses[2]} square course thumbnail` },
  ]
  return (
    <div style={{ display: 'flex', 'flex-direction': 'column', gap: '0.75rem' }}>
      <p style={{ margin: 0, 'font-weight': 600 }}>Solid aspect ratio variants</p>
      <Grid minItemWidth={140} gap={12}>
        <For each={variants}>{variant => (
          <div style={{ display: 'flex', 'flex-direction': 'column', gap: '0.25rem' }}>
            <span style={{ 'font-size': '0.8125rem' }}>{variant.label}</span>
            <div style={{ 'border-radius': '8px', overflow: 'hidden' }}>
              <AspectRatio ratio={variant.ratio}>
                <img src="/avatar-demo.svg" alt={variant.alt} />
              </AspectRatio>
            </div>
          </div>
        )}</For>
      </Grid>
      <output aria-live="polite">Showing 3 Solid aspect ratio frames: 16 / 9, 4 / 3, and 1 / 1.</output>
    </div>
  )
}

function TimelineDemo() {
  return (
    <div style={{ display: 'flex', 'flex-direction': 'column', gap: '0.75rem', 'max-inline-size': '32rem' }}>
      <p style={{ margin: 0, 'font-weight': 600 }}>Solid course timeline</p>
      <Timeline label="Solid course milestones">
        <For each={milestones}>{item => (
          <TimelineItem
            title={item.title}
            time={item.time}
            color={item.color}
            current={item.title === 'Approved'}
          >
            {item.description}
          </TimelineItem>
        )}</For>
      </Timeline>
      <output aria-live="polite">Current milestone: Approved ({milestones.length} steps).</output>
    </div>
  )
}

function KeyValueDemo() {
  return (
    <div style={{ display: 'flex', 'flex-direction': 'column', gap: '0.75rem', 'max-inline-size': '28rem' }}>
      <p style={{ margin: 0, 'font-weight': 600 }}>Solid course details</p>
      <KeyValue divided>
        <For each={courseDetails}>{detail => (
          <KeyValueItem label={detail.label}>{detail.value}</KeyValueItem>
        )}</For>
      </KeyValue>
      <output aria-live="polite">Showing {courseDetails.length} divided course details.</output>
    </div>
  )
}

function BannerDemo() {
  const [dismissed, setDismissed] = createSignal(false)
  const [status, setStatus] = createSignal('Banner visible')

  return (
    <div style={{ display: 'flex', 'flex-direction': 'column', gap: '0.75rem' }}>
      <p style={{ margin: 0, 'font-weight': 600 }}>Solid dismissible banner</p>
      <Show when={!dismissed()}>
        <Banner
          label="Solid enrollment notice"
          color="warning"
          dismissible
          closeLabel="Dismiss Solid enrollment notice"
          onDismiss={() => {
            setDismissed(true)
            setStatus('Banner dismissed')
          }}
          actions={
            <button type="button" onClick={() => setStatus('Course schedule requested')}>
              View schedule
            </button>
          }
        >
          Enrollment closes on Friday for {courses[0]} and {courses[1]}.
        </Banner>
      </Show>
      <Show when={dismissed()}>
        <div>
          <button
            type="button"
            onClick={() => {
              setDismissed(false)
              setStatus('Banner restored')
            }}
          >
            Restore Solid banner
          </button>
        </div>
      </Show>
      <output aria-live="polite">{status()}</output>
    </div>
  )
}

function CarouselDemo() {
  const [index, setIndex] = createSignal(0)

  return (
    <div style={{ display: 'grid', gap: '0.75rem', 'inline-size': '100%' }}>
      <Carousel label="Solid courses" slidesPerView={2} index={index()} onIndexChange={next => setIndex(next)}>
        <For each={courses}>
          {course => <CarouselSlide label={course}><div style={tileStyle}>{course}</div></CarouselSlide>}
        </For>
      </Carousel>
      <output>First visible course: {courses[index()]}</output>
    </div>
  )
}

function ChatMessageDemo() {
  const chat = new ChatExample(next => { setState(next) })
  const { text } = chat
  const [state, setState] = createSignal(chat.state)
  onCleanup(() => chat.dispose())

  return (
    <div class="chat-example">
      <ChatMessageList label={`Solid: ${text.conversation}`} labels={text.list} hasOlder={state().hasOlder} loadingOlder={state().loadingOlder} followOwn onLoadOlder={() => chat.loadOlder()}>
        <For each={state().messages} keyed={message => message.id}>
          {message => (
            <ChatMessage
              author={message().author}
              time={message().time}
              side={message().side}
              variant={message().variant}
              status={message().status}
              statusText={message().statusText}
              continued={message().continued}
              sources={message().sources}
              labels={message().labels}
              avatar={<span class="chat-example-avatar">{chatExampleInitials(message().author)}</span>}
              actions={
                <>
                  <Show when={message().status === 'failed'}>
                    <button type="button" class="chat-example-button" onClick={() => chat.retry(message().id)}>{text.retry}</button>
                  </Show>
                  <Show when={message().variant === 'plain' && !message().status}>
                    <CopyButton text={message().text} label={text.copy} copiedLabel={text.copied} size="sm" variant="light" iconOnly />
                  </Show>
                </>
              }
            >
              <p>{message().text}</p>
            </ChatMessage>
          )}
        </For>
      </ChatMessageList>
      <form class="chat-example-form" onSubmit={event => { if (chat.state.busy) event.preventDefault(); else chat.send(takeChatInput(event, event.currentTarget)) }}>
        <input name="message" required autocomplete="off" aria-label={text.input} placeholder={text.placeholder} />
        <button type="submit" class="chat-example-button" disabled={state().busy}>{text.send}</button>
        <button type="button" class="chat-example-button" onClick={() => chat.receive()}>{text.receive}</button>
      </form>
    </div>
  )
}

function DiffViewerDemo() {
  const { name, oldText, newText, labels } = diffExample()
  const [view, setView] = createSignal<DiffViewerView>('split')

  return (
    <div style={{ display: 'grid', gap: '0.75rem', 'inline-size': '100%' }}>
      <DiffViewer label={`Solid: ${name}`} oldText={oldText} newText={newText} labels={labels} view={view()} onViewChange={next => setView(next)} />
      <output>view: {view()}</output>
    </div>
  )
}

function FileViewerDemo() {
  const files = createSampleFiles()
  const [index, setIndex] = createSignal(0)

  return (
    <div style={{ display: 'grid', gap: '0.75rem', 'inline-size': '100%' }}>
      <FileViewer label="Solid course attachments" files={files} index={index()} onIndexChange={next => setIndex(next)} />
      <output>Showing file {index() + 1}</output>
    </div>
  )
}

function QrCodeDemo() {
  const [downloads, setDownloads] = createSignal(0)
  return (
    <div style={{ display: 'grid', gap: '0.75rem', 'justify-items': 'start' }}>
      <QrCode value={qrSampleUrl} label="Solid course QR" caption="Course invite link" showDownload onDownload={() => setDownloads(n => n + 1)} />
      <output>Downloads triggered: {downloads()}</output>
    </div>
  )
}

function ImageGalleryDemo() {
  const [index, setIndex] = createSignal(0)
  const [open, setOpen] = createSignal(false)
  return (
    <div style={{ display: 'grid', gap: '0.75rem', 'inline-size': '100%' }}>
      <ImageGallery label="Solid campus photos" items={campusGalleryItems} index={index()} open={open()} onIndexChange={setIndex} onOpenChange={setOpen} />
      <output>Active image: {index() + 1} ({open() ? 'open' : 'closed'})</output>
    </div>
  )
}

function ImageCompareDemo() {
  const [position, setPosition] = createSignal(50)
  return (
    <div style={{ display: 'grid', gap: '0.75rem', 'inline-size': '100%', 'max-inline-size': '36rem' }}>
      <ImageCompare {...compareDemo} label="Solid room comparison" position={position()} onPositionChange={setPosition} />
      <output>Split position: {position()}%</output>
    </div>
  )
}

function AudioPlayerDemo() {
  const [rate, setRate] = createSignal(1)
  const [marker, setMarker] = createSignal('Introduction')
  return (
    <div style={{ display: 'grid', gap: '0.75rem', 'inline-size': '100%', 'max-inline-size': '38rem' }}>
      <AudioPlayer
        src="/media/demo-lecture.wav"
        title="Solid: Linear Algebra — Audio Notes"
        subtitle="Prof. Olena Koval"
        duration={9}
        playbackRate={rate()}
        markers={lectureMarkers}
        onPlaybackRateChange={setRate}
        onMarkerSelect={m => setMarker(m.label)}
      />
      <output>Speed: {rate()}× · Section: {marker()}</output>
    </div>
  )
}

function VideoPlayerDemo() {
  const [captions, setCaptions] = createSignal('English')
  return (
    <div style={{ display: 'grid', gap: '0.75rem', 'inline-size': '100%', 'max-inline-size': '40rem' }}>
      <VideoPlayer
        src="/media/demo-video.mp4"
        poster="/media/video-poster.svg"
        title="Solid: Linear Algebra — Week 1"
        duration={9}
        tracks={videoCaptionTracks}
        showTranscript
        onCaptionsChange={(enabled, track) => setCaptions(enabled && track ? track.label : 'Off')}
      />
      <output>Captions: {captions()}</output>
    </div>
  )
}

function EventCalendarDemo() {
  const locale = getContentLocale()
  const [events, setEvents] = createSignal(sampleScheduleEvents(locale))
  return (
    <EventCalendar
      label="Solid event calendar"
      events={events()}
      defaultView="week"
      defaultDate={scheduleAnchorDate}
      today={scheduleAnchorDate}
      locale={locale === 'uk' ? 'uk-UA' : 'en-US'}
      timeZone="Europe/Kyiv"
      startHour={8}
      endHour={24}
      labels={eventCalendarLocaleLabels(locale)}
      onEventMove={move => setEvents(prev => moveScheduleEvent(prev, move.eventId, move))}
    />
  )
}

function TimetableDemo() {
  const data = sampleTimetableData(getContentLocale())
  const [entries, setEntries] = createSignal(data.entries)
  return (
    <Timetable
      label="Solid timetable"
      days={data.days}
      periods={data.periods}
      entries={entries()}
      labels={data.labels}
      onEntryMove={move => setEntries(prev => moveTimetableEntry(prev, move))}
    />
  )
}

function AgendaListDemo() {
  const locale = getContentLocale()
  const [events, setEvents] = createSignal(sampleScheduleEvents(locale))
  return (
    <AgendaList
      label="Solid agenda list"
      events={events()}
      today={scheduleAnchorDate}
      locale={locale === 'uk' ? 'uk-UA' : 'en-US'}
      timeZone="Europe/Kyiv"
      labels={agendaLocaleLabels(locale)}
      onEventMove={move => setEvents(prev => moveScheduleEvent(prev, move.eventId, move))}
    />
  )
}

function GanttChartDemo() {
  const locale = getContentLocale()
  const data = sampleGanttData(locale)
  const [tasks, setTasks] = createSignal(data.tasks)
  return (
    <GanttChart
      label="Solid Gantt chart"
      tasks={tasks()}
      today="2026-09-08"
      locale={locale === 'uk' ? 'uk-UA' : 'en-US'}
      labels={data.labels}
      onTaskChange={change => setTasks(prev => updateGanttTask(prev, change))}
    />
  )
}

function ResourcePlannerDemo() {
  const locale = getContentLocale()
  const data = samplePlannerData(locale)
  const [allocations, setAllocations] = createSignal(data.allocations)
  return (
    <ResourcePlanner
      label="Solid resource planner"
      resources={data.resources}
      allocations={allocations()}
      defaultView="day"
      defaultDate={scheduleAnchorDate}
      today={scheduleAnchorDate}
      locale={locale === 'uk' ? 'uk-UA' : 'en-US'}
      timeZone="Europe/Kyiv"
      startHour={8}
      endHour={18}
      labels={data.labels}
      onAllocationMove={move => setAllocations(prev => moveResourceAllocation(prev, move))}
    />
  )
}

function FloatingActionDemo() {
  const [count, setCount] = createSignal(0)

  return (
    <div style={{ display: 'flex', 'flex-direction': 'column', gap: '0.75rem' }}>
      <p style={{ margin: 0, 'font-weight': 600 }}>Solid floating action</p>
      <div style={fabStageStyle}>
        <p style={{ margin: 0, 'font-size': '0.875rem' }}>
          Contained stage for the extended floating action button.
        </p>
        <FloatingAction
          label="Solid add course"
          extended
          placement="bottom-end"
          color="primary"
          icon={<span>+</span>}
          onClick={() => setCount(n => n + 1)}
        />
      </div>
      <output aria-live="polite">
        {count() === 0 ? 'No action triggered yet.' : `Solid add course triggered ${count()} time(s).`}
      </output>
    </div>
  )
}

function SidebarNavDemo() {
  const [active, setActive] = createSignal(courses[0])
  const [groupOpen, setGroupOpen] = createSignal(false)

  return (
    <div style={{ display: 'flex', 'flex-direction': 'column', gap: '0.75rem', 'max-inline-size': '18rem' }}>
      <p style={{ margin: 0, 'font-weight': 600 }}>Solid sidebar navigation</p>
      <div style={frameStyle}>
        <SidebarNav label="Solid course sidebar" collapsible>
          <SidebarNavGroup title="Core courses" defaultOpen>
            <For each={courses.slice(0, 2)}>{course => (
              <NavLink
                href="#/components/sidebar-nav"
                active={active() === course}
                onClick={event => {
                  event.preventDefault()
                  setActive(course)
                }}
              >
                {course}
              </NavLink>
            )}</For>
          </SidebarNavGroup>
          <SidebarNavGroup
            title="Electives"
            onToggle={event => setGroupOpen(event.currentTarget.open)}
          >
            <For each={courses.slice(2)}>{course => (
              <NavLink
                href="#/components/sidebar-nav"
                active={active() === course}
                onClick={event => {
                  event.preventDefault()
                  setActive(course)
                }}
              >
                {course}
              </NavLink>
            )}</For>
          </SidebarNavGroup>
        </SidebarNav>
      </div>
      <output aria-live="polite">
        Active: {active()}; Electives: {groupOpen() ? 'open' : 'closed'}
      </output>
    </div>
  )
}

function CalendarDemo() {
  const [value, setValue] = createSignal(calendarRange.defaultValue)

  return (
    <div style={{ display: 'flex', 'flex-direction': 'column', gap: '0.75rem' }}>
      <p style={{ margin: 0, 'font-weight': 600 }}>Solid calendar</p>
      <Calendar
        label="Solid course calendar"
        value={value()}
        locale={calendarRange.locale}
        min={calendarRange.min}
        max={calendarRange.max}
        description="Pick a date between 7 September and 30 October 2026."
        onValueChange={setValue}
      />
      <output aria-live="polite">Selected date: {value()}</output>
    </div>
  )
}

function ColorPickerDemo() {
  const [value, setValue] = createSignal(defaultAccent)
  const [submitted, setSubmitted] = createSignal('Not submitted yet')

  return (
    <div style={{ display: 'grid', gap: '0.75rem' }}>
      <form
        style={{ display: 'flex', 'flex-direction': 'column', gap: '0.75rem', 'max-inline-size': '22rem' }}
        onSubmit={event => {
          event.preventDefault()
          const entry = new FormData(event.currentTarget).get('accent')
          setSubmitted(`Submitted: ${typeof entry === 'string' && entry ? entry : '(empty)'}`)
        }}
        onReset={() => {
          setValue(defaultAccent)
          setSubmitted(`Reset to ${defaultAccent}`)
        }}
      >
        <ColorPicker
          name="accent"
          label="Solid course color"
          description="Pick a swatch, open the picker, or type a color."
          value={value()}
          alpha
          required
          swatches={accentSwatches}
          onValueChange={setValue}
        />
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button type="submit">Submit color</button>
          <button type="reset">Reset color</button>
        </div>
      </form>
      <output aria-live="polite">Value: {value() || '(empty)'}; {submitted()}</output>
    </div>
  )
}

function MaskedInputDemo() {
  const copy = maskedInputCopy()
  const [value, setValue] = createSignal('')
  const [shown, setShown] = createSignal('')
  const [sent, setSent] = createSignal(copy.nothing)

  return (
    <form
      style={{ display: 'grid', gap: '0.75rem', 'max-inline-size': '26rem' }}
      onSubmit={event => {
        event.preventDefault()
        setSent(`${copy.sent}: ${rawText(new FormData(event.currentTarget).get('iban'))}`)
      }}
      onReset={() => {
        setValue('')
        setShown('')
        setSent(copy.nothing)
      }}
    >
      <MaskedInput
        mask="iban"
        name="iban"
        label={`Solid: ${copy.iban}`}
        description={copy.ibanHelp}
        incompleteMessage={copy.ibanShort}
        required
        value={value()}
        onValueChange={(next, details) => {
          setValue(next)
          setShown(details.masked)
        }}
      />
      <div style={{ display: 'flex', gap: '0.5rem' }}>
        <button type="submit">{copy.save}</button>
        <button type="reset">{copy.reset}</button>
      </div>
      <p role="status" style="margin:0">{copy.shown}: {rawText(shown())} · {copy.raw}: {rawText(value())} · {sent()}</p>
    </form>
  )
}

function SignaturePadDemo() {
  const texts = signaturePadTexts()
  const [value, setValue] = createSignal('')
  const [submitted, setSubmitted] = createSignal('')

  return (
    <div style={{ display: 'grid', gap: '0.75rem', 'max-inline-size': '30rem' }}>
      <form
        style={{ display: 'grid', gap: '0.75rem' }}
        onSubmit={event => {
          event.preventDefault()
          setSubmitted(texts.describe(new FormData(event.currentTarget).get('signature')))
        }}
        onReset={() => {
          setValue('')
          setSubmitted('')
        }}
      >
        <SignaturePad
          name="signature"
          label={`${texts.label} (Solid)`}
          description={texts.description}
          labels={texts.labels}
          required
          value={value()}
          onValueChange={setValue}
        />
        <div style={{ display: 'flex', 'flex-wrap': 'wrap', gap: '0.5rem' }}>
          <button type="submit">{texts.submit}</button>
          <button type="reset">{texts.reset}</button>
        </div>
      </form>
      <output aria-live="polite">{submitted() || texts.describe(value())}</output>
    </div>
  )
}

function PhoneFieldDemo() {
  const example = phoneExamples[getContentLocale()]
  const [value, setValue] = createSignal('')
  const [country, setCountry] = createSignal<string | undefined>('UA')
  const [submitted, setSubmitted] = createSignal('')

  return (
    <div style={{ display: 'grid', gap: '0.75rem' }}>
      <form
        style={{ display: 'flex', 'flex-direction': 'column', gap: '0.75rem', 'max-inline-size': '22rem' }}
        onSubmit={event => {
          event.preventDefault()
          setSubmitted(String(new FormData(event.currentTarget).get('phone')))
        }}
        onReset={() => {
          setValue('')
          setCountry('UA')
          setSubmitted('')
        }}
      >
        <PhoneField
          name="phone"
          label={`Solid: ${example.label}`}
          description={example.description}
          locale={example.locale}
          labels={example.labels}
          defaultCountry="UA"
          value={value()}
          required
          onValueChange={setValue}
          onCountryChange={setCountry}
        />
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button type="submit">{example.submit}</button>
          <button type="reset">{example.reset}</button>
        </div>
      </form>
      <output aria-live="polite">{country()}: {value() || '—'} · FormData: {submitted() || '—'}</output>
    </div>
  )
}

function MoneyFieldDemo() {
  const example = moneyExample()
  const [value, setValue] = createSignal(example.defaultPrice)
  const [currency, setCurrency] = createSignal(example.defaultCurrency)
  const [submitted, setSubmitted] = createSignal('')

  return (
    <form
      style={{ display: 'flex', 'flex-direction': 'column', gap: '0.75rem', 'max-inline-size': '22rem' }}
      onSubmit={event => {
        event.preventDefault()
        setSubmitted(example.describeSubmission(event.currentTarget))
      }}
      onReset={() => {
        setValue(example.defaultPrice)
        setCurrency(example.defaultCurrency)
        setSubmitted('')
      }}
    >
      <MoneyField
        name="price"
        currencyName="currency"
        label={`Solid: ${example.price}`}
        description={example.priceHelp}
        locale={example.locale}
        labels={example.labels}
        currencies={example.currencies}
        value={value()}
        currency={currency()}
        required
        onValueChange={setValue}
        onCurrencyChange={setCurrency}
      />
      <div style={{ display: 'flex', gap: '0.5rem' }}>
        <button type="submit">{example.submit}</button>
        <button type="reset">{example.reset}</button>
      </div>
      <p role="status" style="margin:0">{submitted() || example.describe(value(), currency())}</p>
    </form>
  )
}

function DateInputDemo() {
  const [value, setValue] = createSignal(calendarRange.defaultValue)
  const [submitted, setSubmitted] = createSignal('Not submitted yet')

  return (
    <div style={{ display: 'grid', gap: '0.75rem' }}>
      <form
        style={{ display: 'flex', 'flex-direction': 'column', gap: '0.75rem', 'max-inline-size': '22rem' }}
        onSubmit={event => {
          event.preventDefault()
          const formData = new FormData(event.currentTarget)
          const entry = formData.get('courseDate')
          setSubmitted(`Submitted: ${typeof entry === 'string' && entry ? entry : '(empty)'}`)
        }}
        onReset={() => {
          setValue(calendarRange.defaultValue)
          setSubmitted(`Reset to ${calendarRange.defaultValue}`)
        }}
      >
        <DateInput
          name="courseDate"
          label="Solid enrollment date"
          value={value()}
          locale={calendarRange.locale}
          min={calendarRange.min}
          max={calendarRange.max}
          description="Choose a date between 2026-09-07 and 2026-10-30."
          onValueChange={setValue}
        />
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button type="submit">Submit date</button>
          <button type="reset">Reset date</button>
        </div>
      </form>
      <output aria-live="polite">Value: {value() || '(empty)'}; {submitted()}</output>
    </div>
  )
}

function MultiAutocompleteDemo() {
  const [selected, setSelected] = createSignal<string[]>([cities[0]!.value])

  return (
    <div style={{ display: 'flex', 'flex-direction': 'column', gap: '0.75rem', 'max-inline-size': '24rem' }}>
      <MultiAutocomplete
        label="Solid campus cities"
        placeholder="Filter cities"
        items={cities}
        value={selected()}
        clearable
        onSelectionChange={setSelected}
      />
      <output aria-live="polite">Selected cities: {selected().join(', ') || 'none'}</output>
    </div>
  )
}

function TransferListDemo() {
  const { students, enrolled, labels, text } = transferListExample()
  const [value, setValue] = createSignal(enrolled)
  const [saved, setSaved] = createSignal('')

  return (
    <form
      style={{ display: 'grid', gap: '0.75rem', 'inline-size': '100%' }}
      onSubmit={event => {
        event.preventDefault()
        setSaved(`${text.saved}: ${new FormData(event.currentTarget).getAll('students').join(', ')}`)
      }}
      onReset={() => {
        setValue(enrolled)
        setSaved('')
      }}
    >
      <TransferList
        label={`Solid: ${text.students}`}
        name="students"
        items={students}
        labels={labels}
        required
        reorderable
        value={value()}
        onValueChange={setValue}
      />
      <div style={{ display: 'flex', gap: '0.5rem' }}>
        <button type="submit">{text.save}</button>
        <button type="reset">{text.reset}</button>
      </div>
      <p role="status" style="margin:0">{saved()}</p>
    </form>
  )
}

function TreeSelectDemo() {
  const [selected, setSelected] = createSignal<string[]>(defaultAudience)
  const [submitted, setSubmitted] = createSignal('Not submitted yet')
  const loadChildren = createGroupLoader()

  return (
    <div style={{ display: 'grid', gap: '0.75rem', 'max-inline-size': '22rem' }}>
      <form
        style={{ display: 'grid', gap: '0.75rem' }}
        onSubmit={event => {
          event.preventDefault()
          setSubmitted(`Submitted: ${new FormData(event.currentTarget).getAll('audience').join(', ')}`)
        }}
        onReset={() => {
          setSelected(defaultAudience)
          setSubmitted('Reset')
        }}
      >
        <TreeSelect
          name="audience"
          label="Solid course audience"
          items={facultyTree}
          selectionMode="multiple"
          searchable
          clearable
          required
          selectedKeys={selected()}
          loadChildren={loadChildren}
          onSelectionChange={setSelected}
        />
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button type="submit">Submit audience</button>
          <button type="reset">Reset audience</button>
        </div>
      </form>
      <output aria-live="polite">Value: {selected().join(', ') || 'empty'}; {submitted()}</output>
    </div>
  )
}

function KanbanDemo() {
  const texts = taskTexts()
  const [columns, setColumns] = createSignal(taskColumns())
  const [status, setStatus] = createSignal(texts.hint)

  return (
    <div style={{ display: 'grid', gap: '0.75rem', 'min-inline-size': '0' }}>
      <Kanban
        label={`Solid: ${texts.name}`}
        columns={columns()}
        labels={taskLabels()}
        onMove={async move => {
          setStatus(texts.saving)
          const accepted = await saveTaskMove(move)
          if (accepted) setColumns(current => moveKanbanCard(current, move))
          setStatus(accepted ? texts.saved : texts.refused)
        }}
      />
      <output>{status()}</output>
    </div>
  )
}

function TreeViewDemo() {
  const [selected, setSelected] = createSignal<string[]>(['week-1'])
  const loadChildren = createArchiveLoader()

  return (
    <div style={{ display: 'grid', gap: '0.75rem', 'max-inline-size': '24rem' }}>
      <TreeView
        label="Solid course files"
        items={courseTree}
        defaultExpandedKeys={['lessons']}
        selectionMode="multiple"
        selectedKeys={selected()}
        loadChildren={loadChildren}
        onSelectionChange={setSelected}
      />
      <output aria-live="polite">Selected: {selected().join(', ') || 'none'}</output>
    </div>
  )
}

function CheckboxGroupDemo() {
  const [submitted, setSubmitted] = createSignal('Not submitted yet')

  return (
    <div style={{ display: 'grid', gap: '0.75rem' }}>
      <form
        style={{ display: 'flex', 'flex-direction': 'column', gap: '0.75rem' }}
        onSubmit={event => {
          event.preventDefault()
          const values = new FormData(event.currentTarget).getAll('courses').map(String)
          setSubmitted(`Submitted: ${values.join(', ') || 'none'}`)
        }}
        onReset={() => setSubmitted('Form reset')}
      >
        <CheckboxGroup
          name="courses"
          label="Solid required courses"
          description="Select at least one course."
          defaultValue={[courses[0]]}
          required
        >
          <For each={courses}>{course => <Checkbox value={course}>{course}</Checkbox>}</For>
        </CheckboxGroup>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button type="submit">Submit courses</button>
          <button type="reset">Reset courses</button>
        </div>
      </form>
      <output aria-live="polite">{submitted()}</output>
    </div>
  )
}

function PaginationDemo() {
  const [page, setPage] = createSignal(1)

  return (
    <div style={{ display: 'flex', 'flex-direction': 'column', gap: '0.75rem' }}>
      <p style={{ margin: 0, 'font-weight': 600 }}>Solid pagination</p>
      <Pagination
        total={12}
        page={page()}
        showControls
        label="Solid pages"
        onPageChange={setPage}
      />
      <output aria-live="polite">Page {page()} of 12</output>
    </div>
  )
}

function CommandPaletteDemo() {
  const [open, setOpen] = createSignal(false)
  const [status, setStatus] = createSignal('No command yet')

  return (
    <div style={{ display: 'grid', gap: '0.75rem', 'justify-items': 'start' }}>
      <button type="button" aria-haspopup="dialog" onClick={() => setOpen(true)}>Open Solid commands</button>
      <CommandPalette
        label="Solid course commands"
        items={commands}
        open={open()}
        showRecent
        allowFavorites
        onOpenChange={setOpen}
        onAction={(_, item) => setStatus(`Ran: ${item.label}`)}
      />
      <output aria-live="polite">{status()}</output>
    </div>
  )
}

const solidTourSteps = tourSteps('solid')

function ProductTourDemo() {
  const [open, setOpen] = createSignal(false)
  const [status, setStatus] = createSignal('Not seen yet')

  return (
    <div style={{ display: 'grid', gap: '0.75rem', 'justify-items': 'start' }}>
      <button type="button" onClick={() => setOpen(true)}>Start the Solid tour</button>
      <div style={{ display: 'flex', 'flex-wrap': 'wrap', gap: '0.5rem' }}>
        <input id="tour-solid-search" type="search" aria-label="Search Solid courses" />
        <button type="button" id="tour-solid-filter">Filter</button>
        <button type="button" id="tour-solid-create">New course</button>
      </div>
      <ProductTour
        steps={solidTourSteps}
        version="2026-12"
        open={open()}
        onOpenChange={setOpen}
        onEnd={({ reason, version }) => setStatus(`Seen version ${version} (${reason})`)}
      />
      <output aria-live="polite">{status()}</output>
    </div>
  )
}

function FeatureHintDemo() {
  const [open, setOpen] = createSignal(false)

  return (
    <div>
      <button type="button" id="hint-solid" onClick={() => setOpen(true)}>Export from Solid</button>
      <FeatureHint {...exportHint} target="#hint-solid" open={open()} onOpenChange={setOpen} />
    </div>
  )
}

function ConfirmPopoverDemo() {
  const [status, setStatus] = createSignal('Click button to confirm')
  return (
    <div style={{ display: 'flex', gap: '0.75rem', 'align-items': 'center', 'flex-wrap': 'wrap' }}>
      <ConfirmPopover
        title="Delete course draft?"
        description="Draft changes cannot be recovered."
        confirmLabel="Delete"
        cancelLabel="Keep"
        onConfirm={() => { setStatus('Confirmed deletion') }}
        onCancel={() => { setStatus('Cancelled') }}
      >
        <button type="button">Delete draft (Solid)</button>
      </ConfirmPopover>
      <output aria-live="polite">{status()}</output>
    </div>
  )
}

function SelectionBarDemo() {
  const { selectionActions } = overlayDemoData()
  const [count, setCount] = createSignal(2)
  const [status, setStatus] = createSignal('')
  return (
    <div style={{ display: 'grid', gap: '0.75rem' }}>
      <div>
        <button type="button" onClick={() => setCount(c => (c === 0 ? 3 : c + 1))}>
          Select row ({count()})
        </button>
      </div>
      <SelectionBar
        count={count()}
        total={10}
        placement="inline"
        actions={selectionActions}
        onAction={id => setStatus(`Action: ${id}`)}
        onSelectAll={() => { setCount(10); setStatus('Selected all 10') }}
        onClear={() => { setCount(0); setStatus('Cleared selection') }}
      />
      <output aria-live="polite">{status() || `${count()} rows selected`}</output>
    </div>
  )
}

function UnsavedChangesBarDemo() {
  const [dirty, setDirty] = createSignal(true)
  const [status, setStatus] = createSignal('')
  return (
    <div style={{ display: 'grid', gap: '0.75rem' }}>
      <div>
        <button type="button" onClick={() => { setDirty(true); setStatus('Edited draft') }}>
          Mark dirty
        </button>
      </div>
      <UnsavedChangesBar
        dirty={dirty()}
        placement="inline"
        onSave={() => { setDirty(false); setStatus('Saved changes') }}
        onDiscard={() => { setDirty(false); setStatus('Discarded changes') }}
      />
      <output aria-live="polite">{status() || (dirty() ? 'Unsaved edits pending' : 'Clean')}</output>
    </div>
  )
}

function ConnectionBarDemo() {
  const [conn, setConn] = createSignal<ConnectionStatus>('offline')
  const [status, setStatus] = createSignal('')
  return (
    <div style={{ display: 'grid', gap: '0.75rem' }}>
      <div style={{ display: 'flex', gap: '0.5rem', 'flex-wrap': 'wrap' }}>
        <button type="button" onClick={() => { setConn('offline'); setStatus('Offline') }}>Offline</button>
        <button type="button" onClick={() => { setConn('reconnecting'); setStatus('Reconnecting') }}>Reconnecting</button>
        <button type="button" onClick={() => { setConn('online'); setStatus('Back online') }}>Back online</button>
      </div>
      <ConnectionBar
        status={conn()}
        placement="inline"
        onlineDuration={0}
        onRetry={() => { setConn('reconnecting'); setStatus('Retrying...') }}
      />
      <output aria-live="polite">{status() || `Status: ${conn()}`}</output>
    </div>
  )
}

function ShortcutSheetDemo() {
  const { shortcuts } = overlayDemoData()
  const [open, setOpen] = createSignal(false)
  return (
    <div style={{ display: 'grid', gap: '0.75rem', 'justify-items': 'start' }}>
      <button type="button" onClick={() => setOpen(true)}>Open Solid shortcuts (?)</button>
      <ShortcutSheet groups={shortcuts} open={open()} onOpenChange={setOpen} searchable />
      <output aria-live="polite">{open() ? 'Shortcut sheet open' : 'Press ? or click to open'}</output>
    </div>
  )
}

function SessionWarningDemo() {
  const [open, setOpen] = createSignal(false)
  const [status, setStatus] = createSignal('Session active')
  return (
    <div style={{ display: 'grid', gap: '0.75rem', 'justify-items': 'start' }}>
      <button type="button" onClick={() => setOpen(true)}>Preview Solid session warning</button>
      <SessionWarning
        open={open()}
        remainingSeconds={45}
        onExtend={() => { setOpen(false); setStatus('Session extended') }}
        onSignOut={() => { setOpen(false); setStatus('Signed out') }}
        onExpire={() => { setOpen(false); setStatus('Session expired') }}
      />
      <output aria-live="polite">{status()}</output>
    </div>
  )
}

function CookieConsentDemo() {
  const { cookieCategories } = overlayDemoData()
  const [open, setOpen] = createSignal(false)
  const [status, setStatus] = createSignal('No preference saved')
  return (
    <div style={{ display: 'grid', gap: '0.75rem', 'justify-items': 'start' }}>
      <button type="button" onClick={() => setOpen(true)}>Open Solid cookie choices</button>
      <CookieConsent
        open={open()}
        modal
        categories={cookieCategories}
        onOpenChange={setOpen}
        onSave={(_prefs, choice) => { setOpen(false); setStatus(`Saved: ${choice}`) }}
      />
      <output aria-live="polite">{status()}</output>
    </div>
  )
}

function NotificationCenterDemo() {
  const [items, setItems] = createSignal(overlayDemoData().notifications.map(item => ({ ...item })))
  const [status, setStatus] = createSignal('')
  return (
    <div style={{ display: 'flex', gap: '0.75rem', 'align-items': 'center', 'flex-wrap': 'wrap' }}>
      <NotificationCenter
        items={items()}
        dismissible
        onMarkRead={(id, read) => {
          setItems(prev => prev.map(i => (i.id === id ? { ...i, read } : i)))
          setStatus(`Marked ${id} ${read ? 'read' : 'unread'}`)
        }}
        onMarkAllRead={() => {
          setItems(prev => prev.map(i => ({ ...i, read: true })))
          setStatus('Marked all read')
        }}
        onDismiss={id => {
          setItems(prev => prev.filter(i => i.id !== id))
          setStatus(`Dismissed ${id}`)
        }}
      />
      <output aria-live="polite">{status() || `${items().filter(i => !i.read).length} unread`}</output>
    </div>
  )
}

function SwipeActionsDemo() {
  const { swipeLeading, swipeTrailing } = overlayDemoData()
  const [status, setStatus] = createSignal('Swipe row or open More actions')
  return (
    <div style={{ display: 'grid', gap: '0.75rem', 'max-inline-size': '26rem' }}>
      <SwipeActions
        leadingActions={swipeLeading}
        trailingActions={swipeTrailing}
        onAction={id => setStatus(`Triggered: ${id}`)}
      >
        <div style={tileStyle}>
          <strong>Algebra homework</strong> — Swipe or use menu
        </div>
      </SwipeActions>
      <output aria-live="polite">{status()}</output>
    </div>
  )
}

function PullToRefreshDemo() {
  const [count, setCount] = createSignal(0)
  return (
    <div style={{ display: 'grid', gap: '0.75rem', 'max-inline-size': '26rem' }}>
      <PullToRefresh showRefreshButton onRefresh={() => { setCount(c => c + 1) }}>
        <div style={tileStyle}>
          Solid feed — refreshed {count()} time(s). Pull down or press Refresh.
        </div>
      </PullToRefresh>
      <output aria-live="polite">Refreshes: {count()}</output>
    </div>
  )
}

function HooksDemo() {
  const [lastEvent, setLastEvent] = createSignal('Ready')
  const disclosure = useDisclosure({
    onOpenChange: open => setLastEvent(open ? 'Panel opened' : 'Panel closed'),
  })
  let toggleEl: HTMLButtonElement | undefined
  let panelEl: HTMLDivElement | undefined
  useHotkey('mod+shift+e', () => {
    disclosure.toggle()
    setLastEvent('Toggled via Mod+Shift+E')
  })
  useInteractOutside(() => [panelEl, toggleEl], () => {
    disclosure.close()
    setLastEvent('Closed via outside press')
  }, { disabled: () => !disclosure.isOpen() })

  const copy = useCopy(() => inviteCode, {
    onCopy: text => setLastEvent(`Copied ${text}`),
    onCopyError: () => setLastEvent('Could not copy. Select the text and copy it yourself.'),
  })

  const [query, setQuery] = createSignal('')
  const debouncedQuery = useDebouncedValue(query, 200)

  const [wideBox, setWideBox] = createSignal(false)
  const [measuredEl, setMeasuredEl] = createSignal<HTMLDivElement | undefined>(undefined)
  const size = useElementSize(measuredEl)

  const { announce } = useAnnouncer()
  const [announceCount, setAnnounceCount] = createSignal(0)

  const isWide = useMediaQuery('(min-width: 48rem)')
  const reducedMotion = useReducedMotion()

  return (
    <div style={{ display: 'flex', 'flex-direction': 'column', gap: '0.75rem', 'max-inline-size': '30rem' }}>
      <p style={{ margin: 0, 'font-weight': 600 }}>Solid hooks panel</p>

      <div style={{ display: 'flex', gap: '0.5rem', 'flex-wrap': 'wrap', 'align-items': 'center' }}>
        <button
          ref={node => { toggleEl = node }}
          type="button"
          aria-expanded={disclosure.isOpen() ? 'true' : 'false'}
          onClick={disclosure.toggle}
        >
          {disclosure.isOpen() ? 'Close panel' : 'Open panel'} (Mod+Shift+E)
        </button>
        <button type="button" onClick={copy.copy}>
          Copy {inviteCode} ({copy.state()})
        </button>
        <button
          type="button"
          onClick={() => {
            const next = announceCount() + 1
            setAnnounceCount(next)
            announce(`Solid announcement ${next}`, 'polite')
            setLastEvent(`Announced #${next}`)
          }}
        >
          Announce status
        </button>
      </div>

      <div ref={node => { panelEl = node }} hidden={!disclosure.isOpen()} style={frameStyle}>
        Disclosure panel open. Click outside or press Mod+Shift+E to close.
      </div>

      <label style={{ display: 'flex', 'flex-direction': 'column', gap: '0.25rem' }}>
        <span>Solid debounced filter</span>
        <input
          type="text"
          value={query()}
          placeholder="Type to debounce"
          onInput={event => setQuery(event.currentTarget.value)}
        />
      </label>

      <div style={{ display: 'flex', 'flex-direction': 'column', gap: '0.5rem' }}>
        <div>
          <button type="button" onClick={() => setWideBox(v => !v)}>
            Resize box ({wideBox() ? '280px' : '180px'})
          </button>
        </div>
        <div
          ref={setMeasuredEl}
          style={{
            ...tileStyle,
            'inline-size': wideBox() ? '280px' : '180px',
            'max-inline-size': '100%',
            resize: 'horizontal',
            overflow: 'auto',
          }}
        >
          Measured: {Math.round(size().width)} × {Math.round(size().height)} px
        </div>
      </div>

      <div style={{ 'font-size': '0.875rem' }}>
        Debounced: {debouncedQuery() || '—'} | Wide (&ge;48rem): {isWide() ? 'yes' : 'no'} | Reduced motion: {reducedMotion() ? 'yes' : 'no'}
      </div>

      <output aria-live="polite">{lastEvent()}</output>
    </div>
  )
}

function MediaFieldDemo(props: { kind: 'image-cropper' | 'camera-capture' | 'voice-recorder' | 'barcode-scanner' | 'image-annotator' }) {
  const texts = mediaFieldsTexts()
  const [submitted, setSubmitted] = createSignal('')
  return (
    <div style={{ display: 'grid', gap: '0.75rem', 'inline-size': '100%', 'max-inline-size': '36rem' }}>
      <form
        style={{ display: 'grid', gap: '0.75rem' }}
        onSubmit={event => {
          event.preventDefault()
          const data = new FormData(event.currentTarget)
          if (props.kind === 'image-cropper') setSubmitted(texts.imageCropper.describe(data.get('avatar')))
          else if (props.kind === 'camera-capture') setSubmitted(texts.cameraCapture.describe(data.get('photo')))
          else if (props.kind === 'voice-recorder') setSubmitted(texts.voiceRecorder.describe(data.get('voice')))
          else if (props.kind === 'barcode-scanner') setSubmitted(texts.barcodeScanner.describe(data.get('code')))
          else setSubmitted(texts.imageAnnotator.describe(data.get('markup')))
        }}
        onReset={() => setSubmitted('')}
      >
        <Switch>
          <Match when={props.kind === 'image-cropper'}>
            <ImageCropper name="avatar" label={`${texts.imageCropper.label} (Solid)`} description={texts.imageCropper.description} src={samplePhotoUrl} aspectRatio={1} labels={texts.imageCropper.labels} required />
          </Match>
          <Match when={props.kind === 'camera-capture'}>
            <CameraCapture name="photo" label={`${texts.cameraCapture.label} (Solid)`} description={texts.cameraCapture.description} labels={texts.cameraCapture.labels} required />
          </Match>
          <Match when={props.kind === 'voice-recorder'}>
            <VoiceRecorder name="voice" label={`${texts.voiceRecorder.label} (Solid)`} description={texts.voiceRecorder.description} maxDuration={120} labels={texts.voiceRecorder.labels} required />
          </Match>
          <Match when={props.kind === 'barcode-scanner'}>
            <BarcodeScanner name="code" label={`${texts.barcodeScanner.label} (Solid)`} description={texts.barcodeScanner.description} placeholder={texts.barcodeScanner.placeholder} defaultValue="UA-2026-0042" labels={texts.barcodeScanner.labels} required />
          </Match>
          <Match when={props.kind === 'image-annotator'}>
            <ImageAnnotator name="markup" label={`${texts.imageAnnotator.label} (Solid)`} description={texts.imageAnnotator.description} src={samplePhotoUrl} defaultValue={sampleAnnotations} labels={texts.imageAnnotator.labels} required />
          </Match>
        </Switch>
        <div style={{ display: 'flex', 'flex-wrap': 'wrap', gap: '0.5rem' }}>
          <button type="submit">{texts.submit}</button>
          <button type="reset">{texts.reset}</button>
        </div>
      </form>
      <output aria-live="polite">{submitted() || texts.notSubmitted}</output>
    </div>
  )
}

function InteractionHooksDemo() {
  const t = interactionHooksCopy()
  const [lastEvent, setLastEvent] = createSignal(t.ready)
  const [rootEl, setRootEl] = createSignal<HTMLDivElement | undefined>(undefined)
  const [rovingEl, setRovingEl] = createSignal<HTMLDivElement | undefined>(undefined)
  const [trapEl, setTrapEl] = createSignal<HTMLDivElement | undefined>(undefined)
  const [longPressEl, setLongPressEl] = createSignal<HTMLButtonElement | undefined>(undefined)
  const [swipeEl, setSwipeEl] = createSignal<HTMLDivElement | undefined>(undefined)
  const [dragEl, setDragEl] = createSignal<HTMLButtonElement | undefined>(undefined)
  const [presenceEl, setPresenceEl] = createSignal<HTMLDivElement | undefined>(undefined)
  const [trapActive, setTrapActive] = createSignal(false)
  const [scrollLocked, setScrollLocked] = createSignal(false)
  const [noticeOpen, setNoticeOpen] = createSignal(false)
  const [place, setPlace] = createSignal({ x: 0, y: 0 })

  const selection = useRowSelection({ keys: t.subjects, disabledKeys: [t.closedSubject] })
  useRovingFocus(rovingEl)
  useFocusTrap(trapEl, { active: trapActive, onEscape: () => setTrapActive(false) })
  useScrollLock(scrollLocked)
  const viewport = useVisualViewport()
  const longPress = useLongPress(longPressEl, { onLongPress: () => setLastEvent(t.archived) })
  useSwipe(swipeEl, { axis: 'horizontal', onSwipe: ({ direction }) => setLastEvent(t.swiped(t.directions[direction])) })
  const drag = useDrag(dragEl, {
    label: t.dragName,
    labels: t.dragLabels,
    onEnd: ({ delta }) => {
      setPlace(({ x, y }) => ({ x: x + delta.x, y: y + delta.y }))
      setLastEvent(t.dropped(delta))
    },
  })
  const translate = () => {
    const { x, y } = drag().dragging ? drag().delta : { x: 0, y: 0 }
    return `${place().x + x}px ${place().y + y}px`
  }
  // The page around this demo takes files too, so this one listens on its own element.
  const files = () => ({ target: rootEl(), disabled: !rootEl() })
  const pageDrop = usePageDrop(() => ({ ...files(), accept: 'image/*,.pdf', onDrop: dropped => setLastEvent(t.filesDropped(dropped)) }))
  usePasteImage(() => ({ ...files(), onPaste: pasted => setLastEvent(t.filesPasted(pasted)) }))
  const presence = usePresence(noticeOpen, presenceEl)

  return (
    <div ref={setRootEl} style={{ display: 'grid', gap: '0.75rem', 'max-inline-size': '30rem', 'margin-block-start': '1rem', 'padding-block-start': '1rem', 'border-block-start': '1px solid var(--um-default-200,#e4e4e7)' }}>
      <div role="group" aria-label={t.subjectsLabel} style={{ display: 'flex', gap: '0.375rem', 'flex-wrap': 'wrap', 'align-items': 'center' }}>
        <button type="button" onClick={() => selection.toggleAll()}>{t.selectAll}</button>
        <For each={t.subjects}>
          {key => (
            <button
              type="button"
              disabled={selection.isDisabled(key)}
              aria-pressed={selection.isSelected(key) ? 'true' : 'false'}
              onClick={event => selection.toggle(key, { shiftKey: event.shiftKey })}
            >
              {selection.isSelected(key) ? '✓ ' : ''}{key}
            </button>
          )}
        </For>
        <span>{t.selected(selection.selectedCount())}</span>
      </div>
      <div ref={setRovingEl} role="toolbar" aria-label={t.toolbar} style={{ display: 'flex', gap: '0.375rem' }}>
        <button type="button">{t.bold}</button>
        <button type="button" disabled>{t.italic}</button>
        <button type="button">{t.code}</button>
      </div>
      <div ref={setTrapEl} style={{ ...frameStyle, display: 'flex', gap: '0.5rem', 'flex-wrap': 'wrap' }}>
        <button type="button" onClick={() => setTrapActive(active => !active)}>{trapActive() ? t.trapOff : t.trapOn}</button>
        <button type="button" onClick={() => setScrollLocked(locked => !locked)}>{scrollLocked() ? t.lockOff : t.lockOn}</button>
        <button ref={setLongPressEl} type="button">{longPress.pressing() ? t.holding : t.hold}</button>
        <button ref={setDragEl} type="button" style={{ translate: translate() }}>{t.dragCard}</button>
      </div>
      <div ref={setSwipeEl} style={frameStyle}>{t.swipe}</div>
      <div style={frameStyle}>{pageDrop.dragging() ? t.filesOver : t.filesHint}</div>
      <div style={{ display: 'flex', gap: '0.5rem', 'align-items': 'center', 'flex-wrap': 'wrap' }}>
        <button type="button" onClick={() => setNoticeOpen(open => !open)}>{noticeOpen() ? t.noticeHide : t.noticeShow}</button>
        {presence.present() && (
          <div ref={setPresenceEl} data-state={presence.state()} style={{ ...tileStyle, animation: `var(--um-animation-appearance-${presence.state() === 'closing' ? 'out' : 'in'})` }}>
            {t.notice}
          </div>
        )}
      </div>
      <span>{t.viewport(viewport().width, viewport().height)}</span>
      <output aria-live="polite">{lastEvent()}</output>
    </div>
  )
}

function ButtonDemo() {
  const [clicks, setClicks] = createSignal(0)
  const [loading, setLoading] = createSignal(false)

  return (
    <div style={{ display: 'flex', 'flex-direction': 'column', gap: '0.75rem' }}>
      <div style={{ display: 'flex', gap: '0.5rem', 'flex-wrap': 'wrap', 'align-items': 'center' }}>
        <Button type="button" color="primary" variant="solid" onClick={() => setClicks(n => n + 1)}>
          Save draft ({clicks()})
        </Button>
        <Button type="button" color="secondary" variant="bordered" loading={loading()} onClick={() => setLoading(v => !v)}>
          {loading() ? 'Syncing' : 'Toggle loading'}
        </Button>
        <Button
          type="button"
          color="default"
          variant="flat"
          onClick={() => {
            setClicks(0)
            setLoading(false)
          }}
        >
          Reset
        </Button>
      </div>
      <output aria-live="polite">
        Solid clicks: {clicks()} · Loading: {loading() ? 'active' : 'idle'}
      </output>
    </div>
  )
}

function NaturalDateInputDemo() {
  const example = naturalDateExample()
  const [value, setValue] = createSignal(example.defaultValue)
  const [submitted, setSubmitted] = createSignal('')
  return (
    <form
      style={{ display: 'grid', gap: '0.75rem', 'max-inline-size': '26rem' }}
      onSubmit={event => {
        event.preventDefault()
        setSubmitted(example.describeSubmission(event.currentTarget))
      }}
      onReset={() => {
        setValue(example.defaultValue)
        setSubmitted('')
      }}
    >
      <NaturalDateInput
        name="deadline"
        label={`Solid: ${example.label}`}
        placeholder={example.placeholder}
        description={example.description}
        locale={example.locale}
        referenceDate={example.referenceDate}
        labels={example.labels}
        value={value()}
        clearable
        required
        onValueChange={next => setValue(next)}
      />
      <div style={{ display: 'flex', gap: '0.5rem' }}>
        <button type="submit">{example.submit}</button>
        <button type="reset">{example.reset}</button>
      </div>
      <p role="status" style={{ margin: '0' }}>{submitted() || example.describe(value())}</p>
    </form>
  )
}

function CommentExample() {
  const locale = getContentLocale()
  const { label, labels, comments: initial } = commentThreadData[locale]
  const [comments, setComments] = createSignal(initial)
  return (
    <CommentThread
      label={label}
      labels={labels}
      comments={comments()}
      onReply={({ parentId, body }) => { setComments(list => addComment(list, parentId, body, locale)) }}
      onDelete={id => { setComments(list => removeComment(list, id)) }}
    />
  )
}

function InputDemo() {
  const [value, setValue] = createSignal('Algorithms & Data Structures')

  return (
    <div style={{ display: 'grid', gap: '0.75rem', 'max-inline-size': '24rem' }}>
      <Input
        label="Solid course title"
        placeholder="Enter a course title"
        description="Visible in the student syllabus."
        variant="bordered"
        clearable
        value={value()}
        onValueChange={next => setValue(next)}
        onClear={() => setValue('')}
      />
      <output aria-live="polite">
        Value: {value() || 'empty'} ({value().length} chars)
      </output>
    </div>
  )
}

function SelectDemo() {
  const [campus, setCampus] = createSignal('kyiv')
  const [campusLabel, setCampusLabel] = createSignal(campusOptions[0]!.label)

  return (
    <div style={{ display: 'grid', gap: '0.75rem', 'max-inline-size': '22rem' }}>
      <Select
        label="Solid campus"
        placeholder="Choose a campus"
        variant="bordered"
        options={campusOptions}
        value={campus()}
        clearable
        onSelectionChange={(nextValue, nextLabel) => {
          setCampus(nextValue)
          setCampusLabel(nextLabel)
        }}
      />
      <output aria-live="polite">
        Selected campus: {campus() ? `${campusLabel()} (${campus()})` : 'none'}
      </output>
    </div>
  )
}

function SwitchDemo() {
  const [enabled, setEnabled] = createSignal(true)

  return (
    <div style={{ display: 'grid', gap: '0.75rem' }}>
      <ToggleSwitch
        color="success"
        name="solidNotifications"
        checked={enabled()}
        onChange={event => setEnabled(event.currentTarget.checked)}
      >
        Enable Solid course notifications
      </ToggleSwitch>
      <output aria-live="polite">
        Notifications: {enabled() ? 'enabled' : 'paused'}
      </output>
    </div>
  )
}

function TabsDemo() {
  const [selectedKey, setSelectedKey] = createSignal<string>(courseTabItems[0].id)

  return (
    <div style={{ display: 'grid', gap: '0.75rem', 'inline-size': '100%', 'max-inline-size': '32rem' }}>
      <Tabs variant="underlined" color="primary" selectedKey={selectedKey()} onSelectionChange={key => setSelectedKey(key)}>
        <TabList ariaLabel="Solid course sections">
          <For each={courseTabItems}>{item => <Tab id={item.id}>{item.label}</Tab>}</For>
        </TabList>
        <For each={courseTabItems}>
          {item => (
            <TabPanel id={item.id}>
              <p style={{ margin: '0.75rem 0 0' }}>{item.body}</p>
            </TabPanel>
          )}
        </For>
      </Tabs>
      <output aria-live="polite">Active Solid tab: {selectedKey()}</output>
    </div>
  )
}

function AccordionDemo() {
  const [compact, setCompact] = createSignal(false)

  return (
    <div style={{ display: 'grid', gap: '0.75rem', 'inline-size': '100%', 'max-inline-size': '32rem' }}>
      <div>
        <Button type="button" size="sm" variant="bordered" onClick={() => setCompact(v => !v)}>
          {compact() ? 'Standard spacing' : 'Compact spacing'}
        </Button>
      </div>
      <Accordion variant="splitted" selectionMode="single" compact={compact()}>
        <For each={courseFaqItems}>
          {(faq, index) => (
            <AccordionItem
              itemKey={faq.key}
              title={faq.title}
              subtitle={faq.subtitle}
              defaultOpen={index() === 0}
            >
              {faq.body}
            </AccordionItem>
          )}
        </For>
      </Accordion>
      <output aria-live="polite">
        Solid accordion density: {compact() ? 'compact' : 'standard'} ({courseFaqItems.length} items)
      </output>
    </div>
  )
}

function AlertDemo() {
  const [toneIndex, setToneIndex] = createSignal(0)
  const [dismissed, setDismissed] = createSignal(false)
  const tone = () => alertTones[toneIndex()]!

  return (
    <div style={{ display: 'grid', gap: '0.75rem', 'inline-size': '100%', 'max-inline-size': '34rem' }}>
      <div style={{ display: 'flex', gap: '0.5rem', 'flex-wrap': 'wrap' }}>
        <For each={alertTones}>
          {(item, index) => (
            <Button
              type="button"
              size="sm"
              color={item.color}
              variant={index() === toneIndex() ? 'solid' : 'bordered'}
              onClick={() => {
                setToneIndex(index())
                setDismissed(false)
              }}
            >
              {item.label}
            </Button>
          )}
        </For>
      </div>
      <Show
        when={!dismissed()}
        fallback={(
          <div>
            <Button type="button" size="sm" variant="flat" onClick={() => setDismissed(false)}>
              Restore alert
            </Button>
          </div>
        )}
      >
        <Alert
          color={tone().color}
          variant="flat"
          title={tone().title}
          dismissible
          onDismiss={() => setDismissed(true)}
        >
          {tone().body}
        </Alert>
      </Show>
      <output aria-live="polite">
        Solid alert: {dismissed() ? 'dismissed' : `${tone().label} (${tone().title})`}
      </output>
    </div>
  )
}

function BadgeDemo() {
  const [unread, setUnread] = createSignal(3)

  return (
    <div style={{ display: 'grid', gap: '0.75rem' }}>
      <div style={{ display: 'flex', gap: '1.25rem', 'align-items': 'center', 'flex-wrap': 'wrap' }}>
        <Badge content={unread()} color="danger" invisible={unread() === 0}>
          <Button type="button" variant="flat" onClick={() => setUnread(n => n + 1)}>
            Inbox
          </Button>
        </Badge>
        <Badge dot color="success">
          <span style={tileStyle}>Live status</span>
        </Badge>
        <Button type="button" size="sm" variant="bordered" onClick={() => setUnread(n => n + 1)}>
          +1 unread
        </Button>
        <Button type="button" size="sm" variant="light" onClick={() => setUnread(0)}>
          Mark read
        </Button>
      </div>
      <output aria-live="polite">Solid unread notifications: {unread()}</output>
    </div>
  )
}

function SliderDemo() {
  const [hours, setHours] = createSignal(8)

  return (
    <div style={{ display: 'grid', gap: '0.75rem', 'max-inline-size': '24rem' }}>
      <Slider
        label="Solid study hours per week"
        min={1}
        max={20}
        step={1}
        color="primary"
        showValue
        value={hours()}
        onChange={next => setHours(next)}
      />
      <output aria-live="polite">Target workload: {hours()} hours/week</output>
    </div>
  )
}

function ProgressDemo() {
  const [value, setValue] = createSignal(60)
  const [striped, setStriped] = createSignal(false)

  return (
    <div style={{ display: 'grid', gap: '0.75rem', 'inline-size': '100%', 'max-inline-size': '28rem' }}>
      <Progress
        label="Solid course completion"
        value={value()}
        color={value() >= 100 ? 'success' : 'primary'}
        striped={striped()}
        showValueLabel
      />
      <div style={{ display: 'flex', gap: '0.5rem', 'flex-wrap': 'wrap' }}>
        <Button type="button" size="sm" variant="bordered" onClick={() => setValue(v => Math.max(0, v - 10))}>
          -10%
        </Button>
        <Button type="button" size="sm" color="primary" variant="flat" onClick={() => setValue(v => Math.min(100, v + 10))}>
          +10%
        </Button>
        <Button type="button" size="sm" variant="light" onClick={() => setStriped(s => !s)}>
          {striped() ? 'Solid bar' : 'Striped bar'}
        </Button>
      </div>
      <output aria-live="polite">
        Solid progress: {value()}% ({striped() ? 'striped' : 'solid'})
      </output>
    </div>
  )
}

function TextEditorDemo() {
  const ex = textEditorExample()
  const [value, setValue] = createSignal(ex.defaultValue)
  return (
    <div style={{ display: 'grid', gap: '0.75rem', 'inline-size': '100%' }}>
      <TextEditor label={`Solid: ${ex.label}`} name="solid-body" value={value()} labels={ex.labels} onValueChange={v => setValue(v)} />
      <output>{ex.size(value())}</output>
    </div>
  )
}

function MarkdownEditorDemo() {
  const ex = markdownEditorExample()
  const [value, setValue] = createSignal(ex.defaultValue)
  return (
    <div style={{ display: 'grid', gap: '0.75rem', 'inline-size': '100%' }}>
      <MarkdownEditor label={`Solid: ${ex.label}`} name="solid-md" value={value()} labels={ex.labels} onValueChange={v => setValue(v)} />
      <output>{ex.size(value())}</output>
    </div>
  )
}

function CodeFieldDemo() {
  const ex = codeFieldExample()
  const [value, setValue] = createSignal(ex.invalidJson)
  return (
    <CodeField label={`Solid: ${ex.label}`} name="solid-code" language="json" rows={5} value={value()} diagnostics={ex.validateJson(value())} labels={ex.labels} onValueChange={v => setValue(v)} />
  )
}

function FormWizardDemo() {
  const ex = formWizardExample()
  const [done, setDone] = createSignal('')
  return (
    <div style={{ display: 'grid', gap: '0.75rem', 'inline-size': '100%' }}>
      <FormWizard label={`Solid: ${ex.label}`} steps={ex.steps} labels={ex.labels} validateStep={ex.validateStep} draftKey="playground-solid-wizard" onComplete={v => setDone(JSON.stringify(v))}>
        <div data-wizard-step="student" style={{ display: 'grid', gap: '0.5rem' }}>
          <label>{ex.fields.fullName} <input name="fullName" required /></label>
          <label>{ex.fields.email} <input name="email" type="email" required /></label>
        </div>
        <div data-wizard-step="course" style={{ display: 'grid', gap: '0.5rem' }}>
          <label>{ex.fields.group} <input name="group" required /></label>
        </div>
        <div data-wizard-step="notes" style={{ display: 'grid', gap: '0.5rem' }}>
          <label>{ex.fields.notes} <textarea name="notes" rows={3} /></label>
        </div>
      </FormWizard>
      <Show when={done()}><output>{done()}</output></Show>
    </div>
  )
}

function MentionFieldDemo() {
  const [value, setValue] = createSignal('Review with @olena.koval')
  return (
    <div style={{ display: 'grid', gap: '0.75rem', 'max-inline-size': '26rem' }}>
      <MentionField label={`Solid: ${pickerLocales.en.mentionLabel}`} items={mentionPeople} value={value()} onValueChange={next => setValue(next)} />
      <output aria-live="polite">{value() || '—'}</output>
    </div>
  )
}

function FilterBuilderDemo() {
  const [group, setGroup] = createSignal(defaultFilterGroup)
  return (
    <div style={{ display: 'grid', gap: '0.75rem', 'max-inline-size': '40rem' }}>
      <FilterBuilder label={`Solid: ${pickerLocales.en.filterLabel}`} fields={filterFields} value={group()} onValueChange={setGroup} />
      <output aria-live="polite">{formatFilterSummary(group(), filterFields) || '—'}</output>
    </div>
  )
}

function CountryPickerDemo() {
  const [value, setValue] = createSignal('UA')
  return (
    <div style={{ display: 'grid', gap: '0.75rem', 'max-inline-size': '22rem' }}>
      <CountryPicker label={`Solid: ${pickerLocales.en.countryLabel}`} preferred={['UA', 'PL', 'DE']} value={value()} clearable onValueChange={setValue} />
      <output aria-live="polite">Country: {value() || '—'}</output>
    </div>
  )
}

function LanguagePickerDemo() {
  const [value, setValue] = createSignal('uk')
  return (
    <div style={{ display: 'grid', gap: '0.75rem', 'max-inline-size': '22rem' }}>
      <LanguagePicker label={`Solid: ${pickerLocales.en.languageLabel}`} preferred={['uk', 'en', 'pl']} value={value()} clearable onValueChange={setValue} />
      <output aria-live="polite">Language: {value() || '—'}</output>
    </div>
  )
}

function TimeZonePickerDemo() {
  const [value, setValue] = createSignal('Europe/Kyiv')
  return (
    <div style={{ display: 'grid', gap: '0.75rem', 'max-inline-size': '24rem' }}>
      <TimeZonePicker label={`Solid: ${pickerLocales.en.timeZoneLabel}`} preferred={['Europe/Kyiv', 'UTC']} value={value()} clearable onValueChange={setValue} />
      <output aria-live="polite">Time zone: {value() || '—'}</output>
    </div>
  )
}

function CurrencyPickerDemo() {
  const [value, setValue] = createSignal('UAH')
  return (
    <div style={{ display: 'grid', gap: '0.75rem', 'max-inline-size': '22rem' }}>
      <CurrencyPicker label={`Solid: ${pickerLocales.en.currencyLabel}`} preferred={['UAH', 'USD', 'EUR']} value={value()} clearable onValueChange={setValue} />
      <output aria-live="polite">Currency: {value() || '—'}</output>
    </div>
  )
}

function EmojiPickerDemo() {
  const [value, setValue] = createSignal('🚀')
  return (
    <div style={{ display: 'grid', gap: '0.75rem', 'max-inline-size': '22rem' }}>
      <EmojiPicker label={`Solid: ${pickerLocales.en.emojiLabel}`} value={value()} clearable onValueChange={setValue} />
      <output aria-live="polite">Emoji: {value() || '—'}</output>
    </div>
  )
}

function Example(props: { kind: CatalogKind }) {
  return (
    <Switch>
      <Match when={props.kind === 'button'}><ButtonDemo /></Match>
      <Match when={props.kind === 'input'}><InputDemo /></Match>
      <Match when={props.kind === 'select'}><SelectDemo /></Match>
      <Match when={props.kind === 'switch'}><SwitchDemo /></Match>
      <Match when={props.kind === 'tabs'}><TabsDemo /></Match>
      <Match when={props.kind === 'accordion'}><AccordionDemo /></Match>
      <Match when={props.kind === 'alert'}><AlertDemo /></Match>
      <Match when={props.kind === 'badge'}><BadgeDemo /></Match>
      <Match when={props.kind === 'slider'}><SliderDemo /></Match>
      <Match when={props.kind === 'progress'}><ProgressDemo /></Match>
      <Match when={props.kind === 'stack'}><StackDemo /></Match>
      <Match when={props.kind === 'grid'}><GridDemo /></Match>
      <Match when={props.kind === 'container'}><ContainerDemo /></Match>
      <Match when={props.kind === 'aspect-ratio'}><AspectRatioDemo /></Match>
      <Match when={props.kind === 'timeline'}><TimelineDemo /></Match>
      <Match when={props.kind === 'key-value'}><KeyValueDemo /></Match>
      <Match when={props.kind === 'banner'}><BannerDemo /></Match>
      <Match when={props.kind === 'floating-action'}><FloatingActionDemo /></Match>
      <Match when={props.kind === 'sidebar-nav'}><SidebarNavDemo /></Match>
      <Match when={props.kind === 'calendar'}><CalendarDemo /></Match>
      <Match when={props.kind === 'color-picker'}><ColorPickerDemo /></Match>
      <Match when={props.kind === 'masked-input'}><MaskedInputDemo /></Match>
      <Match when={props.kind === 'signature-pad'}><SignaturePadDemo /></Match>
      <Match when={props.kind === 'phone-field'}><PhoneFieldDemo /></Match>
      <Match when={props.kind === 'money-field'}><MoneyFieldDemo /></Match>
      <Match when={props.kind === 'date-input'}><DateInputDemo /></Match>
      <Match when={props.kind === 'tree-select'}><TreeSelectDemo /></Match>
      <Match when={props.kind === 'tree-view'}><TreeViewDemo /></Match>
      <Match when={props.kind === 'transfer-list'}><TransferListDemo /></Match>
      <Match when={props.kind === 'kanban'}><KanbanDemo /></Match>
      <Match when={props.kind === 'multi-autocomplete'}><MultiAutocompleteDemo /></Match>
      <Match when={props.kind === 'checkbox-group'}><CheckboxGroupDemo /></Match>
      <Match when={props.kind === 'pagination'}><PaginationDemo /></Match>
      <Match when={props.kind === 'command-palette'}><CommandPaletteDemo /></Match>
      <Match when={props.kind === 'hooks'}><HooksDemo /><InteractionHooksDemo /></Match>
      <Match when={props.kind === 'carousel'}><CarouselDemo /></Match>
      <Match when={props.kind === 'diff-viewer'}><DiffViewerDemo /></Match>
      <Match when={props.kind === 'line-chart'}>
        <div style={{ display: 'grid', gap: '2rem' }}>
          <LineChart {...enrollment} />
          <LineChart {...enrollmentChange} />
        </div>
      </Match>
      <Match when={props.kind === 'bar-chart'}>
        <div style={{ display: 'grid', gap: '2rem' }}>
          <BarChart {...revenue} />
          <BarChart {...revenueStacked} />
          <BarChart {...revenueShare} />
        </div>
      </Match>
      <Match when={props.kind === 'area-chart'}><AreaChart {...trafficArea} /></Match>
      <Match when={props.kind === 'combo-chart'}><ComboChart {...ordersCombo} /></Match>
      <Match when={props.kind === 'small-multiples'}><SmallMultiples {...regionalMultiples} /></Match>
      <Match when={props.kind === 'donut-chart'}><DonutChart {...workload} /></Match>
      <Match when={props.kind === 'product-tour'}><ProductTourDemo /></Match>
      <Match when={props.kind === 'feature-hint'}><FeatureHintDemo /></Match>
      <Match when={props.kind === 'icons'}><IconsDemo /></Match>
      <Match when={props.kind === 'sparkline'}><Sparkline {...applications} dataTable /></Match>
      <Match when={props.kind === 'heatmap'}><Heatmap {...roomLoad} /></Match>
      <Match when={props.kind === 'calendar-heatmap'}><CalendarHeatmap {...libraryVisits} /></Match>
      <Match when={props.kind === 'histogram'}><Histogram {...examScoresData} /></Match>
      <Match when={props.kind === 'scatter-chart'}><ScatterChart {...studyScatterData} /></Match>
      <Match when={props.kind === 'gauge'}><Gauge {...serverLoadGaugeData} /></Match>
      <Match when={props.kind === 'funnel-chart'}><FunnelChart {...admissionsFunnelData} /></Match>
      <Match when={props.kind === 'treemap'}><Treemap {...budgetTreemapData} /></Match>
      <Match when={props.kind === 'radar-chart'}><RadarChart {...supplierRadarData} /></Match>
      <Match when={props.kind === 'sankey-chart'}><SankeyChart {...applicantFlowData} /></Match>
      <Match when={props.kind === 'candlestick-chart'}><CandlestickChart {...sharePriceData} /></Match>
      <Match when={props.kind === 'sunburst-chart'}><SunburstChart {...universitySpendingData} /></Match>
      <Match when={props.kind === 'live-chart'}><LiveChart {...apiLatencyLiveData} /></Match>
      <Match when={props.kind === 'interactive-chart'}><InteractiveChart {...yearlyApplications} /></Match>
      <Match when={props.kind === 'chat-message'}><ChatMessageDemo /></Match>
      <Match when={props.kind === 'file-viewer'}><FileViewerDemo /></Match>
      <Match when={props.kind === 'relative-time'}><SolidRelativeTimeDemo /></Match>
      <Match when={props.kind === 'countdown'}><Countdown target={fixedRelativeTargets().deadlineSoon} variant="cards" locale="en" /></Match>
      <Match when={props.kind === 'count-up'}><SolidCountUpDemo /></Match>
      <Match when={props.kind === 'meter'}><SolidMeterDemo /></Match>
      <Match when={props.kind === 'status-dot'}>
        <div style={{ display: 'flex', 'flex-wrap': 'wrap', gap: '1rem', 'align-items': 'center' }}>
          <StatusDot status="online" label="Online" pulse />
          <StatusDot status="busy" label="In class" />
          <StatusDot status="away" label="Away" />
          <StatusDot status="offline" label="Offline" />
        </div>
      </Match>
      <Match when={props.kind === 'reaction-bar'}>
        <ReactionBar defaultReactions={sampleReactions} availableReactions={availableReactionOptions} />
      </Match>
      <Match when={props.kind === 'result-page'}>
        <ResultPage
          status="success"
          variant="card"
          size="compact"
          title="Grades published"
          description="Students can now view their final scores."
          actions={<button type="button">View gradebook</button>}
        />
      </Match>
      <Match when={props.kind === 'error-page'}>
        <ErrorPage
          code="404"
          variant="card"
          size="compact"
          referenceId="REQ-2026-404"
          actions={<button type="button">Back to courses</button>}
        />
      </Match>
      <Match when={props.kind === 'settings-list'}><SolidSettingsListDemo /></Match>
      <Match when={props.kind === 'watermark'}>
        <Watermark text={['CONFIDENTIAL', 'olena@umstack.edu']} opacity={0.18}>
          <div style={{ padding: '1.5rem', border: '1px solid var(--um-divider)', 'border-radius': 'var(--um-radius-medium)' }}>
            <p style={{ margin: 0 }}>Internal exam draft. The watermark is a reminder, not copy protection.</p>
          </div>
        </Watermark>
      </Match>
      <Match when={props.kind === 'image-cropper'}><MediaFieldDemo kind="image-cropper" /></Match>
      <Match when={props.kind === 'camera-capture'}><MediaFieldDemo kind="camera-capture" /></Match>
      <Match when={props.kind === 'voice-recorder'}><MediaFieldDemo kind="voice-recorder" /></Match>
      <Match when={props.kind === 'barcode-scanner'}><MediaFieldDemo kind="barcode-scanner" /></Match>
      <Match when={props.kind === 'image-annotator'}><MediaFieldDemo kind="image-annotator" /></Match>
      <Match when={props.kind === 'natural-date-input'}><NaturalDateInputDemo /></Match>
      <Match when={props.kind === 'app-frame'}><SolidAppFrameDemo /></Match>
      <Match when={props.kind === 'bottom-nav'}><SolidBottomNavDemo /></Match>
      <Match when={props.kind === 'tab-bar'}><SolidTabBarDemo /></Match>
      <Match when={props.kind === 'table-of-contents'}><SolidTableOfContentsDemo /></Match>
      <Match when={props.kind === 'page-header'}><SolidPageHeaderDemo /></Match>
      <Match when={props.kind === 'account-switcher'}><SolidAccountSwitcherDemo /></Match>
      <Match when={props.kind === 'navigation-progress'}><SolidNavigationProgressDemo /></Match>
      <Match when={props.kind === 'mega-menu'}><SolidMegaMenuDemo /></Match>
      <Match when={props.kind === 'help-panel'}><SolidHelpPanelDemo /></Match>
      <Match when={props.kind === 'breadcrumb'}><SolidBreadcrumbOverflowDemo /></Match>
      <Match when={props.kind === 'tag-input'}><SolidFormBasicsDemo kind="tag-input" /></Match>
      <Match when={props.kind === 'repeatable-rows'}><SolidFormBasicsDemo kind="repeatable-rows" /></Match>
      <Match when={props.kind === 'cascading-select'}><SolidFormBasicsDemo kind="cascading-select" /></Match>
      <Match when={props.kind === 'password-field'}><SolidFormBasicsDemo kind="password-field" /></Match>
      <Match when={props.kind === 'choice-cards'}><SolidFormBasicsDemo kind="choice-cards" /></Match>
      <Match when={props.kind === 'survey-grid'}><SolidFormBasicsDemo kind="survey-grid" /></Match>
      <Match when={props.kind === 'rating'}><SolidFormBasicsDemo kind="rating" /></Match>
      <Match when={props.kind === 'unit-field'}><SolidFormBasicsDemo kind="unit-field" /></Match>
      <Match when={props.kind === 'ukrainian-name-field'}><SolidFormBasicsDemo kind="ukrainian-name-field" /></Match>
      <Match when={props.kind === 'address-field'}><SolidFormBasicsDemo kind="address-field" /></Match>
      <Match when={props.kind === 'consent-field'}><SolidFormBasicsDemo kind="consent-field" /></Match>
      <Match when={props.kind === 'slug-field'}><SolidFormBasicsDemo kind="slug-field" /></Match>
      <Match when={props.kind === 'overflow-list'}><OverflowListDemo /></Match>
      <Match when={props.kind === 'container-visibility'}><ContainerVisibilityDemo /></Match>
      <Match when={props.kind === 'sticky-section'}><StickySectionDemo /></Match>
      <Match when={props.kind === 'masonry'}><MasonryDemo /></Match>
      <Match when={props.kind === 'split-tabs'}><SplitTabsDemo /></Match>
      <Match when={props.kind === 'snap-row'}><SnapRowDemo /></Match>
      <Match when={props.kind === 'auto-hide-header'}><AutoHideHeaderDemo /></Match>
      <Match when={props.kind === 'text'}><TextDemo /></Match>
      <Match when={props.kind === 'heading'}><HeadingDemo /></Match>
      <Match when={props.kind === 'visually-hidden'}><VisuallyHiddenDemo /></Match>
      <Match when={props.kind === 'qr-code'}><QrCodeDemo /></Match>
      <Match when={props.kind === 'image-gallery'}><ImageGalleryDemo /></Match>
      <Match when={props.kind === 'image-compare'}><ImageCompareDemo /></Match>
      <Match when={props.kind === 'audio-player'}><AudioPlayerDemo /></Match>
      <Match when={props.kind === 'video-player'}><VideoPlayerDemo /></Match>
      <Match when={props.kind === 'org-chart'}><OrgChart label={orgChartData[getContentLocale()].label} labels={orgChartData[getContentLocale()].labels} items={orgChartData[getContentLocale()].items} searchable /></Match>
      <Match when={props.kind === 'flow-diagram'}><FlowDiagram label={flowDiagramData[getContentLocale()].label} labels={flowDiagramData[getContentLocale()].labels} nodes={flowDiagramData[getContentLocale()].nodes} edges={flowDiagramData[getContentLocale()].edges} defaultSelectedNodeId="legal" /></Match>
      <Match when={props.kind === 'comparison-table'}><ComparisonTable label={comparisonTableData[getContentLocale()].label} labels={comparisonTableData[getContentLocale()].labels} columns={comparisonTableData[getContentLocale()].columns} rows={comparisonTableData[getContentLocale()].rows} collapsibleGroups /></Match>
      <Match when={props.kind === 'pivot-table'}><PivotTable label={pivotTableData[getContentLocale()].label} labels={pivotTableData[getContentLocale()].labels} data={pivotTableData[getContentLocale()].data} rows={pivotTableData[getContentLocale()].rows} columns={pivotTableData[getContentLocale()].columns} valueField={pivotTableData[getContentLocale()].valueField} locale={pivotTableData[getContentLocale()].locale} /></Match>
      <Match when={props.kind === 'virtual-table'}><VirtualTable {...virtualTableData(getContentLocale())} selectionMode="multiple" maxHeight={320} /></Match>
      <Match when={props.kind === 'context-menu'}><ContextMenu label={areaControlsData[getContentLocale()].menu.label} items={areaControlsData[getContentLocale()].menu.items}><p>{areaControlsData[getContentLocale()].menu.hint}</p><button type="button">{areaControlsData[getContentLocale()].menu.files[0]}</button></ContextMenu></Match>
      <Match when={props.kind === 'hover-card'}><p>{areaControlsData[getContentLocale()].card.before} <HoverCard label={areaControlsData[getContentLocale()].card.label} content={<span>{areaControlsData[getContentLocale()].card.role}. {areaControlsData[getContentLocale()].card.place}.</span>}><a href="#hover-card">{areaControlsData[getContentLocale()].card.name}</a></HoverCard></p></Match>
      <Match when={props.kind === 'menubar'}><Menubar {...areaControlsData[getContentLocale()].menubar} /></Match>
      <Match when={props.kind === 'range-slider'}><RangeSlider {...areaControlsData[getContentLocale()].range} max={5000} step={100} defaultValue={[1000, 3000]} showValue /></Match>
      <Match when={props.kind === 'editable-text'}><EditableText label={areaControlsData[getContentLocale()].editable.label} description={areaControlsData[getContentLocale()].editable.description} defaultValue={areaControlsData[getContentLocale()].editable.value} required onSave={value => saveCourseName(getContentLocale(), value)} /></Match>
      <Match when={props.kind === 'splitter'}><Splitter label={areaControlsData[getContentLocale()].splitter.label} defaultSize={35} collapsible start={<strong>{areaControlsData[getContentLocale()].splitter.courses.join(', ')}</strong>} end={<p>{areaControlsData[getContentLocale()].splitter.text}</p>} /></Match>
      <Match when={props.kind === 'rich-select'}><RichSelect label={richSelectData[getContentLocale()].label} description={richSelectData[getContentLocale()].description} placeholder={richSelectData[getContentLocale()].placeholder} options={richSelectData[getContentLocale()].options} searchable clearable /></Match>
      <Match when={props.kind === 'comment-thread'}><CommentExample /></Match>
      <Match when={props.kind === 'activity-feed'}><ActivityFeed label={activityFeedData[getContentLocale()].label} labels={activityFeedData[getContentLocale()].labels} items={activityFeedData[getContentLocale()].items} filterable typeLabels={activityFeedData[getContentLocale()].typeLabels} /></Match>
      <Match when={props.kind === 'seat-map'}><SeatMap label={seatMapData[getContentLocale()].label} labels={seatMapData[getContentLocale()].labels} stageLabel={seatMapData[getContentLocale()].stageLabel} items={seatMapData[getContentLocale()].items} defaultSelectedIds={['a1']} /></Match>
      <Match when={props.kind === 'json-viewer'}><JsonViewer label="Solid API response" value={sampleJsonPayload} defaultExpandDepth={2} /></Match>
      <Match when={props.kind === 'log-viewer'}><LogViewer label="Solid server logs" entries={sampleLogEntries} /></Match>
      <Match when={props.kind === 'code-block'}><CodeBlock label="Solid code block" title="release-notes.ts" language="ts" code={sampleCodeSnippet} markedLines="4-5" /></Match>
      <Match when={props.kind === 'markdown-viewer'}><MarkdownViewer label="Solid safe Markdown" content={sampleMarkdownContent} headingOffset={2} openLinksInNewTab /></Match>
      <Match when={props.kind === 'formula-viewer'}><FormulaViewer label="Solid quadratic formula" formula={sampleFormulaQuadratic} showCopyButton showSourceToggle /></Match>
      <Match when={props.kind === 'expandable-text'}><ExpandableText label="Solid syllabus" text={sampleLongTextEn} maxChars={140} /></Match>
      <Match when={props.kind === 'event-calendar'}><EventCalendarDemo /></Match>
      <Match when={props.kind === 'timetable'}><TimetableDemo /></Match>
      <Match when={props.kind === 'agenda-list'}><AgendaListDemo /></Match>
      <Match when={props.kind === 'gantt-chart'}><GanttChartDemo /></Match>
      <Match when={props.kind === 'resource-planner'}><ResourcePlannerDemo /></Match>
      <Match when={props.kind === 'month-picker'}><MonthPickerDemo /></Match>
      <Match when={props.kind === 'week-picker'}><WeekPickerDemo /></Match>
      <Match when={props.kind === 'duration-field'}><DurationFieldDemo /></Match>
      <Match when={props.kind === 'working-hours'}><WorkingHoursDemo /></Match>
      <Match when={props.kind === 'repeat-rule'}><RepeatRuleDemo /></Match>
      <Match when={props.kind === 'confirm-popover'}><ConfirmPopoverDemo /></Match>
      <Match when={props.kind === 'selection-bar'}><SelectionBarDemo /></Match>
      <Match when={props.kind === 'unsaved-changes-bar'}><UnsavedChangesBarDemo /></Match>
      <Match when={props.kind === 'connection-bar'}><ConnectionBarDemo /></Match>
      <Match when={props.kind === 'shortcut-sheet'}><ShortcutSheetDemo /></Match>
      <Match when={props.kind === 'session-warning'}><SessionWarningDemo /></Match>
      <Match when={props.kind === 'cookie-consent'}><CookieConsentDemo /></Match>
      <Match when={props.kind === 'notification-center'}><NotificationCenterDemo /></Match>
      <Match when={props.kind === 'swipe-actions'}><SwipeActionsDemo /></Match>
      <Match when={props.kind === 'pull-to-refresh'}><PullToRefreshDemo /></Match>
      <Match when={props.kind === 'text-editor'}><TextEditorDemo /></Match>
      <Match when={props.kind === 'markdown-editor'}><MarkdownEditorDemo /></Match>
      <Match when={props.kind === 'code-field'}><CodeFieldDemo /></Match>
      <Match when={props.kind === 'form-wizard'}><FormWizardDemo /></Match>
      <Match when={props.kind === 'mention-field'}><MentionFieldDemo /></Match>
      <Match when={props.kind === 'filter-builder'}><FilterBuilderDemo /></Match>
      <Match when={props.kind === 'country-picker'}><CountryPickerDemo /></Match>
      <Match when={props.kind === 'language-picker'}><LanguagePickerDemo /></Match>
      <Match when={props.kind === 'time-zone-picker'}><TimeZonePickerDemo /></Match>
      <Match when={props.kind === 'currency-picker'}><CurrencyPickerDemo /></Match>
      <Match when={props.kind === 'emoji-picker'}><EmojiPickerDemo /></Match>
    </Switch>
  )
}

function SolidRelativeTimeDemo() {
  const targets = fixedRelativeTargets()
  return (
    <div style={{ display: 'flex', 'flex-wrap': 'wrap', gap: '1rem', 'align-items': 'center' }}>
      <RelativeTime value={targets.fiveMinutesAgo} locale="en" />
      <RelativeTime value={targets.fiveMinutesAgo} locale="uk" numeric="always" />
      <RelativeTime value={targets.inThreeDays} locale="en" />
    </div>
  )
}

function OverflowListDemo() {
  const [selected, setSelected] = createSignal('None')
  return (
    <div style={{ display: 'grid', gap: '0.75rem' }}>
      <OverflowList label="Solid course topics" items={overflowTopics} onSelect={(_k, item) => setSelected(item.label)} />
      <output aria-live="polite">Selected: {selected()}</output>
    </div>
  )
}

function SolidCountUpDemo() {
  const [target, setTarget] = createSignal(12840)
  return (
    <div style={{ display: 'flex', 'flex-wrap': 'wrap', gap: '0.75rem', 'align-items': 'center' }}>
      <strong style={{ 'font-size': '1.5rem' }}><CountUp value={target()} locale="en-US" prefix="$" /></strong>
      <button type="button" onClick={() => setTarget(v => (v === 12840 ? 24500 : 12840))}>Change target</button>
    </div>
  )
}

function ContainerVisibilityDemo() {
  return (
    <div style={{ padding: '0.75rem', border: '1px dashed var(--um-default-300)', 'border-radius': '8px' }}>
      <ContainerVisibility above="sm"><div>Solid shown at &ge; 480px</div></ContainerVisibility>
      <ContainerVisibility below="sm"><div>Solid compact below 480px</div></ContainerVisibility>
    </div>
  )
}

function SolidMeterDemo() {
  const [usage, setUsage] = createSignal(78)
  return (
    <div style={{ display: 'grid', gap: '0.75rem', 'inline-size': '100%' }}>
      <Meter label="Course storage" value={usage()} min={0} max={100} low={60} high={85} optimum={20} valueLabel={`${usage()} GB / 100 GB`} />
      <button type="button" style={{ 'justify-self': 'start' }} onClick={() => setUsage(v => (v === 78 ? 92 : v === 92 ? 36 : 78))}>Cycle usage</button>
    </div>
  )
}

function StickySectionDemo() {
  return (
    <StickySection label="Solid checkpoints" maxHeight={220} bordered header={<strong>Solid Sticky Header</strong>} footer={<span>Sticky Footer</span>}>
      <For each={Array.from({ length: 8 }, (_, i) => i)}>
        {i => (
          <div style={{ 'padding-block': '0.5rem', display: 'flex', 'justify-content': 'space-between' }}>
            <span>Module {i + 1}</span>
            <button type="button">Inspect {i + 1}</button>
          </div>
        )}
      </For>
    </StickySection>
  )
}

function MasonryDemo() {
  return (
    <Masonry minItemWidth={180} gap={12}>
      <For each={masonryNotes.slice(0, 4)}>
        {(note, idx) => (
          <article style={{ padding: '0.75rem', border: '1px solid var(--um-divider)', 'border-radius': '8px' }}>
            <strong>{idx() + 1}. {note.title}</strong>
            <p style={{ margin: '0.25rem 0 0', 'font-size': '0.875rem' }}>{note.body}</p>
          </article>
        )}
      </For>
    </Masonry>
  )
}

function SplitTabsDemo() {
  const [side, setSide] = createSignal<'start' | 'end'>('start')
  return (
    <div style={{ display: 'grid', gap: '0.5rem', 'max-inline-size': '420px' }}>
      <SplitTabs
        startLabel="Notes"
        endLabel="Checklist"
        label="Solid split workspace"
        breakpoint="md"
        activeSide={side()}
        onActiveSideChange={setSide}
        start={<input aria-label="Solid note" value="Draft note" style={{ 'inline-size': '100%' }} />}
        end={<input aria-label="Solid status" value="Ready" style={{ 'inline-size': '100%' }} />}
      />
      <output aria-live="polite">Active side: {side()}</output>
    </div>
  )
}

function SolidSettingsListDemo() {
  const [last, setLast] = createSignal('Default settings active')
  return (
    <div style={{ display: 'grid', gap: '0.5rem', 'inline-size': '100%' }}>
      <SettingsList title="Notifications" items={sampleSettingsItems} onItemChange={(id, checked) => setLast(`${id}: ${checked ? 'on' : 'off'}`)} />
      <output aria-live="polite" style={{ 'font-size': '0.875rem' }}>{last()}</output>
    </div>
  )
}

function SnapRowDemo() {
  const [index, setIndex] = createSignal(0)
  return (
    <div style={{ display: 'grid', gap: '0.5rem' }}>
      <SnapRow label="Solid course strip" itemWidth={200} gap={12} index={index()} onIndexChange={setIndex}>
        <For each={snapCourseCards}>
          {card => (
            <article style={{ padding: '0.75rem', border: '1px solid var(--um-divider)', 'border-radius': '8px' }}>
              <strong>{card.title}</strong>
              <div style={{ 'font-size': '0.8125rem' }}>{card.subtitle}</div>
            </article>
          )}
        </For>
      </SnapRow>
      <output aria-live="polite">Active card: {index() + 1}</output>
    </div>
  )
}

function AutoHideHeaderDemo() {
  const [hidden, setHidden] = createSignal(false)
  return (
    <div style={{ display: 'grid', gap: '0.5rem' }}>
      <div style={{ 'block-size': '200px', 'overflow-y': 'auto', border: '1px solid var(--um-divider)', 'border-radius': '8px' }}>
        <AutoHideHeader scrollTarget="nearest" threshold={40} delta={8} bordered onHiddenChange={setHidden}>
          <div style={{ display: 'flex', 'justify-content': 'space-between', 'align-items': 'center' }}>
            <strong>Solid Reader</strong>
            <button type="button">Outline</button>
          </div>
        </AutoHideHeader>
        <div style={{ padding: '0.75rem' }}>
          <For each={Array.from({ length: 10 }, (_, i) => i)}>
            {i => <p>Paragraph {i + 1}: scroll down to hide header.</p>}
          </For>
        </div>
      </div>
      <output aria-live="polite">Header: {hidden() ? 'hidden' : 'visible'}</output>
    </div>
  )
}

function TextDemo() {
  return (
    <div style={{ display: 'grid', gap: '0.375rem' }}>
      <Text size="lg" weight="semibold">Solid Text (lg, semibold)</Text>
      <Text size="sm" tone="muted">Secondary metadata on the same scale.</Text>
    </div>
  )
}

function HeadingDemo() {
  return (
    <div style={{ display: 'grid', gap: '0.375rem' }}>
      <Heading level={3} size="2xl">Semantic h3 rendered at 2xl</Heading>
      <Heading level={1} size="md" tone="muted">Semantic h1 rendered compact</Heading>
    </div>
  )
}

function VisuallyHiddenDemo() {
  return (
    <div style={{ display: 'flex', gap: '0.75rem', 'align-items': 'center' }}>
      <VisuallyHidden focusable><a href="#solid-skip">Skip to Solid demo</a></VisuallyHidden>
      <button type="button"><span aria-hidden="true">&#9733;</span><VisuallyHidden>Bookmark item</VisuallyHidden></button>
    </div>
  )
}

function MonthPickerDemo() {
  const ex = dateFieldsExample()
  const [value, setValue] = createSignal(ex.month.defaultValue)
  return (
    <div style={{ display: 'grid', gap: '0.75rem' }}>
      <MonthPicker name="month" label={`Solid: ${ex.month.label}`} locale={ex.locale} labels={ex.month.labels} value={value()} min={ex.month.min} max={ex.month.max} clearable onValueChange={setValue} />
      <output aria-live="polite">Value: {value() || '—'}</output>
    </div>
  )
}

function WeekPickerDemo() {
  const ex = dateFieldsExample()
  const [value, setValue] = createSignal(ex.week.defaultValue)
  return (
    <div style={{ display: 'grid', gap: '0.75rem' }}>
      <WeekPicker name="week" label={`Solid: ${ex.week.label}`} locale={ex.locale} labels={ex.week.labels} value={value()} min={ex.week.min} max={ex.week.max} clearable onValueChange={setValue} />
      <output aria-live="polite">Week: {value() || '—'}</output>
    </div>
  )
}

function DurationFieldDemo() {
  const ex = dateFieldsExample()
  const [value, setValue] = createSignal(ex.duration.defaultValue)
  const [minutes, setMinutes] = createSignal<number | null>(90)
  return (
    <div style={{ display: 'grid', gap: '0.75rem', 'max-inline-size': '22rem' }}>
      <DurationField name="duration" minutesName="minutes" label={`Solid: ${ex.duration.label}`} labels={ex.duration.labels} value={value()} step={ex.duration.step} clearable onValueChange={(next, mins) => { setValue(next); setMinutes(mins) }} />
      <output aria-live="polite">ISO: {value() || '—'} · min: {minutes() ?? '—'}</output>
    </div>
  )
}

function WorkingHoursDemo() {
  const ex = dateFieldsExample()
  const [value, setValue] = createSignal(ex.workingHours.defaultValue)
  const openDays = () => Object.values(value()).filter(day => !day.closed).length
  return (
    <div style={{ display: 'grid', gap: '0.75rem', 'max-inline-size': '36rem' }}>
      <WorkingHours name="hours" label={`Solid: ${ex.workingHours.label}`} locale={ex.locale} labels={ex.workingHours.labels} value={value()} onValueChange={setValue} />
      <output aria-live="polite">Open days: {openDays()} / 7</output>
    </div>
  )
}

function RepeatRuleDemo() {
  const ex = dateFieldsExample()
  const [value, setValue] = createSignal(ex.repeatRule.defaultValue)
  return (
    <div style={{ display: 'grid', gap: '0.75rem', 'max-inline-size': '34rem' }}>
      <RepeatRule name="rrule" label={`Solid: ${ex.repeatRule.label}`} locale={ex.locale} startDate={ex.repeatRule.startDate} value={value()} onValueChange={setValue} />
      <output aria-live="polite">RRULE: {value()}</output>
    </div>
  )
}

export function mount(container: HTMLElement, kind: CatalogKind) {
  return render(() => <PlaygroundSolidI18n><Example kind={kind} /></PlaygroundSolidI18n>, container)
}
