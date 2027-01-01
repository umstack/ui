/** @jsxImportSource react */
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { createRoot } from 'react-dom/client'
import { Button } from '@umstack/react/button'
import { Input } from '@umstack/react/input'
import { Select } from '@umstack/react/select'
import { Switch } from '@umstack/react/switch'
import { Tabs, TabList, Tab, TabPanel } from '@umstack/react/tabs'
import { Accordion, AccordionItem } from '@umstack/react/accordion'
import { Alert } from '@umstack/react/alert'
import { Badge } from '@umstack/react/badge'
import { Slider } from '@umstack/react/slider'
import { Progress } from '@umstack/react/progress'
import { PlaygroundReactI18n } from './react-i18n'
import { AspectRatio, Container, Grid, Stack } from '@umstack/react/layout'
import { OverflowList } from '@umstack/react/overflow-list'
import { ContainerVisibility } from '@umstack/react/container-visibility'
import { StickySection } from '@umstack/react/sticky-section'
import { Masonry } from '@umstack/react/masonry'
import { SplitTabs } from '@umstack/react/split-tabs'
import { SnapRow } from '@umstack/react/snap-row'
import { AutoHideHeader } from '@umstack/react/auto-hide-header'
import { Heading, Text } from '@umstack/react/typography'
import { VisuallyHidden } from '@umstack/react/visually-hidden'
import { Timeline, TimelineItem } from '@umstack/react/timeline'
import { KeyValue, KeyValueItem } from '@umstack/react/key-value'
import { Banner } from '@umstack/react/banner'
import { Carousel, CarouselSlide } from '@umstack/react/carousel'
import { ChatMessage, ChatMessageList } from '@umstack/react/chat-message'
import { CopyButton } from '@umstack/react/copy-button'
import { DiffViewer, type DiffViewerView } from '@umstack/react/diff-viewer'
import { FileViewer } from '@umstack/react/file-viewer'
import { RelativeTime } from '@umstack/react/relative-time'
import { Countdown } from '@umstack/react/countdown'
import { CountUp } from '@umstack/react/count-up'
import { Meter } from '@umstack/react/meter'
import { StatusDot } from '@umstack/react/status-dot'
import { ReactionBar } from '@umstack/react/reaction-bar'
import { ResultPage, ErrorPage } from '@umstack/react/result-page'
import { SettingsList } from '@umstack/react/settings-list'
import { Watermark } from '@umstack/react/watermark'
import {
  availableReactionOptions,
  fixedRelativeTargets,
  sampleReactions,
  sampleSettingsItems,
} from './small-display-example-data'
import {
  ReactAccountSwitcherDemo,
  ReactAppFrameDemo,
  ReactBottomNavDemo,
  ReactBreadcrumbOverflowDemo,
  ReactHelpPanelDemo,
  ReactMegaMenuDemo,
  ReactNavigationProgressDemo,
  ReactPageHeaderDemo,
  ReactTabBarDemo,
  ReactTableOfContentsDemo,
} from './react-app-navigation-examples'
import { ReactFormBasicsDemo } from './react-form-basics'
import { ImageCropper } from '@umstack/react/image-cropper'
import { CameraCapture } from '@umstack/react/camera-capture'
import { VoiceRecorder } from '@umstack/react/voice-recorder'
import { BarcodeScanner } from '@umstack/react/barcode-scanner'
import { ImageAnnotator } from '@umstack/react/image-annotator'
import { mediaFieldsTexts, sampleAnnotations, samplePhotoUrl } from './media-fields-texts'
import { QrCode } from '@umstack/react/qr-code'
import { ImageGallery } from '@umstack/react/image-gallery'
import { ImageCompare } from '@umstack/react/image-compare'
import { AudioPlayer } from '@umstack/react/audio-player'
import { VideoPlayer } from '@umstack/react/video-player'
import { OrgChart } from '@umstack/react/org-chart'
import { FlowDiagram } from '@umstack/react/flow-diagram'
import { ComparisonTable } from '@umstack/react/comparison-table'
import { PivotTable } from '@umstack/react/pivot-table'
import { ContextMenu } from '@umstack/react/context-menu'
import { HoverCard } from '@umstack/react/hover-card'
import { Menubar } from '@umstack/react/menubar'
import { RangeSlider } from '@umstack/react/range-slider'
import { EditableText } from '@umstack/react/editable-text'
import { Splitter } from '@umstack/react/splitter'
import { RichSelect } from '@umstack/react/rich-select'
import { VirtualTable } from '@umstack/react/virtual-table'
import { CommentThread } from '@umstack/react/comment-thread'
import { ActivityFeed } from '@umstack/react/activity-feed'
import { SeatMap } from '@umstack/react/seat-map'
import { JsonViewer } from '@umstack/react/json-viewer'
import { LogViewer } from '@umstack/react/log-viewer'
import { CodeBlock } from '@umstack/react/code-block'
import { MarkdownViewer } from '@umstack/react/markdown-viewer'
import { FormulaViewer } from '@umstack/react/formula-viewer'
import { ExpandableText } from '@umstack/react/expandable-text'
import {
  sampleCodeSnippet,
  sampleFormulaQuadratic,
  sampleJsonPayload,
  sampleLogEntries,
  sampleLongTextEn,
  sampleMarkdownContent,
} from './code-and-text-example-data'
import { EventCalendar, moveScheduleEvent } from '@umstack/react/event-calendar'
import { Timetable, moveTimetableEntry } from '@umstack/react/timetable'
import { AgendaList } from '@umstack/react/agenda-list'
import { GanttChart, updateGanttTask } from '@umstack/react/gantt-chart'
import { ResourcePlanner, moveResourceAllocation } from '@umstack/react/resource-planner'
import {
  agendaLocaleLabels,
  eventCalendarLocaleLabels,
  sampleGanttData,
  samplePlannerData,
  sampleScheduleEvents,
  sampleTimetableData,
  scheduleAnchorDate,
} from './schedules-example-data'
import { TextEditor } from '@umstack/react/text-editor'
import { MarkdownEditor } from '@umstack/react/markdown-editor'
import { CodeField } from '@umstack/react/code-field'
import { FormWizard } from '@umstack/react/form-wizard'
import { codeFieldExample, formWizardExample, markdownEditorExample, textEditorExample } from './wizard-and-editors-example-data'
import { MentionField } from '@umstack/react/mention-field'
import { FilterBuilder, formatFilterSummary } from '@umstack/react/filter-builder'
import { CountryPicker } from '@umstack/react/country-picker'
import { LanguagePicker } from '@umstack/react/language-picker'
import { TimeZonePicker } from '@umstack/react/time-zone-picker'
import { CurrencyPicker } from '@umstack/react/currency-picker'
import { EmojiPicker } from '@umstack/react/emoji-picker'
import { FloatingAction } from '@umstack/react/floating-action'
import { SidebarNav, SidebarNavGroup } from '@umstack/react/sidebar-nav'
import { TreeSelect } from '@umstack/react/tree-select'
import { TreeView } from '@umstack/react/tree-view'
import { TransferList } from '@umstack/react/transfer-list'
import { Kanban, moveKanbanCard } from '@umstack/react/kanban'
import { saveTaskMove, taskColumns, taskLabels, taskTexts } from './kanban-example-data'
import { NavLink } from '@umstack/react/nav-link'
import { iconCheck, iconChevronRight, iconInfo } from '@umstack/icons'
import { UmIcon } from '@umstack/icons/react'
import { Calendar } from '@umstack/react/calendar'
import { ColorPicker } from '@umstack/react/color-picker'
import { MaskedInput } from '@umstack/react/masked-input'
import { SignaturePad } from '@umstack/react/signature-pad'
import { PhoneField } from '@umstack/react/phone-field'
import { MoneyField } from '@umstack/react/money-field'
import { NaturalDateInput } from '@umstack/react/natural-date-input'
import { MonthPicker } from '@umstack/react/month-picker'
import { WeekPicker } from '@umstack/react/week-picker'
import { DurationField } from '@umstack/react/duration-field'
import { WorkingHours } from '@umstack/react/working-hours'
import { RepeatRule } from '@umstack/react/repeat-rule'
import { dateFieldsExample } from './date-fields-example-data'
import { DateInput } from '@umstack/react/date-input'
import { MultiAutocomplete } from '@umstack/react/multi-autocomplete'
import { CheckboxGroup } from '@umstack/react/checkbox-group'
import { Checkbox } from '@umstack/react/checkbox'
import { Pagination } from '@umstack/react/pagination'
import { CommandPalette } from '@umstack/react/command-palette'
import { AreaChart, BarChart, CalendarHeatmap, ComboChart, DonutChart, Heatmap, LineChart, SmallMultiples, Sparkline } from '@umstack/react/chart'
import { Histogram } from '@umstack/react/histogram'
import { ScatterChart } from '@umstack/react/scatter-chart'
import { Gauge } from '@umstack/react/gauge'
import { FunnelChart } from '@umstack/react/funnel-chart'
import { Treemap } from '@umstack/react/treemap'
import { RadarChart } from '@umstack/react/radar-chart'
import { SankeyChart } from '@umstack/react/sankey-chart'
import { CandlestickChart } from '@umstack/react/candlestick-chart'
import { SunburstChart } from '@umstack/react/sunburst-chart'
import { LiveChart } from '@umstack/react/live-chart'
import { InteractiveChart } from '@umstack/react/interactive-chart'
import { FeatureHint, ProductTour } from '@umstack/react/product-tour'
import { ConfirmPopover } from '@umstack/react/confirm-popover'
import { SelectionBar } from '@umstack/react/selection-bar'
import { UnsavedChangesBar } from '@umstack/react/unsaved-changes-bar'
import { ConnectionBar, type ConnectionStatus } from '@umstack/react/connection-bar'
import { ShortcutSheet } from '@umstack/react/shortcut-sheet'
import { SessionWarning } from '@umstack/react/session-warning'
import { CookieConsent } from '@umstack/react/cookie-consent'
import { NotificationCenter } from '@umstack/react/notification-center'
import { SwipeActions } from '@umstack/react/swipe-actions'
import { PullToRefresh } from '@umstack/react/pull-to-refresh'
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
} from '@umstack/react/hooks'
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
import type { ChatExampleState } from './chat-example'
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

const tileStyle: CSSProperties = {
  padding: '0.5rem 0.75rem',
  borderRadius: 'var(--um-radius-medium, 8px)',
  border: '1px solid var(--um-default-200, #e4e4e7)',
  background: 'var(--um-content1, #ffffff)',
  fontSize: '0.875rem',
}

const frameStyle: CSSProperties = {
  border: '1px dashed var(--um-default-300, #d4d4d8)',
  borderRadius: 'var(--um-radius-medium, 8px)',
  padding: '0.75rem',
  background: 'var(--um-default-50, transparent)',
}

const fabStageStyle: CSSProperties = {
  position: 'relative',
  contain: 'layout',
  transform: 'translateZ(0)',
  minBlockSize: '10.5rem',
  inlineSize: '100%',
  maxInlineSize: '26rem',
  border: '1px dashed var(--um-default-300, #d4d4d8)',
  borderRadius: 'var(--um-radius-large, 12px)',
  padding: '1rem',
  background: 'var(--um-content1, #ffffff)',
  overflow: 'hidden',
}

function IconsDemo() {
  const [size, setSize] = useState(20)
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', alignItems: 'center' }}>
      <span><UmIcon icon={iconCheck} size={size} /> Saved</span>
      <UmIcon icon={iconInfo} size={size} label="React information" />
      <span dir="rtl"><UmIcon icon={iconChevronRight} size={size} /></span>
      <button type="button" onClick={() => setSize(size === 20 ? 32 : 20)}>Change icon size</button>
    </div>
  )
}

function StackDemo() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
      <p style={{ margin: 0, fontWeight: 600 }}>React vertical stack (gap 8)</p>
      <div style={frameStyle}>
        <Stack gap={8}>
          {courses.map(course => (
            <div key={course} style={tileStyle}>{course}</div>
          ))}
        </Stack>
      </div>
      <p style={{ margin: 0, fontWeight: 600 }}>React horizontal wrap stack (justify between)</p>
      <div style={frameStyle}>
        <Stack direction="horizontal" gap={12} align="center" justify="between" wrap>
          {courses.map(course => (
            <div key={course} style={tileStyle}>{course}</div>
          ))}
        </Stack>
      </div>
      <output aria-live="polite">Showing 2 React stack variants with {courses.length} courses.</output>
    </div>
  )
}

function GridDemo() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
      <p style={{ margin: 0, fontWeight: 600 }}>React 2-column grid</p>
      <Grid columns={2} gap={12}>
        {courses.map(course => (
          <div key={course} style={tileStyle}>{course}</div>
        ))}
      </Grid>
      <p style={{ margin: 0, fontWeight: 600 }}>React auto-fit grid (minItemWidth 140)</p>
      <Grid minItemWidth={140} gap={8}>
        {courses.map(course => (
          <div key={course} style={tileStyle}>{course}</div>
        ))}
      </Grid>
      <output aria-live="polite">Showing 2 React grid variants with {courses.length} courses.</output>
    </div>
  )
}

function ContainerDemo() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
      <p style={{ margin: 0, fontWeight: 600 }}>React container variants (sm, md, md flush)</p>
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
      <output aria-live="polite">Showing 3 React container variants.</output>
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
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
      <p style={{ margin: 0, fontWeight: 600 }}>React aspect ratio variants</p>
      <Grid minItemWidth={140} gap={12}>
        {variants.map(variant => (
          <div key={variant.label} style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
            <span style={{ fontSize: '0.8125rem' }}>{variant.label}</span>
            <div style={{ borderRadius: '8px', overflow: 'hidden' }}>
              <AspectRatio ratio={variant.ratio}>
                <img src="/avatar-demo.svg" alt={variant.alt} />
              </AspectRatio>
            </div>
          </div>
        ))}
      </Grid>
      <output aria-live="polite">Showing 3 React aspect ratio frames: 16 / 9, 4 / 3, and 1 / 1.</output>
    </div>
  )
}

function TimelineDemo() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', maxInlineSize: '32rem' }}>
      <p style={{ margin: 0, fontWeight: 600 }}>React course timeline</p>
      <Timeline label="React course milestones">
        {milestones.map(item => (
          <TimelineItem
            key={item.title}
            title={item.title}
            time={item.time}
            color={item.color}
            current={item.title === 'Approved'}
          >
            {item.description}
          </TimelineItem>
        ))}
      </Timeline>
      <output aria-live="polite">Current milestone: Approved ({milestones.length} steps).</output>
    </div>
  )
}

function KeyValueDemo() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', maxInlineSize: '28rem' }}>
      <p style={{ margin: 0, fontWeight: 600 }}>React course details</p>
      <KeyValue divided>
        {courseDetails.map(detail => (
          <KeyValueItem key={detail.label} label={detail.label}>
            {detail.value}
          </KeyValueItem>
        ))}
      </KeyValue>
      <output aria-live="polite">Showing {courseDetails.length} divided course details.</output>
    </div>
  )
}

function BannerDemo() {
  const [bannerKey, setBannerKey] = useState(0)
  const [dismissed, setDismissed] = useState(false)
  const [status, setStatus] = useState('Banner visible')

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
      <p style={{ margin: 0, fontWeight: 600 }}>React dismissible banner</p>
      <Banner
        key={bannerKey}
        label="React enrollment notice"
        color="warning"
        dismissible
        closeLabel="Dismiss React enrollment notice"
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
      {dismissed && (
        <div>
          <button
            type="button"
            onClick={() => {
              setBannerKey(k => k + 1)
              setDismissed(false)
              setStatus('Banner restored')
            }}
          >
            Restore React banner
          </button>
        </div>
      )}
      <output aria-live="polite">{status}</output>
    </div>
  )
}

function CarouselDemo() {
  const [index, setIndex] = useState(0)

  return (
    <div style={{ display: 'grid', gap: '0.75rem', inlineSize: '100%' }}>
      <Carousel label="React courses" slidesPerView={2} index={index} onIndexChange={setIndex}>
        {courses.map(course => (
          <CarouselSlide key={course} label={course}><div style={tileStyle}>{course}</div></CarouselSlide>
        ))}
      </Carousel>
      <output>First visible course: {courses[index]}</output>
    </div>
  )
}

function ChatMessageDemo() {
  const [state, setState] = useState<ChatExampleState>()
  const chatRef = useRef<ChatExample>(undefined)
  useEffect(() => {
    const example = new ChatExample(setState)
    chatRef.current = example
    setState(example.state)
    return () => example.dispose()
  }, [])
  const chat = chatRef.current
  if (!chat || !state) return null
  const { text } = chat

  return (
    <div className="chat-example">
      <ChatMessageList label={`React: ${text.conversation}`} labels={text.list} hasOlder={state.hasOlder} loadingOlder={state.loadingOlder} followOwn onLoadOlder={() => chat.loadOlder()}>
        {state.messages.map(({ id, text: content, ...message }) => (
          <ChatMessage
            key={id}
            {...message}
            avatar={<span className="chat-example-avatar">{chatExampleInitials(message.author)}</span>}
            actions={message.status === 'failed'
              ? <button type="button" className="chat-example-button" onClick={() => chat.retry(id)}>{text.retry}</button>
              : message.variant === 'plain' && !message.status ? <CopyButton text={content} label={text.copy} copiedLabel={text.copied} size="sm" variant="light" iconOnly /> : undefined}
          >
            <p>{content}</p>
          </ChatMessage>
        ))}
      </ChatMessageList>
      <form className="chat-example-form" onSubmit={event => { if (state.busy) event.preventDefault(); else chat.send(takeChatInput(event.nativeEvent, event.currentTarget)) }}>
        <input name="message" required autoComplete="off" aria-label={text.input} placeholder={text.placeholder} />
        <button type="submit" className="chat-example-button" disabled={state.busy}>{text.send}</button>
        <button type="button" className="chat-example-button" onClick={() => chat.receive()}>{text.receive}</button>
      </form>
    </div>
  )
}

function DiffViewerDemo() {
  const { name, oldText, newText, labels } = diffExample()
  const [view, setView] = useState<DiffViewerView>('split')

  return (
    <div style={{ display: 'grid', gap: '0.75rem', inlineSize: '100%' }}>
      <DiffViewer label={`React: ${name}`} oldText={oldText} newText={newText} labels={labels} view={view} onViewChange={setView} />
      <output>view: {view}</output>
    </div>
  )
}

function FileViewerDemo() {
  const [files] = useState(createSampleFiles)
  const [index, setIndex] = useState(0)

  return (
    <div style={{ display: 'grid', gap: '0.75rem', inlineSize: '100%' }}>
      <FileViewer label="React course attachments" files={files} index={index} onIndexChange={setIndex} />
      <output>Showing file {index + 1}</output>
    </div>
  )
}

function QrCodeDemo() {
  const [downloads, setDownloads] = useState(0)
  return (
    <div style={{ display: 'grid', gap: '0.75rem', justifyItems: 'start' }}>
      <QrCode value={qrSampleUrl} label="React course QR" caption="Course invite link" showDownload onDownload={() => setDownloads(n => n + 1)} />
      <output>Downloads triggered: {downloads}</output>
    </div>
  )
}

function ImageGalleryDemo() {
  const [index, setIndex] = useState(0)
  const [open, setOpen] = useState(false)
  return (
    <div style={{ display: 'grid', gap: '0.75rem', inlineSize: '100%' }}>
      <ImageGallery label="React campus photos" items={campusGalleryItems} index={index} open={open} onIndexChange={setIndex} onOpenChange={setOpen} />
      <output>Active image: {index + 1} ({open ? 'open' : 'closed'})</output>
    </div>
  )
}

function ImageCompareDemo() {
  const [position, setPosition] = useState(50)
  return (
    <div style={{ display: 'grid', gap: '0.75rem', inlineSize: '100%', maxInlineSize: '36rem' }}>
      <ImageCompare {...compareDemo} label="React room comparison" position={position} onPositionChange={setPosition} />
      <output>Split position: {position}%</output>
    </div>
  )
}

function AudioPlayerDemo() {
  const [rate, setRate] = useState(1)
  const [marker, setMarker] = useState('Introduction')
  return (
    <div style={{ display: 'grid', gap: '0.75rem', inlineSize: '100%', maxInlineSize: '38rem' }}>
      <AudioPlayer
        src="/media/demo-lecture.wav"
        title="React: Linear Algebra — Audio Notes"
        subtitle="Prof. Olena Koval"
        duration={9}
        playbackRate={rate}
        markers={lectureMarkers}
        onPlaybackRateChange={setRate}
        onMarkerSelect={m => setMarker(m.label)}
      />
      <output>Speed: {rate}× · Section: {marker}</output>
    </div>
  )
}

function VideoPlayerDemo() {
  const [captions, setCaptions] = useState('English')
  return (
    <div style={{ display: 'grid', gap: '0.75rem', inlineSize: '100%', maxInlineSize: '40rem' }}>
      <VideoPlayer
        src="/media/demo-video.mp4"
        poster="/media/video-poster.svg"
        title="React: Linear Algebra — Week 1"
        duration={9}
        tracks={videoCaptionTracks}
        showTranscript
        onCaptionsChange={(enabled, track) => setCaptions(enabled && track ? track.label : 'Off')}
      />
      <output>Captions: {captions}</output>
    </div>
  )
}

function EventCalendarDemo() {
  const locale = getContentLocale()
  const [events, setEvents] = useState(() => sampleScheduleEvents(locale))
  return (
    <EventCalendar
      label="React event calendar"
      events={events}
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
  const [entries, setEntries] = useState(data.entries)
  return (
    <Timetable
      label="React timetable"
      days={data.days}
      periods={data.periods}
      entries={entries}
      labels={data.labels}
      onEntryMove={move => setEntries(prev => moveTimetableEntry(prev, move))}
    />
  )
}

function AgendaListDemo() {
  const locale = getContentLocale()
  const [events, setEvents] = useState(() => sampleScheduleEvents(locale))
  return (
    <AgendaList
      label="React agenda list"
      events={events}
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
  const [tasks, setTasks] = useState(data.tasks)
  return (
    <GanttChart
      label="React Gantt chart"
      tasks={tasks}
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
  const [allocations, setAllocations] = useState(data.allocations)
  return (
    <ResourcePlanner
      label="React resource planner"
      resources={data.resources}
      allocations={allocations}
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
  const [count, setCount] = useState(0)

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
      <p style={{ margin: 0, fontWeight: 600 }}>React floating action</p>
      <div style={fabStageStyle}>
        <p style={{ margin: 0, fontSize: '0.875rem' }}>
          Contained stage for the extended floating action button.
        </p>
        <FloatingAction
          label="React add course"
          extended
          placement="bottom-end"
          color="primary"
          icon={<span>+</span>}
          onClick={() => setCount(n => n + 1)}
        />
      </div>
      <output aria-live="polite">
        {count === 0 ? 'No action triggered yet.' : `React add course triggered ${count} time(s).`}
      </output>
    </div>
  )
}

function SidebarNavDemo() {
  const [active, setActive] = useState(courses[0]!)
  const [groupOpen, setGroupOpen] = useState(false)

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', maxInlineSize: '18rem' }}>
      <p style={{ margin: 0, fontWeight: 600 }}>React sidebar navigation</p>
      <div style={frameStyle}>
        <SidebarNav label="React course sidebar" collapsible>
          <SidebarNavGroup title="Core courses" defaultOpen>
            {courses.slice(0, 2).map(course => (
              <NavLink
                key={course}
                href="#/components/sidebar-nav"
                active={active === course}
                onClick={event => {
                  event.preventDefault()
                  setActive(course)
                }}
              >
                {course}
              </NavLink>
            ))}
          </SidebarNavGroup>
          <SidebarNavGroup
            title="Electives"
            open={groupOpen}
            onOpenChange={setGroupOpen}
          >
            {courses.slice(2).map(course => (
              <NavLink
                key={course}
                href="#/components/sidebar-nav"
                active={active === course}
                onClick={event => {
                  event.preventDefault()
                  setActive(course)
                }}
              >
                {course}
              </NavLink>
            ))}
          </SidebarNavGroup>
        </SidebarNav>
      </div>
      <output aria-live="polite">
        Active: {active}; Electives: {groupOpen ? 'open' : 'closed'}
      </output>
    </div>
  )
}

function CalendarDemo() {
  const [value, setValue] = useState(calendarRange.defaultValue)

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
      <p style={{ margin: 0, fontWeight: 600 }}>React calendar</p>
      <Calendar
        label="React course calendar"
        value={value}
        locale={calendarRange.locale}
        min={calendarRange.min}
        max={calendarRange.max}
        description="Pick a date between 7 September and 30 October 2026."
        onValueChange={setValue}
      />
      <output aria-live="polite">Selected date: {value}</output>
    </div>
  )
}

function ColorPickerDemo() {
  const [value, setValue] = useState(defaultAccent)
  const [submitted, setSubmitted] = useState('Not submitted yet')

  return (
    <div style={{ display: 'grid', gap: '0.75rem' }}>
      <form
        style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', maxInlineSize: '22rem' }}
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
          label="React course color"
          description="Pick a swatch, open the picker, or type a color."
          value={value}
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
      <output aria-live="polite">Value: {value || '(empty)'}; {submitted}</output>
    </div>
  )
}

function MaskedInputDemo() {
  const copy = maskedInputCopy()
  const [value, setValue] = useState('')
  const [shown, setShown] = useState('')
  const [sent, setSent] = useState(copy.nothing)

  return (
    <form
      style={{ display: 'grid', gap: '0.75rem', maxInlineSize: '26rem' }}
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
        label={`React: ${copy.iban}`}
        description={copy.ibanHelp}
        incompleteMessage={copy.ibanShort}
        required
        value={value}
        onValueChange={(next, details) => {
          setValue(next)
          setShown(details.masked)
        }}
      />
      <div style={{ display: 'flex', gap: '0.5rem' }}>
        <button type="submit">{copy.save}</button>
        <button type="reset">{copy.reset}</button>
      </div>
      <p role="status" style={{ margin: 0 }}>{copy.shown}: {rawText(shown)} · {copy.raw}: {rawText(value)} · {sent}</p>
    </form>
  )
}

function SignaturePadDemo() {
  const texts = signaturePadTexts()
  const [value, setValue] = useState('')
  const [submitted, setSubmitted] = useState('')

  return (
    <div style={{ display: 'grid', gap: '0.75rem', maxInlineSize: '30rem' }}>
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
          label={`${texts.label} (React)`}
          description={texts.description}
          labels={texts.labels}
          required
          value={value}
          onValueChange={setValue}
        />
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
          <button type="submit">{texts.submit}</button>
          <button type="reset">{texts.reset}</button>
        </div>
      </form>
      <output aria-live="polite">{submitted || texts.describe(value)}</output>
    </div>
  )
}

function PhoneFieldDemo() {
  const example = phoneExamples[getContentLocale()]
  const [value, setValue] = useState('')
  const [country, setCountry] = useState<string | undefined>('UA')
  const [submitted, setSubmitted] = useState('')

  return (
    <div style={{ display: 'grid', gap: '0.75rem' }}>
      <form
        style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', maxInlineSize: '22rem' }}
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
          label={`React: ${example.label}`}
          description={example.description}
          locale={example.locale}
          labels={example.labels}
          defaultCountry="UA"
          value={value}
          required
          onValueChange={setValue}
          onCountryChange={setCountry}
        />
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button type="submit">{example.submit}</button>
          <button type="reset">{example.reset}</button>
        </div>
      </form>
      <output aria-live="polite">{country}: {value || '—'} · FormData: {submitted || '—'}</output>
    </div>
  )
}

function MoneyFieldDemo() {
  const [example] = useState(moneyExample)
  const [value, setValue] = useState(example.defaultPrice)
  const [currency, setCurrency] = useState(example.defaultCurrency)
  const [submitted, setSubmitted] = useState('')

  return (
    <form
      style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', maxInlineSize: '22rem' }}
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
        label={`React: ${example.price}`}
        description={example.priceHelp}
        locale={example.locale}
        labels={example.labels}
        currencies={example.currencies}
        value={value}
        currency={currency}
        required
        onValueChange={setValue}
        onCurrencyChange={setCurrency}
      />
      <div style={{ display: 'flex', gap: '0.5rem' }}>
        <button type="submit">{example.submit}</button>
        <button type="reset">{example.reset}</button>
      </div>
      <p role="status" style={{ margin: 0 }}>{submitted || example.describe(value, currency)}</p>
    </form>
  )
}

function DateInputDemo() {
  const [value, setValue] = useState(calendarRange.defaultValue)
  const [submitted, setSubmitted] = useState('Not submitted yet')

  return (
    <div style={{ display: 'grid', gap: '0.75rem' }}>
      <form
        style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', maxInlineSize: '22rem' }}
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
          label="React enrollment date"
          value={value}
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
      <output aria-live="polite">Value: {value || '(empty)'}; {submitted}</output>
    </div>
  )
}

function MultiAutocompleteDemo() {
  const [selected, setSelected] = useState<string[]>([cities[0]!.value])

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', maxInlineSize: '24rem' }}>
      <MultiAutocomplete
        label="React campus cities"
        placeholder="Filter cities"
        items={cities}
        value={selected}
        clearable
        onSelectionChange={setSelected}
      />
      <output aria-live="polite">Selected cities: {selected.join(', ') || 'none'}</output>
    </div>
  )
}

function TransferListDemo() {
  const [{ students, enrolled, labels, text }] = useState(transferListExample)
  const [value, setValue] = useState(enrolled)
  const [saved, setSaved] = useState('')

  return (
    <form
      style={{ display: 'grid', gap: '0.75rem', inlineSize: '100%' }}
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
        label={`React: ${text.students}`}
        name="students"
        items={students}
        labels={labels}
        required
        reorderable
        value={value}
        onValueChange={setValue}
      />
      <div style={{ display: 'flex', gap: '0.5rem' }}>
        <button type="submit">{text.save}</button>
        <button type="reset">{text.reset}</button>
      </div>
      <p role="status" style={{ margin: 0 }}>{saved}</p>
    </form>
  )
}

function TreeSelectDemo() {
  const [selected, setSelected] = useState<string[]>(defaultAudience)
  const [submitted, setSubmitted] = useState('Not submitted yet')
  const [loadChildren] = useState(createGroupLoader)

  return (
    <div style={{ display: 'grid', gap: '0.75rem', maxInlineSize: '22rem' }}>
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
          label="React course audience"
          items={facultyTree}
          selectionMode="multiple"
          searchable
          clearable
          required
          selectedKeys={selected}
          loadChildren={loadChildren}
          onSelectionChange={setSelected}
        />
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button type="submit">Submit audience</button>
          <button type="reset">Reset audience</button>
        </div>
      </form>
      <output aria-live="polite">Value: {selected.join(', ') || 'empty'}; {submitted}</output>
    </div>
  )
}

function KanbanDemo() {
  const [texts] = useState(taskTexts)
  const [labels] = useState(taskLabels)
  const [columns, setColumns] = useState(taskColumns)
  const [status, setStatus] = useState(texts.hint)

  return (
    <div style={{ display: 'grid', gap: '0.75rem', minInlineSize: 0 }}>
      <Kanban
        label={`React: ${texts.name}`}
        columns={columns}
        labels={labels}
        onMove={async move => {
          setStatus(texts.saving)
          const accepted = await saveTaskMove(move)
          if (accepted) setColumns(current => moveKanbanCard(current, move))
          setStatus(accepted ? texts.saved : texts.refused)
        }}
      />
      <output>{status}</output>
    </div>
  )
}

function TreeViewDemo() {
  const [selected, setSelected] = useState<string[]>(['week-1'])
  const [loadChildren] = useState(createArchiveLoader)

  return (
    <div style={{ display: 'grid', gap: '0.75rem', maxInlineSize: '24rem' }}>
      <TreeView
        label="React course files"
        items={courseTree}
        defaultExpandedKeys={['lessons']}
        selectionMode="multiple"
        selectedKeys={selected}
        loadChildren={loadChildren}
        onSelectionChange={setSelected}
      />
      <output aria-live="polite">Selected: {selected.join(', ') || 'none'}</output>
    </div>
  )
}

function CheckboxGroupDemo() {
  const [submitted, setSubmitted] = useState('Not submitted yet')

  return (
    <div style={{ display: 'grid', gap: '0.75rem' }}>
      <form
        style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}
        onSubmit={event => {
          event.preventDefault()
          const values = new FormData(event.currentTarget).getAll('courses').map(String)
          setSubmitted(`Submitted: ${values.join(', ') || 'none'}`)
        }}
        onReset={() => setSubmitted('Form reset')}
      >
        <CheckboxGroup
          name="courses"
          label="React required courses"
          description="Select at least one course."
          defaultValue={[courses[0]!]}
          required
        >
          {courses.map(course => (
            <Checkbox key={course} value={course}>
              {course}
            </Checkbox>
          ))}
        </CheckboxGroup>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button type="submit">Submit courses</button>
          <button type="reset">Reset courses</button>
        </div>
      </form>
      <output aria-live="polite">{submitted}</output>
    </div>
  )
}

function PaginationDemo() {
  const [page, setPage] = useState(1)

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
      <p style={{ margin: 0, fontWeight: 600 }}>React pagination</p>
      <Pagination
        total={12}
        page={page}
        showControls
        label="React pages"
        onPageChange={setPage}
      />
      <output aria-live="polite">Page {page} of 12</output>
    </div>
  )
}

function CommandPaletteDemo() {
  const [open, setOpen] = useState(false)
  const [status, setStatus] = useState('No command yet')

  return (
    <div style={{ display: 'grid', gap: '0.75rem', justifyItems: 'start' }}>
      <button type="button" aria-haspopup="dialog" onClick={() => setOpen(true)}>Open React commands</button>
      <CommandPalette
        label="React course commands"
        items={commands}
        open={open}
        showRecent
        allowFavorites
        onOpenChange={setOpen}
        onAction={(_, item) => setStatus(`Ran: ${item.label}`)}
      />
      <output aria-live="polite">{status}</output>
    </div>
  )
}

const reactTourSteps = tourSteps('react')

function ProductTourDemo() {
  const [open, setOpen] = useState(false)
  const [status, setStatus] = useState('Not seen yet')

  return (
    <div style={{ display: 'grid', gap: '0.75rem', justifyItems: 'start' }}>
      <button type="button" onClick={() => setOpen(true)}>Start the React tour</button>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
        <input id="tour-react-search" type="search" aria-label="Search React courses" />
        <button type="button" id="tour-react-filter">Filter</button>
        <button type="button" id="tour-react-create">New course</button>
      </div>
      <ProductTour
        steps={reactTourSteps}
        version="2026-12"
        open={open}
        onOpenChange={setOpen}
        onEnd={({ reason, version }) => setStatus(`Seen version ${version} (${reason})`)}
      />
      <output aria-live="polite">{status}</output>
    </div>
  )
}

function FeatureHintDemo() {
  const [open, setOpen] = useState(false)

  return (
    <div>
      <button type="button" id="hint-react" onClick={() => setOpen(true)}>Export from React</button>
      <FeatureHint {...exportHint} target="#hint-react" open={open} onOpenChange={setOpen} />
    </div>
  )
}

function ConfirmPopoverDemo() {
  const [status, setStatus] = useState('Click button to confirm')
  return (
    <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', flexWrap: 'wrap' }}>
      <ConfirmPopover
        title="Delete course draft?"
        description="Draft changes cannot be recovered."
        confirmLabel="Delete"
        cancelLabel="Keep"
        onConfirm={() => setStatus('Confirmed deletion')}
        onCancel={() => setStatus('Cancelled')}
      >
        <button type="button">Delete draft (React)</button>
      </ConfirmPopover>
      <output aria-live="polite">{status}</output>
    </div>
  )
}

function SelectionBarDemo() {
  const { selectionActions } = overlayDemoData()
  const [count, setCount] = useState(2)
  const [status, setStatus] = useState('')
  return (
    <div style={{ display: 'grid', gap: '0.75rem' }}>
      <div>
        <button type="button" onClick={() => setCount(c => (c === 0 ? 3 : c + 1))}>
          Select row ({count})
        </button>
      </div>
      <SelectionBar
        count={count}
        total={10}
        placement="inline"
        actions={selectionActions}
        onAction={id => setStatus(`Action: ${id}`)}
        onSelectAll={() => { setCount(10); setStatus('Selected all 10') }}
        onClear={() => { setCount(0); setStatus('Cleared selection') }}
      />
      <output aria-live="polite">{status || `${count} rows selected`}</output>
    </div>
  )
}

function UnsavedChangesBarDemo() {
  const [dirty, setDirty] = useState(true)
  const [status, setStatus] = useState('')
  return (
    <div style={{ display: 'grid', gap: '0.75rem' }}>
      <div>
        <button type="button" onClick={() => { setDirty(true); setStatus('Edited draft') }}>
          Mark dirty
        </button>
      </div>
      <UnsavedChangesBar
        dirty={dirty}
        placement="inline"
        onSave={() => { setDirty(false); setStatus('Saved changes') }}
        onDiscard={() => { setDirty(false); setStatus('Discarded changes') }}
      />
      <output aria-live="polite">{status || (dirty ? 'Unsaved edits pending' : 'Clean')}</output>
    </div>
  )
}

function ConnectionBarDemo() {
  const [conn, setConn] = useState<ConnectionStatus>('offline')
  const [status, setStatus] = useState('')
  return (
    <div style={{ display: 'grid', gap: '0.75rem' }}>
      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
        <button type="button" onClick={() => { setConn('offline'); setStatus('Offline') }}>Offline</button>
        <button type="button" onClick={() => { setConn('reconnecting'); setStatus('Reconnecting') }}>Reconnecting</button>
        <button type="button" onClick={() => { setConn('online'); setStatus('Back online') }}>Back online</button>
      </div>
      <ConnectionBar
        status={conn}
        placement="inline"
        onlineDuration={0}
        onRetry={() => { setConn('reconnecting'); setStatus('Retrying...') }}
      />
      <output aria-live="polite">{status || `Status: ${conn}`}</output>
    </div>
  )
}

function ShortcutSheetDemo() {
  const { shortcuts } = overlayDemoData()
  const [open, setOpen] = useState(false)
  return (
    <div style={{ display: 'grid', gap: '0.75rem', justifyItems: 'start' }}>
      <button type="button" onClick={() => setOpen(true)}>Open React shortcuts (?)</button>
      <ShortcutSheet groups={shortcuts} open={open} onOpenChange={setOpen} searchable />
      <output aria-live="polite">{open ? 'Shortcut sheet open' : 'Press ? or click to open'}</output>
    </div>
  )
}

function SessionWarningDemo() {
  const [open, setOpen] = useState(false)
  const [status, setStatus] = useState('Session active')
  return (
    <div style={{ display: 'grid', gap: '0.75rem', justifyItems: 'start' }}>
      <button type="button" onClick={() => setOpen(true)}>Preview React session warning</button>
      <SessionWarning
        open={open}
        remainingSeconds={45}
        onExtend={() => { setOpen(false); setStatus('Session extended') }}
        onSignOut={() => { setOpen(false); setStatus('Signed out') }}
        onExpire={() => { setOpen(false); setStatus('Session expired') }}
      />
      <output aria-live="polite">{status}</output>
    </div>
  )
}

function CookieConsentDemo() {
  const { cookieCategories } = overlayDemoData()
  const [open, setOpen] = useState(false)
  const [status, setStatus] = useState('No preference saved')
  return (
    <div style={{ display: 'grid', gap: '0.75rem', justifyItems: 'start' }}>
      <button type="button" onClick={() => setOpen(true)}>Open React cookie choices</button>
      <CookieConsent
        open={open}
        modal
        categories={cookieCategories}
        onOpenChange={setOpen}
        onSave={(_prefs, choice) => { setOpen(false); setStatus(`Saved: ${choice}`) }}
      />
      <output aria-live="polite">{status}</output>
    </div>
  )
}

function NotificationCenterDemo() {
  const [items, setItems] = useState(() => overlayDemoData().notifications.map(item => ({ ...item })))
  const [status, setStatus] = useState('')
  const unread = items.filter(i => !i.read).length
  return (
    <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', flexWrap: 'wrap' }}>
      <NotificationCenter
        items={items}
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
      <output aria-live="polite">{status || `${unread} unread`}</output>
    </div>
  )
}

function SwipeActionsDemo() {
  const { swipeLeading, swipeTrailing } = overlayDemoData()
  const [status, setStatus] = useState('Swipe row or open More actions')
  return (
    <div style={{ display: 'grid', gap: '0.75rem', maxInlineSize: '26rem' }}>
      <SwipeActions
        leadingActions={swipeLeading}
        trailingActions={swipeTrailing}
        onAction={id => setStatus(`Triggered: ${id}`)}
      >
        <div style={tileStyle}>
          <strong>Algebra homework</strong> — Swipe or use menu
        </div>
      </SwipeActions>
      <output aria-live="polite">{status}</output>
    </div>
  )
}

function PullToRefreshDemo() {
  const [count, setCount] = useState(0)
  return (
    <div style={{ display: 'grid', gap: '0.75rem', maxInlineSize: '26rem' }}>
      <PullToRefresh showRefreshButton onRefresh={() => setCount(c => c + 1)}>
        <div style={tileStyle}>
          React feed — refreshed {count} time(s). Pull down or press Refresh.
        </div>
      </PullToRefresh>
      <output aria-live="polite">Refreshes: {count}</output>
    </div>
  )
}

function HooksDemo() {
  const [lastEvent, setLastEvent] = useState('Ready')
  const disclosure = useDisclosure({
    onOpenChange: open => setLastEvent(open ? 'Panel opened' : 'Panel closed'),
  })
  const toggleRef = useRef<HTMLButtonElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  useHotkey('mod+shift+e', () => {
    disclosure.toggle()
    setLastEvent('Toggled via Mod+Shift+E')
  })
  useInteractOutside([panelRef, toggleRef], () => {
    disclosure.close()
    setLastEvent('Closed via outside press')
  }, { disabled: !disclosure.isOpen })

  const copy = useCopy(inviteCode, {
    onCopy: text => setLastEvent(`Copied ${text}`),
    onCopyError: () => setLastEvent('Could not copy. Select the text and copy it yourself.'),
  })

  const [query, setQuery] = useState('')
  const debouncedQuery = useDebouncedValue(query, 200)

  const [wideBox, setWideBox] = useState(false)
  const { ref: measuredRef, width, height } = useElementSize<HTMLDivElement>()

  const { announce } = useAnnouncer()
  const [announceCount, setAnnounceCount] = useState(0)

  const isWide = useMediaQuery('(min-width: 48rem)')
  const reducedMotion = useReducedMotion()

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', maxInlineSize: '30rem' }}>
      <p style={{ margin: 0, fontWeight: 600 }}>React hooks panel</p>

      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
        <button
          ref={toggleRef}
          type="button"
          aria-expanded={disclosure.isOpen}
          onClick={disclosure.toggle}
        >
          {disclosure.isOpen ? 'Close panel' : 'Open panel'} (Mod+Shift+E)
        </button>
        <button type="button" onClick={copy.copy}>
          Copy {inviteCode} ({copy.state})
        </button>
        <button
          type="button"
          onClick={() => {
            const next = announceCount + 1
            setAnnounceCount(next)
            announce(`React announcement ${next}`, 'polite')
            setLastEvent(`Announced #${next}`)
          }}
        >
          Announce status
        </button>
      </div>

      <div ref={panelRef} hidden={!disclosure.isOpen} style={frameStyle}>
        Disclosure panel open. Click outside or press Mod+Shift+E to close.
      </div>

      <label style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
        <span>React debounced filter</span>
        <input
          type="text"
          value={query}
          placeholder="Type to debounce"
          onChange={event => setQuery(event.currentTarget.value)}
        />
      </label>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
        <div>
          <button type="button" onClick={() => setWideBox(v => !v)}>
            Resize box ({wideBox ? '280px' : '180px'})
          </button>
        </div>
        <div
          ref={measuredRef}
          style={{
            ...tileStyle,
            inlineSize: wideBox ? '280px' : '180px',
            maxInlineSize: '100%',
            resize: 'horizontal',
            overflow: 'auto',
          }}
        >
          Measured: {Math.round(width)} × {Math.round(height)} px
        </div>
      </div>

      <div style={{ fontSize: '0.875rem' }}>
        Debounced: {debouncedQuery || '—'} | Wide (&ge;48rem): {isWide ? 'yes' : 'no'} | Reduced motion: {reducedMotion ? 'yes' : 'no'}
      </div>

      <output aria-live="polite">{lastEvent}</output>
    </div>
  )
}

function MediaFieldDemo({ kind }: { kind: 'image-cropper' | 'camera-capture' | 'voice-recorder' | 'barcode-scanner' | 'image-annotator' }) {
  const texts = mediaFieldsTexts()
  const [submitted, setSubmitted] = useState('')
  const [code, setCode] = useState('UA-2026-0042')
  return (
    <div style={{ display: 'grid', gap: '0.75rem', inlineSize: '100%', maxInlineSize: '36rem' }}>
      <form
        style={{ display: 'grid', gap: '0.75rem' }}
        onSubmit={event => {
          event.preventDefault()
          const data = new FormData(event.currentTarget)
          if (kind === 'image-cropper') setSubmitted(texts.imageCropper.describe(data.get('avatar')))
          else if (kind === 'camera-capture') setSubmitted(texts.cameraCapture.describe(data.get('photo')))
          else if (kind === 'voice-recorder') setSubmitted(texts.voiceRecorder.describe(data.get('voice')))
          else if (kind === 'barcode-scanner') setSubmitted(texts.barcodeScanner.describe(data.get('code')))
          else setSubmitted(texts.imageAnnotator.describe(data.get('markup')))
        }}
        onReset={() => { setSubmitted(''); setCode('UA-2026-0042') }}
      >
        {kind === 'image-cropper' && (
          <ImageCropper name="avatar" label={`${texts.imageCropper.label} (React)`} description={texts.imageCropper.description} src={samplePhotoUrl} aspectRatio={1} labels={texts.imageCropper.labels} required />
        )}
        {kind === 'camera-capture' && (
          <CameraCapture name="photo" label={`${texts.cameraCapture.label} (React)`} description={texts.cameraCapture.description} labels={texts.cameraCapture.labels} required />
        )}
        {kind === 'voice-recorder' && (
          <VoiceRecorder name="voice" label={`${texts.voiceRecorder.label} (React)`} description={texts.voiceRecorder.description} maxDuration={120} labels={texts.voiceRecorder.labels} required />
        )}
        {kind === 'barcode-scanner' && (
          <BarcodeScanner name="code" label={`${texts.barcodeScanner.label} (React)`} description={texts.barcodeScanner.description} placeholder={texts.barcodeScanner.placeholder} value={code} onValueChange={setCode} labels={texts.barcodeScanner.labels} required />
        )}
        {kind === 'image-annotator' && (
          <ImageAnnotator name="markup" label={`${texts.imageAnnotator.label} (React)`} description={texts.imageAnnotator.description} src={samplePhotoUrl} defaultValue={sampleAnnotations} labels={texts.imageAnnotator.labels} required />
        )}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
          <button type="submit">{texts.submit}</button>
          <button type="reset">{texts.reset}</button>
        </div>
      </form>
      <output aria-live="polite">{submitted || texts.notSubmitted}</output>
    </div>
  )
}

function InteractionHooksDemo() {
  const t = interactionHooksCopy()
  const [lastEvent, setLastEvent] = useState(t.ready)
  const rovingRef = useRef<HTMLDivElement>(null)
  const trapRef = useRef<HTMLDivElement>(null)
  const longPressRef = useRef<HTMLButtonElement>(null)
  const swipeRef = useRef<HTMLDivElement>(null)
  const dragRef = useRef<HTMLButtonElement>(null)
  const [trapActive, setTrapActive] = useState(false)
  const [scrollLocked, setScrollLocked] = useState(false)
  const [noticeOpen, setNoticeOpen] = useState(false)
  const [place, setPlace] = useState({ x: 0, y: 0 })
  // The page around this demo takes files too, so this one listens on its own element.
  const [root, setRoot] = useState<HTMLDivElement | null>(null)
  const files = { target: root ?? undefined, disabled: !root }

  const selection = useRowSelection({ keys: t.subjects, disabledKeys: [t.closedSubject] })
  useRovingFocus(rovingRef)
  useFocusTrap(trapRef, { active: trapActive, onEscape: () => setTrapActive(false) })
  useScrollLock(scrollLocked)
  const viewport = useVisualViewport()
  const longPress = useLongPress(longPressRef, { onLongPress: () => setLastEvent(t.archived) })
  useSwipe(swipeRef, { axis: 'horizontal', onSwipe: ({ direction }) => setLastEvent(t.swiped(t.directions[direction])) })
  const drag = useDrag(dragRef, {
    label: t.dragName,
    labels: t.dragLabels,
    onEnd: ({ delta }) => {
      setPlace(({ x, y }) => ({ x: x + delta.x, y: y + delta.y }))
      setLastEvent(t.dropped(delta))
    },
  })
  const offset = drag.dragging ? drag.delta : { x: 0, y: 0 }
  const pageDrop = usePageDrop({ ...files, accept: 'image/*,.pdf', onDrop: dropped => setLastEvent(t.filesDropped(dropped)) })
  usePasteImage({ ...files, onPaste: pasted => setLastEvent(t.filesPasted(pasted)) })
  const presence = usePresence<HTMLDivElement>(noticeOpen)

  return (
    <div ref={setRoot} style={{ display: 'grid', gap: '0.75rem', maxInlineSize: '30rem', marginBlockStart: '1rem', paddingBlockStart: '1rem', borderBlockStart: '1px solid var(--um-default-200,#e4e4e7)' }}>
      <div role="group" aria-label={t.subjectsLabel} style={{ display: 'flex', gap: '0.375rem', flexWrap: 'wrap', alignItems: 'center' }}>
        <button type="button" onClick={selection.toggleAll}>{t.selectAll}</button>
        {t.subjects.map(key => (
          <button
            key={key}
            type="button"
            disabled={selection.isDisabled(key)}
            aria-pressed={selection.isSelected(key)}
            onClick={event => selection.toggle(key, { shiftKey: event.shiftKey })}
          >
            {selection.isSelected(key) ? '✓ ' : ''}{key}
          </button>
        ))}
        <span>{t.selected(selection.selectedCount)}</span>
      </div>
      <div ref={rovingRef} role="toolbar" aria-label={t.toolbar} style={{ display: 'flex', gap: '0.375rem' }}>
        <button type="button">{t.bold}</button>
        <button type="button" disabled>{t.italic}</button>
        <button type="button">{t.code}</button>
      </div>
      <div ref={trapRef} style={{ ...frameStyle, display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
        <button type="button" onClick={() => setTrapActive(active => !active)}>{trapActive ? t.trapOff : t.trapOn}</button>
        <button type="button" onClick={() => setScrollLocked(locked => !locked)}>{scrollLocked ? t.lockOff : t.lockOn}</button>
        <button ref={longPressRef} type="button">{longPress.pressing ? t.holding : t.hold}</button>
        <button ref={dragRef} type="button" style={{ translate: `${place.x + offset.x}px ${place.y + offset.y}px` }}>{t.dragCard}</button>
      </div>
      <div ref={swipeRef} style={frameStyle}>{t.swipe}</div>
      <div style={frameStyle}>{pageDrop.dragging ? t.filesOver : t.filesHint}</div>
      <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
        <button type="button" onClick={() => setNoticeOpen(open => !open)}>{noticeOpen ? t.noticeHide : t.noticeShow}</button>
        {presence.present && (
          <div ref={presence.ref} data-state={presence.state} style={{ ...tileStyle, animation: `var(--um-animation-appearance-${presence.state === 'closing' ? 'out' : 'in'})` }}>
            {t.notice}
          </div>
        )}
      </div>
      <span>{t.viewport(viewport.width, viewport.height)}</span>
      <output aria-live="polite">{lastEvent}</output>
    </div>
  )
}

function ButtonDemo() {
  const [clicks, setClicks] = useState(0)
  const [loading, setLoading] = useState(false)

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
        <Button type="button" color="primary" variant="solid" onClick={() => setClicks(n => n + 1)}>
          Save draft ({clicks})
        </Button>
        <Button type="button" color="secondary" variant="bordered" loading={loading} onClick={() => setLoading(v => !v)}>
          {loading ? 'Syncing' : 'Toggle loading'}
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
        React clicks: {clicks} · Loading: {loading ? 'active' : 'idle'}
      </output>
    </div>
  )
}

function NaturalDateInputDemo() {
  const example = naturalDateExample()
  const [value, setValue] = useState(example.defaultValue)
  const [submitted, setSubmitted] = useState('')
  return (
    <form
      style={{ display: 'grid', gap: '0.75rem', maxInlineSize: '26rem' }}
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
        label={`React: ${example.label}`}
        placeholder={example.placeholder}
        description={example.description}
        locale={example.locale}
        referenceDate={example.referenceDate}
        labels={example.labels}
        value={value}
        clearable
        required
        onValueChange={setValue}
      />
      <div style={{ display: 'flex', gap: '0.5rem' }}>
        <button type="submit">{example.submit}</button>
        <button type="reset">{example.reset}</button>
      </div>
      <p role="status" style={{ margin: 0 }}>{submitted || example.describe(value)}</p>
    </form>
  )
}

function CommentExample() {
  const locale = getContentLocale()
  const { label, labels, comments: initial } = commentThreadData[locale]
  const [comments, setComments] = useState(initial)
  return (
    <CommentThread
      label={label}
      labels={labels}
      comments={comments}
      onReply={({ parentId, body }) => setComments(list => addComment(list, parentId, body, locale))}
      onDelete={id => setComments(list => removeComment(list, id))}
    />
  )
}

function InputDemo() {
  const [value, setValue] = useState('Algorithms & Data Structures')

  return (
    <div style={{ display: 'grid', gap: '0.75rem', maxInlineSize: '24rem' }}>
      <Input
        label="React course title"
        placeholder="Enter a course title"
        description="Visible in the student syllabus."
        variant="bordered"
        value={value}
        onValueChange={setValue}
        onClear={() => setValue('')}
      />
      <output aria-live="polite">
        Value: {value || 'empty'} ({value.length} chars)
      </output>
    </div>
  )
}

function SelectDemo() {
  const [campus, setCampus] = useState('kyiv')
  const [campusLabel, setCampusLabel] = useState(campusOptions[0]!.label)

  return (
    <div style={{ display: 'grid', gap: '0.75rem', maxInlineSize: '22rem' }}>
      <Select
        label="React campus"
        placeholder="Choose a campus"
        variant="bordered"
        options={campusOptions}
        value={campus}
        clearable
        onSelectionChange={(nextValue, nextLabel) => {
          setCampus(nextValue)
          setCampusLabel(nextLabel)
        }}
      />
      <output aria-live="polite">
        Selected campus: {campus ? `${campusLabel} (${campus})` : 'none'}
      </output>
    </div>
  )
}

function SwitchDemo() {
  const [enabled, setEnabled] = useState(true)

  return (
    <div style={{ display: 'grid', gap: '0.75rem' }}>
      <Switch
        color="success"
        name="reactNotifications"
        checked={enabled}
        onChange={event => setEnabled(event.target.checked)}
      >
        Enable React course notifications
      </Switch>
      <output aria-live="polite">
        Notifications: {enabled ? 'enabled' : 'paused'}
      </output>
    </div>
  )
}

function TabsDemo() {
  const [selectedKey, setSelectedKey] = useState<string>(courseTabItems[0].id)

  return (
    <div style={{ display: 'grid', gap: '0.75rem', inlineSize: '100%', maxInlineSize: '32rem' }}>
      <Tabs variant="underlined" color="primary" selectedKey={selectedKey} onSelectionChange={setSelectedKey}>
        <TabList ariaLabel="React course sections">
          {courseTabItems.map(item => (
            <Tab key={item.id} id={item.id}>{item.label}</Tab>
          ))}
        </TabList>
        {courseTabItems.map(item => (
          <TabPanel key={item.id} id={item.id}>
            <p style={{ margin: '0.75rem 0 0' }}>{item.body}</p>
          </TabPanel>
        ))}
      </Tabs>
      <output aria-live="polite">Active React tab: {selectedKey}</output>
    </div>
  )
}

function AccordionDemo() {
  const [compact, setCompact] = useState(false)

  return (
    <div style={{ display: 'grid', gap: '0.75rem', inlineSize: '100%', maxInlineSize: '32rem' }}>
      <div>
        <Button type="button" size="sm" variant="bordered" onClick={() => setCompact(v => !v)}>
          {compact ? 'Standard spacing' : 'Compact spacing'}
        </Button>
      </div>
      <Accordion variant="splitted" selectionMode="single" compact={compact}>
        {courseFaqItems.map((faq, index) => (
          <AccordionItem
            key={faq.key}
            itemKey={faq.key}
            title={faq.title}
            subtitle={faq.subtitle}
            defaultOpen={index === 0}
          >
            {faq.body}
          </AccordionItem>
        ))}
      </Accordion>
      <output aria-live="polite">
        React accordion density: {compact ? 'compact' : 'standard'} ({courseFaqItems.length} items)
      </output>
    </div>
  )
}

function AlertDemo() {
  const [toneIndex, setToneIndex] = useState(0)
  const [alertKey, setAlertKey] = useState(0)
  const [dismissed, setDismissed] = useState(false)
  const tone = alertTones[toneIndex]!

  return (
    <div style={{ display: 'grid', gap: '0.75rem', inlineSize: '100%', maxInlineSize: '34rem' }}>
      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
        {alertTones.map((item, index) => (
          <Button
            key={item.color}
            type="button"
            size="sm"
            color={item.color}
            variant={index === toneIndex ? 'solid' : 'bordered'}
            onClick={() => {
              setToneIndex(index)
              if (dismissed) {
                setDismissed(false)
                setAlertKey(k => k + 1)
              }
            }}
          >
            {item.label}
          </Button>
        ))}
      </div>
      {!dismissed ? (
        <Alert
          key={alertKey}
          color={tone.color}
          variant="flat"
          title={tone.title}
          dismissible
          onDismiss={() => setDismissed(true)}
        >
          {tone.body}
        </Alert>
      ) : (
        <div>
          <Button
            type="button"
            size="sm"
            variant="flat"
            onClick={() => {
              setDismissed(false)
              setAlertKey(k => k + 1)
            }}
          >
            Restore alert
          </Button>
        </div>
      )}
      <output aria-live="polite">
        React alert: {dismissed ? 'dismissed' : `${tone.label} (${tone.title})`}
      </output>
    </div>
  )
}

function BadgeDemo() {
  const [unread, setUnread] = useState(3)

  return (
    <div style={{ display: 'grid', gap: '0.75rem' }}>
      <div style={{ display: 'flex', gap: '1.25rem', alignItems: 'center', flexWrap: 'wrap' }}>
        <Badge content={unread} color="danger" invisible={unread === 0}>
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
      <output aria-live="polite">React unread notifications: {unread}</output>
    </div>
  )
}

function SliderDemo() {
  const [hours, setHours] = useState(8)

  return (
    <div style={{ display: 'grid', gap: '0.75rem', maxInlineSize: '24rem' }}>
      <Slider
        label="React study hours per week"
        min={1}
        max={20}
        step={1}
        color="primary"
        showValue
        value={hours}
        onChange={setHours}
      />
      <output aria-live="polite">Target workload: {hours} hours/week</output>
    </div>
  )
}

function ProgressDemo() {
  const [value, setValue] = useState(60)
  const [striped, setStriped] = useState(false)

  return (
    <div style={{ display: 'grid', gap: '0.75rem', inlineSize: '100%', maxInlineSize: '28rem' }}>
      <Progress
        label="React course completion"
        value={value}
        color={value >= 100 ? 'success' : 'primary'}
        striped={striped}
        showValueLabel
      />
      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
        <Button type="button" size="sm" variant="bordered" onClick={() => setValue(v => Math.max(0, v - 10))}>
          -10%
        </Button>
        <Button type="button" size="sm" color="primary" variant="flat" onClick={() => setValue(v => Math.min(100, v + 10))}>
          +10%
        </Button>
        <Button type="button" size="sm" variant="light" onClick={() => setStriped(s => !s)}>
          {striped ? 'Solid bar' : 'Striped bar'}
        </Button>
      </div>
      <output aria-live="polite">
        React progress: {value}% ({striped ? 'striped' : 'solid'})
      </output>
    </div>
  )
}

function TextEditorDemo() {
  const ex = textEditorExample()
  const [value, setValue] = useState(ex.defaultValue)
  return (
    <div style={{ display: 'grid', gap: '0.75rem', inlineSize: '100%' }}>
      <TextEditor label={`React: ${ex.label}`} name="react-body" value={value} labels={ex.labels} onValueChange={setValue} />
      <output>{ex.size(value)}</output>
    </div>
  )
}

function MarkdownEditorDemo() {
  const ex = markdownEditorExample()
  const [value, setValue] = useState(ex.defaultValue)
  return (
    <div style={{ display: 'grid', gap: '0.75rem', inlineSize: '100%' }}>
      <MarkdownEditor label={`React: ${ex.label}`} name="react-md" value={value} labels={ex.labels} onValueChange={setValue} />
      <output>{ex.size(value)}</output>
    </div>
  )
}

function CodeFieldDemo() {
  const ex = codeFieldExample()
  const [value, setValue] = useState(ex.invalidJson)
  return (
    <CodeField label={`React: ${ex.label}`} name="react-code" language="json" rows={5} value={value} diagnostics={ex.validateJson(value)} labels={ex.labels} onValueChange={setValue} />
  )
}

function FormWizardDemo() {
  const ex = formWizardExample()
  const [done, setDone] = useState('')
  return (
    <div style={{ display: 'grid', gap: '0.75rem', inlineSize: '100%' }}>
      <FormWizard label={`React: ${ex.label}`} steps={ex.steps} labels={ex.labels} validateStep={ex.validateStep} draftKey="playground-react-wizard" onComplete={v => setDone(JSON.stringify(v))}>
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
      {done && <output>{done}</output>}
    </div>
  )
}

function MentionFieldDemo() {
  const [value, setValue] = useState('Review with @olena.koval')
  return (
    <div style={{ display: 'grid', gap: '0.75rem', maxInlineSize: '26rem' }}>
      <MentionField label={`React: ${pickerLocales.en.mentionLabel}`} items={mentionPeople} value={value} onValueChange={next => setValue(next)} />
      <output aria-live="polite">{value || '—'}</output>
    </div>
  )
}

function FilterBuilderDemo() {
  const [group, setGroup] = useState(defaultFilterGroup)
  return (
    <div style={{ display: 'grid', gap: '0.75rem', maxInlineSize: '40rem' }}>
      <FilterBuilder label={`React: ${pickerLocales.en.filterLabel}`} fields={filterFields} value={group} onValueChange={setGroup} />
      <output aria-live="polite">{formatFilterSummary(group, filterFields) || '—'}</output>
    </div>
  )
}

function CountryPickerDemo() {
  const [value, setValue] = useState('UA')
  return (
    <div style={{ display: 'grid', gap: '0.75rem', maxInlineSize: '22rem' }}>
      <CountryPicker label={`React: ${pickerLocales.en.countryLabel}`} preferred={['UA', 'PL', 'DE']} value={value} clearable onValueChange={setValue} />
      <output aria-live="polite">Country: {value || '—'}</output>
    </div>
  )
}

function LanguagePickerDemo() {
  const [value, setValue] = useState('uk')
  return (
    <div style={{ display: 'grid', gap: '0.75rem', maxInlineSize: '22rem' }}>
      <LanguagePicker label={`React: ${pickerLocales.en.languageLabel}`} preferred={['uk', 'en', 'pl']} value={value} clearable onValueChange={setValue} />
      <output aria-live="polite">Language: {value || '—'}</output>
    </div>
  )
}

function TimeZonePickerDemo() {
  const [value, setValue] = useState('Europe/Kyiv')
  return (
    <div style={{ display: 'grid', gap: '0.75rem', maxInlineSize: '24rem' }}>
      <TimeZonePicker label={`React: ${pickerLocales.en.timeZoneLabel}`} preferred={['Europe/Kyiv', 'UTC']} value={value} clearable onValueChange={setValue} />
      <output aria-live="polite">Time zone: {value || '—'}</output>
    </div>
  )
}

function CurrencyPickerDemo() {
  const [value, setValue] = useState('UAH')
  return (
    <div style={{ display: 'grid', gap: '0.75rem', maxInlineSize: '22rem' }}>
      <CurrencyPicker label={`React: ${pickerLocales.en.currencyLabel}`} preferred={['UAH', 'USD', 'EUR']} value={value} clearable onValueChange={setValue} />
      <output aria-live="polite">Currency: {value || '—'}</output>
    </div>
  )
}

function EmojiPickerDemo() {
  const [value, setValue] = useState('🚀')
  return (
    <div style={{ display: 'grid', gap: '0.75rem', maxInlineSize: '22rem' }}>
      <EmojiPicker label={`React: ${pickerLocales.en.emojiLabel}`} value={value} clearable onValueChange={setValue} />
      <output aria-live="polite">Emoji: {value || '—'}</output>
    </div>
  )
}

function Example({ kind }: { kind: CatalogKind }) {
  switch (kind) {
    case 'button': return <ButtonDemo />
    case 'input': return <InputDemo />
    case 'select': return <SelectDemo />
    case 'switch': return <SwitchDemo />
    case 'tabs': return <TabsDemo />
    case 'accordion': return <AccordionDemo />
    case 'alert': return <AlertDemo />
    case 'badge': return <BadgeDemo />
    case 'slider': return <SliderDemo />
    case 'progress': return <ProgressDemo />
    case 'stack': return <StackDemo />
    case 'grid': return <GridDemo />
    case 'container': return <ContainerDemo />
    case 'aspect-ratio': return <AspectRatioDemo />
    case 'timeline': return <TimelineDemo />
    case 'key-value': return <KeyValueDemo />
    case 'banner': return <BannerDemo />
    case 'floating-action': return <FloatingActionDemo />
    case 'sidebar-nav': return <SidebarNavDemo />
    case 'calendar': return <CalendarDemo />
    case 'color-picker': return <ColorPickerDemo />
    case 'masked-input': return <MaskedInputDemo />
    case 'signature-pad': return <SignaturePadDemo />
    case 'phone-field': return <PhoneFieldDemo />
    case 'money-field': return <MoneyFieldDemo />
    case 'date-input': return <DateInputDemo />
    case 'multi-autocomplete': return <MultiAutocompleteDemo />
    case 'checkbox-group': return <CheckboxGroupDemo />
    case 'pagination': return <PaginationDemo />
    case 'command-palette': return <CommandPaletteDemo />
    case 'tree-select': return <TreeSelectDemo />
    case 'tree-view': return <TreeViewDemo />
    case 'transfer-list': return <TransferListDemo />
    case 'kanban': return <KanbanDemo />
    case 'hooks': return <><HooksDemo /><InteractionHooksDemo /></>
    case 'carousel': return <CarouselDemo />
    case 'diff-viewer': return <DiffViewerDemo />
    case 'line-chart': return (
      <div style={{ display: 'grid', gap: '2rem' }}>
        <LineChart {...enrollment} />
        <LineChart {...enrollmentChange} />
      </div>
    )
    case 'bar-chart': return (
      <div style={{ display: 'grid', gap: '2rem' }}>
        <BarChart {...revenue} />
        <BarChart {...revenueStacked} />
        <BarChart {...revenueShare} />
      </div>
    )
    case 'area-chart': return <AreaChart {...trafficArea} />
    case 'combo-chart': return <ComboChart {...ordersCombo} />
    case 'small-multiples': return <SmallMultiples {...regionalMultiples} />
    case 'donut-chart': return <DonutChart {...workload} />
    case 'product-tour': return <ProductTourDemo />
    case 'feature-hint': return <FeatureHintDemo />
    case 'icons': return <IconsDemo />
    case 'sparkline': return <Sparkline {...applications} dataTable />
    case 'heatmap': return <Heatmap {...roomLoad} />
    case 'calendar-heatmap': return <CalendarHeatmap {...libraryVisits} />
    case 'histogram': return <Histogram {...examScoresData} />
    case 'scatter-chart': return <ScatterChart {...studyScatterData} />
    case 'gauge': return <Gauge {...serverLoadGaugeData} />
    case 'funnel-chart': return <FunnelChart {...admissionsFunnelData} />
    case 'treemap': return <Treemap {...budgetTreemapData} />
    case 'radar-chart': return <RadarChart {...supplierRadarData} />
    case 'sankey-chart': return <SankeyChart {...applicantFlowData} />
    case 'candlestick-chart': return <CandlestickChart {...sharePriceData} />
    case 'sunburst-chart': return <SunburstChart {...universitySpendingData} />
    case 'live-chart': return <LiveChart {...apiLatencyLiveData} />
    case 'interactive-chart': return <InteractiveChart {...yearlyApplications} />
    case 'chat-message': return <ChatMessageDemo />
    case 'file-viewer': return <FileViewerDemo />
    case 'relative-time': {
      const targets = fixedRelativeTargets()
      return (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', alignItems: 'center' }}>
          <RelativeTime value={targets.fiveMinutesAgo} locale="en" />
          <RelativeTime value={targets.fiveMinutesAgo} locale="uk" numeric="always" />
          <RelativeTime value={targets.inThreeDays} locale="en" />
        </div>
      )
    }
    case 'countdown': {
      const targets = fixedRelativeTargets()
      return <Countdown target={targets.deadlineSoon} variant="cards" locale="en" />
    }
    case 'count-up': return <ReactCountUpDemo />
    case 'meter': return <ReactMeterDemo />
    case 'status-dot':
      return (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', alignItems: 'center' }}>
          <StatusDot status="online" label="Online" pulse />
          <StatusDot status="busy" label="In class" />
          <StatusDot status="away" label="Away" />
          <StatusDot status="offline" label="Offline" />
        </div>
      )
    case 'reaction-bar':
      return <ReactionBar defaultReactions={sampleReactions} availableReactions={availableReactionOptions} />
    case 'result-page':
      return (
        <ResultPage
          status="success"
          variant="card"
          size="compact"
          title="Grades published"
          description="Students can now view their final scores."
          actions={<button type="button">View gradebook</button>}
        />
      )
    case 'error-page':
      return (
        <ErrorPage
          code="404"
          variant="card"
          size="compact"
          referenceId="REQ-2026-404"
          actions={<button type="button">Back to courses</button>}
        />
      )
    case 'settings-list': return <ReactSettingsListDemo />
    case 'watermark':
      return (
        <Watermark text={['CONFIDENTIAL', 'olena@umstack.edu']} opacity={0.18}>
          <div style={{ padding: '1.5rem', border: '1px solid var(--um-divider)', borderRadius: 'var(--um-radius-medium)' }}>
            <p style={{ margin: 0 }}>Internal exam draft. The watermark is a reminder, not copy protection.</p>
          </div>
        </Watermark>
      )
    case 'image-cropper': return <MediaFieldDemo kind="image-cropper" />
    case 'camera-capture': return <MediaFieldDemo kind="camera-capture" />
    case 'voice-recorder': return <MediaFieldDemo kind="voice-recorder" />
    case 'barcode-scanner': return <MediaFieldDemo kind="barcode-scanner" />
    case 'image-annotator': return <MediaFieldDemo kind="image-annotator" />
    case 'natural-date-input': return <NaturalDateInputDemo />
    case 'app-frame': return <ReactAppFrameDemo />
    case 'bottom-nav': return <ReactBottomNavDemo />
    case 'tab-bar': return <ReactTabBarDemo />
    case 'table-of-contents': return <ReactTableOfContentsDemo />
    case 'page-header': return <ReactPageHeaderDemo />
    case 'account-switcher': return <ReactAccountSwitcherDemo />
    case 'navigation-progress': return <ReactNavigationProgressDemo />
    case 'mega-menu': return <ReactMegaMenuDemo />
    case 'help-panel': return <ReactHelpPanelDemo />
    case 'breadcrumb': return <ReactBreadcrumbOverflowDemo />
    case 'tag-input':
    case 'repeatable-rows':
    case 'cascading-select':
    case 'password-field':
    case 'choice-cards':
    case 'survey-grid':
    case 'rating':
    case 'unit-field':
    case 'ukrainian-name-field':
    case 'address-field':
    case 'consent-field':
    case 'slug-field':
      return <ReactFormBasicsDemo kind={kind} />
    case 'overflow-list': return <OverflowListDemo />
    case 'container-visibility': return <ContainerVisibilityDemo />
    case 'sticky-section': return <StickySectionDemo />
    case 'masonry': return <MasonryDemo />
    case 'split-tabs': return <SplitTabsDemo />
    case 'snap-row': return <SnapRowDemo />
    case 'auto-hide-header': return <AutoHideHeaderDemo />
    case 'text': return <TextDemo />
    case 'heading': return <HeadingDemo />
    case 'visually-hidden': return <VisuallyHiddenDemo />
    case 'qr-code': return <QrCodeDemo />
    case 'image-gallery': return <ImageGalleryDemo />
    case 'image-compare': return <ImageCompareDemo />
    case 'audio-player': return <AudioPlayerDemo />
    case 'video-player': return <VideoPlayerDemo />
    case 'org-chart': { const d = orgChartData[getContentLocale()]; return <OrgChart label={d.label} labels={d.labels} items={d.items} searchable /> }
    case 'flow-diagram': { const d = flowDiagramData[getContentLocale()]; return <FlowDiagram label={d.label} labels={d.labels} nodes={d.nodes} edges={d.edges} defaultSelectedNodeId="legal" /> }
    case 'comparison-table': { const d = comparisonTableData[getContentLocale()]; return <ComparisonTable label={d.label} labels={d.labels} columns={d.columns} rows={d.rows} collapsibleGroups /> }
    case 'pivot-table': { const d = pivotTableData[getContentLocale()]; return <PivotTable label={d.label} labels={d.labels} data={d.data} rows={d.rows} columns={d.columns} valueField={d.valueField} locale={d.locale} /> }
    case 'virtual-table': { const d = virtualTableData(getContentLocale()); return <VirtualTable label={d.label} columns={d.columns} rows={d.rows} selectionMode="multiple" maxHeight={320} /> }
    case 'context-menu': { const d = areaControlsData[getContentLocale()]; return <ContextMenu label={d.menu.label} items={d.menu.items}><p>{d.menu.hint}</p><button type="button">{d.menu.files[0]}</button></ContextMenu> }
    case 'hover-card': { const d = areaControlsData[getContentLocale()]; return <p>{d.card.before} <HoverCard label={d.card.label} content={<span>{d.card.role}. {d.card.place}.</span>}><a href="#hover-card">{d.card.name}</a></HoverCard></p> }
    case 'menubar': return <Menubar {...areaControlsData[getContentLocale()].menubar} />
    case 'range-slider': { const d = areaControlsData[getContentLocale()]; return <RangeSlider {...d.range} max={5000} step={100} defaultValue={[1000, 3000]} showValue /> }
    case 'editable-text': { const d = areaControlsData[getContentLocale()].editable; return <EditableText label={d.label} description={d.description} defaultValue={d.value} required onSave={value => saveCourseName(getContentLocale(), value)} /> }
    case 'splitter': { const d = areaControlsData[getContentLocale()]; return <Splitter label={d.splitter.label} defaultSize={35} collapsible start={<strong>{d.splitter.courses.join(', ')}</strong>} end={<p>{d.splitter.text}</p>} /> }
    case 'rich-select': { const d = richSelectData[getContentLocale()]; return <RichSelect label={d.label} description={d.description} placeholder={d.placeholder} options={d.options} searchable clearable /> }
    case 'comment-thread': return <CommentExample />
    case 'activity-feed': { const d = activityFeedData[getContentLocale()]; return <ActivityFeed label={d.label} labels={d.labels} items={d.items} filterable typeLabels={d.typeLabels} /> }
    case 'seat-map': { const d = seatMapData[getContentLocale()]; return <SeatMap label={d.label} labels={d.labels} stageLabel={d.stageLabel} items={d.items} defaultSelectedIds={['a1']} /> }
    case 'json-viewer': return <JsonViewer label="React API response" value={sampleJsonPayload} defaultExpandDepth={2} />
    case 'log-viewer': return <LogViewer label="React server logs" entries={sampleLogEntries} />
    case 'code-block': return <CodeBlock label="React code block" title="release-notes.ts" language="ts" code={sampleCodeSnippet} markedLines="4-5" />
    case 'markdown-viewer': return <MarkdownViewer label="React safe Markdown" content={sampleMarkdownContent} headingOffset={2} openLinksInNewTab />
    case 'formula-viewer': return <FormulaViewer label="React quadratic formula" formula={sampleFormulaQuadratic} showCopyButton showSourceToggle />
    case 'expandable-text': return <ExpandableText label="React syllabus" text={sampleLongTextEn} maxChars={140} />
    case 'event-calendar': return <EventCalendarDemo />
    case 'timetable': return <TimetableDemo />
    case 'agenda-list': return <AgendaListDemo />
    case 'gantt-chart': return <GanttChartDemo />
    case 'resource-planner': return <ResourcePlannerDemo />
    case 'month-picker': return <MonthPickerDemo />
    case 'week-picker': return <WeekPickerDemo />
    case 'duration-field': return <DurationFieldDemo />
    case 'working-hours': return <WorkingHoursDemo />
    case 'repeat-rule': return <RepeatRuleDemo />
    case 'confirm-popover': return <ConfirmPopoverDemo />
    case 'selection-bar': return <SelectionBarDemo />
    case 'unsaved-changes-bar': return <UnsavedChangesBarDemo />
    case 'connection-bar': return <ConnectionBarDemo />
    case 'shortcut-sheet': return <ShortcutSheetDemo />
    case 'session-warning': return <SessionWarningDemo />
    case 'cookie-consent': return <CookieConsentDemo />
    case 'notification-center': return <NotificationCenterDemo />
    case 'swipe-actions': return <SwipeActionsDemo />
    case 'pull-to-refresh': return <PullToRefreshDemo />
    case 'text-editor': return <TextEditorDemo />
    case 'markdown-editor': return <MarkdownEditorDemo />
    case 'code-field': return <CodeFieldDemo />
    case 'form-wizard': return <FormWizardDemo />
    case 'mention-field': return <MentionFieldDemo />
    case 'filter-builder': return <FilterBuilderDemo />
    case 'country-picker': return <CountryPickerDemo />
    case 'language-picker': return <LanguagePickerDemo />
    case 'time-zone-picker': return <TimeZonePickerDemo />
    case 'currency-picker': return <CurrencyPickerDemo />
    case 'emoji-picker': return <EmojiPickerDemo />
  }
}

function ReactCountUpDemo() {
  const [target, setTarget] = useState(12840)
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', alignItems: 'center' }}>
      <strong style={{ fontSize: '1.5rem' }}><CountUp value={target} locale="en-US" prefix="$" /></strong>
      <button type="button" onClick={() => setTarget(v => (v === 12840 ? 24500 : 12840))}>Change target</button>
    </div>
  )
}

function OverflowListDemo() {
  const [selected, setSelected] = useState('None')
  return (
    <div style={{ display: 'grid', gap: '0.75rem' }}>
      <OverflowList
        label="React course topics"
        items={overflowTopics}
        onSelect={(_key, item) => setSelected(item.label)}
      />
      <output aria-live="polite">Selected: {selected}</output>
    </div>
  )
}

function ReactMeterDemo() {
  const [usage, setUsage] = useState(78)
  return (
    <div style={{ display: 'grid', gap: '0.75rem', inlineSize: '100%' }}>
      <Meter label="Course storage" value={usage} min={0} max={100} low={60} high={85} optimum={20} valueLabel={`${usage} GB / 100 GB`} />
      <button type="button" style={{ justifySelf: 'start' }} onClick={() => setUsage(v => (v === 78 ? 92 : v === 92 ? 36 : 78))}>Cycle usage</button>
    </div>
  )
}

function ContainerVisibilityDemo() {
  const [width, setWidth] = useState(520)
  return (
    <div style={{ display: 'grid', gap: '0.75rem' }}>
      <label style={{ fontSize: '0.875rem' }}>
        Width: {width}px{' '}
        <input type="range" min={260} max={720} step={20} value={width} onChange={e => setWidth(Number(e.target.value))} />
      </label>
      <div style={{ inlineSize: width, maxInlineSize: '100%', padding: '0.75rem', border: '1px dashed var(--um-default-300)', borderRadius: 8 }}>
        <ContainerVisibility above="sm"><div>Shown at &ge; 480px (above=&quot;sm&quot;)</div></ContainerVisibility>
        <ContainerVisibility below="sm"><div>Compact below 480px (below=&quot;sm&quot;)</div></ContainerVisibility>
      </div>
    </div>
  )
}

function ReactSettingsListDemo() {
  const [last, setLast] = useState('Default settings active')
  return (
    <div style={{ display: 'grid', gap: '0.5rem', inlineSize: '100%' }}>
      <SettingsList title="Notifications" items={sampleSettingsItems} onItemChange={(id, checked) => setLast(`${id}: ${checked ? 'on' : 'off'}`)} />
      <output aria-live="polite" style={{ fontSize: '0.875rem' }}>{last}</output>
    </div>
  )
}

function StickySectionDemo() {
  return (
    <StickySection
      label="React checkpoints"
      maxHeight={220}
      bordered
      header={<strong>React Sticky Header</strong>}
      footer={<span>Sticky Footer</span>}
    >
      {Array.from({ length: 8 }, (_, i) => (
        <div key={i} style={{ paddingBlock: '0.5rem', display: 'flex', justifyContent: 'space-between' }}>
          <span>Module {i + 1}</span>
          <button type="button">Inspect {i + 1}</button>
        </div>
      ))}
    </StickySection>
  )
}

function MasonryDemo() {
  return (
    <Masonry minItemWidth={180} gap={12}>
      {masonryNotes.slice(0, 4).map((note, idx) => (
        <article key={note.title} style={{ padding: '0.75rem', border: '1px solid var(--um-divider)', borderRadius: 8 }}>
          <strong>{idx + 1}. {note.title}</strong>
          <p style={{ margin: '0.25rem 0 0', fontSize: '0.875rem' }}>{note.body}</p>
        </article>
      ))}
    </Masonry>
  )
}

function SplitTabsDemo() {
  const [side, setSide] = useState<'start' | 'end'>('start')
  return (
    <div style={{ display: 'grid', gap: '0.5rem', maxInlineSize: 420 }}>
      <SplitTabs
        startLabel="Notes"
        endLabel="Checklist"
        label="React split workspace"
        breakpoint="md"
        activeSide={side}
        onActiveSideChange={setSide}
        start={<input aria-label="React note" defaultValue="Draft note" style={{ inlineSize: '100%' }} />}
        end={<input aria-label="React status" defaultValue="Ready" style={{ inlineSize: '100%' }} />}
      />
      <output aria-live="polite">Active side: {side}</output>
    </div>
  )
}

function SnapRowDemo() {
  const [index, setIndex] = useState(0)
  return (
    <div style={{ display: 'grid', gap: '0.5rem' }}>
      <SnapRow label="React course strip" itemWidth={200} gap={12} index={index} onIndexChange={setIndex}>
        {snapCourseCards.map(card => (
          <article key={card.title} style={{ padding: '0.75rem', border: '1px solid var(--um-divider)', borderRadius: 8 }}>
            <strong>{card.title}</strong>
            <div style={{ fontSize: '0.8125rem' }}>{card.subtitle}</div>
          </article>
        ))}
      </SnapRow>
      <output aria-live="polite">Active card: {index + 1}</output>
    </div>
  )
}

function AutoHideHeaderDemo() {
  const [hidden, setHidden] = useState(false)
  return (
    <div style={{ display: 'grid', gap: '0.5rem' }}>
      <div style={{ blockSize: 200, overflowY: 'auto', border: '1px solid var(--um-divider)', borderRadius: 8 }}>
        <AutoHideHeader scrollTarget="nearest" threshold={40} delta={8} bordered onHiddenChange={setHidden}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <strong>React Reader</strong>
            <button type="button">Outline</button>
          </div>
        </AutoHideHeader>
        <div style={{ padding: '0.75rem' }}>
          {Array.from({ length: 10 }, (_, i) => <p key={i}>Paragraph {i + 1}: scroll down to hide header.</p>)}
        </div>
      </div>
      <output aria-live="polite">Header: {hidden ? 'hidden' : 'visible'}</output>
    </div>
  )
}

function TextDemo() {
  return (
    <div style={{ display: 'grid', gap: '0.375rem' }}>
      <Text size="lg" weight="semibold">React Text (lg, semibold)</Text>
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
    <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
      <VisuallyHidden focusable><a href="#react-skip">Skip to React demo</a></VisuallyHidden>
      <button type="button"><span aria-hidden="true">&#9733;</span><VisuallyHidden>Bookmark item</VisuallyHidden></button>
    </div>
  )
}

function MonthPickerDemo() {
  const ex = dateFieldsExample()
  const [value, setValue] = useState(ex.month.defaultValue)
  return (
    <div style={{ display: 'grid', gap: '0.75rem' }}>
      <MonthPicker name="month" label={`React: ${ex.month.label}`} locale={ex.locale} labels={ex.month.labels} value={value} min={ex.month.min} max={ex.month.max} clearable onValueChange={setValue} />
      <output aria-live="polite">Value: {value || '—'}</output>
    </div>
  )
}

function WeekPickerDemo() {
  const ex = dateFieldsExample()
  const [value, setValue] = useState(ex.week.defaultValue)
  return (
    <div style={{ display: 'grid', gap: '0.75rem' }}>
      <WeekPicker name="week" label={`React: ${ex.week.label}`} locale={ex.locale} labels={ex.week.labels} value={value} min={ex.week.min} max={ex.week.max} clearable onValueChange={setValue} />
      <output aria-live="polite">Week: {value || '—'}</output>
    </div>
  )
}

function DurationFieldDemo() {
  const ex = dateFieldsExample()
  const [value, setValue] = useState(ex.duration.defaultValue)
  const [minutes, setMinutes] = useState<number | null>(90)
  return (
    <div style={{ display: 'grid', gap: '0.75rem', maxInlineSize: '22rem' }}>
      <DurationField name="duration" minutesName="minutes" label={`React: ${ex.duration.label}`} labels={ex.duration.labels} value={value} step={ex.duration.step} clearable onValueChange={(next, mins) => { setValue(next); setMinutes(mins) }} />
      <output aria-live="polite">ISO: {value || '—'} · min: {minutes ?? '—'}</output>
    </div>
  )
}

function WorkingHoursDemo() {
  const ex = dateFieldsExample()
  const [value, setValue] = useState(ex.workingHours.defaultValue)
  const openDays = Object.values(value).filter(day => !day.closed).length
  return (
    <div style={{ display: 'grid', gap: '0.75rem', maxInlineSize: '36rem' }}>
      <WorkingHours name="hours" label={`React: ${ex.workingHours.label}`} locale={ex.locale} labels={ex.workingHours.labels} value={value} onValueChange={setValue} />
      <output aria-live="polite">Open days: {openDays} / 7</output>
    </div>
  )
}

function RepeatRuleDemo() {
  const ex = dateFieldsExample()
  const [value, setValue] = useState(ex.repeatRule.defaultValue)
  return (
    <div style={{ display: 'grid', gap: '0.75rem', maxInlineSize: '34rem' }}>
      <RepeatRule name="rrule" label={`React: ${ex.repeatRule.label}`} locale={ex.locale} startDate={ex.repeatRule.startDate} value={value} onValueChange={setValue} />
      <output aria-live="polite">RRULE: {value}</output>
    </div>
  )
}

export function mount(container: HTMLElement, kind: CatalogKind) {
  const root = createRoot(container)
  root.render(<PlaygroundReactI18n><Example kind={kind} /></PlaygroundReactI18n>)
  return () => root.unmount()
}
