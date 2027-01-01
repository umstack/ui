import '@angular/compiler'
import {
  type AfterViewInit,
  Component,
  computed,
  createComponent,
  ElementRef,
  inject,
  provideZonelessChangeDetection,
  signal,
  type Type,
  type WritableSignal,
} from '@angular/core'
import type { CommentReplyEvent } from '@umstack/core'
import { createApplication } from '@angular/platform-browser'
import { UmAccordion, UmAccordionItem } from '@umstack/angular/accordion'
import { UmAlert } from '@umstack/angular/alert'
import { UmBadge } from '@umstack/angular/badge'
import { UmBanner } from '@umstack/angular/banner'
import { UmButton } from '@umstack/angular/button'
import { UmInput } from '@umstack/angular/input'
import { UmProgress } from '@umstack/angular/progress'
import { UmSelect } from '@umstack/angular/select'
import { UmSlider } from '@umstack/angular/slider'
import { UmSwitch } from '@umstack/angular/switch'
import { UmTab, UmTabList, UmTabPanel, UmTabs } from '@umstack/angular/tabs'
import { UmCalendar } from '@umstack/angular/calendar'
import { UmCarousel, UmCarouselSlide } from '@umstack/angular/carousel'
import { UmAreaChart, UmBarChart, UmCalendarHeatmap, UmComboChart, UmDonutChart, UmHeatmap, UmLineChart, UmSmallMultiples, UmSparkline } from '@umstack/angular/chart'
import { UmHistogram } from '@umstack/angular/histogram'
import { UmScatterChart } from '@umstack/angular/scatter-chart'
import { UmGauge } from '@umstack/angular/gauge'
import { UmFunnelChart } from '@umstack/angular/funnel-chart'
import { UmTreemap } from '@umstack/angular/treemap'
import { UmRadarChart } from '@umstack/angular/radar-chart'
import { UmSankeyChart } from '@umstack/angular/sankey-chart'
import { UmCandlestickChart } from '@umstack/angular/candlestick-chart'
import { UmSunburstChart } from '@umstack/angular/sunburst-chart'
import { UmLiveChart } from '@umstack/angular/live-chart'
import { UmInteractiveChart } from '@umstack/angular/interactive-chart'
import { UmChatMessage, UmChatMessageList } from '@umstack/angular/chat-message'
import { UmFileViewer } from '@umstack/angular/file-viewer'
import { UmRelativeTime } from '@umstack/angular/relative-time'
import { UmCountdown } from '@umstack/angular/countdown'
import { UmCountUp } from '@umstack/angular/count-up'
import { UmMeter } from '@umstack/angular/meter'
import { UmStatusDot } from '@umstack/angular/status-dot'
import { UmReactionBar } from '@umstack/angular/reaction-bar'
import { UmResultPage, UmErrorPage } from '@umstack/angular/result-page'
import { UmSettingsList } from '@umstack/angular/settings-list'
import { UmWatermark } from '@umstack/angular/watermark'
import {
  availableReactionOptions,
  fixedRelativeTargets,
  sampleReactions,
  sampleSettingsItems,
} from './small-display-example-data'
import { angularFormBasicsHosts } from './angular-form-basics'
import { UmImageCropper } from '@umstack/angular/image-cropper'
import { UmCameraCapture } from '@umstack/angular/camera-capture'
import { UmVoiceRecorder } from '@umstack/angular/voice-recorder'
import { UmBarcodeScanner } from '@umstack/angular/barcode-scanner'
import { UmImageAnnotator } from '@umstack/angular/image-annotator'
import { mediaFieldsTexts, sampleAnnotations, samplePhotoUrl } from './media-fields-texts'
import { UmQrCode } from '@umstack/angular/qr-code'
import { UmImageGallery } from '@umstack/angular/image-gallery'
import { UmImageCompare } from '@umstack/angular/image-compare'
import { UmAudioPlayer } from '@umstack/angular/audio-player'
import { UmVideoPlayer } from '@umstack/angular/video-player'
import { UmOrgChart } from '@umstack/angular/org-chart'
import { UmFlowDiagram } from '@umstack/angular/flow-diagram'
import { UmComparisonTable } from '@umstack/angular/comparison-table'
import { UmPivotTable } from '@umstack/angular/pivot-table'
import { UmContextMenu } from '@umstack/angular/context-menu'
import { UmHoverCard } from '@umstack/angular/hover-card'
import { UmMenubar } from '@umstack/angular/menubar'
import { UmRangeSlider } from '@umstack/angular/range-slider'
import { UmEditableText } from '@umstack/angular/editable-text'
import { UmSplitter } from '@umstack/angular/splitter'
import { UmRichSelect } from '@umstack/angular/rich-select'
import { UmVirtualTable } from '@umstack/angular/virtual-table'
import { UmCommentThread } from '@umstack/angular/comment-thread'
import { UmActivityFeed } from '@umstack/angular/activity-feed'
import { UmSeatMap } from '@umstack/angular/seat-map'
import { UmJsonViewer } from '@umstack/angular/json-viewer'
import { UmLogViewer } from '@umstack/angular/log-viewer'
import { UmCodeBlock } from '@umstack/angular/code-block'
import { UmMarkdownViewer } from '@umstack/angular/markdown-viewer'
import { UmFormulaViewer } from '@umstack/angular/formula-viewer'
import { UmExpandableText } from '@umstack/angular/expandable-text'
import {
  sampleCodeSnippet,
  sampleFormulaQuadratic,
  sampleJsonPayload,
  sampleLogEntries,
  sampleLongTextEn,
  sampleMarkdownContent,
} from './code-and-text-example-data'
import { UmEventCalendar, moveScheduleEvent, type EventCalendarMoveEvent } from '@umstack/angular/event-calendar'
import { UmTimetable, moveTimetableEntry, type TimetableMoveEvent } from '@umstack/angular/timetable'
import { UmAgendaList, type AgendaListMoveEvent } from '@umstack/angular/agenda-list'
import { UmGanttChart, updateGanttTask, type GanttTaskChangeEvent } from '@umstack/angular/gantt-chart'
import { UmResourcePlanner, moveResourceAllocation, type ResourceAllocationMoveEvent } from '@umstack/angular/resource-planner'
import {
  agendaLocaleLabels,
  eventCalendarLocaleLabels,
  sampleGanttData,
  samplePlannerData,
  sampleScheduleEvents,
  sampleTimetableData,
  scheduleAnchorDate,
} from './schedules-example-data'
import { UmMonthPicker } from '@umstack/angular/month-picker'
import { UmWeekPicker } from '@umstack/angular/week-picker'
import { UmDurationField } from '@umstack/angular/duration-field'
import { UmWorkingHours } from '@umstack/angular/working-hours'
import { UmRepeatRule } from '@umstack/angular/repeat-rule'
import { dateFieldsExample } from './date-fields-example-data'
import { UmTextEditor } from '@umstack/angular/text-editor'
import { UmMarkdownEditor } from '@umstack/angular/markdown-editor'
import { UmCodeField } from '@umstack/angular/code-field'
import { UmFormWizard, type FormWizardValues } from '@umstack/angular/form-wizard'
import { codeFieldExample, formWizardExample, markdownEditorExample, textEditorExample } from './wizard-and-editors-example-data'
import { UmMentionField } from '@umstack/angular/mention-field'
import { UmFilterBuilder, formatFilterSummary, type FilterGroup } from '@umstack/angular/filter-builder'
import { UmCountryPicker } from '@umstack/angular/country-picker'
import { UmLanguagePicker } from '@umstack/angular/language-picker'
import { UmTimeZonePicker } from '@umstack/angular/time-zone-picker'
import { UmCurrencyPicker } from '@umstack/angular/currency-picker'
import { UmEmojiPicker } from '@umstack/angular/emoji-picker'
import { UmCheckbox } from '@umstack/angular/checkbox'
import { UmCheckboxGroup } from '@umstack/angular/checkbox-group'
import { UmCommandPalette } from '@umstack/angular/command-palette'
import { UmFeatureHint, UmProductTour } from '@umstack/angular/product-tour'
import { UmConfirmPopover } from '@umstack/angular/confirm-popover'
import { UmSelectionBar } from '@umstack/angular/selection-bar'
import { UmUnsavedChangesBar } from '@umstack/angular/unsaved-changes-bar'
import { UmConnectionBar, type ConnectionStatus } from '@umstack/angular/connection-bar'
import { UmShortcutSheet } from '@umstack/angular/shortcut-sheet'
import { UmSessionWarning } from '@umstack/angular/session-warning'
import { UmCookieConsent } from '@umstack/angular/cookie-consent'
import { UmNotificationCenter } from '@umstack/angular/notification-center'
import { UmSwipeActions } from '@umstack/angular/swipe-actions'
import { UmPullToRefresh } from '@umstack/angular/pull-to-refresh'
import { UmColorPicker } from '@umstack/angular/color-picker'
import { UmMaskedInput } from '@umstack/angular/masked-input'
import { UmSignaturePad } from '@umstack/angular/signature-pad'
import { UmPhoneField } from '@umstack/angular/phone-field'
import { UmMoneyField } from '@umstack/angular/money-field'
import { UmNaturalDateInput } from '@umstack/angular/natural-date-input'
import { UmCopyButton } from '@umstack/angular/copy-button'
import { UmDateInput } from '@umstack/angular/date-input'
import { UmDiffViewer, type DiffViewerView } from '@umstack/angular/diff-viewer'
import { UmFloatingAction } from '@umstack/angular/floating-action'
import {
  injectAnnouncer,
  injectCopy,
  injectDebouncedValue,
  injectDisclosure,
  injectDrag,
  injectElementSize,
  injectFocusTrap,
  injectHotkey,
  injectInteractOutside,
  injectLongPress,
  injectMediaQuery,
  injectPageDrop,
  injectPasteImage,
  injectPresence,
  injectReducedMotion,
  injectRovingFocus,
  injectRowSelection,
  injectScrollLock,
  injectSwipe,
  injectVisualViewport,
} from '@umstack/angular/hooks'
import { UmKeyValue, UmKeyValueItem } from '@umstack/angular/key-value'
import { UmAspectRatio, UmContainer, UmGrid, UmStack } from '@umstack/angular/layout'
import { iconCheck, iconChevronRight, iconInfo } from '@umstack/icons'
import { mountUmIcon } from '@umstack/icons/angular'
import { UmOverflowList } from '@umstack/angular/overflow-list'
import { UmContainerVisibility } from '@umstack/angular/container-visibility'
import { UmStickySection } from '@umstack/angular/sticky-section'
import { UmMasonry } from '@umstack/angular/masonry'
import { UmSplitTabs } from '@umstack/angular/split-tabs'
import { UmSnapRow } from '@umstack/angular/snap-row'
import { UmAutoHideHeader } from '@umstack/angular/auto-hide-header'
import { UmHeading, UmText } from '@umstack/angular/typography'
import { UmVisuallyHidden } from '@umstack/angular/visually-hidden'
import { UmMultiAutocomplete } from '@umstack/angular/multi-autocomplete'
import { UmNavLink } from '@umstack/angular/nav-link'
import { UmPagination } from '@umstack/angular/pagination'
import { UmSidebarNav, UmSidebarNavGroup } from '@umstack/angular/sidebar-nav'
import { UmTreeSelect } from '@umstack/angular/tree-select'
import { UmTreeView } from '@umstack/angular/tree-view'
import { UmTransferList } from '@umstack/angular/transfer-list'
import { moveKanbanCard, UmKanban, type KanbanMove } from '@umstack/angular/kanban'
import { saveTaskMove, taskColumns, taskLabels, taskTexts } from './kanban-example-data'
import { UmTimeline, UmTimelineItem } from '@umstack/angular/timeline'
import { provideUmI18n } from '@umstack/angular/i18n'
import { getActiveDemoI18n } from './i18n'
import { keepWebElementsOut } from './angular-renderer'
import { angularAppNavigationHosts } from './angular-app-navigation-examples'
import {
  accentSwatches,
  alertTones,
  calendarRange,
  campusOptions,
  type CatalogKind,
  cities,
  commands,
  defaultAccent,
  courseDetails,
  courseFaqItems,
  courses,
  courseTabItems,
  courseTree,
  mentionPeople,
  filterFields,
  defaultFilterGroup,
  pickerLocales,
  createArchiveLoader,
  createGroupLoader,
  defaultAudience,
  facultyTree,
  inviteCode,
  milestones,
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
  exportHint,
  tourSteps,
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

const frameStyle =
  'border:1px dashed var(--um-default-300, #d4d4d8);border-radius:var(--um-radius-medium, 8px);padding:0.75rem'
const tileStyle =
  'padding:0.5rem 0.75rem;border-radius:var(--um-radius-medium, 8px);border:1px solid var(--um-default-200, #e4e4e7);background:var(--um-content1, #ffffff);font-size:0.875rem'
const fabStageStyle =
  'position:relative;contain:layout;transform:translateZ(0);min-block-size:10.5rem;inline-size:100%;max-inline-size:26rem;border:1px dashed var(--um-default-300, #d4d4d8);border-radius:var(--um-radius-large, 12px);padding:1rem;background:var(--um-content1, #ffffff);overflow:hidden'
const panelStyle =
  'padding:0.75rem;border-radius:var(--um-radius-medium, 8px);border:1px solid var(--um-primary, #006fee);background:var(--um-content1, #ffffff);font-size:0.875rem'
const measuredStyle =
  'max-inline-size:100%;min-block-size:3.5rem;padding:0.5rem 0.75rem;border:1px dashed var(--um-primary, #006fee);border-radius:var(--um-radius-medium, 8px);background:var(--um-content1, #ffffff);font-size:0.875rem'

class IconsHost implements AfterViewInit {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef)
  private size = 20

  ngAfterViewInit(): void {
    this.draw()
  }

  resize(): void {
    this.size = this.size === 20 ? 32 : 20
    this.draw()
  }

  private draw(): void {
    const slot = (name: string) => this.host.nativeElement.querySelector<HTMLElement>(`[data-icon="${name}"]`)!
    mountUmIcon(slot('check'), iconCheck, { size: this.size })
    mountUmIcon(slot('info'), iconInfo, { size: this.size, label: 'Angular information' })
    mountUmIcon(slot('next'), iconChevronRight, { size: this.size })
  }
}
Component({
  standalone: true,
  template: `
    <div style="display:flex;flex-wrap:wrap;gap:1rem;align-items:center">
      <span><span data-icon="check"></span> Saved</span>
      <span data-icon="info"></span>
      <span dir="rtl" data-icon="next"></span>
      <button type="button" (click)="resize()">Change icon size</button>
    </div>
  `,
})(IconsHost)

class StackHost {
  readonly courses = courses
  readonly frameStyle = frameStyle
  readonly tileStyle = tileStyle
  readonly selected = signal('')
}
Component({
  standalone: true,
  imports: [UmStack],
  template: `
    <div style="display:flex;flex-direction:column;gap:0.75rem;inline-size:100%">
      <strong>Angular stack — vertical (gap 8)</strong>
      <div [style]="frameStyle">
        <um-stack [gap]="8">
          @for (course of courses; track course) {
            <div [style]="tileStyle">{{ course }}</div>
          }
        </um-stack>
      </div>
      <strong>Angular stack — horizontal (wrap, space-between)</strong>
      <div [style]="frameStyle">
        <um-stack direction="horizontal" [gap]="12" align="center" justify="between" [wrap]="true">
          @for (course of courses; track course) {
            <button type="button" [style]="tileStyle" (click)="selected.set(course)">{{ course }}</button>
          }
        </um-stack>
      </div>
      <output aria-live="polite">
        {{ selected() ? 'Selected course: ' + selected() : courses.length + ' courses in vertical and horizontal stacks.' }}
      </output>
    </div>
  `,
})(StackHost)

class GridHost {
  readonly courses = courses
  readonly tileStyle = tileStyle
  readonly selected = signal('')
}
Component({
  standalone: true,
  imports: [UmGrid],
  template: `
    <div style="display:flex;flex-direction:column;gap:0.75rem;inline-size:100%">
      <strong>Angular grid — 2 columns</strong>
      <um-grid [columns]="2" [gap]="12">
        @for (course of courses; track course) {
          <div [style]="tileStyle">{{ course }}</div>
        }
      </um-grid>
      <strong>Angular grid — auto-fit (min 140px)</strong>
      <um-grid [minItemWidth]="140" [gap]="12">
        @for (course of courses; track course) {
          <button type="button" [style]="tileStyle" (click)="selected.set(course)">{{ course }}</button>
        }
      </um-grid>
      <output aria-live="polite">
        {{ selected() ? 'Selected grid course: ' + selected() : courses.length + ' courses in fixed and auto-fit grids.' }}
      </output>
    </div>
  `,
})(GridHost)

class ContainerHost {
  readonly courses = courses
  readonly frameStyle = frameStyle
  readonly tileStyle = tileStyle
}
Component({
  standalone: true,
  imports: [UmContainer],
  template: `
    <div style="display:flex;flex-direction:column;gap:0.75rem;inline-size:100%">
      <strong>Angular container — sm, md, and flush md</strong>
      <div [style]="frameStyle">
        <um-container size="sm">
          <div [style]="tileStyle">size="sm": {{ courses[0] }} &amp; {{ courses[1] }}</div>
        </um-container>
      </div>
      <div [style]="frameStyle">
        <um-container size="md">
          <div [style]="tileStyle">size="md": {{ courses.join(' · ') }}</div>
        </um-container>
      </div>
      <div [style]="frameStyle">
        <um-container size="md" [flush]="true">
          <div [style]="tileStyle">size="md" flush: {{ courses.join(' · ') }}</div>
        </um-container>
      </div>
      <output aria-live="polite">Container variants: sm, md, and flush md ({{ courses.length }} courses).</output>
    </div>
  `,
})(ContainerHost)

class AspectRatioHost {
  readonly frames = [
    { ratio: '16 / 9', label: '16 / 9', alt: `${courses[0]} 16 by 9 course thumbnail` },
    { ratio: '4 / 3', label: '4 / 3', alt: `${courses[1]} 4 by 3 lecture preview` },
    { ratio: 1, label: '1 / 1', alt: `${courses[2]} square course badge` },
  ]
}
Component({
  standalone: true,
  imports: [UmAspectRatio],
  template: `
    <div style="display:flex;flex-direction:column;gap:0.75rem;inline-size:100%">
      <strong>Angular aspect ratio</strong>
      <div style="display:flex;gap:1rem;flex-wrap:wrap">
        @for (frame of frames; track frame.label) {
          <div style="inline-size:10.5rem;max-inline-size:100%">
            <div style="font-size:0.8125rem;margin-block-end:0.25rem">{{ frame.label }}</div>
            <div style="border-radius:8px;overflow:hidden">
              <um-aspect-ratio [ratio]="frame.ratio">
                <img src="/avatar-demo.svg" [alt]="frame.alt" />
              </um-aspect-ratio>
            </div>
          </div>
        }
      </div>
      <output aria-live="polite">Showing {{ frames.length }} aspect ratio frames (16 / 9, 4 / 3, 1 / 1).</output>
    </div>
  `,
})(AspectRatioHost)

class TimelineHost {
  readonly milestones = milestones
  readonly currentIndex = 1
}
Component({
  standalone: true,
  imports: [UmTimeline, UmTimelineItem],
  template: `
    <div style="display:flex;flex-direction:column;gap:0.75rem;max-inline-size:30rem">
      <strong>Angular timeline</strong>
      <ol um-timeline label="Angular course timeline">
        @for (step of milestones; track step.title; let i = $index) {
          <li
            um-timeline-item
            [title]="step.title"
            [time]="step.time"
            [color]="step.color"
            [current]="i === currentIndex"
          >{{ step.description }}</li>
        }
      </ol>
      <output aria-live="polite">
        Current milestone: {{ milestones[currentIndex].title }} ({{ milestones[currentIndex].time }}).
      </output>
    </div>
  `,
})(TimelineHost)

class KeyValueHost {
  readonly details = courseDetails
}
Component({
  standalone: true,
  imports: [UmKeyValue, UmKeyValueItem],
  template: `
    <div style="display:flex;flex-direction:column;gap:0.75rem;max-inline-size:28rem">
      <strong>Angular course details</strong>
      <dl um-key-value [divided]="true">
        @for (detail of details; track detail.label) {
          <div um-key-value-item [label]="detail.label">{{ detail.value }}</div>
        }
      </dl>
      <output aria-live="polite">{{ details.length }} divided key-value rows.</output>
    </div>
  `,
})(KeyValueHost)

class BannerHost {
  readonly course = courses[0]
  readonly visible = signal(true)
  readonly status = signal('Banner visible.')

  onAction(): void {
    this.status.set('Action triggered: View schedule.')
  }

  onDismiss(): void {
    this.visible.set(false)
    this.status.set('Banner dismissed.')
  }

  restore(): void {
    this.visible.set(true)
    this.status.set('Banner restored.')
  }
}
Component({
  standalone: true,
  imports: [UmBanner],
  template: `
    <div style="display:flex;flex-direction:column;gap:0.75rem;inline-size:100%">
      <strong>Angular banner</strong>
      @if (visible()) {
        <um-banner
          label="Angular course notice"
          color="warning"
          [dismissible]="true"
          closeLabel="Dismiss Angular notice"
          (dismiss)="onDismiss()"
        >
          {{ course }} enrollment closes this Friday.
          <button actions type="button" (click)="onAction()">View schedule</button>
        </um-banner>
      }
      <div style="display:flex;align-items:center;gap:0.75rem;flex-wrap:wrap">
        <button type="button" (click)="restore()">Restore banner</button>
        <output aria-live="polite">{{ status() }}</output>
      </div>
    </div>
  `,
})(BannerHost)

class CarouselHost {
  readonly courses = courses
  readonly tileStyle = tileStyle
  readonly index = signal(0)
}
Component({
  standalone: true,
  imports: [UmCarousel, UmCarouselSlide],
  template: `
    <div style="display:grid;gap:0.75rem;inline-size:100%">
      <um-carousel label="Angular courses" [slidesPerView]="2" [index]="index()" (indexChange)="index.set($event)">
        @for (course of courses; track course) {
          <um-carousel-slide [label]="course"><div [style]="tileStyle">{{ course }}</div></um-carousel-slide>
        }
      </um-carousel>
      <output>First visible course: {{ courses[index()] }}</output>
    </div>
  `,
})(CarouselHost)

class ChatMessageHost {
  readonly chat = new ChatExample(next => this.state.set(next))
  readonly state = signal(this.chat.state)
  readonly text = this.chat.text
  readonly label = `Angular: ${this.text.conversation}`
  readonly initials = chatExampleInitials
  submit(event: Event) {
    if (this.state().busy) event.preventDefault()
    else this.chat.send(takeChatInput(event))
  }
  ngOnDestroy() { this.chat.dispose() }
}
Component({
  standalone: true,
  imports: [UmChatMessage, UmChatMessageList, UmCopyButton],
  template: `
    <div class="chat-example">
      <um-chat-message-list
        [label]="label" [labels]="text.list" [hasOlder]="state().hasOlder" [loadingOlder]="state().loadingOlder"
        [followOwn]="true" (loadOlder)="chat.loadOlder()"
      >
        @for (message of state().messages; track message.id) {
          <um-chat-message
            [author]="message.author" [time]="message.time" [side]="message.side" [variant]="message.variant"
            [status]="message.status" [statusText]="message.statusText" [continued]="message.continued"
            [sources]="message.sources" [labels]="message.labels"
          >
            <span avatar class="chat-example-avatar">{{ initials(message.author) }}</span>
            <p>{{ message.text }}</p>
            @if (message.status === 'failed') {
              <button actions type="button" class="chat-example-button" (click)="chat.retry(message.id)">{{ text.retry }}</button>
            }
            @if (message.variant === 'plain' && !message.status) {
              <um-copy-button actions [text]="message.text" [label]="text.copy" [copiedLabel]="text.copied" size="sm" variant="light" [iconOnly]="true" />
            }
          </um-chat-message>
        }
      </um-chat-message-list>
      <form class="chat-example-form" (submit)="submit($event)">
        <input name="message" required autocomplete="off" [attr.aria-label]="text.input" [placeholder]="text.placeholder" />
        <button type="submit" class="chat-example-button" [disabled]="state().busy">{{ text.send }}</button>
        <button type="button" class="chat-example-button" (click)="chat.receive()">{{ text.receive }}</button>
      </form>
    </div>
  `,
})(ChatMessageHost)

class DiffViewerHost {
  readonly diff = diffExample()
  readonly view = signal<DiffViewerView>('split')
}
Component({
  standalone: true,
  imports: [UmDiffViewer],
  template: `
    <div style="display:grid;gap:0.75rem;inline-size:100%">
      <um-diff-viewer
        [label]="'Angular: ' + diff.name"
        [oldText]="diff.oldText"
        [newText]="diff.newText"
        [labels]="diff.labels"
        [view]="view()"
        (viewChange)="view.set($event)"
      />
      <output>view: {{ view() }}</output>
    </div>
  `,
})(DiffViewerHost)

class FileViewerHost {
  readonly files = createSampleFiles()
  readonly index = signal(0)
}
Component({
  standalone: true,
  imports: [UmFileViewer],
  template: `
    <div style="display:grid;gap:0.75rem;inline-size:100%">
      <um-file-viewer label="Angular course attachments" [files]="files" [index]="index()" (indexChange)="index.set($event)" />
      <output>Showing file {{ index() + 1 }}</output>
    </div>
  `,
})(FileViewerHost)

class RelativeTimeHost { readonly targets = fixedRelativeTargets() }
Component({
  standalone: true,
  imports: [UmRelativeTime],
  template: `
    <div style="display:flex;flex-wrap:wrap;gap:1rem;align-items:center">
      <um-relative-time [value]="targets.fiveMinutesAgo" locale="en" />
      <um-relative-time [value]="targets.fiveMinutesAgo" locale="uk" numeric="always" />
      <um-relative-time [value]="targets.inThreeDays" locale="en" />
    </div>
  `,
})(RelativeTimeHost)

class CountdownHost { readonly targets = fixedRelativeTargets() }
Component({
  standalone: true,
  imports: [UmCountdown],
  template: `<um-countdown [target]="targets.deadlineSoon" variant="cards" locale="en" />`,
})(CountdownHost)

class CountUpHost {
  readonly target = signal(12840)
  toggle() { this.target.update(v => (v === 12840 ? 24500 : 12840)) }
}
Component({
  standalone: true,
  imports: [UmCountUp],
  template: `
    <div style="display:flex;flex-wrap:wrap;gap:0.75rem;align-items:center">
      <strong style="font-size:1.5rem"><um-count-up [value]="target()" locale="en-US" prefix="$" /></strong>
      <button type="button" (click)="toggle()">Change target</button>
    </div>
  `,
})(CountUpHost)

class MeterHost {
  readonly usage = signal(78)
  cycle() { this.usage.update(v => (v === 78 ? 92 : v === 92 ? 36 : 78)) }
}
Component({
  standalone: true,
  imports: [UmMeter],
  template: `
    <div style="display:grid;gap:0.75rem;inline-size:100%">
      <um-meter label="Course storage" [value]="usage()" [min]="0" [max]="100" [low]="60" [high]="85" [optimum]="20" [valueLabel]="usage() + ' GB / 100 GB'" />
      <button type="button" style="justify-self:start" (click)="cycle()">Cycle usage</button>
    </div>
  `,
})(MeterHost)

class StatusDotHost {}
Component({
  standalone: true,
  imports: [UmStatusDot],
  template: `
    <div style="display:flex;flex-wrap:wrap;gap:1rem;align-items:center">
      <um-status-dot status="online" label="Online" [pulse]="true" />
      <um-status-dot status="busy" label="In class" />
      <um-status-dot status="away" label="Away" />
      <um-status-dot status="offline" label="Offline" />
    </div>
  `,
})(StatusDotHost)

class ReactionBarHost {
  readonly reactions = sampleReactions
  readonly available = availableReactionOptions
}
Component({
  standalone: true,
  imports: [UmReactionBar],
  template: `<um-reaction-bar [defaultReactions]="reactions" [availableReactions]="available" />`,
})(ReactionBarHost)

class ResultPageHost {}
Component({
  standalone: true,
  imports: [UmResultPage],
  template: `
    <um-result-page status="success" variant="card" size="compact" title="Grades published" description="Students can now view their final scores.">
      <button actions type="button">View gradebook</button>
    </um-result-page>
  `,
})(ResultPageHost)

class ErrorPageHost {}
Component({
  standalone: true,
  imports: [UmErrorPage],
  template: `
    <um-error-page code="404" variant="card" size="compact" referenceId="REQ-2026-404">
      <button actions type="button">Back to courses</button>
    </um-error-page>
  `,
})(ErrorPageHost)

class SettingsListHost {
  readonly items = sampleSettingsItems
  readonly status = signal('Default settings active')
  onItem(e: { id: string; checked: boolean }) { this.status.set(`${e.id}: ${e.checked ? 'on' : 'off'}`) }
}
Component({
  standalone: true,
  imports: [UmSettingsList],
  template: `
    <div style="display:grid;gap:0.5rem;inline-size:100%">
      <um-settings-list title="Notifications" [items]="items" (itemChange)="onItem($event)" />
      <output aria-live="polite" style="font-size:0.875rem">{{ status() }}</output>
    </div>
  `,
})(SettingsListHost)

class WatermarkHost { readonly text = ['CONFIDENTIAL', 'olena@umstack.edu'] }
Component({
  standalone: true,
  imports: [UmWatermark],
  template: `
    <um-watermark [text]="text" [opacity]="0.18">
      <div style="padding:1.5rem;border:1px solid var(--um-divider);border-radius:var(--um-radius-medium)">
        <p style="margin:0">Internal exam draft. The watermark is a reminder, not copy protection.</p>
      </div>
    </um-watermark>
  `,
})(WatermarkHost)

class QrCodeHost {
  readonly value = qrSampleUrl
  readonly downloads = signal(0)
}
Component({
  standalone: true,
  imports: [UmQrCode],
  template: `
    <div style="display:grid;gap:0.75rem;justify-items:start">
      <um-qr-code [value]="value" label="Angular course QR" caption="Course invite link" [showDownload]="true" (download)="downloads.set(downloads() + 1)" />
      <output>Downloads triggered: {{ downloads() }}</output>
    </div>
  `,
})(QrCodeHost)

class ImageGalleryHost {
  readonly items = campusGalleryItems
  readonly index = signal(0)
  readonly open = signal(false)
}
Component({
  standalone: true,
  imports: [UmImageGallery],
  template: `
    <div style="display:grid;gap:0.75rem;inline-size:100%">
      <um-image-gallery label="Angular campus photos" [items]="items" [index]="index()" [open]="open()" (indexChange)="index.set($event)" (openChange)="open.set($event)" />
      <output>Active image: {{ index() + 1 }} ({{ open() ? 'open' : 'closed' }})</output>
    </div>
  `,
})(ImageGalleryHost)

class ImageCompareHost {
  readonly demo = compareDemo
  readonly position = signal(50)
}
Component({
  standalone: true,
  imports: [UmImageCompare],
  template: `
    <div style="display:grid;gap:0.75rem;inline-size:100%;max-inline-size:36rem">
      <um-image-compare
        label="Angular room comparison"
        [beforeSrc]="demo.beforeSrc"
        [beforeAlt]="demo.beforeAlt"
        [afterSrc]="demo.afterSrc"
        [afterAlt]="demo.afterAlt"
        [beforeLabel]="demo.beforeLabel"
        [afterLabel]="demo.afterLabel"
        [position]="position()"
        (positionChange)="position.set($event)"
      />
      <output>Split position: {{ position() }}%</output>
    </div>
  `,
})(ImageCompareHost)

class AudioPlayerHost {
  readonly markers = lectureMarkers
  readonly rate = signal(1)
  readonly section = signal('Introduction')
}
Component({
  standalone: true,
  imports: [UmAudioPlayer],
  template: `
    <div style="display:grid;gap:0.75rem;inline-size:100%;max-inline-size:38rem">
      <um-audio-player
        src="/media/demo-lecture.wav"
        title="Angular: Linear Algebra — Audio Notes"
        subtitle="Prof. Olena Koval"
        [duration]="9"
        [playbackRate]="rate()"
        [markers]="markers"
        (playbackRateChange)="rate.set($event)"
        (markerSelect)="section.set($event.marker.label)"
      />
      <output>Speed: {{ rate() }}× · Section: {{ section() }}</output>
    </div>
  `,
})(AudioPlayerHost)

class VideoPlayerHost {
  readonly tracks = videoCaptionTracks
  readonly captions = signal('English')
}
Component({
  standalone: true,
  imports: [UmVideoPlayer],
  template: `
    <div style="display:grid;gap:0.75rem;inline-size:100%;max-inline-size:40rem">
      <um-video-player
        src="/media/demo-video.mp4"
        poster="/media/video-poster.svg"
        title="Angular: Linear Algebra — Week 1"
        [duration]="9"
        [tracks]="tracks"
        [showTranscript]="true"
        (captionsChange)="captions.set($event.enabled && $event.track ? $event.track.label : 'Off')"
      />
      <output>Captions: {{ captions() }}</output>
    </div>
  `,
})(VideoPlayerHost)

class OrgChartHost { readonly d = orgChartData[getContentLocale()] }
Component({ standalone: true, imports: [UmOrgChart], template: `<um-org-chart [label]="d.label" [labels]="d.labels" [items]="d.items" [searchable]="true" />` })(OrgChartHost)

class FlowDiagramHost { readonly d = flowDiagramData[getContentLocale()] }
Component({ standalone: true, imports: [UmFlowDiagram], template: `<um-flow-diagram [label]="d.label" [labels]="d.labels" [nodes]="d.nodes" [edges]="d.edges" defaultSelectedNodeId="legal" />` })(FlowDiagramHost)

class ComparisonTableHost { readonly d = comparisonTableData[getContentLocale()] }
Component({ standalone: true, imports: [UmComparisonTable], template: `<um-comparison-table [label]="d.label" [labels]="d.labels" [columns]="d.columns" [rows]="d.rows" [collapsibleGroups]="true" />` })(ComparisonTableHost)

class PivotTableHost { readonly d = pivotTableData[getContentLocale()] }
Component({ standalone: true, imports: [UmPivotTable], template: `<um-pivot-table [label]="d.label" [labels]="d.labels" [data]="d.data" [rows]="d.rows" [columns]="d.columns" [valueField]="d.valueField" [locale]="d.locale" />` })(PivotTableHost)

class VirtualTableHost { readonly d = virtualTableData(getContentLocale()) }
Component({ standalone: true, imports: [UmVirtualTable], template: `<um-virtual-table [label]="d.label" [columns]="d.columns" [rows]="d.rows" selectionMode="multiple" [maxHeight]="320" />` })(VirtualTableHost)

class RangeSliderHost { readonly d = areaControlsData[getContentLocale()].range }
Component({ standalone: true, imports: [UmRangeSlider], template: `<um-range-slider [label]="d.label" [description]="d.description" [max]="5000" [step]="100" [defaultValue]="[1000, 3000]" [showValue]="true" />` })(RangeSliderHost)

class EditableTextHost {
  readonly d = areaControlsData[getContentLocale()].editable
  readonly save = (value: string) => saveCourseName(getContentLocale(), value)
}
Component({ standalone: true, imports: [UmEditableText], template: `<um-editable-text [label]="d.label" [description]="d.description" [defaultValue]="d.value" [required]="true" [saveAction]="save" />` })(EditableTextHost)

class SplitterHost { readonly d = areaControlsData[getContentLocale()].splitter }
Component({ standalone: true, imports: [UmSplitter], template: `<um-splitter [label]="d.label" [defaultSize]="35" [collapsible]="true"><strong start>{{ d.courses.join(', ') }}</strong><p end>{{ d.text }}</p></um-splitter>` })(SplitterHost)

class HoverCardHost { readonly d = areaControlsData[getContentLocale()].card }
Component({ standalone: true, imports: [UmHoverCard], template: `<p>{{ d.before }} <um-hover-card [label]="d.label"><a href="#hover-card">{{ d.name }}</a><span content>{{ d.role }}. {{ d.place }}.</span></um-hover-card></p>` })(HoverCardHost)

class MenubarHost { readonly d = areaControlsData[getContentLocale()].menubar }
Component({ standalone: true, imports: [UmMenubar], template: `<um-menubar [label]="d.label" [items]="d.items" />` })(MenubarHost)
class ContextMenuHost { readonly d = areaControlsData[getContentLocale()].menu }
Component({ standalone: true, imports: [UmContextMenu], template: `<um-context-menu [label]="d.label" [items]="d.items"><p>{{ d.hint }}</p><button type="button">{{ d.files[0] }}</button></um-context-menu>` })(ContextMenuHost)

class RichSelectHost { readonly d = richSelectData[getContentLocale()] }
Component({ standalone: true, imports: [UmRichSelect], template: `<um-rich-select [label]="d.label" [description]="d.description" [placeholder]="d.placeholder" [options]="d.options" [searchable]="true" [clearable]="true" />` })(RichSelectHost)

class CommentThreadHost {
  private readonly locale = getContentLocale()
  readonly d = commentThreadData[this.locale]
  readonly comments = signal(this.d.comments)
  add(event: CommentReplyEvent) { this.comments.update(list => addComment(list, event.parentId, event.body, this.locale)) }
  remove(id: string) { this.comments.update(list => removeComment(list, id)) }
}
Component({ standalone: true, imports: [UmCommentThread], template: `<um-comment-thread [label]="d.label" [labels]="d.labels" [comments]="comments()" [allowDelete]="true" (reply)="add($event)" (deleteComment)="remove($event)" />` })(CommentThreadHost)

class ActivityFeedHost { readonly d = activityFeedData[getContentLocale()] }
Component({ standalone: true, imports: [UmActivityFeed], template: `<um-activity-feed [label]="d.label" [labels]="d.labels" [items]="d.items" [filterable]="true" [typeLabels]="d.typeLabels" />` })(ActivityFeedHost)

class SeatMapHost { readonly d = seatMapData[getContentLocale()] }
Component({ standalone: true, imports: [UmSeatMap], template: `<um-seat-map [label]="d.label" [labels]="d.labels" [stageLabel]="d.stageLabel" [items]="d.items" [defaultSelectedIds]="['a1']" />` })(SeatMapHost)

class JsonViewerHost { readonly value = sampleJsonPayload }
Component({ standalone: true, imports: [UmJsonViewer], template: `<um-json-viewer label="Angular API response" [value]="value" [defaultExpandDepth]="2" />` })(JsonViewerHost)

class LogViewerHost { readonly entries = sampleLogEntries }
Component({ standalone: true, imports: [UmLogViewer], template: `<um-log-viewer label="Angular server logs" [entries]="entries" />` })(LogViewerHost)

class CodeBlockHost { readonly code = sampleCodeSnippet }
Component({ standalone: true, imports: [UmCodeBlock], template: `<um-code-block label="Angular code block" title="release-notes.ts" language="ts" [code]="code" markedLines="4-5" />` })(CodeBlockHost)

class MarkdownViewerHost { readonly content = sampleMarkdownContent }
Component({ standalone: true, imports: [UmMarkdownViewer], template: `<um-markdown-viewer label="Angular safe Markdown" [content]="content" [headingOffset]="2" [openLinksInNewTab]="true" />` })(MarkdownViewerHost)

class FormulaViewerHost { readonly formula = sampleFormulaQuadratic }
Component({ standalone: true, imports: [UmFormulaViewer], template: `<um-formula-viewer label="Angular quadratic formula" [formula]="formula" [showCopyButton]="true" [showSourceToggle]="true" />` })(FormulaViewerHost)

class ExpandableTextHost { readonly text = sampleLongTextEn }
Component({ standalone: true, imports: [UmExpandableText], template: `<um-expandable-text label="Angular syllabus" [text]="text" [maxChars]="140" />` })(ExpandableTextHost)

class EventCalendarHost {
  readonly locale = getContentLocale()
  readonly lang = this.locale === 'uk' ? 'uk-UA' : 'en-US'
  readonly labels = eventCalendarLocaleLabels(this.locale)
  readonly anchor = scheduleAnchorDate
  readonly events = signal(sampleScheduleEvents(this.locale))
  onMove(move: EventCalendarMoveEvent): void {
    this.events.update(prev => moveScheduleEvent(prev, move.eventId, move))
  }
}
Component({
  standalone: true,
  imports: [UmEventCalendar],
  template: `
    <um-event-calendar
      label="Angular event calendar"
      [events]="events()"
      defaultView="week"
      [defaultDate]="anchor"
      [today]="anchor"
      [locale]="lang"
      timeZone="Europe/Kyiv"
      [startHour]="8"
      [endHour]="24"
      [labels]="labels"
      (eventMove)="onMove($event)"
    />
  `,
})(EventCalendarHost)

class TimetableHost {
  readonly data = sampleTimetableData(getContentLocale())
  readonly entries = signal(this.data.entries)
  onMove(move: TimetableMoveEvent): void {
    this.entries.update(prev => moveTimetableEntry(prev, move))
  }
}
Component({
  standalone: true,
  imports: [UmTimetable],
  template: `
    <um-timetable
      label="Angular timetable"
      [days]="data.days"
      [periods]="data.periods"
      [entries]="entries()"
      [labels]="data.labels"
      (entryMove)="onMove($event)"
    />
  `,
})(TimetableHost)

class AgendaListHost {
  readonly locale = getContentLocale()
  readonly lang = this.locale === 'uk' ? 'uk-UA' : 'en-US'
  readonly labels = agendaLocaleLabels(this.locale)
  readonly anchor = scheduleAnchorDate
  readonly events = signal(sampleScheduleEvents(this.locale))
  onMove(move: AgendaListMoveEvent): void {
    this.events.update(prev => moveScheduleEvent(prev, move.eventId, move))
  }
}
Component({
  standalone: true,
  imports: [UmAgendaList],
  template: `
    <um-agenda-list
      label="Angular agenda list"
      [events]="events()"
      [today]="anchor"
      [locale]="lang"
      timeZone="Europe/Kyiv"
      [allowMove]="true"
      [labels]="labels"
      (eventMove)="onMove($event)"
    />
  `,
})(AgendaListHost)

class GanttChartHost {
  readonly locale = getContentLocale()
  readonly lang = this.locale === 'uk' ? 'uk-UA' : 'en-US'
  readonly data = sampleGanttData(this.locale)
  readonly tasks = signal(this.data.tasks)
  onChange(change: GanttTaskChangeEvent): void {
    this.tasks.update(prev => updateGanttTask(prev, change))
  }
}
Component({
  standalone: true,
  imports: [UmGanttChart],
  template: `
    <um-gantt-chart
      label="Angular Gantt chart"
      [tasks]="tasks()"
      today="2026-09-08"
      [locale]="lang"
      [labels]="data.labels"
      (taskChange)="onChange($event)"
    />
  `,
})(GanttChartHost)

class ResourcePlannerHost {
  readonly locale = getContentLocale()
  readonly lang = this.locale === 'uk' ? 'uk-UA' : 'en-US'
  readonly data = samplePlannerData(this.locale)
  readonly anchor = scheduleAnchorDate
  readonly allocations = signal(this.data.allocations)
  onMove(move: ResourceAllocationMoveEvent): void {
    this.allocations.update(prev => moveResourceAllocation(prev, move))
  }
}
Component({
  standalone: true,
  imports: [UmResourcePlanner],
  template: `
    <um-resource-planner
      label="Angular resource planner"
      [resources]="data.resources"
      [allocations]="allocations()"
      defaultView="day"
      [defaultDate]="anchor"
      [today]="anchor"
      [locale]="lang"
      timeZone="Europe/Kyiv"
      [startHour]="8"
      [endHour]="18"
      [labels]="data.labels"
      (allocationMove)="onMove($event)"
    />
  `,
})(ResourcePlannerHost)

class FloatingActionHost {
  readonly fabStageStyle = fabStageStyle
  readonly count = signal(0)
  readonly status = signal('No actions triggered yet.')

  onAction(): void {
    const next = this.count() + 1
    this.count.set(next)
    this.status.set(`Action triggered (${next}): Angular add course.`)
  }
}
Component({
  standalone: true,
  imports: [UmFloatingAction],
  template: `
    <div style="display:flex;flex-direction:column;gap:0.75rem;inline-size:100%">
      <strong>Angular floating action</strong>
      <div [style]="fabStageStyle">
        <p style="margin:0;font-size:0.875rem">Contained floating action stage.</p>
        <um-floating-action
          label="Angular add course"
          [extended]="true"
          placement="bottom-end"
          color="primary"
          (action)="onAction()"
        >
          <span icon>+</span>
        </um-floating-action>
      </div>
      <output aria-live="polite">{{ status() }}</output>
    </div>
  `,
})(FloatingActionHost)

class SidebarNavHost {
  readonly courses = courses
  readonly active = signal(courses[0])

  select(event: MouseEvent, item: string): void {
    event.preventDefault()
    this.active.set(item)
  }
}
Component({
  standalone: true,
  imports: [UmSidebarNav, UmSidebarNavGroup, UmNavLink],
  template: `
    <div style="display:flex;flex-direction:column;gap:0.75rem;inline-size:18rem;max-inline-size:100%">
      <strong>Angular sidebar navigation</strong>
      <um-sidebar-nav label="Angular course navigation" [collapsible]="true">
        <um-sidebar-nav-group title="Courses" [defaultOpen]="true">
          @for (course of courses; track course) {
            <um-nav-link
              href="#/components/sidebar-nav"
              [active]="active() === course"
              (activated)="select($event, course)"
            >{{ course }}</um-nav-link>
          }
        </um-sidebar-nav-group>
        <um-sidebar-nav-group title="Settings">
          <um-nav-link
            href="#/components/sidebar-nav"
            [active]="active() === 'Grading'"
            (activated)="select($event, 'Grading')"
          >Grading</um-nav-link>
          <um-nav-link
            href="#/components/sidebar-nav"
            [active]="active() === 'Access'"
            (activated)="select($event, 'Access')"
          >Access</um-nav-link>
        </um-sidebar-nav-group>
      </um-sidebar-nav>
      <output aria-live="polite">Active section: {{ active() }}</output>
    </div>
  `,
})(SidebarNavHost)

class CalendarHost {
  readonly range = calendarRange
  readonly value = signal(calendarRange.defaultValue)
}
Component({
  standalone: true,
  imports: [UmCalendar],
  template: `
    <div style="display:flex;flex-direction:column;gap:0.75rem">
      <strong>Angular calendar</strong>
      <um-calendar
        label="Angular course calendar"
        description="Choose a date between 7 September and 30 October 2026."
        [locale]="range.locale"
        [min]="range.min"
        [max]="range.max"
        [value]="value()"
        (valueChange)="value.set($event)"
      />
      <output aria-live="polite">Selected date: {{ value() }}</output>
    </div>
  `,
})(CalendarHost)

class ColorPickerHost {
  readonly swatches = accentSwatches
  readonly value = signal(defaultAccent)
  readonly submitted = signal('Not submitted')

  onSubmit(event: SubmitEvent): void {
    event.preventDefault()
    const formData = new FormData(event.target as HTMLFormElement)
    this.submitted.set(String(formData.get('accent') ?? '') || 'empty')
  }

  onReset(): void {
    this.value.set(defaultAccent)
    this.submitted.set('Reset')
  }
}
Component({
  standalone: true,
  imports: [UmColorPicker],
  template: `
    <div style="display:flex;flex-direction:column;gap:0.75rem;max-inline-size:22rem">
      <form
        style="display:flex;flex-direction:column;gap:0.75rem"
        (submit)="onSubmit($event)"
        (reset)="onReset()"
      >
        <um-color-picker
          name="accent"
          label="Angular course color"
          description="Pick a swatch, open the picker, or type a color."
          [alpha]="true"
          [required]="true"
          [swatches]="swatches"
          [value]="value()"
          (valueChange)="value.set($event)"
        />
        <div style="display:flex;gap:0.5rem;flex-wrap:wrap">
          <button type="submit">Submit color</button>
          <button type="reset">Reset color</button>
        </div>
      </form>
      <output aria-live="polite">Value: {{ value() || 'empty' }} · FormData: {{ submitted() }}</output>
    </div>
  `,
})(ColorPickerHost)

class MaskedInputHost {
  readonly copy = maskedInputCopy()
  readonly rawText = rawText
  readonly value = signal('')
  readonly shown = signal('')
  readonly sent = signal(this.copy.nothing)

  onSubmit(event: SubmitEvent): void {
    event.preventDefault()
    this.sent.set(`${this.copy.sent}: ${rawText(new FormData(event.target as HTMLFormElement).get('iban'))}`)
  }

  onReset(): void {
    this.value.set('')
    this.shown.set('')
    this.sent.set(this.copy.nothing)
  }
}
Component({
  standalone: true,
  imports: [UmMaskedInput],
  template: `
    <form
      style="display:flex;flex-direction:column;gap:0.75rem;max-inline-size:26rem"
      (submit)="onSubmit($event)"
      (reset)="onReset()"
    >
      <um-masked-input
        mask="iban"
        name="iban"
        [label]="'Angular: ' + copy.iban"
        [description]="copy.ibanHelp"
        [incompleteMessage]="copy.ibanShort"
        [required]="true"
        [value]="value()"
        (valueChange)="value.set($event)"
        (maskChange)="shown.set($event.masked)"
      />
      <div style="display:flex;gap:0.5rem;flex-wrap:wrap">
        <button type="submit">{{ copy.save }}</button>
        <button type="reset">{{ copy.reset }}</button>
      </div>
      <p role="status" style="margin:0">
        {{ copy.shown }}: {{ rawText(shown()) }} · {{ copy.raw }}: {{ rawText(value()) }} · {{ sent() }}
      </p>
    </form>
  `,
})(MaskedInputHost)

class SignaturePadHost {
  readonly texts = signaturePadTexts()
  readonly value = signal('')
  readonly submitted = signal('')

  onSubmit(event: SubmitEvent): void {
    event.preventDefault()
    this.submitted.set(this.texts.describe(new FormData(event.target as HTMLFormElement).get('signature')))
  }

  onReset(): void {
    this.value.set('')
    this.submitted.set('')
  }
}
Component({
  standalone: true,
  imports: [UmSignaturePad],
  template: `
    <div style="display:grid;gap:0.75rem;max-inline-size:30rem">
      <form style="display:grid;gap:0.75rem" (submit)="onSubmit($event)" (reset)="onReset()">
        <um-signature-pad
          name="signature"
          [label]="texts.label + ' (Angular)'"
          [description]="texts.description"
          [labels]="texts.labels"
          [required]="true"
          [value]="value()"
          (valueChange)="value.set($event)"
        />
        <div style="display:flex;flex-wrap:wrap;gap:0.5rem">
          <button type="submit">{{ texts.submit }}</button>
          <button type="reset">{{ texts.reset }}</button>
        </div>
      </form>
      <output aria-live="polite">{{ submitted() || texts.describe(value()) }}</output>
    </div>
  `,
})(SignaturePadHost)

class PhoneFieldHost {
  readonly example = phoneExamples[getContentLocale()]
  readonly value = signal('')
  readonly country = signal<string | undefined>('UA')
  readonly submitted = signal('')

  onSubmit(event: SubmitEvent): void {
    event.preventDefault()
    this.submitted.set(String(new FormData(event.target as HTMLFormElement).get('phone')))
  }

  onReset(): void {
    this.value.set('')
    this.country.set('UA')
    this.submitted.set('')
  }
}
Component({
  standalone: true,
  imports: [UmPhoneField],
  template: `
    <div style="display:flex;flex-direction:column;gap:0.75rem;max-inline-size:22rem">
      <form
        style="display:flex;flex-direction:column;gap:0.75rem"
        (submit)="onSubmit($event)"
        (reset)="onReset()"
      >
        <um-phone-field
          name="phone"
          [label]="'Angular: ' + example.label"
          [description]="example.description"
          [locale]="example.locale"
          [labels]="example.labels"
          defaultCountry="UA"
          [required]="true"
          [value]="value()"
          (valueChange)="value.set($event)"
          (countryChange)="country.set($event)"
        />
        <div style="display:flex;gap:0.5rem;flex-wrap:wrap">
          <button type="submit">{{ example.submit }}</button>
          <button type="reset">{{ example.reset }}</button>
        </div>
      </form>
      <output aria-live="polite">{{ country() }}: {{ value() || '—' }} · FormData: {{ submitted() || '—' }}</output>
    </div>
  `,
})(PhoneFieldHost)

class MoneyFieldHost {
  readonly example = moneyExample()
  readonly value = signal(this.example.defaultPrice)
  readonly currency = signal(this.example.defaultCurrency)
  readonly submitted = signal('')

  onSubmit(event: SubmitEvent): void {
    event.preventDefault()
    this.submitted.set(this.example.describeSubmission(event.target as HTMLFormElement))
  }

  onReset(): void {
    this.value.set(this.example.defaultPrice)
    this.currency.set(this.example.defaultCurrency)
    this.submitted.set('')
  }
}
Component({
  standalone: true,
  imports: [UmMoneyField],
  template: `
    <form
      style="display:flex;flex-direction:column;gap:0.75rem;max-inline-size:22rem"
      (submit)="onSubmit($event)"
      (reset)="onReset()"
    >
      <um-money-field
        name="price"
        currencyName="currency"
        [label]="'Angular: ' + example.price"
        [description]="example.priceHelp"
        [locale]="example.locale"
        [labels]="example.labels"
        [currencies]="example.currencies"
        [required]="true"
        [value]="value()"
        [currency]="currency()"
        (valueChange)="value.set($event)"
        (currencyChange)="currency.set($event)"
      />
      <div style="display:flex;gap:0.5rem;flex-wrap:wrap">
        <button type="submit">{{ example.submit }}</button>
        <button type="reset">{{ example.reset }}</button>
      </div>
      <!-- Not an output element: a form reset replaces its text node, and later updates would be lost. -->
      <p role="status" style="margin:0">{{ submitted() || example.describe(value(), currency()) }}</p>
    </form>
  `,
})(MoneyFieldHost)

class NaturalDateInputHost {
  readonly example = naturalDateExample()
  readonly value = signal(this.example.defaultValue)
  readonly submitted = signal('')

  onSubmit(event: SubmitEvent): void {
    event.preventDefault()
    this.submitted.set(this.example.describeSubmission(event.target as HTMLFormElement))
  }

  onReset(): void {
    this.value.set(this.example.defaultValue)
    this.submitted.set('')
  }
}
Component({
  standalone: true,
  imports: [UmNaturalDateInput],
  template: `
    <form
      style="display:flex;flex-direction:column;gap:0.75rem;max-inline-size:26rem"
      (submit)="onSubmit($event)"
      (reset)="onReset()"
    >
      <um-natural-date-input
        name="deadline"
        [label]="'Angular: ' + example.label"
        [placeholder]="example.placeholder"
        [description]="example.description"
        [locale]="example.locale"
        [referenceDate]="example.referenceDate"
        [labels]="example.labels"
        [clearable]="true"
        [required]="true"
        [value]="value()"
        (valueChange)="value.set($event)"
      />
      <div style="display:flex;gap:0.5rem;flex-wrap:wrap">
        <button type="submit">{{ example.submit }}</button>
        <button type="reset">{{ example.reset }}</button>
      </div>
      <p role="status" style="margin:0">{{ submitted() || example.describe(value()) }}</p>
    </form>
  `,
})(NaturalDateInputHost)

class DateInputHost {
  readonly range = calendarRange
  readonly value = signal(calendarRange.defaultValue)
  readonly submitted = signal('Not submitted')

  onSubmit(event: SubmitEvent): void {
    event.preventDefault()
    const formData = new FormData(event.target as HTMLFormElement)
    this.submitted.set(String(formData.get('courseDate') ?? '') || 'empty')
  }

  onReset(): void {
    this.value.set(calendarRange.defaultValue)
    this.submitted.set('Reset')
  }
}
Component({
  standalone: true,
  imports: [UmDateInput],
  template: `
    <div style="display:flex;flex-direction:column;gap:0.75rem;max-inline-size:22rem">
      <form
        style="display:flex;flex-direction:column;gap:0.75rem"
        (submit)="onSubmit($event)"
        (reset)="onReset()"
      >
        <um-date-input
          name="courseDate"
          label="Angular course date"
          description="Enter a date between 7 September and 30 October 2026."
          [locale]="range.locale"
          [min]="range.min"
          [max]="range.max"
          [value]="value()"
          [clearable]="true"
          (valueChange)="value.set($event)"
        />
        <div style="display:flex;gap:0.5rem;flex-wrap:wrap">
          <button type="submit">Submit date</button>
          <button type="reset">Reset date</button>
        </div>
      </form>
      <output aria-live="polite">Value: {{ value() || 'empty' }} · FormData: {{ submitted() }}</output>
    </div>
  `,
})(DateInputHost)

class MultiAutocompleteHost {
  readonly cities = cities
  readonly selected = signal<string[]>(['kyiv'])
}
Component({
  standalone: true,
  imports: [UmMultiAutocomplete],
  template: `
    <div style="display:flex;flex-direction:column;gap:0.75rem;max-inline-size:24rem">
      <um-multi-autocomplete
        name="cities"
        label="Angular study cities"
        placeholder="Filter cities"
        description="Select one or more cities."
        [items]="cities"
        [value]="selected()"
        [clearable]="true"
        (selectionChange)="selected.set($event)"
      />
      <output aria-live="polite">
        Selected cities: {{ selected().length ? selected().join(', ') : 'none' }}
      </output>
    </div>
  `,
})(MultiAutocompleteHost)

class ProductTourHost {
  readonly steps = tourSteps('angular')
  readonly open = signal(false)
  readonly status = signal('Not seen yet')
}
Component({
  standalone: true,
  imports: [UmProductTour],
  template: `
    <div style="display:grid;gap:0.75rem;justify-items:start">
      <button type="button" (click)="open.set(true)">Start the Angular tour</button>
      <div style="display:flex;flex-wrap:wrap;gap:0.5rem">
        <input id="tour-angular-search" type="search" aria-label="Search Angular courses" />
        <button type="button" id="tour-angular-filter">Filter</button>
        <button type="button" id="tour-angular-create">New course</button>
      </div>
      <um-product-tour
        version="2026-12"
        [steps]="steps"
        [open]="open()"
        (openChange)="open.set($event)"
        (end)="status.set('Seen version ' + $event.version + ' (' + $event.reason + ')')"
      />
      <output aria-live="polite">{{ status() }}</output>
    </div>
  `,
})(ProductTourHost)

class FeatureHintHost {
  readonly hint = exportHint
  readonly open = signal(false)
}
Component({
  standalone: true,
  imports: [UmFeatureHint],
  template: `
    <div>
      <button type="button" id="hint-angular" (click)="open.set(true)">Export from Angular</button>
      <um-feature-hint
        target="#hint-angular"
        [title]="hint.title"
        [content]="hint.content"
        [version]="hint.version"
        [open]="open()"
        (openChange)="open.set($event)"
      />
    </div>
  `,
})(FeatureHintHost)

class CommandPaletteHost {
  readonly commands = commands
  readonly open = signal<boolean | undefined>(false)
  readonly status = signal('No command yet')
}
Component({
  standalone: true,
  imports: [UmCommandPalette],
  template: `
    <div style="display:grid;gap:0.75rem;justify-items:start">
      <button type="button" aria-haspopup="dialog" (click)="open.set(true)">Open Angular commands</button>
      <um-command-palette
        label="Angular course commands"
        [items]="commands"
        [open]="open()"
        [showRecent]="true"
        [allowFavorites]="true"
        (openChange)="open.set($event)"
        (action)="status.set('Ran: ' + $event.item.label)"
      />
      <output aria-live="polite">{{ status() }}</output>
    </div>
  `,
})(CommandPaletteHost)

class TransferListHost {
  readonly example = transferListExample()
  readonly value = signal(this.example.enrolled)
  readonly saved = signal('')

  onSubmit(event: SubmitEvent): void {
    event.preventDefault()
    const submitted = new FormData(event.target as HTMLFormElement).getAll('students')
    this.saved.set(`${this.example.text.saved}: ${submitted.join(', ')}`)
  }

  onReset(): void {
    this.value.set(this.example.enrolled)
    this.saved.set('')
  }
}
Component({
  standalone: true,
  imports: [UmTransferList],
  template: `
    <form style="display:grid;gap:0.75rem;inline-size:100%" (submit)="onSubmit($event)" (reset)="onReset()">
      <um-transfer-list
        name="students"
        [label]="'Angular: ' + example.text.students"
        [items]="example.students"
        [labels]="example.labels"
        [required]="true"
        [reorderable]="true"
        [value]="value()"
        (valueChange)="value.set($event)"
      />
      <div style="display:flex;gap:0.5rem">
        <button type="submit">{{ example.text.save }}</button>
        <button type="reset">{{ example.text.reset }}</button>
      </div>
      <p role="status" style="margin:0">{{ saved() }}</p>
    </form>
  `,
})(TransferListHost)

class TreeSelectHost {
  readonly items = facultyTree
  readonly loadChildren = createGroupLoader()
  readonly selected = signal<string[]>(defaultAudience)
  readonly submitted = signal('Not submitted yet')

  onSubmit(event: SubmitEvent): void {
    event.preventDefault()
    this.submitted.set(`Submitted: ${new FormData(event.target as HTMLFormElement).getAll('audience').join(', ')}`)
  }

  onReset(): void {
    this.selected.set(defaultAudience)
    this.submitted.set('Reset')
  }
}
Component({
  standalone: true,
  imports: [UmTreeSelect],
  template: `
    <div style="display:grid;gap:0.75rem;max-inline-size:22rem">
      <form style="display:grid;gap:0.75rem" (submit)="onSubmit($event)" (reset)="onReset()">
        <um-tree-select
          name="audience"
          label="Angular course audience"
          selectionMode="multiple"
          [searchable]="true"
          [clearable]="true"
          [required]="true"
          [items]="items"
          [loadChildren]="loadChildren"
          [(selectedKeys)]="selected"
        />
        <div style="display:flex;gap:0.5rem">
          <button type="submit">Submit audience</button>
          <button type="reset">Reset audience</button>
        </div>
      </form>
      <output aria-live="polite">Value: {{ selected().join(', ') || 'empty' }}; {{ submitted() }}</output>
    </div>
  `,
})(TreeSelectHost)

class KanbanHost {
  readonly texts = taskTexts()
  readonly labels = taskLabels()
  readonly columns = signal(taskColumns())
  readonly status = signal(this.texts.hint)
  async save(move: KanbanMove) {
    this.status.set(this.texts.saving)
    const accepted = await saveTaskMove(move)
    if (accepted) this.columns.update(current => moveKanbanCard(current, move))
    this.status.set(accepted ? this.texts.saved : this.texts.refused)
  }
}
Component({
  standalone: true,
  imports: [UmKanban],
  template: `
    <div style="display:grid;gap:0.75rem;min-inline-size:0">
      <um-kanban
        [label]="'Angular: ' + texts.name"
        [columns]="columns()"
        [labels]="labels"
        (move)="$event.waitUntil(save($event))"
      />
      <output>{{ status() }}</output>
    </div>
  `,
})(KanbanHost)

class TreeViewHost {
  readonly items = courseTree
  readonly expanded = ['lessons']
  readonly loadChildren = createArchiveLoader()
  readonly selected = signal<string[]>(['week-1'])
}
Component({
  standalone: true,
  imports: [UmTreeView],
  template: `
    <div style="display:grid;gap:0.75rem;max-inline-size:24rem">
      <um-tree-view
        label="Angular course files"
        selectionMode="multiple"
        [items]="items"
        [defaultExpandedKeys]="expanded"
        [loadChildren]="loadChildren"
        [(selectedKeys)]="selected"
      />
      <output aria-live="polite">Selected: {{ selected().length ? selected().join(', ') : 'none' }}</output>
    </div>
  `,
})(TreeViewHost)

class CheckboxGroupHost {
  readonly courses = courses
  readonly defaultSelected = [courses[0].toLowerCase()]
  readonly selected = signal<string[]>([...this.defaultSelected])
  readonly submitted = signal('Not submitted')

  onSubmit(event: SubmitEvent): void {
    event.preventDefault()
    const values = new FormData(event.target as HTMLFormElement).getAll('courses').map(String)
    this.submitted.set(values.length ? values.join(', ') : 'none')
  }

  onReset(): void {
    this.selected.set([...this.defaultSelected])
    this.submitted.set('Reset')
  }
}
Component({
  standalone: true,
  imports: [UmCheckboxGroup, UmCheckbox],
  template: `
    <div style="display:flex;flex-direction:column;gap:0.75rem;max-inline-size:24rem">
      <form
        style="display:flex;flex-direction:column;gap:0.75rem"
        (submit)="onSubmit($event)"
        (reset)="onReset()"
      >
        <um-checkbox-group
          name="courses"
          label="Angular required courses"
          description="Choose at least one course."
          [defaultValue]="defaultSelected"
          [required]="true"
          (valueChange)="selected.set($event)"
        >
          @for (course of courses; track course) {
            <um-checkbox [value]="course.toLowerCase()">{{ course }}</um-checkbox>
          }
        </um-checkbox-group>
        <div style="display:flex;gap:0.5rem;flex-wrap:wrap">
          <button type="submit">Submit courses</button>
          <button type="reset">Reset courses</button>
        </div>
      </form>
      <output aria-live="polite">
        Selected: {{ selected().length ? selected().join(', ') : 'none' }} · Submitted: {{ submitted() }}
      </output>
    </div>
  `,
})(CheckboxGroupHost)

class PaginationHost {
  readonly page = signal(1)
}
Component({
  standalone: true,
  imports: [UmPagination],
  template: `
    <div style="display:flex;flex-direction:column;gap:0.75rem">
      <strong>Angular pagination</strong>
      <um-pagination
        label="Angular pages"
        [total]="12"
        [page]="page()"
        [showControls]="true"
        (pageChange)="page.set($event)"
      />
      <output aria-live="polite">Page {{ page() }} of 12</output>
    </div>
  `,
})(PaginationHost)

class InteractionHooksHost implements AfterViewInit {
  private readonly root = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement
  readonly t = interactionHooksCopy()
  readonly panelStyle = panelStyle
  readonly status = signal(this.t.ready)
  readonly trapActive = signal(false)
  readonly scrollLocked = signal(false)
  readonly noticeOpen = signal(false)
  private readonly place = signal({ x: 0, y: 0 })
  private readonly ready = signal(false)
  private readonly element = (name: string) => () =>
    this.ready() ? this.root.querySelector<HTMLElement>(`[data-hook="${name}"]`) : null

  readonly selection = injectRowSelection({ keys: this.t.subjects, disabledKeys: [this.t.closedSubject] })
  readonly viewport = injectVisualViewport()
  readonly longPress = injectLongPress(this.element('longpress'), { onLongPress: () => this.status.set(this.t.archived) })
  readonly drag = injectDrag(this.element('drag'), {
    label: this.t.dragName,
    labels: this.t.dragLabels,
    onEnd: ({ delta }) => {
      this.place.update(({ x, y }) => ({ x: x + delta.x, y: y + delta.y }))
      this.status.set(this.t.dropped(delta))
    },
  })
  readonly translate = computed(() => {
    const { dragging, delta } = this.drag()
    const { x, y } = this.place()
    return dragging ? `${x + delta.x}px ${y + delta.y}px` : `${x}px ${y}px`
  })
  // The page around this demo takes files too, so this one listens on its own element.
  readonly pageDrop = injectPageDrop({
    target: this.root,
    accept: 'image/*,.pdf',
    onDrop: files => this.status.set(this.t.filesDropped(files)),
  })
  readonly presence = injectPresence(this.noticeOpen, () => this.root.querySelector<HTMLElement>('[data-hook="presence"]'))

  constructor() {
    injectRovingFocus(this.element('roving'))
    injectFocusTrap(this.element('trap'), { active: this.trapActive, onEscape: () => this.trapActive.set(false) })
    injectScrollLock(this.scrollLocked)
    injectSwipe(this.element('swipe'), {
      axis: 'horizontal',
      onSwipe: ({ direction }) => this.status.set(this.t.swiped(this.t.directions[direction])),
    })
    injectPasteImage({ target: this.root, onPaste: files => this.status.set(this.t.filesPasted(files)) })
  }

  ngAfterViewInit(): void {
    this.ready.set(true)
  }

  toggle(state: WritableSignal<boolean>): void {
    state.update(value => !value)
  }
}
Component({
  selector: 'app-interaction-hooks',
  standalone: true,
  template: `
    <div style="display:grid;gap:0.75rem;max-inline-size:32rem;margin-block-start:1rem;padding-block-start:1rem;border-block-start:1px solid var(--um-default-200,#e4e4e7)">
      <div role="group" [attr.aria-label]="t.subjectsLabel" style="display:flex;gap:0.375rem;flex-wrap:wrap;align-items:center">
        <button type="button" (click)="selection.toggleAll()">{{ t.selectAll }}</button>
        @for (key of t.subjects; track key) {
          <button
            type="button"
            [disabled]="selection.isDisabled(key)"
            [attr.aria-pressed]="selection.isSelected(key)"
            (click)="selection.toggle(key, { shiftKey: $event.shiftKey })"
          >{{ selection.isSelected(key) ? '✓ ' : '' }}{{ key }}</button>
        }
        <span>{{ t.selected(selection.selectedCount()) }}</span>
      </div>
      <div data-hook="roving" role="toolbar" [attr.aria-label]="t.toolbar" style="display:flex;gap:0.375rem">
        <button type="button">{{ t.bold }}</button>
        <button type="button" disabled>{{ t.italic }}</button>
        <button type="button">{{ t.code }}</button>
      </div>
      <div data-hook="trap" [style]="panelStyle + ';display:flex;gap:0.5rem;flex-wrap:wrap'">
        <button type="button" (click)="toggle(trapActive)">{{ trapActive() ? t.trapOff : t.trapOn }}</button>
        <button type="button" (click)="toggle(scrollLocked)">{{ scrollLocked() ? t.lockOff : t.lockOn }}</button>
        <button data-hook="longpress" type="button">{{ longPress.pressing() ? t.holding : t.hold }}</button>
        <button data-hook="drag" type="button" [style.translate]="translate()">{{ t.dragCard }}</button>
      </div>
      <div data-hook="swipe" [style]="panelStyle">{{ t.swipe }}</div>
      <div [style]="panelStyle">{{ pageDrop.dragging() ? t.filesOver : t.filesHint }}</div>
      <div style="display:flex;gap:0.5rem;align-items:center;flex-wrap:wrap">
        <button type="button" (click)="toggle(noticeOpen)">{{ noticeOpen() ? t.noticeHide : t.noticeShow }}</button>
        @if (presence.present()) {
          <div
            data-hook="presence"
            [attr.data-state]="presence.state()"
            [style]="panelStyle + ';animation:var(--um-animation-appearance-' + (presence.state() === 'closing' ? 'out' : 'in') + ')'"
          >{{ t.notice }}</div>
        }
      </div>
      <span>{{ t.viewport(viewport().width, viewport().height) }}</span>
      <output aria-live="polite">{{ status() }}</output>
    </div>
  `,
})(InteractionHooksHost)

class HooksHost implements AfterViewInit {
  private readonly hostRef = inject<ElementRef<HTMLElement>>(ElementRef)
  readonly toggleEl = signal<HTMLElement | null>(null)
  readonly panelEl = signal<HTMLElement | null>(null)
  readonly measuredEl = signal<HTMLElement | null>(null)

  readonly disclosure = injectDisclosure()
  readonly code = signal(inviteCode)
  readonly copy = injectCopy(this.code, {
    onCopy: (text) => this.status.set(`Copied ${text}`),
    onCopyError: () => this.status.set('Could not copy. Select the text and copy it yourself.'),
  })
  readonly query = signal('')
  readonly debounced = injectDebouncedValue(this.query, 200)
  readonly size = injectElementSize(this.measuredEl)
  readonly announcer = injectAnnouncer()
  readonly isWide = injectMediaQuery('(min-width: 48rem)')
  readonly reducedMotion = injectReducedMotion()

  readonly status = signal('Panel closed.')
  readonly boxWidth = signal('180px')
  readonly announcementCount = signal(0)
  readonly panelStyle = panelStyle
  readonly measuredStyle = measuredStyle
  readonly round = Math.round

  readonly hotkeyBinding = injectHotkey('mod+shift+e', () => {
    this.disclosure.toggle()
    this.status.set(
      this.disclosure.isOpen() ? 'Panel opened via Mod+Shift+E.' : 'Panel closed via Mod+Shift+E.',
    )
  })

  readonly outsideBinding = injectInteractOutside(
    [this.panelEl, this.toggleEl],
    () => {
      this.disclosure.close()
      this.status.set('Panel closed via outside press.')
    },
    { disabled: () => !this.disclosure.isOpen() },
  )

  ngAfterViewInit(): void {
    const root = this.hostRef.nativeElement
    this.toggleEl.set(root.querySelector<HTMLElement>('[data-hook="toggle"]'))
    this.panelEl.set(root.querySelector<HTMLElement>('[data-hook="panel"]'))
    this.measuredEl.set(root.querySelector<HTMLElement>('[data-hook="measured"]'))
  }

  togglePanel(): void {
    this.disclosure.toggle()
    this.status.set(this.disclosure.isOpen() ? 'Panel opened.' : 'Panel closed.')
  }

  onQuery(event: Event): void {
    this.query.set((event.target as HTMLInputElement).value)
  }

  announce(): void {
    const next = this.announcementCount() + 1
    this.announcementCount.set(next)
    const message = `Angular course status updated (${next})`
    this.announcer.announce(message, 'polite')
    this.status.set(`Announced: ${message}`)
  }
}
Component({
  standalone: true,
  imports: [InteractionHooksHost],
  template: `
    <div style="display:flex;flex-direction:column;gap:0.75rem;max-inline-size:32rem">
      <strong>Angular hooks (inject*)</strong>
      <div style="display:flex;gap:0.5rem;align-items:center;flex-wrap:wrap">
        <button
          type="button"
          data-hook="toggle"
          [attr.aria-expanded]="disclosure.isOpen()"
          (click)="togglePanel()"
        >{{ disclosure.isOpen() ? 'Close' : 'Open' }} panel (Mod+Shift+E)</button>
        <button type="button" (click)="copy.copy()">Copy {{ code() }} ({{ copy.state() }})</button>
        <button type="button" (click)="announce()">Announce</button>
      </div>
      <div data-hook="panel" [hidden]="!disclosure.isOpen()" [style]="panelStyle">
        Disclosure panel controlled by <code>injectDisclosure</code>, <code>injectHotkey</code>, and <code>injectInteractOutside</code>.
      </div>
      <label style="display:flex;gap:0.5rem;align-items:center;flex-wrap:wrap">
        <span>Angular debounced filter</span>
        <input type="text" [value]="query()" placeholder="Type to debounce" (input)="onQuery($event)" />
      </label>
      <div style="display:flex;gap:0.5rem;align-items:center;flex-wrap:wrap">
        <button type="button" (click)="boxWidth.set('180px')">180px</button>
        <button type="button" (click)="boxWidth.set('280px')">280px</button>
        <div data-hook="measured" [style]="'inline-size:' + boxWidth() + ';' + measuredStyle">
          Measured box: {{ round(size().width) }} × {{ round(size().height) }} px
        </div>
      </div>
      <div style="font-size:0.875rem">
        Debounced: <strong>{{ debounced() || '—' }}</strong> ·
        Viewport ≥ 48rem: <strong>{{ isWide() ? 'wide' : 'narrow' }}</strong> ·
        Reduced motion: <strong>{{ reducedMotion() ? 'reduced' : 'standard' }}</strong>
      </div>
      <output aria-live="polite">{{ status() }}</output>
    </div>
    <app-interaction-hooks />
  `,
})(HooksHost)

class ImageCropperHost {
  readonly texts = mediaFieldsTexts()
  readonly src = samplePhotoUrl
  readonly submitted = signal('')
  onSubmit(event: Event) {
    event.preventDefault()
    const data = new FormData(event.currentTarget as HTMLFormElement)
    this.submitted.set(this.texts.imageCropper.describe(data.get('avatar')))
  }
  onReset() { this.submitted.set('') }
}
Component({
  standalone: true,
  imports: [UmImageCropper],
  template: `<div style="display:grid;gap:0.75rem;inline-size:100%;max-inline-size:36rem"><form style="display:grid;gap:0.75rem" (submit)="onSubmit($event)" (reset)="onReset()"><um-image-cropper name="avatar" [label]="texts.imageCropper.label + ' (Angular)'" [description]="texts.imageCropper.description" [src]="src" [aspectRatio]="1" [labels]="texts.imageCropper.labels" [required]="true" /><div style="display:flex;gap:0.5rem"><button type="submit">{{ texts.submit }}</button><button type="reset">{{ texts.reset }}</button></div></form><output aria-live="polite">{{ submitted() || texts.notSubmitted }}</output></div>`,
})(ImageCropperHost)

class CameraCaptureHost {
  readonly texts = mediaFieldsTexts()
  readonly submitted = signal('')
  onSubmit(event: Event) {
    event.preventDefault()
    const data = new FormData(event.currentTarget as HTMLFormElement)
    this.submitted.set(this.texts.cameraCapture.describe(data.get('photo')))
  }
  onReset() { this.submitted.set('') }
}
Component({
  standalone: true,
  imports: [UmCameraCapture],
  template: `<div style="display:grid;gap:0.75rem;inline-size:100%;max-inline-size:36rem"><form style="display:grid;gap:0.75rem" (submit)="onSubmit($event)" (reset)="onReset()"><um-camera-capture name="photo" [label]="texts.cameraCapture.label + ' (Angular)'" [description]="texts.cameraCapture.description" [labels]="texts.cameraCapture.labels" [required]="true" /><div style="display:flex;gap:0.5rem"><button type="submit">{{ texts.submit }}</button><button type="reset">{{ texts.reset }}</button></div></form><output aria-live="polite">{{ submitted() || texts.notSubmitted }}</output></div>`,
})(CameraCaptureHost)

class VoiceRecorderHost {
  readonly texts = mediaFieldsTexts()
  readonly submitted = signal('')
  onSubmit(event: Event) {
    event.preventDefault()
    const data = new FormData(event.currentTarget as HTMLFormElement)
    this.submitted.set(this.texts.voiceRecorder.describe(data.get('voice')))
  }
  onReset() { this.submitted.set('') }
}
Component({
  standalone: true,
  imports: [UmVoiceRecorder],
  template: `<div style="display:grid;gap:0.75rem;inline-size:100%;max-inline-size:36rem"><form style="display:grid;gap:0.75rem" (submit)="onSubmit($event)" (reset)="onReset()"><um-voice-recorder name="voice" [label]="texts.voiceRecorder.label + ' (Angular)'" [description]="texts.voiceRecorder.description" [maxDuration]="120" [labels]="texts.voiceRecorder.labels" [required]="true" /><div style="display:flex;gap:0.5rem"><button type="submit">{{ texts.submit }}</button><button type="reset">{{ texts.reset }}</button></div></form><output aria-live="polite">{{ submitted() || texts.notSubmitted }}</output></div>`,
})(VoiceRecorderHost)

class BarcodeScannerHost {
  readonly texts = mediaFieldsTexts()
  readonly submitted = signal('')
  onSubmit(event: Event) {
    event.preventDefault()
    const data = new FormData(event.currentTarget as HTMLFormElement)
    this.submitted.set(this.texts.barcodeScanner.describe(data.get('code')))
  }
  onReset() { this.submitted.set('') }
}
Component({
  standalone: true,
  imports: [UmBarcodeScanner],
  template: `<div style="display:grid;gap:0.75rem;inline-size:100%;max-inline-size:36rem"><form style="display:grid;gap:0.75rem" (submit)="onSubmit($event)" (reset)="onReset()"><um-barcode-scanner name="code" [label]="texts.barcodeScanner.label + ' (Angular)'" [description]="texts.barcodeScanner.description" [placeholder]="texts.barcodeScanner.placeholder" defaultValue="UA-2026-0042" [labels]="texts.barcodeScanner.labels" [required]="true" /><div style="display:flex;gap:0.5rem"><button type="submit">{{ texts.submit }}</button><button type="reset">{{ texts.reset }}</button></div></form><output aria-live="polite">{{ submitted() || texts.notSubmitted }}</output></div>`,
})(BarcodeScannerHost)

class ImageAnnotatorHost {
  readonly texts = mediaFieldsTexts()
  readonly src = samplePhotoUrl
  readonly defaultValue = sampleAnnotations
  readonly submitted = signal('')
  onSubmit(event: Event) {
    event.preventDefault()
    const data = new FormData(event.currentTarget as HTMLFormElement)
    this.submitted.set(this.texts.imageAnnotator.describe(data.get('markup')))
  }
  onReset() { this.submitted.set('') }
}
Component({
  standalone: true,
  imports: [UmImageAnnotator],
  template: `<div style="display:grid;gap:0.75rem;inline-size:100%;max-inline-size:36rem"><form style="display:grid;gap:0.75rem" (submit)="onSubmit($event)" (reset)="onReset()"><um-image-annotator name="markup" [label]="texts.imageAnnotator.label + ' (Angular)'" [description]="texts.imageAnnotator.description" [src]="src" [defaultValue]="defaultValue" [labels]="texts.imageAnnotator.labels" [required]="true" /><div style="display:flex;gap:0.5rem"><button type="submit">{{ texts.submit }}</button><button type="reset">{{ texts.reset }}</button></div></form><output aria-live="polite">{{ submitted() || texts.notSubmitted }}</output></div>`,
})(ImageAnnotatorHost)

class LineChartHost {
  readonly enrollment = enrollment
  readonly change = enrollmentChange
}
Component({
  selector: 'catalog-line-chart',
  standalone: true,
  imports: [UmLineChart],
  template: `
    <div style="display:grid;gap:2rem">
      <um-line-chart
        [label]="enrollment.label"
        [description]="enrollment.description"
        [categories]="enrollment.categories"
        [series]="enrollment.series"
      />
      <um-line-chart
        [label]="change.label"
        [description]="change.description"
        [categories]="change.categories"
        [series]="change.series"
        [comparison]="change.comparison"
        [targets]="change.targets"
        [ranges]="change.ranges"
      />
    </div>
  `,
})(LineChartHost)

class BarChartHost {
  readonly revenue = revenue
  readonly stacked = revenueStacked
  readonly share = revenueShare
}
Component({
  selector: 'catalog-bar-chart',
  standalone: true,
  imports: [UmBarChart],
  template: `
    <div style="display:grid;gap:2rem">
      <um-bar-chart
        [label]="revenue.label"
        [description]="revenue.description"
        [categories]="revenue.categories"
        [series]="revenue.series"
      />
      <um-bar-chart
        [label]="stacked.label"
        [description]="stacked.description"
        [categories]="stacked.categories"
        [series]="stacked.series"
        [layout]="stacked.layout"
        [targets]="stacked.targets"
      />
      <um-bar-chart
        [label]="share.label"
        [description]="share.description"
        [categories]="share.categories"
        [series]="share.series"
        [layout]="share.layout"
      />
    </div>
  `,
})(BarChartHost)
class MentionFieldHost {
  readonly items = mentionPeople
  readonly label = `Angular: ${pickerLocales.en.mentionLabel}`
  readonly value = signal('Review with @olena.koval')
}
Component({
  standalone: true,
  imports: [UmMentionField],
  template: `
    <div style="display:grid;gap:0.75rem;max-inline-size:26rem">
      <um-mention-field [label]="label" [items]="items" [value]="value()" (valueChange)="value.set($event)" />
      <output aria-live="polite">{{ value() || '—' }}</output>
    </div>
  `,
})(MentionFieldHost)

class FilterBuilderHost {
  readonly fields = filterFields
  readonly label = `Angular: ${pickerLocales.en.filterLabel}`
  readonly group = signal<FilterGroup>(defaultFilterGroup)
  summary(): string { return formatFilterSummary(this.group(), this.fields) || '—' }
}
Component({
  standalone: true,
  imports: [UmFilterBuilder],
  template: `
    <div style="display:grid;gap:0.75rem;max-inline-size:40rem">
      <um-filter-builder [label]="label" [fields]="fields" [value]="group()" (valueChange)="group.set($event)" />
      <output aria-live="polite">{{ summary() }}</output>
    </div>
  `,
})(FilterBuilderHost)

class CountryPickerHost {
  readonly label = `Angular: ${pickerLocales.en.countryLabel}`
  readonly preferred = ['UA', 'PL', 'DE']
  readonly value = signal('UA')
}
Component({
  standalone: true,
  imports: [UmCountryPicker],
  template: `
    <div style="display:grid;gap:0.75rem;max-inline-size:22rem">
      <um-country-picker [label]="label" [preferred]="preferred" [clearable]="true" [value]="value()" (valueChange)="value.set($event)" />
      <output aria-live="polite">Country: {{ value() || '—' }}</output>
    </div>
  `,
})(CountryPickerHost)

class LanguagePickerHost {
  readonly label = `Angular: ${pickerLocales.en.languageLabel}`
  readonly preferred = ['uk', 'en', 'pl']
  readonly value = signal('uk')
}
Component({
  standalone: true,
  imports: [UmLanguagePicker],
  template: `
    <div style="display:grid;gap:0.75rem;max-inline-size:22rem">
      <um-language-picker [label]="label" [preferred]="preferred" [clearable]="true" [value]="value()" (valueChange)="value.set($event)" />
      <output aria-live="polite">Language: {{ value() || '—' }}</output>
    </div>
  `,
})(LanguagePickerHost)

class TimeZonePickerHost {
  readonly label = `Angular: ${pickerLocales.en.timeZoneLabel}`
  readonly preferred = ['Europe/Kyiv', 'UTC']
  readonly value = signal('Europe/Kyiv')
}
Component({
  standalone: true,
  imports: [UmTimeZonePicker],
  template: `
    <div style="display:grid;gap:0.75rem;max-inline-size:24rem">
      <um-time-zone-picker [label]="label" [preferred]="preferred" [clearable]="true" [value]="value()" (valueChange)="value.set($event)" />
      <output aria-live="polite">Time zone: {{ value() || '—' }}</output>
    </div>
  `,
})(TimeZonePickerHost)

class CurrencyPickerHost {
  readonly label = `Angular: ${pickerLocales.en.currencyLabel}`
  readonly preferred = ['UAH', 'USD', 'EUR']
  readonly value = signal('UAH')
}
Component({
  standalone: true,
  imports: [UmCurrencyPicker],
  template: `
    <div style="display:grid;gap:0.75rem;max-inline-size:22rem">
      <um-currency-picker [label]="label" [preferred]="preferred" [clearable]="true" [value]="value()" (valueChange)="value.set($event)" />
      <output aria-live="polite">Currency: {{ value() || '—' }}</output>
    </div>
  `,
})(CurrencyPickerHost)

class EmojiPickerHost {
  readonly label = `Angular: ${pickerLocales.en.emojiLabel}`
  readonly value = signal('🚀')
}
Component({
  standalone: true,
  imports: [UmEmojiPicker],
  template: `
    <div style="display:grid;gap:0.75rem;max-inline-size:22rem">
      <um-emoji-picker [label]="label" [clearable]="true" [value]="value()" (valueChange)="value.set($event)" />
      <output aria-live="polite">Emoji: {{ value() || '—' }}</output>
    </div>
  `,
})(EmojiPickerHost)

class OverflowListHost {
  readonly items = overflowTopics
  readonly selected = signal('None')
  onSelect(event: { item: { label: string } }) { this.selected.set(event.item.label) }
}
Component({
  standalone: true,
  imports: [UmOverflowList],
  template: `
    <div style="display:grid;gap:0.75rem">
      <um-overflow-list label="Angular course topics" [items]="items" (itemSelect)="onSelect($event)" />
      <output aria-live="polite">Selected: {{ selected() }}</output>
    </div>
  `,
})(OverflowListHost)

class ContainerVisibilityHost {}
Component({
  standalone: true,
  imports: [UmContainerVisibility],
  template: `
    <div style="padding:0.75rem;border:1px dashed var(--um-default-300);border-radius:8px">
      <um-container-visibility above="sm"><div>Angular shown at &ge; 480px</div></um-container-visibility>
      <um-container-visibility below="sm"><div>Angular compact below 480px</div></um-container-visibility>
    </div>
  `,
})(ContainerVisibilityHost)

class StickySectionHost {
  readonly rows = [1, 2, 3, 4, 5, 6, 7, 8]
}
Component({
  standalone: true,
  imports: [UmStickySection],
  template: `
    <um-sticky-section label="Angular checkpoints" [maxHeight]="220" [bordered]="true">
      <strong header>Angular Sticky Header</strong>
      @for (row of rows; track row) {
        <div style="padding-block:0.5rem;display:flex;justify-content:space-between">
          <span>Module {{ row }}</span>
          <button type="button">Inspect {{ row }}</button>
        </div>
      }
      <span footer>Sticky Footer</span>
    </um-sticky-section>
  `,
})(StickySectionHost)

class MasonryHost {
  readonly notes = masonryNotes.slice(0, 4)
}
Component({
  standalone: true,
  imports: [UmMasonry],
  template: `
    <um-masonry [minItemWidth]="180" [gap]="12">
      @for (note of notes; track note.title; let idx = $index) {
        <article style="padding:0.75rem;border:1px solid var(--um-divider);border-radius:8px">
          <strong>{{ idx + 1 }}. {{ note.title }}</strong>
          <p style="margin:0.25rem 0 0;font-size:0.875rem">{{ note.body }}</p>
        </article>
      }
    </um-masonry>
  `,
})(MasonryHost)

class SplitTabsHost {
  readonly side = signal<'start' | 'end'>('start')
}
Component({
  standalone: true,
  imports: [UmSplitTabs],
  template: `
    <div style="display:grid;gap:0.5rem;max-inline-size:420px">
      <um-split-tabs startLabel="Notes" endLabel="Checklist" label="Angular split workspace" breakpoint="md" (activeSideChange)="side.set($event)">
        <input start aria-label="Angular note" value="Draft note" style="inline-size:100%" />
        <input end aria-label="Angular status" value="Ready" style="inline-size:100%" />
      </um-split-tabs>
      <output aria-live="polite">Active side: {{ side() }}</output>
    </div>
  `,
})(SplitTabsHost)

class SnapRowHost {
  readonly cards = snapCourseCards
  readonly index = signal(0)
}
Component({
  standalone: true,
  imports: [UmSnapRow],
  template: `
    <div style="display:grid;gap:0.5rem">
      <um-snap-row label="Angular course strip" [itemWidth]="200" [gap]="12" (indexChange)="index.set($event)">
        @for (card of cards; track card.title) {
          <article style="padding:0.75rem;border:1px solid var(--um-divider);border-radius:8px">
            <strong>{{ card.title }}</strong>
            <div style="font-size:0.8125rem">{{ card.subtitle }}</div>
          </article>
        }
      </um-snap-row>
      <output aria-live="polite">Active card: {{ index() + 1 }}</output>
    </div>
  `,
})(SnapRowHost)

class AutoHideHeaderHost {
  readonly hidden = signal(false)
  readonly paragraphs = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]
}
Component({
  standalone: true,
  imports: [UmAutoHideHeader],
  template: `
    <div style="display:grid;gap:0.5rem">
      <div style="block-size:200px;overflow-y:auto;border:1px solid var(--um-divider);border-radius:8px">
        <um-auto-hide-header scrollTarget="nearest" [threshold]="40" [delta]="8" [bordered]="true" (hiddenChange)="hidden.set($event)">
          <div style="display:flex;justify-content:space-between;align-items:center">
            <strong>Angular Reader</strong>
            <button type="button">Outline</button>
          </div>
        </um-auto-hide-header>
        <div style="padding:0.75rem">
          @for (p of paragraphs; track p) {
            <p>Paragraph {{ p }}: scroll down to hide header.</p>
          }
        </div>
      </div>
      <output aria-live="polite">Header: {{ hidden() ? 'hidden' : 'visible' }}</output>
    </div>
  `,
})(AutoHideHeaderHost)

class TextHost {}
Component({
  standalone: true,
  imports: [UmText],
  template: `
    <div style="display:grid;gap:0.375rem">
      <um-text size="lg" weight="semibold">Angular Text (lg, semibold)</um-text>
      <um-text size="sm" tone="muted">Secondary metadata on the same scale.</um-text>
    </div>
  `,
})(TextHost)

class HeadingHost {}
Component({
  standalone: true,
  imports: [UmHeading],
  template: `
    <div style="display:grid;gap:0.375rem">
      <um-heading [level]="3" size="2xl">Semantic h3 rendered at 2xl</um-heading>
      <um-heading [level]="1" size="md" tone="muted">Semantic h1 rendered compact</um-heading>
    </div>
  `,
})(HeadingHost)

class VisuallyHiddenHost {}
Component({
  standalone: true,
  imports: [UmVisuallyHidden],
  template: `
    <div style="display:flex;gap:0.75rem;align-items:center">
      <um-visually-hidden [focusable]="true"><a href="#angular-skip">Skip to Angular demo</a></um-visually-hidden>
      <button type="button"><span aria-hidden="true">&#9733;</span><um-visually-hidden>Bookmark item</um-visually-hidden></button>
    </div>
  `,
})(VisuallyHiddenHost)
class ConfirmPopoverHost {
  readonly status = signal('Click button to confirm')
}
Component({
  standalone: true,
  imports: [UmConfirmPopover],
  template: `
    <div style="display:flex;gap:0.75rem;align-items:center;flex-wrap:wrap">
      <um-confirm-popover
        title="Delete course draft?"
        description="Draft changes cannot be recovered."
        confirmLabel="Delete"
        cancelLabel="Keep"
        (confirm)="status.set('Confirmed deletion')"
        (cancel)="status.set('Cancelled')"
      >
        <button type="button">Delete draft (Angular)</button>
      </um-confirm-popover>
      <output aria-live="polite">{{ status() }}</output>
    </div>
  `,
})(ConfirmPopoverHost)

class SelectionBarHost {
  readonly actions = overlayDemoData().selectionActions
  readonly count = signal(2)
  readonly status = signal('')
  bump(): void {
    this.count.update(c => (c === 0 ? 3 : c + 1))
  }
}
Component({
  standalone: true,
  imports: [UmSelectionBar],
  template: `
    <div style="display:grid;gap:0.75rem">
      <div>
        <button type="button" (click)="bump()">Select row ({{ count() }})</button>
      </div>
      <um-selection-bar
        [count]="count()"
        [total]="10"
        placement="inline"
        [actions]="actions"
        [showSelectAll]="true"
        (action)="status.set('Action: ' + $event.id)"
        (selectAll)="count.set(10); status.set('Selected all 10')"
        (clear)="count.set(0); status.set('Cleared selection')"
      />
      <output aria-live="polite">{{ status() || count() + ' rows selected' }}</output>
    </div>
  `,
})(SelectionBarHost)

class UnsavedChangesBarHost {
  readonly dirty = signal(true)
  readonly status = signal('')
}
Component({
  standalone: true,
  imports: [UmUnsavedChangesBar],
  template: `
    <div style="display:grid;gap:0.75rem">
      <div>
        <button type="button" (click)="dirty.set(true); status.set('Edited draft')">Mark dirty</button>
      </div>
      <um-unsaved-changes-bar
        [dirty]="dirty()"
        placement="inline"
        (save)="dirty.set(false); status.set('Saved changes')"
        (discard)="dirty.set(false); status.set('Discarded changes')"
      />
      <output aria-live="polite">{{ status() || (dirty() ? 'Unsaved edits pending' : 'Clean') }}</output>
    </div>
  `,
})(UnsavedChangesBarHost)

class ConnectionBarHost {
  readonly conn = signal<ConnectionStatus>('offline')
  readonly status = signal('')
}
Component({
  standalone: true,
  imports: [UmConnectionBar],
  template: `
    <div style="display:grid;gap:0.75rem">
      <div style="display:flex;gap:0.5rem;flex-wrap:wrap">
        <button type="button" (click)="conn.set('offline'); status.set('Offline')">Offline</button>
        <button type="button" (click)="conn.set('reconnecting'); status.set('Reconnecting')">Reconnecting</button>
        <button type="button" (click)="conn.set('online'); status.set('Back online')">Back online</button>
      </div>
      <um-connection-bar
        [status]="conn()"
        placement="inline"
        [onlineDuration]="0"
        [showRetry]="true"
        (retry)="conn.set('reconnecting'); status.set('Retrying...')"
      />
      <output aria-live="polite">{{ status() || 'Status: ' + conn() }}</output>
    </div>
  `,
})(ConnectionBarHost)

class ShortcutSheetHost {
  readonly groups = overlayDemoData().shortcuts
  readonly open = signal(false)
}
Component({
  standalone: true,
  imports: [UmShortcutSheet],
  template: `
    <div style="display:grid;gap:0.75rem;justify-items:start">
      <button type="button" (click)="open.set(true)">Open Angular shortcuts (?)</button>
      <um-shortcut-sheet
        [groups]="groups"
        [open]="open()"
        [searchable]="true"
        (openChange)="open.set($event)"
      />
      <output aria-live="polite">{{ open() ? 'Shortcut sheet open' : 'Press ? or click to open' }}</output>
    </div>
  `,
})(ShortcutSheetHost)

class SessionWarningHost {
  readonly open = signal(false)
  readonly status = signal('Session active')
}
Component({
  standalone: true,
  imports: [UmSessionWarning],
  template: `
    <div style="display:grid;gap:0.75rem;justify-items:start">
      <button type="button" (click)="open.set(true)">Preview Angular session warning</button>
      <um-session-warning
        [open]="open()"
        [remainingSeconds]="45"
        (extend)="open.set(false); status.set('Session extended')"
        (signOut)="open.set(false); status.set('Signed out')"
        (expire)="open.set(false); status.set('Session expired')"
      />
      <output aria-live="polite">{{ status() }}</output>
    </div>
  `,
})(SessionWarningHost)

class CookieConsentHost {
  readonly categories = overlayDemoData().cookieCategories
  readonly open = signal(false)
  readonly status = signal('No preference saved')
}
Component({
  standalone: true,
  imports: [UmCookieConsent],
  template: `
    <div style="display:grid;gap:0.75rem;justify-items:start">
      <button type="button" (click)="open.set(true)">Open Angular cookie choices</button>
      <um-cookie-consent
        [open]="open()"
        [modal]="true"
        [categories]="categories"
        (openChange)="open.set($event)"
        (save)="open.set(false); status.set('Saved: ' + $event.choice)"
      />
      <output aria-live="polite">{{ status() }}</output>
    </div>
  `,
})(CookieConsentHost)

class NotificationCenterHost {
  readonly items = signal(overlayDemoData().notifications.map(i => ({ ...i })))
  readonly status = signal('')
  unreadCount(): number {
    return this.items().filter(i => !i.read).length
  }
  markRead(event: { id: string; read: boolean }): void {
    this.items.update(prev => prev.map(i => (i.id === event.id ? { ...i, read: event.read } : i)))
    this.status.set(`Marked ${event.id} ${event.read ? 'read' : 'unread'}`)
  }
  markAll(): void {
    this.items.update(prev => prev.map(i => ({ ...i, read: true })))
    this.status.set('Marked all read')
  }
  dismiss(id: string): void {
    this.items.update(prev => prev.filter(i => i.id !== id))
    this.status.set(`Dismissed ${id}`)
  }
}
Component({
  standalone: true,
  imports: [UmNotificationCenter],
  template: `
    <div style="display:flex;gap:0.75rem;align-items:center;flex-wrap:wrap">
      <um-notification-center
        [items]="items()"
        [dismissible]="true"
        (markRead)="markRead($event)"
        (markAllRead)="markAll()"
        (dismiss)="dismiss($event)"
      />
      <output aria-live="polite">{{ status() || unreadCount() + ' unread' }}</output>
    </div>
  `,
})(NotificationCenterHost)

class SwipeActionsHost {
  readonly leading = overlayDemoData().swipeLeading
  readonly trailing = overlayDemoData().swipeTrailing
  readonly tileStyle = tileStyle
  readonly status = signal('Swipe row or open More actions')
}
Component({
  standalone: true,
  imports: [UmSwipeActions],
  template: `
    <div style="display:grid;gap:0.75rem;max-inline-size:26rem">
      <um-swipe-actions
        [leadingActions]="leading"
        [trailingActions]="trailing"
        (action)="status.set('Triggered: ' + $event.id)"
      >
        <div [style]="tileStyle">Algebra homework — Swipe or use menu</div>
      </um-swipe-actions>
      <output aria-live="polite">{{ status() }}</output>
    </div>
  `,
})(SwipeActionsHost)

class PullToRefreshHost {
  readonly count = signal(0)
  readonly tileStyle = tileStyle
  onRefresh(): void {
    this.count.update(c => c + 1)
  }
}
Component({
  standalone: true,
  imports: [UmPullToRefresh],
  template: `
    <div style="display:grid;gap:0.75rem;max-inline-size:26rem">
      <um-pull-to-refresh [showRefreshButton]="true" (refresh)="onRefresh()">
        <div [style]="tileStyle">Angular feed — refreshed {{ count() }} time(s). Pull down or press Refresh.</div>
      </um-pull-to-refresh>
      <output aria-live="polite">Refreshes: {{ count() }}</output>
    </div>
  `,
})(PullToRefreshHost)

class MonthPickerHost {
  readonly ex = dateFieldsExample()
  readonly value = signal(this.ex.month.defaultValue)
}
Component({
  standalone: true,
  imports: [UmMonthPicker],
  template: `
    <div style="display:grid;gap:0.75rem">
      <um-month-picker name="month" [label]="'Angular: ' + ex.month.label" [locale]="ex.locale" [labels]="ex.month.labels" [value]="value()" [min]="ex.month.min" [max]="ex.month.max" [clearable]="true" (valueChange)="value.set($event)" />
      <output aria-live="polite">Value: {{ value() || '—' }}</output>
    </div>
  `,
})(MonthPickerHost)

class WeekPickerHost {
  readonly ex = dateFieldsExample()
  readonly value = signal(this.ex.week.defaultValue)
}
Component({
  standalone: true,
  imports: [UmWeekPicker],
  template: `
    <div style="display:grid;gap:0.75rem">
      <um-week-picker name="week" [label]="'Angular: ' + ex.week.label" [locale]="ex.locale" [labels]="ex.week.labels" [value]="value()" [min]="ex.week.min" [max]="ex.week.max" [clearable]="true" (valueChange)="value.set($event)" />
      <output aria-live="polite">Week: {{ value() || '—' }}</output>
    </div>
  `,
})(WeekPickerHost)

class DurationFieldHost {
  readonly ex = dateFieldsExample()
  readonly value = signal(this.ex.duration.defaultValue)
  readonly minutes = signal<number | null>(90)
}
Component({
  standalone: true,
  imports: [UmDurationField],
  template: `
    <div style="display:grid;gap:0.75rem;max-inline-size:22rem">
      <um-duration-field name="duration" minutesName="minutes" [label]="'Angular: ' + ex.duration.label" [labels]="ex.duration.labels" [value]="value()" [step]="ex.duration.step" [clearable]="true" (valueChange)="value.set($event)" (minutesChange)="minutes.set($event)" />
      <output aria-live="polite">ISO: {{ value() || '—' }} · min: {{ minutes() ?? '—' }}</output>
    </div>
  `,
})(DurationFieldHost)

class WorkingHoursHost {
  readonly ex = dateFieldsExample()
  readonly value = signal(this.ex.workingHours.defaultValue)
  openDays() { return Object.values(this.value()).filter(day => !day.closed).length }
}
Component({
  standalone: true,
  imports: [UmWorkingHours],
  template: `
    <div style="display:grid;gap:0.75rem;max-inline-size:36rem">
      <um-working-hours name="hours" [label]="'Angular: ' + ex.workingHours.label" [locale]="ex.locale" [labels]="ex.workingHours.labels" [value]="value()" (valueChange)="value.set($event)" />
      <output aria-live="polite">Open days: {{ openDays() }} / 7</output>
    </div>
  `,
})(WorkingHoursHost)

class RepeatRuleHost {
  readonly ex = dateFieldsExample()
  readonly value = signal(this.ex.repeatRule.defaultValue)
}
Component({
  standalone: true,
  imports: [UmRepeatRule],
  template: `
    <div style="display:grid;gap:0.75rem;max-inline-size:34rem">
      <um-repeat-rule name="rrule" [label]="'Angular: ' + ex.repeatRule.label" [locale]="ex.locale" [startDate]="ex.repeatRule.startDate" [value]="value()" (valueChange)="value.set($event)" />
      <output aria-live="polite">RRULE: {{ value() }}</output>
    </div>
  `,
})(RepeatRuleHost)

class ButtonHost {
  readonly clicks = signal(0)
  readonly loading = signal(false)
  increment(): void { this.clicks.update(n => n + 1) }
  toggleLoading(): void { this.loading.update(v => !v) }
  reset(): void {
    this.clicks.set(0)
    this.loading.set(false)
  }
}
Component({
  standalone: true,
  imports: [UmButton],
  template: `
    <div style="display:grid;gap:0.75rem">
      <div style="display:flex;gap:0.5rem;flex-wrap:wrap;align-items:center">
        <um-btn type="button" color="primary" variant="solid" (click)="increment()">
          Save draft ({{ clicks() }})
        </um-btn>
        <um-btn type="button" color="secondary" variant="bordered" [loading]="loading()" (click)="toggleLoading()">
          {{ loading() ? 'Syncing' : 'Toggle loading' }}
        </um-btn>
        <um-btn type="button" color="default" variant="flat" (click)="reset()">
          Reset
        </um-btn>
      </div>
      <output aria-live="polite">
        Angular clicks: {{ clicks() }} · Loading: {{ loading() ? 'active' : 'idle' }}
      </output>
    </div>
  `,
})(ButtonHost)

class InputHost {
  readonly title = signal('Algorithms & Data Structures')
}
Component({
  standalone: true,
  imports: [UmInput],
  template: `
    <div style="display:grid;gap:0.75rem;max-inline-size:24rem">
      <um-inp
        label="Angular course title"
        placeholder="Enter a course title"
        description="Visible in the student syllabus."
        variant="bordered"
        [value]="title()"
        (valueChange)="title.set($event)"
        (clear)="title.set('')"
      />
      <output aria-live="polite">
        Value: {{ title() || 'empty' }} ({{ title().length }} chars)
      </output>
    </div>
  `,
})(InputHost)

class SelectHost {
  readonly options = campusOptions
  readonly campus = signal('kyiv')
  readonly campusLabel = signal(campusOptions[0]!.label)
  onSelect(event: { value: string; label: string }): void {
    this.campus.set(event.value)
    this.campusLabel.set(event.label)
  }
}
Component({
  standalone: true,
  imports: [UmSelect],
  template: `
    <div style="display:grid;gap:0.75rem;max-inline-size:22rem">
      <um-select
        label="Angular campus"
        placeholder="Choose a campus"
        variant="bordered"
        [options]="options"
        [value]="campus()"
        [clearable]="true"
        (selectionChange)="onSelect($event)"
      />
      <output aria-live="polite">
        Selected campus: {{ campus() ? campusLabel() + ' (' + campus() + ')' : 'none' }}
      </output>
    </div>
  `,
})(SelectHost)

class SwitchHost {
  readonly enabled = signal(true)
}
Component({
  standalone: true,
  imports: [UmSwitch],
  template: `
    <div style="display:grid;gap:0.75rem">
      <um-switch
        color="success"
        name="angularNotifications"
        [checked]="enabled()"
        (checkedChange)="enabled.set($event)"
      >
        Enable Angular course notifications
      </um-switch>
      <output aria-live="polite">
        Notifications: {{ enabled() ? 'enabled' : 'paused' }}
      </output>
    </div>
  `,
})(SwitchHost)

class TabsHost {
  readonly tabs = courseTabItems
  readonly activeTab = signal<string>(courseTabItems[0].id)
}
Component({
  standalone: true,
  imports: [UmTabs, UmTabList, UmTab, UmTabPanel],
  template: `
    <div style="display:grid;gap:0.75rem;inline-size:100%;max-inline-size:32rem">
      <um-tabs variant="underlined" color="primary">
        <um-tab-list ariaLabel="Angular course sections">
          @for (tab of tabs; track tab.id) {
            <um-tab [tabId]="tab.id" [selected]="activeTab() === tab.id" (click)="activeTab.set(tab.id)">
              {{ tab.label }}
            </um-tab>
          }
        </um-tab-list>
        @for (tab of tabs; track tab.id) {
          <um-tab-panel [tabId]="tab.id" [hidden]="activeTab() !== tab.id">
            <p style="margin:0.75rem 0 0">{{ tab.body }}</p>
          </um-tab-panel>
        }
      </um-tabs>
      <output aria-live="polite">Active Angular tab: {{ activeTab() }}</output>
    </div>
  `,
})(TabsHost)

class AccordionHost {
  readonly items = courseFaqItems
  readonly compact = signal(false)
}
Component({
  standalone: true,
  imports: [UmAccordion, UmAccordionItem, UmButton],
  template: `
    <div style="display:grid;gap:0.75rem;inline-size:100%;max-inline-size:32rem">
      <div>
        <um-btn type="button" size="sm" variant="bordered" (click)="compact.set(!compact())">
          {{ compact() ? 'Standard spacing' : 'Compact spacing' }}
        </um-btn>
      </div>
      <um-accordion variant="splitted" selectionMode="single" [compact]="compact()">
        @for (faq of items; track faq.key; let i = $index) {
          <um-accordion-item [title]="faq.title" [subtitle]="faq.subtitle" [defaultOpen]="i === 0">
            {{ faq.body }}
          </um-accordion-item>
        }
      </um-accordion>
      <output aria-live="polite">
        Angular accordion density: {{ compact() ? 'compact' : 'standard' }} ({{ items.length }} items)
      </output>
    </div>
  `,
})(AccordionHost)

class AlertHost {
  readonly tones = alertTones
  readonly toneIndex = signal(0)
  readonly dismissed = signal(false)
  selectTone(index: number): void {
    this.toneIndex.set(index)
    this.dismissed.set(false)
  }
}
Component({
  standalone: true,
  imports: [UmAlert, UmButton],
  template: `
    <div style="display:grid;gap:0.75rem;inline-size:100%;max-inline-size:34rem">
      <div style="display:flex;gap:0.5rem;flex-wrap:wrap">
        @for (item of tones; track item.color; let i = $index) {
          <um-btn
            type="button"
            size="sm"
            [color]="item.color"
            [variant]="i === toneIndex() ? 'solid' : 'bordered'"
            (click)="selectTone(i)"
          >
            {{ item.label }}
          </um-btn>
        }
      </div>
      @if (!dismissed()) {
        <um-alert
          [color]="tones[toneIndex()]!.color"
          variant="flat"
          [title]="tones[toneIndex()]!.title"
          [dismissible]="true"
          (dismiss)="dismissed.set(true)"
        >
          {{ tones[toneIndex()]!.body }}
        </um-alert>
      } @else {
        <div>
          <um-btn type="button" size="sm" variant="flat" (click)="dismissed.set(false)">
            Restore alert
          </um-btn>
        </div>
      }
      <output aria-live="polite">
        Angular alert: {{ dismissed() ? 'dismissed' : tones[toneIndex()]!.label + ' (' + tones[toneIndex()]!.title + ')' }}
      </output>
    </div>
  `,
})(AlertHost)

class BadgeHost {
  readonly tileStyle = tileStyle
  readonly unread = signal(3)
  increment(): void { this.unread.update(n => n + 1) }
}
Component({
  standalone: true,
  imports: [UmBadge, UmButton],
  template: `
    <div style="display:grid;gap:0.75rem">
      <div style="display:flex;gap:1.25rem;align-items:center;flex-wrap:wrap">
        <um-badge [content]="unread()" color="danger" [invisible]="unread() === 0">
          <um-btn type="button" variant="flat" (click)="increment()">Inbox</um-btn>
        </um-badge>
        <um-badge [dot]="true" color="success">
          <span [style]="tileStyle">Live status</span>
        </um-badge>
        <um-btn type="button" size="sm" variant="bordered" (click)="increment()">+1 unread</um-btn>
        <um-btn type="button" size="sm" variant="light" (click)="unread.set(0)">Mark read</um-btn>
      </div>
      <output aria-live="polite">Angular unread notifications: {{ unread() }}</output>
    </div>
  `,
})(BadgeHost)

class SliderHost {
  readonly hours = signal(8)
}
Component({
  standalone: true,
  imports: [UmSlider],
  template: `
    <div style="display:grid;gap:0.75rem;max-inline-size:24rem">
      <um-slider
        label="Angular study hours per week"
        [min]="1"
        [max]="20"
        [step]="1"
        color="primary"
        [showValue]="true"
        [value]="hours()"
        (valueChange)="hours.set($event)"
      />
      <output aria-live="polite">Target workload: {{ hours() }} hours/week</output>
    </div>
  `,
})(SliderHost)

class ProgressHost {
  readonly value = signal(60)
  readonly striped = signal(false)
  step(delta: number): void {
    this.value.update(v => Math.max(0, Math.min(100, v + delta)))
  }
}
Component({
  standalone: true,
  imports: [UmProgress, UmButton],
  template: `
    <div style="display:grid;gap:0.75rem;inline-size:100%;max-inline-size:28rem">
      <um-progress
        label="Angular course completion"
        [value]="value()"
        [color]="value() >= 100 ? 'success' : 'primary'"
        [striped]="striped()"
        [showValueLabel]="true"
      />
      <div style="display:flex;gap:0.5rem;flex-wrap:wrap">
        <um-btn type="button" size="sm" variant="bordered" (click)="step(-10)">-10%</um-btn>
        <um-btn type="button" size="sm" color="primary" variant="flat" (click)="step(10)">+10%</um-btn>
        <um-btn type="button" size="sm" variant="light" (click)="striped.set(!striped())">
          {{ striped() ? 'Solid bar' : 'Striped bar' }}
        </um-btn>
      </div>
      <output aria-live="polite">
        Angular progress: {{ value() }}% ({{ striped() ? 'striped' : 'solid' }})
      </output>
    </div>
  `,
})(ProgressHost)

class TextEditorHost {
  readonly ex = textEditorExample()
  readonly value = signal(this.ex.defaultValue)
}
Component({
  standalone: true,
  imports: [UmTextEditor],
  template: `
    <div style="display:grid;gap:0.75rem;inline-size:100%">
      <um-text-editor [label]="'Angular: ' + ex.label" name="ng-body" [value]="value()" [labels]="ex.labels" (valueChange)="value.set($event)" />
      <output>{{ ex.size(value()) }}</output>
    </div>
  `,
})(TextEditorHost)

class MarkdownEditorHost {
  readonly ex = markdownEditorExample()
  readonly value = signal(this.ex.defaultValue)
}
Component({
  standalone: true,
  imports: [UmMarkdownEditor],
  template: `
    <div style="display:grid;gap:0.75rem;inline-size:100%">
      <um-markdown-editor [label]="'Angular: ' + ex.label" name="ng-md" [value]="value()" [labels]="ex.labels" (valueChange)="value.set($event)" />
      <output>{{ ex.size(value()) }}</output>
    </div>
  `,
})(MarkdownEditorHost)

class CodeFieldHost {
  readonly ex = codeFieldExample()
  readonly value = signal(this.ex.invalidJson)
  diagnostics() { return this.ex.validateJson(this.value()) }
}
Component({
  standalone: true,
  imports: [UmCodeField],
  template: `
    <um-code-field [label]="'Angular: ' + ex.label" name="ng-code" language="json" [rows]="5" [value]="value()" [diagnostics]="diagnostics()" [labels]="ex.labels" (valueChange)="value.set($event)" />
  `,
})(CodeFieldHost)

class FormWizardHost {
  readonly ex = formWizardExample()
  readonly done = signal('')
  onComplete(values: FormWizardValues) { this.done.set(JSON.stringify(values)) }
}
Component({
  standalone: true,
  imports: [UmFormWizard],
  template: `
    <div style="display:grid;gap:0.75rem;inline-size:100%">
      <um-form-wizard [label]="'Angular: ' + ex.label" [steps]="ex.steps" [labels]="ex.labels" [validateStep]="ex.validateStep" draftKey="playground-ng-wizard" (complete)="onComplete($event)">
        <div data-wizard-step="student" style="display:grid;gap:0.5rem">
          <label>{{ ex.fields.fullName }} <input name="fullName" required /></label>
          <label>{{ ex.fields.email }} <input name="email" type="email" required /></label>
        </div>
        <div data-wizard-step="course" style="display:grid;gap:0.5rem">
          <label>{{ ex.fields.group }} <input name="group" required /></label>
        </div>
        <div data-wizard-step="notes" style="display:grid;gap:0.5rem">
          <label>{{ ex.fields.notes }} <textarea name="notes" rows="3"></textarea></label>
        </div>
      </um-form-wizard>
      @if (done()) { <output>{{ done() }}</output> }
    </div>
  `,
})(FormWizardHost)

const hosts: Record<CatalogKind, Type<unknown>> = {
  icons: IconsHost,
  button: ButtonHost,
  input: InputHost,
  select: SelectHost,
  switch: SwitchHost,
  tabs: TabsHost,
  accordion: AccordionHost,
  alert: AlertHost,
  badge: BadgeHost,
  slider: SliderHost,
  progress: ProgressHost,
  stack: StackHost,
  grid: GridHost,
  container: ContainerHost,
  'aspect-ratio': AspectRatioHost,
  timeline: TimelineHost,
  'key-value': KeyValueHost,
  banner: BannerHost,
  'floating-action': FloatingActionHost,
  'sidebar-nav': SidebarNavHost,
  calendar: CalendarHost,
  'color-picker': ColorPickerHost,
  'masked-input': MaskedInputHost,
  'signature-pad': SignaturePadHost,
  'phone-field': PhoneFieldHost,
  'money-field': MoneyFieldHost,
  'date-input': DateInputHost,
  'multi-autocomplete': MultiAutocompleteHost,
  'tree-select': TreeSelectHost,
  'tree-view': TreeViewHost,
  'transfer-list': TransferListHost,
  kanban: KanbanHost,
  'checkbox-group': CheckboxGroupHost,
  pagination: PaginationHost,
  'command-palette': CommandPaletteHost,
  hooks: HooksHost,
  carousel: CarouselHost,
  'diff-viewer': DiffViewerHost,
  'line-chart': LineChartHost,
  'bar-chart': BarChartHost,
  'area-chart': UmAreaChart,
  'combo-chart': UmComboChart,
  'small-multiples': UmSmallMultiples,
  'donut-chart': UmDonutChart,
  'product-tour': ProductTourHost,
  'feature-hint': FeatureHintHost,
  sparkline: UmSparkline,
  heatmap: UmHeatmap,
  'calendar-heatmap': UmCalendarHeatmap,
  histogram: UmHistogram,
  'scatter-chart': UmScatterChart,
  gauge: UmGauge,
  'funnel-chart': UmFunnelChart,
  treemap: UmTreemap,
  'radar-chart': UmRadarChart,
  'sankey-chart': UmSankeyChart,
  'candlestick-chart': UmCandlestickChart,
  'sunburst-chart': UmSunburstChart,
  'live-chart': UmLiveChart,
  'interactive-chart': UmInteractiveChart,
  'chat-message': ChatMessageHost,
  'file-viewer': FileViewerHost,
  'relative-time': RelativeTimeHost,
  countdown: CountdownHost,
  'count-up': CountUpHost,
  meter: MeterHost,
  'status-dot': StatusDotHost,
  'reaction-bar': ReactionBarHost,
  'result-page': ResultPageHost,
  'error-page': ErrorPageHost,
  'settings-list': SettingsListHost,
  watermark: WatermarkHost,
  'image-cropper': ImageCropperHost,
  'camera-capture': CameraCaptureHost,
  'voice-recorder': VoiceRecorderHost,
  'barcode-scanner': BarcodeScannerHost,
  'image-annotator': ImageAnnotatorHost,
  'natural-date-input': NaturalDateInputHost,
  ...angularAppNavigationHosts,
  ...angularFormBasicsHosts,
  'overflow-list': OverflowListHost,
  'container-visibility': ContainerVisibilityHost,
  'sticky-section': StickySectionHost,
  masonry: MasonryHost,
  'split-tabs': SplitTabsHost,
  'snap-row': SnapRowHost,
  'auto-hide-header': AutoHideHeaderHost,
  text: TextHost,
  heading: HeadingHost,
  'visually-hidden': VisuallyHiddenHost,
  'qr-code': QrCodeHost,
  'image-gallery': ImageGalleryHost,
  'image-compare': ImageCompareHost,
  'audio-player': AudioPlayerHost,
  'video-player': VideoPlayerHost,
  'org-chart': OrgChartHost,
  'flow-diagram': FlowDiagramHost,
  'comparison-table': ComparisonTableHost,
  'pivot-table': PivotTableHost,
  'virtual-table': VirtualTableHost,
  'context-menu': ContextMenuHost,
  menubar: MenubarHost,
  'hover-card': HoverCardHost,
  'range-slider': RangeSliderHost,
  'editable-text': EditableTextHost,
  splitter: SplitterHost,
  'rich-select': RichSelectHost,
  'comment-thread': CommentThreadHost,
  'activity-feed': ActivityFeedHost,
  'seat-map': SeatMapHost,
  'json-viewer': JsonViewerHost,
  'log-viewer': LogViewerHost,
  'code-block': CodeBlockHost,
  'markdown-viewer': MarkdownViewerHost,
  'formula-viewer': FormulaViewerHost,
  'expandable-text': ExpandableTextHost,
  'event-calendar': EventCalendarHost,
  timetable: TimetableHost,
  'agenda-list': AgendaListHost,
  'gantt-chart': GanttChartHost,
  'resource-planner': ResourcePlannerHost,
  'month-picker': MonthPickerHost,
  'week-picker': WeekPickerHost,
  'duration-field': DurationFieldHost,
  'working-hours': WorkingHoursHost,
  'repeat-rule': RepeatRuleHost,
  'confirm-popover': ConfirmPopoverHost,
  'selection-bar': SelectionBarHost,
  'unsaved-changes-bar': UnsavedChangesBarHost,
  'connection-bar': ConnectionBarHost,
  'shortcut-sheet': ShortcutSheetHost,
  'session-warning': SessionWarningHost,
  'cookie-consent': CookieConsentHost,
  'notification-center': NotificationCenterHost,
  'swipe-actions': SwipeActionsHost,
  'pull-to-refresh': PullToRefreshHost,
  'text-editor': TextEditorHost,
  'markdown-editor': MarkdownEditorHost,
  'code-field': CodeFieldHost,
  'form-wizard': FormWizardHost,
  'mention-field': MentionFieldHost,
  'filter-builder': FilterBuilderHost,
  'country-picker': CountryPickerHost,
  'language-picker': LanguagePickerHost,
  'time-zone-picker': TimeZonePickerHost,
  'currency-picker': CurrencyPickerHost,
  'emoji-picker': EmojiPickerHost,
}

export const angularKinds = Object.keys(hosts) as CatalogKind[]

const chartInputs: Partial<Record<CatalogKind, object>> = {
  'area-chart': trafficArea,
  'combo-chart': ordersCombo,
  'small-multiples': regionalMultiples,
  'donut-chart': workload,
  sparkline: { ...applications, dataTable: true },
  heatmap: roomLoad,
  'calendar-heatmap': libraryVisits,
  histogram: examScoresData,
  'scatter-chart': studyScatterData,
  gauge: serverLoadGaugeData,
  'funnel-chart': admissionsFunnelData,
  treemap: budgetTreemapData,
  'radar-chart': supplierRadarData,
  'sankey-chart': applicantFlowData,
  'candlestick-chart': sharePriceData,
  'sunburst-chart': universitySpendingData,
  'live-chart': apiLatencyLiveData,
  'interactive-chart': yearlyApplications,
}

export async function mount(container: HTMLElement, kind: CatalogKind): Promise<() => void> {
  const demo = getActiveDemoI18n()
  const app = await createApplication({
    providers: [
      provideZonelessChangeDetection(),
      provideUmI18n({ locale: demo.locale, direction: demo.direction, locales: demo.locales }),
    ],
  })
  keepWebElementsOut(app.injector)
  const host = document.createElement('div')
  container.append(host)
  let ref: ReturnType<typeof createComponent>
  try {
    ref = createComponent(hosts[kind], {
      environmentInjector: app.injector,
      hostElement: host,
    })
    for (const [name, value] of Object.entries(chartInputs[kind] ?? {})) ref.setInput(name, value)
    app.attachView(ref.hostView)
    app.tick()
  } catch (error) {
    app.destroy()
    container.replaceChildren()
    throw error
  }

  let destroyed = false
  return () => {
    if (destroyed) return
    destroyed = true
    ref.destroy()
    app.destroy()
    container.replaceChildren()
  }
}
