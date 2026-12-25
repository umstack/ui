import { withFrameworkPreview } from './framework-application-components'
import { withCatalogPreview } from './framework-catalog'
import { withDialogFrameworkPreview } from './framework-dialogs'
import '@umstack/web'
import { workflowPreview } from './workflow-example'
import { copyButtonPreview, emptyStatePreview, navLinkPreview, searchInputPreview, statPreview, stepperPreview } from './umsystem-examples'
import { fileViewerPreview } from './file-viewer-previews'
import {
  audioPlayerPreview,
  imageComparePreview,
  imageGalleryPreview,
  qrCodePreview,
  videoPlayerPreview,
} from './media-viewers-previews'
import {
  activityFeedPreview,
  commentThreadPreview,
  comparisonTablePreview,
  flowDiagramPreview,
  orgChartPreview,
  pivotTablePreview,
  seatMapPreview,
} from './diagrams-and-tables-previews'
import {
  codeBlockPreview,
  expandableTextPreview,
  formulaViewerPreview,
  jsonViewerPreview,
  logViewerPreview,
  markdownViewerPreview,
} from './code-and-text-previews'
import {
  aspectRatioPreview,
  bannerPreview,
  carouselPreview,
  containerPreview,
  counterPreview,
  dividerPreview,
  floatingActionPreview,
  gridPreview,
  keyValuePreview,
  scrollAreaPreview,
  sidebarNavPreview,
  spacerPreview,
  stackPreview,
  tagPreview,
  timelinePreview,
} from './layout-previews'
import { barChartPreview, donutChartPreview, lineChartPreview } from './chart-previews'
import { areaChartPreview, comboChartPreview, smallMultiplesPreview } from './charts-bars-previews'
import { calendarHeatmapPreview, heatmapPreview, sparklinePreview } from './small-chart-previews'
import { hooksPreview } from './hooks-preview'
import { interactionHooksPreview } from './interaction-hooks-previews'
import { featureHintPreview, productTourPreview } from './product-tour-previews'
import { chatMessagePreview } from './chat-message-previews'
import { buttonGroupPreview, buttonPreview, iconButtonPreview, togglePreview } from './action-previews'
import {
  checkboxGroupPreview,
  checkboxPreview,
  colorPickerPreview,
  fileUploadPreview,
  formPreview,
  inputOtpPreview,
  inputPreview,
  numberInputPreview,
  radioPreview,
  selectPreview,
  sliderPreview,
  switchPreview,
  textareaPreview,
  toggleButtonPreview,
} from './form-previews'
import { maskedInputPreview } from './masked-input-previews'
import { signaturePadPreview } from './signature-pad-previews'
import { phoneFieldPreview } from './phone-field-previews'
import { moneyFieldPreview } from './money-field-previews'
import { autocompletePreview, multiAutocompletePreview } from './autocomplete-previews'
import { calendarPreview, dateInputPreview, datePickerPreview } from './date-previews'
import { durationFieldPreview, monthPickerPreview, repeatRulePreview, weekPickerPreview, workingHoursPreview } from './date-fields-previews'
import {
  avatarPreview,
  badgePreview,
  cardPreview,
  chipPreview,
  codePreview,
  imagePreview,
  kbdPreview,
  snippetPreview,
  tablePreview,
  userPreview,
} from './data-display-previews'
import { listPreview, menuPreview, treeViewPreview } from './collection-previews'
import { treeSelectPreview } from './tree-select-previews'
import { kanbanPreview } from './kanban-previews'
import { diffViewerPreview } from './diff-viewer-previews'
import { alertPreview, progressCirclePreview, progressPreview, skeletonPreview, spinnerPreview, toastPreview } from './feedback-previews'
import { accordionPreview, breadcrumbPreview, linkPreview, navbarPreview, paginationPreview, tabsPreview } from './navigation-previews'
import { alertDialogPreview, commandPalettePreview, drawerPreview, dropdownPreview, modalPreview, popoverPreview, tooltipPreview } from './overlay-previews'
import { transferListPreview } from './transfer-list-previews'
import { languagesPreview, naturalDateInputPreview } from './languages-previews'
import { browserFeaturesPreview } from './browser-features-previews'
import {
  addressFieldPreview,
  cascadingSelectPreview,
  choiceCardsPreview,
  consentFieldPreview,
  passwordFieldPreview,
  ratingPreview,
  repeatableRowsPreview,
  slugFieldPreview,
  surveyGridPreview,
  tagInputPreview,
  ukrainianNameFieldPreview,
  unitFieldPreview,
} from './form-basics-previews'
import {
  chartColorblindPreview,
  densityPreview,
  emailStylesPreview,
  iconsPreview,
  motionTokensPreview,
  nativeTokensPreview,
} from './themes-previews'
import {
  autoHideHeaderPreview,
  containerVisibilityPreview,
  headingPreview,
  masonryPreview,
  overflowListPreview,
  snapRowPreview,
  splitTabsPreview,
  stickySectionPreview,
  textPreview,
  visuallyHiddenPreview,
} from './layout-group-previews'
import {
  angularNgAddPreview,
  angularSignalFormsRecipePreview,
  aspnetRazorGuidePreview,
  astroGuidePreview,
  cdnStandalonePreview,
  htmlFormParticipationPreview,
  nextjsGuidePreview,
  nuxtModulePreview,
  sveltekitGuidePreview,
  tanstackFormRecipePreview,
} from './frameworks-previews'
import { readyScreenPreviews } from './ready-screens-previews'
import {
  agendaListPreview,
  eventCalendarPreview,
  ganttChartPreview,
  resourcePlannerPreview,
  timetablePreview,
} from './schedules-previews'

/* ── Preview registry ─────────────────────────── */

const previews: Record<string, (container: HTMLElement) => void | (() => void)> = {
  'umsystem-workflow': workflowPreview,
  'copy-button': withFrameworkPreview(copyButtonPreview, 'copy-button'),
  'empty-state': withFrameworkPreview(emptyStatePreview, 'empty-state'),
  'search-input': withFrameworkPreview(searchInputPreview, 'search-input'),
  stat: withFrameworkPreview(statPreview, 'stat'),
  stepper: withFrameworkPreview(stepperPreview, 'stepper'),
  'nav-link': withFrameworkPreview(navLinkPreview, 'nav-link'),
  autocomplete: autocompletePreview,
  'multi-autocomplete': withCatalogPreview(multiAutocompletePreview, 'multi-autocomplete'),
  calendar: withCatalogPreview(calendarPreview, 'calendar'),
  'color-picker': withCatalogPreview(colorPickerPreview, 'color-picker'),
  'masked-input': withCatalogPreview(maskedInputPreview, 'masked-input'),
  'signature-pad': withCatalogPreview(signaturePadPreview, 'signature-pad'),
  'tree-select': withCatalogPreview(treeSelectPreview, 'tree-select'),
  'phone-field': withCatalogPreview(phoneFieldPreview, 'phone-field'),
  'money-field': withCatalogPreview(moneyFieldPreview, 'money-field'),
  'date-input': withCatalogPreview(dateInputPreview, 'date-input'),
  'checkbox-group': withCatalogPreview(checkboxGroupPreview, 'checkbox-group'),
  pagination: withCatalogPreview(paginationPreview, 'pagination'),
  form: formPreview,
  button: buttonPreview,
  input: inputPreview,
  textarea: textareaPreview,
  checkbox: checkboxPreview,
  radio: radioPreview,
  switch: switchPreview,
  select: selectPreview,
  'number-input': numberInputPreview,
  slider: sliderPreview,
  'toggle-button': toggleButtonPreview,
  'input-otp': inputOtpPreview,
  card: cardPreview,
  avatar: avatarPreview,
  user: userPreview,
  badge: badgePreview,
  chip: chipPreview,
  table: tablePreview,
  divider: dividerPreview,
  skeleton: skeletonPreview,
  code: codePreview,
  kbd: kbdPreview,
  snippet: snippetPreview,
  image: imagePreview,
  tabs: tabsPreview,
  accordion: accordionPreview,
  breadcrumb: breadcrumbPreview,
  navbar: navbarPreview,
  link: linkPreview,
  alert: alertPreview,
  spinner: spinnerPreview,
  progress: progressPreview,
  'progress-circle': progressCirclePreview,
  modal: withDialogFrameworkPreview(modalPreview, 'modal'),
  'alert-dialog': withDialogFrameworkPreview(alertDialogPreview, 'alert-dialog'),
  drawer: withDialogFrameworkPreview(drawerPreview, 'drawer'),
  'command-palette': withCatalogPreview(commandPalettePreview, 'command-palette'),
  popover: popoverPreview,
  tooltip: tooltipPreview,
  dropdown: dropdownPreview,
  'icon-button': iconButtonPreview,
  toast: toastPreview,
  toggle: togglePreview,
  'button-group': buttonGroupPreview,
  'date-picker': datePickerPreview,
  'file-upload': fileUploadPreview,
  spacer: spacerPreview,
  list: listPreview,
  menu: menuPreview,
  'tree-view': withCatalogPreview(treeViewPreview, 'tree-view'),
  'transfer-list': withCatalogPreview(transferListPreview, 'transfer-list'),
  kanban: withCatalogPreview(kanbanPreview, 'kanban'),
  'scroll-area': scrollAreaPreview,
  stack: withCatalogPreview(stackPreview, 'stack'),
  grid: withCatalogPreview(gridPreview, 'grid'),
  container: withCatalogPreview(containerPreview, 'container'),
  'aspect-ratio': withCatalogPreview(aspectRatioPreview, 'aspect-ratio'),
  timeline: withCatalogPreview(timelinePreview, 'timeline'),
  'key-value': withCatalogPreview(keyValuePreview, 'key-value'),
  banner: withCatalogPreview(bannerPreview, 'banner'),
  'sidebar-nav': withCatalogPreview(sidebarNavPreview, 'sidebar-nav'),
  'floating-action': withCatalogPreview(floatingActionPreview, 'floating-action'),
  'line-chart': withCatalogPreview(lineChartPreview, 'line-chart'),
  'bar-chart': withCatalogPreview(barChartPreview, 'bar-chart'),
  'area-chart': withCatalogPreview(areaChartPreview, 'area-chart'),
  'combo-chart': withCatalogPreview(comboChartPreview, 'combo-chart'),
  'small-multiples': withCatalogPreview(smallMultiplesPreview, 'small-multiples'),
  'donut-chart': withCatalogPreview(donutChartPreview, 'donut-chart'),
  sparkline: withCatalogPreview(sparklinePreview, 'sparkline'),
  heatmap: withCatalogPreview(heatmapPreview, 'heatmap'),
  'calendar-heatmap': withCatalogPreview(calendarHeatmapPreview, 'calendar-heatmap'),
  tag: tagPreview,
  counter: counterPreview,
  hooks: withCatalogPreview((c) => {
    const stopBase = hooksPreview(c)
    const extra = document.createElement('div')
    c.append(extra)
    const stopInteraction = interactionHooksPreview(extra)
    return () => {
      stopInteraction()
      stopBase()
    }
  }, 'hooks'),
  'browser-features': browserFeaturesPreview,
  carousel: withCatalogPreview(carouselPreview, 'carousel'),
  'product-tour': withCatalogPreview(productTourPreview, 'product-tour'),
  'feature-hint': withCatalogPreview(featureHintPreview, 'feature-hint'),
  'chat-message': withCatalogPreview(chatMessagePreview, 'chat-message'),
  'diff-viewer': withCatalogPreview(diffViewerPreview, 'diff-viewer'),
  'file-viewer': withCatalogPreview(fileViewerPreview, 'file-viewer'),
  'natural-date-input': withCatalogPreview(naturalDateInputPreview, 'natural-date-input'),
  languages: languagesPreview,
  'tag-input': withCatalogPreview(tagInputPreview, 'tag-input'),
  'repeatable-rows': withCatalogPreview(repeatableRowsPreview, 'repeatable-rows'),
  'cascading-select': withCatalogPreview(cascadingSelectPreview, 'cascading-select'),
  'password-field': withCatalogPreview(passwordFieldPreview, 'password-field'),
  'choice-cards': withCatalogPreview(choiceCardsPreview, 'choice-cards'),
  'survey-grid': withCatalogPreview(surveyGridPreview, 'survey-grid'),
  rating: withCatalogPreview(ratingPreview, 'rating'),
  'unit-field': withCatalogPreview(unitFieldPreview, 'unit-field'),
  'ukrainian-name-field': withCatalogPreview(ukrainianNameFieldPreview, 'ukrainian-name-field'),
  'address-field': withCatalogPreview(addressFieldPreview, 'address-field'),
  'consent-field': withCatalogPreview(consentFieldPreview, 'consent-field'),
  'slug-field': withCatalogPreview(slugFieldPreview, 'slug-field'),
  density: densityPreview,
  'motion-tokens': motionTokensPreview,
  'chart-colorblind': chartColorblindPreview,
  icons: withCatalogPreview(iconsPreview, 'icons'),
  'native-tokens': nativeTokensPreview,
  'email-styles': emailStylesPreview,
  'overflow-list': withCatalogPreview(overflowListPreview, 'overflow-list'),
  'container-visibility': withCatalogPreview(containerVisibilityPreview, 'container-visibility'),
  'sticky-section': withCatalogPreview(stickySectionPreview, 'sticky-section'),
  masonry: withCatalogPreview(masonryPreview, 'masonry'),
  'split-tabs': withCatalogPreview(splitTabsPreview, 'split-tabs'),
  'snap-row': withCatalogPreview(snapRowPreview, 'snap-row'),
  'auto-hide-header': withCatalogPreview(autoHideHeaderPreview, 'auto-hide-header'),
  text: withCatalogPreview(textPreview, 'text'),
  heading: withCatalogPreview(headingPreview, 'heading'),
  'visually-hidden': withCatalogPreview(visuallyHiddenPreview, 'visually-hidden'),
  'qr-code': withCatalogPreview(qrCodePreview, 'qr-code'),
  'image-gallery': withCatalogPreview(imageGalleryPreview, 'image-gallery'),
  'image-compare': withCatalogPreview(imageComparePreview, 'image-compare'),
  'audio-player': withCatalogPreview(audioPlayerPreview, 'audio-player'),
  'video-player': withCatalogPreview(videoPlayerPreview, 'video-player'),
  'nextjs-guide': nextjsGuidePreview,
  'nuxt-module': nuxtModulePreview,
  'sveltekit-guide': sveltekitGuidePreview,
  'angular-ng-add': angularNgAddPreview,
  'aspnet-razor-guide': aspnetRazorGuidePreview,
  'astro-guide': astroGuidePreview,
  'cdn-standalone': cdnStandalonePreview,
  'tanstack-form-recipe': tanstackFormRecipePreview,
  'angular-signal-forms-recipe': angularSignalFormsRecipePreview,
  'html-form-participation': htmlFormParticipationPreview,
  'org-chart': withCatalogPreview(orgChartPreview, 'org-chart'),
  'flow-diagram': withCatalogPreview(flowDiagramPreview, 'flow-diagram'),
  'comparison-table': withCatalogPreview(comparisonTablePreview, 'comparison-table'),
  'pivot-table': withCatalogPreview(pivotTablePreview, 'pivot-table'),
  'comment-thread': withCatalogPreview(commentThreadPreview, 'comment-thread'),
  'activity-feed': withCatalogPreview(activityFeedPreview, 'activity-feed'),
  'seat-map': withCatalogPreview(seatMapPreview, 'seat-map'),
  'json-viewer': withCatalogPreview(jsonViewerPreview, 'json-viewer'),
  'log-viewer': withCatalogPreview(logViewerPreview, 'log-viewer'),
  'code-block': withCatalogPreview(codeBlockPreview, 'code-block'),
  'markdown-viewer': withCatalogPreview(markdownViewerPreview, 'markdown-viewer'),
  'formula-viewer': withCatalogPreview(formulaViewerPreview, 'formula-viewer'),
  'expandable-text': withCatalogPreview(expandableTextPreview, 'expandable-text'),
  ...readyScreenPreviews,
  'event-calendar': withCatalogPreview(eventCalendarPreview, 'event-calendar'),
  timetable: withCatalogPreview(timetablePreview, 'timetable'),
  'agenda-list': withCatalogPreview(agendaListPreview, 'agenda-list'),
  'gantt-chart': withCatalogPreview(ganttChartPreview, 'gantt-chart'),
  'resource-planner': withCatalogPreview(resourcePlannerPreview, 'resource-planner'),
  'month-picker': withCatalogPreview(monthPickerPreview, 'month-picker'),
  'week-picker': withCatalogPreview(weekPickerPreview, 'week-picker'),
  'duration-field': withCatalogPreview(durationFieldPreview, 'duration-field'),
  'working-hours': withCatalogPreview(workingHoursPreview, 'working-hours'),
  'repeat-rule': withCatalogPreview(repeatRulePreview, 'repeat-rule'),
}

let activeCleanup: (() => void) | undefined
export function disposePreview() {
  activeCleanup?.()
  activeCleanup = undefined
}

export function renderPreview(slug: string, container: HTMLElement): boolean {
  disposePreview()
  const render = previews[slug]
  if (!render) return false
  activeCleanup = render(container) || undefined
  return true
}

export function hasPreview(slug: string): boolean {
  return slug in previews
}
