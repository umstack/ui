import '@umstack/web'
import type { CatalogKind } from './catalog-example-data'
import { SCREEN_NAMES } from './ready-screens-names'

export type PreviewCleanup = () => void
export type PreviewRenderer = (container: HTMLElement) => void | PreviewCleanup
export type PreviewLoader = () => Promise<PreviewRenderer>

export interface PreviewManager {
  hasPreview(slug: string): boolean
  renderPreview(slug: string, container: HTMLElement, onMounted?: () => void): boolean
  disposePreview(): void
}

function memoizeModule<T>(load: () => Promise<T>): () => Promise<T> {
  let cached: Promise<T> | undefined
  return () => {
    if (!cached) {
      cached = load().catch((error: unknown) => {
        cached = undefined
        throw error
      })
    }
    return cached
  }
}

export function createPreviewManager(loaders: Readonly<Record<string, PreviewLoader>>): PreviewManager {
  const resolved = new Map<string, PreviewRenderer>()
  const inflight = new Map<string, Promise<PreviewRenderer>>()
  let activeCleanup: PreviewCleanup | undefined
  let loadingContainer: HTMLElement | undefined
  let loadToken = 0

  function disposePreview() {
    loadToken++
    activeCleanup?.()
    activeCleanup = undefined
    if (loadingContainer) {
      loadingContainer.removeAttribute('aria-busy')
      loadingContainer = undefined
    }
  }

  function hasPreview(slug: string): boolean {
    return Object.hasOwn(loaders, slug)
  }

  function renderPreview(slug: string, container: HTMLElement, onMounted?: () => void): boolean {
    disposePreview()
    if (!Object.hasOwn(loaders, slug)) return false

    const cached = resolved.get(slug)
    if (cached) {
      const cleanup = cached(container)
      activeCleanup = typeof cleanup === 'function' ? cleanup : undefined
      onMounted?.()
      return true
    }

    const token = loadToken
    loadingContainer = container
    container.setAttribute('aria-busy', 'true')

    let pending = inflight.get(slug)
    if (!pending) {
      pending = loaders[slug]!().then(
        (renderer) => {
          resolved.set(slug, renderer)
          inflight.delete(slug)
          return renderer
        },
        (error: unknown) => {
          inflight.delete(slug)
          throw error
        },
      )
      inflight.set(slug, pending)
    }

    void pending.then(
      (renderer) => {
        if (token !== loadToken) return
        if (loadingContainer === container) {
          container.removeAttribute('aria-busy')
          loadingContainer = undefined
        }
        const cleanup = renderer(container)
        if (token !== loadToken) {
          if (typeof cleanup === 'function') cleanup()
          return
        }
        activeCleanup = typeof cleanup === 'function' ? cleanup : undefined
        onMounted?.()
      },
      () => {
        if (token !== loadToken) return
        if (loadingContainer === container) {
          container.removeAttribute('aria-busy')
          loadingContainer = undefined
        }
      },
    )

    return true
  }

  return { hasPreview, renderPreview, disposePreview }
}

/* ── Lazy module chunk loaders ────────────────── */

const loadFrameworkApplication = memoizeModule(() => import('./framework-application-components'))
const loadFrameworkCatalog = memoizeModule(() => import('./framework-catalog'))
const loadFrameworkDialogs = memoizeModule(() => import('./framework-dialogs'))

const loadWorkflow = memoizeModule(() => import('./workflow-example'))
const loadSettingsShowcase = memoizeModule(() => import('./settings-showcase'))
const loadDashboardShowcase = memoizeModule(() => import('./dashboard-showcase'))
const loadWorkbenchShowcase = memoizeModule(() => import('./workbench-showcase'))
const loadUmsystem = memoizeModule(() => import('./umsystem-examples'))
const loadFileViewer = memoizeModule(() => import('./file-viewer-previews'))
const loadLayout = memoizeModule(() => import('./layout-previews'))
const loadCharts = memoizeModule(() => import('./chart-previews'))
const loadSmallCharts = memoizeModule(() => import('./small-chart-previews'))
const loadHooks = memoizeModule(() => import('./hooks-preview'))
const loadProductTour = memoizeModule(() => import('./product-tour-previews'))
const loadChatMessage = memoizeModule(() => import('./chat-message-previews'))
const loadActions = memoizeModule(() => import('./action-previews'))
const loadForms = memoizeModule(() => import('./form-previews'))
const loadMaskedInput = memoizeModule(() => import('./masked-input-previews'))
const loadSignaturePad = memoizeModule(() => import('./signature-pad-previews'))
const loadPhoneField = memoizeModule(() => import('./phone-field-previews'))
const loadMoneyField = memoizeModule(() => import('./money-field-previews'))
const loadAutocomplete = memoizeModule(() => import('./autocomplete-previews'))
const loadDates = memoizeModule(() => import('./date-previews'))
const loadDataDisplay = memoizeModule(() => import('./data-display-previews'))
const loadCollection = memoizeModule(() => import('./collection-previews'))
const loadTreeSelect = memoizeModule(() => import('./tree-select-previews'))
const loadKanban = memoizeModule(() => import('./kanban-previews'))
const loadDiffViewer = memoizeModule(() => import('./diff-viewer-previews'))
const loadFeedback = memoizeModule(() => import('./feedback-previews'))
const loadNavigation = memoizeModule(() => import('./navigation-previews'))
const loadOverlay = memoizeModule(() => import('./overlay-previews'))
const loadTransferList = memoizeModule(() => import('./transfer-list-previews'))
const loadChartsBars = memoizeModule(() => import('./charts-bars-previews'))
const loadBrowserFeatures = memoizeModule(() => import('./browser-features-previews'))
const loadLanguages = memoizeModule(() => import('./languages-previews'))
const loadThemes = memoizeModule(() => import('./themes-previews'))
const loadLayoutGroup = memoizeModule(() => import('./layout-group-previews'))
const loadMediaViewers = memoizeModule(() => import('./media-viewers-previews'))
const loadFrameworks = memoizeModule(() => import('./frameworks-previews'))
const loadAreaControls = memoizeModule(() => import('./area-controls-previews'))
const loadRichSelectAndVirtualTable = memoizeModule(() => import('./rich-select-and-virtual-table-previews'))
const loadDiagramsAndTables = memoizeModule(() => import('./diagrams-and-tables-previews'))
const loadCodeAndText = memoizeModule(() => import('./code-and-text-previews'))
const loadSchedules = memoizeModule(() => import('./schedules-previews'))
const loadDateFields = memoizeModule(() => import('./date-fields-previews'))
const loadSmallDisplay = memoizeModule(() => import('./small-display-previews'))
const loadAppNavigation = memoizeModule(() => import('./app-navigation-previews'))
const loadChartsShapes = memoizeModule(() => import('./charts-shapes-previews'))
const loadFormBasics = memoizeModule(() => import('./form-basics-previews'))
const loadMediaFields = memoizeModule(() => import('./media-fields-previews'))
const loadOverlays = memoizeModule(() => import('./overlays-previews'))
const loadWizardAndEditors = memoizeModule(() => import('./wizard-and-editors-previews'))
const loadQuality = memoizeModule(() => import('./quality-previews'))
const loadPickers = memoizeModule(() => import('./pickers-previews'))
const loadLocalePreview = memoizeModule(() => import('./locale-preview'))
const loadReadyScreens = memoizeModule(() => import('./ready-screens-previews'))
const loadInteractionHooks = memoizeModule(() => import('./interaction-hooks-previews'))

/** The hooks page shows the media hooks and the interaction hooks below each other. */
async function loadAllHooks(): Promise<{ hooksPreview: PreviewRenderer }> {
  const [{ hooksPreview }, { interactionHooksPreview }] = await Promise.all([loadHooks(), loadInteractionHooks()])
  return {
    hooksPreview(container) {
      const stopBase = hooksPreview(container)
      const extra = document.createElement('div')
      container.append(extra)
      const stopInteraction = interactionHooksPreview(extra)
      return () => {
        stopInteraction()
        stopBase()
      }
    },
  }
}

function lazyCatalog<M>(
  loadModule: () => Promise<M>,
  pick: (mod: M) => PreviewRenderer,
  kind: CatalogKind,
): PreviewLoader {
  return async () => {
    const [{ withCatalogPreview }, mod] = await Promise.all([loadFrameworkCatalog(), loadModule()])
    return withCatalogPreview(pick(mod), kind)
  }
}

function lazyFramework<M>(
  loadModule: () => Promise<M>,
  pick: (mod: M) => PreviewRenderer,
  kind: string,
): PreviewLoader {
  return async () => {
    const [{ withFrameworkPreview }, mod] = await Promise.all([loadFrameworkApplication(), loadModule()])
    return withFrameworkPreview(pick(mod), kind)
  }
}

function lazyDialog<M>(
  loadModule: () => Promise<M>,
  pick: (mod: M) => (container: HTMLElement) => () => void,
  kind: 'modal' | 'drawer' | 'alert-dialog',
): PreviewLoader {
  return async () => {
    const [{ withDialogFrameworkPreview }, mod] = await Promise.all([loadFrameworkDialogs(), loadModule()])
    return withDialogFrameworkPreview(pick(mod), kind)
  }
}

/* ── Preview registry ─────────────────────────── */

const previewLoaders: Record<string, PreviewLoader> = {
  'umsystem-workflow': () => loadWorkflow().then((m) => m.workflowPreview),
  'settings-showcase': () => loadSettingsShowcase().then((m) => m.settingsShowcasePreview),
  'dashboard-showcase': () => loadDashboardShowcase().then((m) => m.dashboardShowcasePreview),
  'data-workbench': () => loadWorkbenchShowcase().then((m) => m.workbenchShowcasePreview),
  'copy-button': lazyFramework(loadUmsystem, (m) => m.copyButtonPreview, 'copy-button'),
  'empty-state': lazyFramework(loadUmsystem, (m) => m.emptyStatePreview, 'empty-state'),
  'search-input': lazyFramework(loadUmsystem, (m) => m.searchInputPreview, 'search-input'),
  stat: lazyFramework(loadUmsystem, (m) => m.statPreview, 'stat'),
  stepper: lazyFramework(loadUmsystem, (m) => m.stepperPreview, 'stepper'),
  'nav-link': lazyFramework(loadUmsystem, (m) => m.navLinkPreview, 'nav-link'),
  autocomplete: () => loadAutocomplete().then((m) => m.autocompletePreview),
  'multi-autocomplete': lazyCatalog(loadAutocomplete, (m) => m.multiAutocompletePreview, 'multi-autocomplete'),
  calendar: lazyCatalog(loadDates, (m) => m.calendarPreview, 'calendar'),
  'color-picker': lazyCatalog(loadForms, (m) => m.colorPickerPreview, 'color-picker'),
  'masked-input': lazyCatalog(loadMaskedInput, (m) => m.maskedInputPreview, 'masked-input'),
  'signature-pad': lazyCatalog(loadSignaturePad, (m) => m.signaturePadPreview, 'signature-pad'),
  'tree-select': lazyCatalog(loadTreeSelect, (m) => m.treeSelectPreview, 'tree-select'),
  'phone-field': lazyCatalog(loadPhoneField, (m) => m.phoneFieldPreview, 'phone-field'),
  'money-field': lazyCatalog(loadMoneyField, (m) => m.moneyFieldPreview, 'money-field'),
  'date-input': lazyCatalog(loadDates, (m) => m.dateInputPreview, 'date-input'),
  'checkbox-group': lazyCatalog(loadForms, (m) => m.checkboxGroupPreview, 'checkbox-group'),
  pagination: lazyCatalog(loadNavigation, (m) => m.paginationPreview, 'pagination'),
  form: () => loadForms().then((m) => m.formPreview),
  button: lazyCatalog(loadActions, (m) => m.buttonPreview, 'button'),
  input: lazyCatalog(loadForms, (m) => m.inputPreview, 'input'),
  textarea: () => loadForms().then((m) => m.textareaPreview),
  checkbox: () => loadForms().then((m) => m.checkboxPreview),
  radio: () => loadForms().then((m) => m.radioPreview),
  switch: lazyCatalog(loadForms, (m) => m.switchPreview, 'switch'),
  select: lazyCatalog(loadForms, (m) => m.selectPreview, 'select'),
  'number-input': () => loadForms().then((m) => m.numberInputPreview),
  slider: lazyCatalog(loadForms, (m) => m.sliderPreview, 'slider'),
  'toggle-button': () => loadForms().then((m) => m.toggleButtonPreview),
  'input-otp': () => loadForms().then((m) => m.inputOtpPreview),
  card: () => loadDataDisplay().then((m) => m.cardPreview),
  avatar: () => loadDataDisplay().then((m) => m.avatarPreview),
  user: () => loadDataDisplay().then((m) => m.userPreview),
  badge: lazyCatalog(loadDataDisplay, (m) => m.badgePreview, 'badge'),
  chip: () => loadDataDisplay().then((m) => m.chipPreview),
  table: () => loadDataDisplay().then((m) => m.tablePreview),
  divider: () => loadLayout().then((m) => m.dividerPreview),
  skeleton: () => loadFeedback().then((m) => m.skeletonPreview),
  code: () => loadDataDisplay().then((m) => m.codePreview),
  kbd: () => loadDataDisplay().then((m) => m.kbdPreview),
  snippet: () => loadDataDisplay().then((m) => m.snippetPreview),
  image: () => loadDataDisplay().then((m) => m.imagePreview),
  tabs: lazyCatalog(loadNavigation, (m) => m.tabsPreview, 'tabs'),
  accordion: lazyCatalog(loadNavigation, (m) => m.accordionPreview, 'accordion'),
  breadcrumb: lazyCatalog(loadNavigation, (m) => m.breadcrumbPreview, 'breadcrumb'),
  navbar: () => loadNavigation().then((m) => m.navbarPreview),
  link: () => loadNavigation().then((m) => m.linkPreview),
  alert: lazyCatalog(loadFeedback, (m) => m.alertPreview, 'alert'),
  spinner: () => loadFeedback().then((m) => m.spinnerPreview),
  progress: lazyCatalog(loadFeedback, (m) => m.progressPreview, 'progress'),
  'progress-circle': () => loadFeedback().then((m) => m.progressCirclePreview),
  modal: lazyDialog(loadOverlay, (m) => m.modalPreview, 'modal'),
  'alert-dialog': lazyDialog(loadOverlay, (m) => m.alertDialogPreview, 'alert-dialog'),
  drawer: lazyDialog(loadOverlay, (m) => m.drawerPreview, 'drawer'),
  'command-palette': lazyCatalog(loadOverlay, (m) => m.commandPalettePreview, 'command-palette'),
  popover: () => loadOverlay().then((m) => m.popoverPreview),
  tooltip: () => loadOverlay().then((m) => m.tooltipPreview),
  dropdown: () => loadOverlay().then((m) => m.dropdownPreview),
  'icon-button': () => loadActions().then((m) => m.iconButtonPreview),
  toast: () => loadFeedback().then((m) => m.toastPreview),
  toggle: () => loadActions().then((m) => m.togglePreview),
  'button-group': () => loadActions().then((m) => m.buttonGroupPreview),
  'date-picker': () => loadDates().then((m) => m.datePickerPreview),
  'file-upload': () => loadForms().then((m) => m.fileUploadPreview),
  spacer: () => loadLayout().then((m) => m.spacerPreview),
  list: () => loadCollection().then((m) => m.listPreview),
  menu: () => loadCollection().then((m) => m.menuPreview),
  'tree-view': lazyCatalog(loadCollection, (m) => m.treeViewPreview, 'tree-view'),
  'transfer-list': lazyCatalog(loadTransferList, (m) => m.transferListPreview, 'transfer-list'),
  kanban: lazyCatalog(loadKanban, (m) => m.kanbanPreview, 'kanban'),
  'scroll-area': () => loadLayout().then((m) => m.scrollAreaPreview),
  stack: lazyCatalog(loadLayout, (m) => m.stackPreview, 'stack'),
  grid: lazyCatalog(loadLayout, (m) => m.gridPreview, 'grid'),
  container: lazyCatalog(loadLayout, (m) => m.containerPreview, 'container'),
  'aspect-ratio': lazyCatalog(loadLayout, (m) => m.aspectRatioPreview, 'aspect-ratio'),
  timeline: lazyCatalog(loadLayout, (m) => m.timelinePreview, 'timeline'),
  'key-value': lazyCatalog(loadLayout, (m) => m.keyValuePreview, 'key-value'),
  banner: lazyCatalog(loadLayout, (m) => m.bannerPreview, 'banner'),
  'sidebar-nav': lazyCatalog(loadLayout, (m) => m.sidebarNavPreview, 'sidebar-nav'),
  'floating-action': lazyCatalog(loadLayout, (m) => m.floatingActionPreview, 'floating-action'),
  'line-chart': lazyCatalog(loadCharts, (m) => m.lineChartPreview, 'line-chart'),
  'bar-chart': lazyCatalog(loadCharts, (m) => m.barChartPreview, 'bar-chart'),
  'donut-chart': lazyCatalog(loadCharts, (m) => m.donutChartPreview, 'donut-chart'),
  sparkline: lazyCatalog(loadSmallCharts, (m) => m.sparklinePreview, 'sparkline'),
  heatmap: lazyCatalog(loadSmallCharts, (m) => m.heatmapPreview, 'heatmap'),
  'calendar-heatmap': lazyCatalog(loadSmallCharts, (m) => m.calendarHeatmapPreview, 'calendar-heatmap'),
  tag: () => loadLayout().then((m) => m.tagPreview),
  counter: () => loadLayout().then((m) => m.counterPreview),
  hooks: lazyCatalog(loadAllHooks, (m) => m.hooksPreview, 'hooks'),
  carousel: lazyCatalog(loadLayout, (m) => m.carouselPreview, 'carousel'),
  'product-tour': lazyCatalog(loadProductTour, (m) => m.productTourPreview, 'product-tour'),
  'feature-hint': lazyCatalog(loadProductTour, (m) => m.featureHintPreview, 'feature-hint'),
  'chat-message': lazyCatalog(loadChatMessage, (m) => m.chatMessagePreview, 'chat-message'),
  'diff-viewer': lazyCatalog(loadDiffViewer, (m) => m.diffViewerPreview, 'diff-viewer'),
  'file-viewer': lazyCatalog(loadFileViewer, (m) => m.fileViewerPreview, 'file-viewer'),
  'area-chart': lazyCatalog(loadChartsBars, (m) => m.areaChartPreview, 'area-chart'),
  'combo-chart': lazyCatalog(loadChartsBars, (m) => m.comboChartPreview, 'combo-chart'),
  'small-multiples': lazyCatalog(loadChartsBars, (m) => m.smallMultiplesPreview, 'small-multiples'),
  'browser-features': () => loadBrowserFeatures().then((m) => m.browserFeaturesPreview),
  'natural-date-input': lazyCatalog(loadLanguages, (m) => m.naturalDateInputPreview, 'natural-date-input'),
  languages: () => loadLanguages().then((m) => m.languagesPreview),
  density: () => loadThemes().then((m) => m.densityPreview),
  'motion-tokens': () => loadThemes().then((m) => m.motionTokensPreview),
  'chart-colorblind': () => loadThemes().then((m) => m.chartColorblindPreview),
  icons: lazyCatalog(loadThemes, (m) => m.iconsPreview, 'icons'),
  'native-tokens': () => loadThemes().then((m) => m.nativeTokensPreview),
  'email-styles': () => loadThemes().then((m) => m.emailStylesPreview),
  'overflow-list': lazyCatalog(loadLayoutGroup, (m) => m.overflowListPreview, 'overflow-list'),
  'container-visibility': lazyCatalog(loadLayoutGroup, (m) => m.containerVisibilityPreview, 'container-visibility'),
  'sticky-section': lazyCatalog(loadLayoutGroup, (m) => m.stickySectionPreview, 'sticky-section'),
  masonry: lazyCatalog(loadLayoutGroup, (m) => m.masonryPreview, 'masonry'),
  'split-tabs': lazyCatalog(loadLayoutGroup, (m) => m.splitTabsPreview, 'split-tabs'),
  'snap-row': lazyCatalog(loadLayoutGroup, (m) => m.snapRowPreview, 'snap-row'),
  'auto-hide-header': lazyCatalog(loadLayoutGroup, (m) => m.autoHideHeaderPreview, 'auto-hide-header'),
  text: lazyCatalog(loadLayoutGroup, (m) => m.textPreview, 'text'),
  heading: lazyCatalog(loadLayoutGroup, (m) => m.headingPreview, 'heading'),
  'visually-hidden': lazyCatalog(loadLayoutGroup, (m) => m.visuallyHiddenPreview, 'visually-hidden'),
  'qr-code': lazyCatalog(loadMediaViewers, (m) => m.qrCodePreview, 'qr-code'),
  'image-gallery': lazyCatalog(loadMediaViewers, (m) => m.imageGalleryPreview, 'image-gallery'),
  'image-compare': lazyCatalog(loadMediaViewers, (m) => m.imageComparePreview, 'image-compare'),
  'audio-player': lazyCatalog(loadMediaViewers, (m) => m.audioPlayerPreview, 'audio-player'),
  'video-player': lazyCatalog(loadMediaViewers, (m) => m.videoPlayerPreview, 'video-player'),
  'nextjs-guide': () => loadFrameworks().then((m) => m.nextjsGuidePreview),
  'nuxt-module': () => loadFrameworks().then((m) => m.nuxtModulePreview),
  'sveltekit-guide': () => loadFrameworks().then((m) => m.sveltekitGuidePreview),
  'angular-ng-add': () => loadFrameworks().then((m) => m.angularNgAddPreview),
  'aspnet-razor-guide': () => loadFrameworks().then((m) => m.aspnetRazorGuidePreview),
  'astro-guide': () => loadFrameworks().then((m) => m.astroGuidePreview),
  'cdn-standalone': () => loadFrameworks().then((m) => m.cdnStandalonePreview),
  'tanstack-form-recipe': () => loadFrameworks().then((m) => m.tanstackFormRecipePreview),
  'angular-signal-forms-recipe': () => loadFrameworks().then((m) => m.angularSignalFormsRecipePreview),
  'html-form-participation': () => loadFrameworks().then((m) => m.htmlFormParticipationPreview),
  'org-chart': lazyCatalog(loadDiagramsAndTables, (m) => m.orgChartPreview, 'org-chart'),
  'flow-diagram': lazyCatalog(loadDiagramsAndTables, (m) => m.flowDiagramPreview, 'flow-diagram'),
  'comparison-table': lazyCatalog(loadDiagramsAndTables, (m) => m.comparisonTablePreview, 'comparison-table'),
  'pivot-table': lazyCatalog(loadDiagramsAndTables, (m) => m.pivotTablePreview, 'pivot-table'),
  'context-menu': lazyCatalog(loadAreaControls, (m) => m.contextMenuPreview, 'context-menu'),
  menubar: lazyCatalog(loadAreaControls, (m) => m.menubarPreview, 'menubar'),
  'hover-card': lazyCatalog(loadAreaControls, (m) => m.hoverCardPreview, 'hover-card'),
  'range-slider': lazyCatalog(loadAreaControls, (m) => m.rangeSliderPreview, 'range-slider'),
  'editable-text': lazyCatalog(loadAreaControls, (m) => m.editableTextPreview, 'editable-text'),
  splitter: lazyCatalog(loadAreaControls, (m) => m.splitterPreview, 'splitter'),
  'virtual-table': lazyCatalog(loadRichSelectAndVirtualTable, (m) => m.virtualTablePreview, 'virtual-table'),
  'rich-select': lazyCatalog(loadRichSelectAndVirtualTable, (m) => m.richSelectPreview, 'rich-select'),
  'comment-thread': lazyCatalog(loadDiagramsAndTables, (m) => m.commentThreadPreview, 'comment-thread'),
  'activity-feed': lazyCatalog(loadDiagramsAndTables, (m) => m.activityFeedPreview, 'activity-feed'),
  'seat-map': lazyCatalog(loadDiagramsAndTables, (m) => m.seatMapPreview, 'seat-map'),
  'json-viewer': lazyCatalog(loadCodeAndText, (m) => m.jsonViewerPreview, 'json-viewer'),
  'log-viewer': lazyCatalog(loadCodeAndText, (m) => m.logViewerPreview, 'log-viewer'),
  'code-block': lazyCatalog(loadCodeAndText, (m) => m.codeBlockPreview, 'code-block'),
  'markdown-viewer': lazyCatalog(loadCodeAndText, (m) => m.markdownViewerPreview, 'markdown-viewer'),
  'formula-viewer': lazyCatalog(loadCodeAndText, (m) => m.formulaViewerPreview, 'formula-viewer'),
  'expandable-text': lazyCatalog(loadCodeAndText, (m) => m.expandableTextPreview, 'expandable-text'),
  'event-calendar': lazyCatalog(loadSchedules, (m) => m.eventCalendarPreview, 'event-calendar'),
  timetable: lazyCatalog(loadSchedules, (m) => m.timetablePreview, 'timetable'),
  'agenda-list': lazyCatalog(loadSchedules, (m) => m.agendaListPreview, 'agenda-list'),
  'gantt-chart': lazyCatalog(loadSchedules, (m) => m.ganttChartPreview, 'gantt-chart'),
  'resource-planner': lazyCatalog(loadSchedules, (m) => m.resourcePlannerPreview, 'resource-planner'),
  'month-picker': lazyCatalog(loadDateFields, (m) => m.monthPickerPreview, 'month-picker'),
  'week-picker': lazyCatalog(loadDateFields, (m) => m.weekPickerPreview, 'week-picker'),
  'duration-field': lazyCatalog(loadDateFields, (m) => m.durationFieldPreview, 'duration-field'),
  'working-hours': lazyCatalog(loadDateFields, (m) => m.workingHoursPreview, 'working-hours'),
  'repeat-rule': lazyCatalog(loadDateFields, (m) => m.repeatRulePreview, 'repeat-rule'),
  'relative-time': lazyCatalog(loadSmallDisplay, (m) => m.relativeTimePreview, 'relative-time'),
  countdown: lazyCatalog(loadSmallDisplay, (m) => m.countdownPreview, 'countdown'),
  'count-up': lazyCatalog(loadSmallDisplay, (m) => m.countUpPreview, 'count-up'),
  meter: lazyCatalog(loadSmallDisplay, (m) => m.meterPreview, 'meter'),
  'status-dot': lazyCatalog(loadSmallDisplay, (m) => m.statusDotPreview, 'status-dot'),
  'reaction-bar': lazyCatalog(loadSmallDisplay, (m) => m.reactionBarPreview, 'reaction-bar'),
  'result-page': lazyCatalog(loadSmallDisplay, (m) => m.resultPagePreview, 'result-page'),
  'error-page': lazyCatalog(loadSmallDisplay, (m) => m.errorPagePreview, 'error-page'),
  'settings-list': lazyCatalog(loadSmallDisplay, (m) => m.settingsListPreview, 'settings-list'),
  watermark: lazyCatalog(loadSmallDisplay, (m) => m.watermarkPreview, 'watermark'),
  'app-frame': lazyCatalog(loadAppNavigation, (m) => m.appFramePreview, 'app-frame'),
  'bottom-nav': lazyCatalog(loadAppNavigation, (m) => m.bottomNavPreview, 'bottom-nav'),
  'tab-bar': lazyCatalog(loadAppNavigation, (m) => m.tabBarPreview, 'tab-bar'),
  'table-of-contents': lazyCatalog(loadAppNavigation, (m) => m.tableOfContentsPreview, 'table-of-contents'),
  'page-header': lazyCatalog(loadAppNavigation, (m) => m.pageHeaderPreview, 'page-header'),
  'account-switcher': lazyCatalog(loadAppNavigation, (m) => m.accountSwitcherPreview, 'account-switcher'),
  'navigation-progress': lazyCatalog(loadAppNavigation, (m) => m.navigationProgressPreview, 'navigation-progress'),
  'mega-menu': lazyCatalog(loadAppNavigation, (m) => m.megaMenuPreview, 'mega-menu'),
  'help-panel': lazyCatalog(loadAppNavigation, (m) => m.helpPanelPreview, 'help-panel'),
  histogram: lazyCatalog(loadChartsShapes, (m) => m.histogramPreview, 'histogram'),
  'scatter-chart': lazyCatalog(loadChartsShapes, (m) => m.scatterChartPreview, 'scatter-chart'),
  gauge: lazyCatalog(loadChartsShapes, (m) => m.gaugePreview, 'gauge'),
  'funnel-chart': lazyCatalog(loadChartsShapes, (m) => m.funnelChartPreview, 'funnel-chart'),
  treemap: lazyCatalog(loadChartsShapes, (m) => m.treemapPreview, 'treemap'),
  'radar-chart': lazyCatalog(loadChartsShapes, (m) => m.radarChartPreview, 'radar-chart'),
  'sankey-chart': lazyCatalog(loadChartsShapes, (m) => m.sankeyChartPreview, 'sankey-chart'),
  'candlestick-chart': lazyCatalog(loadChartsShapes, (m) => m.candlestickChartPreview, 'candlestick-chart'),
  'sunburst-chart': lazyCatalog(loadChartsShapes, (m) => m.sunburstChartPreview, 'sunburst-chart'),
  'live-chart': lazyCatalog(loadChartsShapes, (m) => m.liveChartPreview, 'live-chart'),
  'interactive-chart': lazyCatalog(loadChartsShapes, (m) => m.interactiveChartPreview, 'interactive-chart'),
  'chart-zoom': () => loadChartsShapes().then((m) => m.chartZoomPreview),
  'chart-export': () => loadChartsShapes().then((m) => m.chartExportPreview),
  'tag-input': lazyCatalog(loadFormBasics, (m) => m.tagInputPreview, 'tag-input'),
  'repeatable-rows': lazyCatalog(loadFormBasics, (m) => m.repeatableRowsPreview, 'repeatable-rows'),
  'cascading-select': lazyCatalog(loadFormBasics, (m) => m.cascadingSelectPreview, 'cascading-select'),
  'password-field': lazyCatalog(loadFormBasics, (m) => m.passwordFieldPreview, 'password-field'),
  'choice-cards': lazyCatalog(loadFormBasics, (m) => m.choiceCardsPreview, 'choice-cards'),
  'survey-grid': lazyCatalog(loadFormBasics, (m) => m.surveyGridPreview, 'survey-grid'),
  rating: lazyCatalog(loadFormBasics, (m) => m.ratingPreview, 'rating'),
  'unit-field': lazyCatalog(loadFormBasics, (m) => m.unitFieldPreview, 'unit-field'),
  'ukrainian-name-field': lazyCatalog(loadFormBasics, (m) => m.ukrainianNameFieldPreview, 'ukrainian-name-field'),
  'address-field': lazyCatalog(loadFormBasics, (m) => m.addressFieldPreview, 'address-field'),
  'consent-field': lazyCatalog(loadFormBasics, (m) => m.consentFieldPreview, 'consent-field'),
  'slug-field': lazyCatalog(loadFormBasics, (m) => m.slugFieldPreview, 'slug-field'),
  'image-cropper': lazyCatalog(loadMediaFields, (m) => m.imageCropperPreview, 'image-cropper'),
  'camera-capture': lazyCatalog(loadMediaFields, (m) => m.cameraCapturePreview, 'camera-capture'),
  'voice-recorder': lazyCatalog(loadMediaFields, (m) => m.voiceRecorderPreview, 'voice-recorder'),
  'barcode-scanner': lazyCatalog(loadMediaFields, (m) => m.barcodeScannerPreview, 'barcode-scanner'),
  'image-annotator': lazyCatalog(loadMediaFields, (m) => m.imageAnnotatorPreview, 'image-annotator'),
  'confirm-popover': lazyCatalog(loadOverlays, (m) => m.confirmPopoverPreview, 'confirm-popover'),
  'selection-bar': lazyCatalog(loadOverlays, (m) => m.selectionBarPreview, 'selection-bar'),
  'unsaved-changes-bar': lazyCatalog(loadOverlays, (m) => m.unsavedChangesBarPreview, 'unsaved-changes-bar'),
  'connection-bar': lazyCatalog(loadOverlays, (m) => m.connectionBarPreview, 'connection-bar'),
  'shortcut-sheet': lazyCatalog(loadOverlays, (m) => m.shortcutSheetPreview, 'shortcut-sheet'),
  'session-warning': lazyCatalog(loadOverlays, (m) => m.sessionWarningPreview, 'session-warning'),
  'cookie-consent': lazyCatalog(loadOverlays, (m) => m.cookieConsentPreview, 'cookie-consent'),
  'notification-center': lazyCatalog(loadOverlays, (m) => m.notificationCenterPreview, 'notification-center'),
  'swipe-actions': lazyCatalog(loadOverlays, (m) => m.swipeActionsPreview, 'swipe-actions'),
  'pull-to-refresh': lazyCatalog(loadOverlays, (m) => m.pullToRefreshPreview, 'pull-to-refresh'),
  'text-editor': lazyCatalog(loadWizardAndEditors, (m) => m.textEditorPreview, 'text-editor'),
  'markdown-editor': lazyCatalog(loadWizardAndEditors, (m) => m.markdownEditorPreview, 'markdown-editor'),
  'code-field': lazyCatalog(loadWizardAndEditors, (m) => m.codeFieldPreview, 'code-field'),
  'form-wizard': lazyCatalog(loadWizardAndEditors, (m) => m.formWizardPreview, 'form-wizard'),
  'testing-helpers': () => loadQuality().then((m) => m.testingHelpersPreview),
  'list-benchmark': () => loadQuality().then((m) => m.listBenchmarkPreview),
  'mention-field': lazyCatalog(loadPickers, (m) => m.mentionFieldPreview, 'mention-field'),
  'filter-builder': lazyCatalog(loadPickers, (m) => m.filterBuilderPreview, 'filter-builder'),
  'country-picker': lazyCatalog(loadPickers, (m) => m.countryPickerPreview, 'country-picker'),
  'language-picker': lazyCatalog(loadPickers, (m) => m.languagePickerPreview, 'language-picker'),
  'time-zone-picker': lazyCatalog(loadPickers, (m) => m.timeZonePickerPreview, 'time-zone-picker'),
  'currency-picker': lazyCatalog(loadPickers, (m) => m.currencyPickerPreview, 'currency-picker'),
  'emoji-picker': lazyCatalog(loadPickers, (m) => m.emojiPickerPreview, 'emoji-picker'),
  locale: () => loadLocalePreview().then((m) => m.localePreview),
  ...Object.fromEntries(SCREEN_NAMES.map((name): [string, PreviewLoader] => [
    `screen-${name}`,
    () => loadReadyScreens().then((m) => m.readyScreenPreviews[`screen-${name}`]!),
  ])),
}

const defaultManager = createPreviewManager(previewLoaders)

export function disposePreview() {
  defaultManager.disposePreview()
}

export function renderPreview(slug: string, container: HTMLElement, onMounted?: () => void): boolean {
  return defaultManager.renderPreview(slug, container, onMounted)
}

export function hasPreview(slug: string): boolean {
  return defaultManager.hasPreview(slug)
}
