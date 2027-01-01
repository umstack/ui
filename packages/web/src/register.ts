import { UmCalendar } from './elements/um-calendar.js'
import { UmColorPicker } from './elements/um-color-picker.js'
import { UmMaskedInput } from './elements/um-masked-input.js'
import { UmSignaturePad } from './elements/um-signature-pad.js'
import { UmPhoneField } from './elements/um-phone-field.js'
import { UmMoneyField } from './elements/um-money-field.js'
import { UmDateInput } from './elements/um-date-input.js'
import { UmCheckboxGroup } from './elements/um-checkbox-group.js'
import { UmPagination } from './elements/um-pagination.js'
import { UmButton } from './elements/um-button.js'
import { UmButtonGroup } from './elements/um-button-group.js'
import { UmInput } from './elements/um-input.js'
import { UmModal } from './elements/um-modal.js'
import { UmModalHeader } from './elements/um-modal-header.js'
import { UmModalBody } from './elements/um-modal-body.js'
import { UmModalFooter } from './elements/um-modal-footer.js'
import { UmDivider } from './elements/um-divider.js'
import { UmSpacer } from './elements/um-spacer.js'
import { UmSkeleton } from './elements/um-skeleton.js'
import { UmCode } from './elements/um-code.js'
import { UmKbd } from './elements/um-kbd.js'
import { UmSpinner } from './elements/um-spinner.js'
import { UmProgress } from './elements/um-progress.js'
import { UmProgressCircle } from './elements/um-progress-circle.js'
import { UmLink } from './elements/um-link.js'
import { UmCheckbox } from './elements/um-checkbox.js'
import { UmRadioGroup } from './elements/um-radio-group.js'
import { UmRadio } from './elements/um-radio.js'
import { UmSwitch } from './elements/um-switch.js'
import { UmSlider } from './elements/um-slider.js'
import { UmToggleButton } from './elements/um-toggle-button.js'
import { UmToggleButtonGroup } from './elements/um-toggle-button-group.js'
import { UmTextarea } from './elements/um-textarea.js'
import { UmCard, UmCardHeader, UmCardBody, UmCardFooter } from './elements/um-card.js'
import { UmAlert } from './elements/um-alert.js'
import { UmAvatar, UmAvatarGroup } from './elements/um-avatar.js'
import { UmBadge } from './elements/um-badge.js'
import { UmChip } from './elements/um-chip.js'
import { UmImage } from './elements/um-image.js'
import { UmScrollShadow } from './elements/um-scroll-shadow.js'
import { UmSnippet } from './elements/um-snippet.js'
import { UmUser } from './elements/um-user.js'
import { UmBreadcrumbs, UmBreadcrumbItem } from './elements/um-breadcrumbs.js'
import { UmNumberInput } from './elements/um-number-input.js'
import { UmAccordion, UmAccordionItem } from './elements/um-accordion.js'
import { UmTabs, UmTabList, UmTab, UmTabPanel } from './elements/um-tabs.js'
import { UmUpload } from './elements/um-upload.js'
import { UmInputOtp } from './elements/um-input-otp.js'
import { UmTable, UmTableHeader, UmTableColumn, UmTableBody, UmTableRow, UmTableCell, UmTableFooter } from './elements/um-table.js'
import { UmNavbar, UmNavbarBrand, UmNavbarContent, UmNavbarItem, UmNavbarMenuToggle, UmNavbarMenu } from './elements/um-navbar.js'
import { UmPopover } from './elements/um-popover.js'
import { UmTooltip } from './elements/um-tooltip.js'
import { UmDropdown, UmDropdownItem } from './elements/um-dropdown.js'
import { UmSelect } from './elements/um-select.js'
import { UmMultiAutocomplete } from './elements/um-multi-autocomplete.js'
import { UmAutocomplete } from './elements/um-autocomplete.js'
import { UmDatePicker } from './elements/um-date-picker.js'
import { UmDrawer, UmDrawerHeader, UmDrawerBody, UmDrawerFooter } from './elements/um-drawer.js'
import { UmAlertDialog, UmAlertDialogHeader, UmAlertDialogHeading, UmAlertDialogBody, UmAlertDialogFooter, UmAlertDialogIcon } from './elements/um-alert-dialog.js'
import { UmListbox, UmListboxItem, UmListboxSection } from './elements/um-listbox.js'
import { UmMenu, UmMenuItem, UmMenuSection, UmMenuDivider } from './elements/um-menu.js'
import { UmToastRegion, UmToast, UmToaster } from './elements/um-toast.js'
import { UmForm } from './elements/um-form.js'
import { UmOverflowList } from './elements/um-overflow-list.js'
import { UmContainerVisibility } from './elements/um-container-visibility.js'
import { UmStickySection } from './elements/um-sticky-section.js'
import { UmMasonry } from './elements/um-masonry.js'
import { UmSplitTabs } from './elements/um-split-tabs.js'
import { UmSnapRow } from './elements/um-snap-row.js'
import { UmAutoHideHeader } from './elements/um-auto-hide-header.js'
import { UmText, UmHeading } from './elements/um-typography.js'
import { UmVisuallyHidden } from './elements/um-visually-hidden.js'
import { UmEventCalendar } from './elements/um-event-calendar.js'
import { UmTimetable } from './elements/um-timetable.js'
import { UmAgendaList } from './elements/um-agenda-list.js'
import { UmGanttChart } from './elements/um-gantt-chart.js'
import { UmResourcePlanner } from './elements/um-resource-planner.js'

// First, so that the elements inside it start in the right language.
if (!customElements.get('um-locale')) customElements.define('um-locale', UmLocale)
customElements.define('um-calendar', UmCalendar)
customElements.define('um-color-picker', UmColorPicker)
customElements.define('um-masked-input', UmMaskedInput)
customElements.define('um-signature-pad', UmSignaturePad)
customElements.define('um-phone-field', UmPhoneField)
customElements.define('um-money-field', UmMoneyField)
customElements.define('um-date-input', UmDateInput)
customElements.define('um-button', UmButton)
customElements.define('um-button-group', UmButtonGroup)
customElements.define('um-input', UmInput)
customElements.define('um-modal', UmModal)
customElements.define('um-modal-header', UmModalHeader)
customElements.define('um-modal-body', UmModalBody)
customElements.define('um-modal-footer', UmModalFooter)
customElements.define('um-divider', UmDivider)
customElements.define('um-spacer', UmSpacer)
customElements.define('um-skeleton', UmSkeleton)
customElements.define('um-code', UmCode)
customElements.define('um-kbd', UmKbd)
customElements.define('um-spinner', UmSpinner)
customElements.define('um-progress', UmProgress)
customElements.define('um-progress-circle', UmProgressCircle)
customElements.define('um-link', UmLink)
customElements.define('um-checkbox', UmCheckbox)
customElements.define('um-radio-group', UmRadioGroup)
customElements.define('um-radio', UmRadio)
customElements.define('um-switch', UmSwitch)
customElements.define('um-slider', UmSlider)
customElements.define('um-toggle-button', UmToggleButton)
customElements.define('um-toggle-button-group', UmToggleButtonGroup)
customElements.define('um-textarea', UmTextarea)
customElements.define('um-card', UmCard)
customElements.define('um-card-header', UmCardHeader)
customElements.define('um-card-body', UmCardBody)
customElements.define('um-card-footer', UmCardFooter)
customElements.define('um-alert', UmAlert)
customElements.define('um-avatar', UmAvatar)
customElements.define('um-avatar-group', UmAvatarGroup)
customElements.define('um-badge', UmBadge)
customElements.define('um-chip', UmChip)
customElements.define('um-image', UmImage)
customElements.define('um-scroll-shadow', UmScrollShadow)
customElements.define('um-snippet', UmSnippet)
customElements.define('um-user', UmUser)
customElements.define('um-breadcrumbs', UmBreadcrumbs)
customElements.define('um-breadcrumb-item', UmBreadcrumbItem)
customElements.define('um-number-input', UmNumberInput)
customElements.define('um-accordion', UmAccordion)
customElements.define('um-accordion-item', UmAccordionItem)
customElements.define('um-tabs', UmTabs)
customElements.define('um-tab-list', UmTabList)
customElements.define('um-tab', UmTab)
customElements.define('um-tab-panel', UmTabPanel)
customElements.define('um-upload', UmUpload)
customElements.define('um-input-otp', UmInputOtp)
customElements.define('um-table', UmTable)
customElements.define('um-table-header', UmTableHeader)
customElements.define('um-table-column', UmTableColumn)
customElements.define('um-table-body', UmTableBody)
customElements.define('um-table-row', UmTableRow)
customElements.define('um-table-cell', UmTableCell)
customElements.define('um-table-footer', UmTableFooter)
customElements.define('um-navbar', UmNavbar)
customElements.define('um-navbar-brand', UmNavbarBrand)
customElements.define('um-navbar-content', UmNavbarContent)
customElements.define('um-navbar-item', UmNavbarItem)
customElements.define('um-navbar-menu-toggle', UmNavbarMenuToggle)
customElements.define('um-navbar-menu', UmNavbarMenu)
customElements.define('um-popover', UmPopover)
customElements.define('um-tooltip', UmTooltip)
customElements.define('um-dropdown', UmDropdown)
customElements.define('um-dropdown-item', UmDropdownItem)
customElements.define('um-select', UmSelect)
customElements.define('um-autocomplete', UmAutocomplete)
customElements.define('um-multi-autocomplete', UmMultiAutocomplete)
customElements.define('um-date-picker', UmDatePicker)
customElements.define('um-drawer', UmDrawer)
customElements.define('um-drawer-header', UmDrawerHeader)
customElements.define('um-drawer-body', UmDrawerBody)
customElements.define('um-drawer-footer', UmDrawerFooter)
customElements.define('um-alert-dialog', UmAlertDialog)
customElements.define('um-alert-dialog-header', UmAlertDialogHeader)
customElements.define('um-alert-dialog-heading', UmAlertDialogHeading)
customElements.define('um-alert-dialog-body', UmAlertDialogBody)
customElements.define('um-alert-dialog-footer', UmAlertDialogFooter)
customElements.define('um-alert-dialog-icon', UmAlertDialogIcon)
customElements.define('um-listbox', UmListbox)
customElements.define('um-listbox-item', UmListboxItem)
customElements.define('um-listbox-section', UmListboxSection)
customElements.define('um-menu', UmMenu)
customElements.define('um-menu-item', UmMenuItem)
customElements.define('um-menu-section', UmMenuSection)
customElements.define('um-menu-divider', UmMenuDivider)
customElements.define('um-toast-region', UmToastRegion)
customElements.define('um-toast', UmToast)
customElements.define('um-toaster', UmToaster)
customElements.define('um-form', UmForm)

if (!customElements.get('um-pagination')) customElements.define('um-pagination', UmPagination)

if (!customElements.get('um-checkbox-group')) customElements.define('um-checkbox-group', UmCheckboxGroup)

import { UmEmptyState } from './elements/um-empty-state.js'
import { UmStat } from './elements/um-stat.js'
import { UmCopyButton } from './elements/um-copy-button.js'
import { UmSearchInput } from './elements/um-search-input.js'
import { UmStepper, UmStepperItem } from './elements/um-stepper.js'
import { UmNavLink } from './elements/um-nav-link.js'
import { UmStack, UmGrid, UmContainer, UmAspectRatio } from './elements/um-layout.js'
import { UmTimeline, UmTimelineItem } from './elements/um-timeline.js'
import { UmKeyValue, UmKeyValueItem } from './elements/um-key-value.js'
import { UmBanner } from './elements/um-banner.js'
import { UmFloatingAction } from './elements/um-floating-action.js'
import { UmSidebarNav, UmSidebarNavGroup } from './elements/um-sidebar-nav.js'
import { UmCommandPalette } from './elements/um-command-palette.js'
import { UmTreeSelect } from './elements/um-tree-select.js'
import { UmTreeView } from './elements/um-tree-view.js'
import { UmTransferList } from './elements/um-transfer-list.js'
import { UmCarousel, UmCarouselSlide } from './elements/um-carousel.js'
import { UmDiffViewer } from './elements/um-diff-viewer.js'
import { UmLineChart, UmBarChart, UmAreaChart, UmComboChart, UmSmallMultiples, UmDonutChart, UmHeatmap, UmCalendarHeatmap, UmSparkline } from './elements/um-chart.js'
import { UmFeatureHint, UmProductTour } from './elements/um-product-tour.js'
import { UmKanban } from './elements/um-kanban.js'
import { UmChatMessage, UmChatMessageList } from './elements/um-chat-message.js'
import { UmFileViewer } from './elements/um-file-viewer.js'
import { UmRelativeTime } from './elements/um-relative-time.js'
import { UmCountdown } from './elements/um-countdown.js'
import { UmCountUp } from './elements/um-count-up.js'
import { UmMeter } from './elements/um-meter.js'
import { UmStatusDot } from './elements/um-status-dot.js'
import { UmReactionBar } from './elements/um-reaction-bar.js'
import { UmResultPage, UmErrorPage } from './elements/um-result-page.js'
import { UmSettingsList } from './elements/um-settings-list.js'
import { UmWatermark } from './elements/um-watermark.js'
import { UmHistogram } from './elements/um-histogram.js'
import { UmScatterChart } from './elements/um-scatter-chart.js'
import { UmGauge } from './elements/um-gauge.js'
import { UmFunnelChart } from './elements/um-funnel-chart.js'
import { UmTreemap } from './elements/um-treemap.js'
import { UmRadarChart } from './elements/um-radar-chart.js'
import { UmSankeyChart } from './elements/um-sankey-chart.js'
import { UmCandlestickChart } from './elements/um-candlestick-chart.js'
import { UmSunburstChart } from './elements/um-sunburst-chart.js'
import { UmLiveChart } from './elements/um-live-chart.js'
import { UmInteractiveChart } from './elements/um-interactive-chart.js'
import { UmImageCropper } from './elements/um-image-cropper.js'
import { UmCameraCapture } from './elements/um-camera-capture.js'
import { UmVoiceRecorder } from './elements/um-voice-recorder.js'
import { UmBarcodeScanner } from './elements/um-barcode-scanner.js'
import { UmImageAnnotator } from './elements/um-image-annotator.js'
import { UmLocale } from './elements/um-locale.js'
import { UmNaturalDateInput } from './elements/um-natural-date-input.js'
import { UmAppFrame } from './elements/um-app-frame.js'
import { UmBottomNav } from './elements/um-bottom-nav.js'
import { UmPageHeader } from './elements/um-page-header.js'
import { UmTabBar } from './elements/um-tab-bar.js'
import { UmTableOfContents } from './elements/um-table-of-contents.js'
import { UmNavigationProgress } from './elements/um-navigation-progress.js'
import { UmAccountSwitcher } from './elements/um-account-switcher.js'
import { UmMegaMenu } from './elements/um-mega-menu.js'
import { UmHelpPanel } from './elements/um-help-panel.js'
import { UmTagInput } from './elements/um-tag-input.js'
import { UmRepeatableRows } from './elements/um-repeatable-rows.js'
import { UmCascadingSelect } from './elements/um-cascading-select.js'
import { UmPasswordField } from './elements/um-password-field.js'
import { UmChoiceCards } from './elements/um-choice-cards.js'
import { UmSurveyGrid } from './elements/um-survey-grid.js'
import { UmRating } from './elements/um-rating.js'
import { UmUnitField } from './elements/um-unit-field.js'
import { UmUkrainianNameField } from './elements/um-ukrainian-name-field.js'
import { UmAddressField } from './elements/um-address-field.js'
import { UmConsentField } from './elements/um-consent-field.js'
import { UmSlugField } from './elements/um-slug-field.js'
import { UmQrCode } from './elements/um-qr-code.js'
import { UmImageGallery } from './elements/um-image-gallery.js'
import { UmImageCompare } from './elements/um-image-compare.js'
import { UmAudioPlayer } from './elements/um-audio-player.js'
import { UmVideoPlayer } from './elements/um-video-player.js'
import { UmOrgChart } from './elements/um-org-chart.js'
import { UmFlowDiagram } from './elements/um-flow-diagram.js'
import { UmComparisonTable } from './elements/um-comparison-table.js'
import { UmPivotTable } from './elements/um-pivot-table.js'
import { UmSplitter } from './elements/um-splitter.js'
import { UmHoverCard } from './elements/um-hover-card.js'
import { UmContextMenu } from './elements/um-context-menu.js'
import { UmMenubar } from './elements/um-menubar.js'
import { UmRangeSlider } from './elements/um-range-slider.js'
import { UmEditableText } from './elements/um-editable-text.js'
import { UmRichSelect } from './elements/um-rich-select.js'
import { UmVirtualTable } from './elements/um-virtual-table.js'
import { UmCommentThread } from './elements/um-comment-thread.js'
import { UmActivityFeed } from './elements/um-activity-feed.js'
import { UmSeatMap } from './elements/um-seat-map.js'
import { UmJsonViewer } from './elements/um-json-viewer.js'
import { UmLogViewer } from './elements/um-log-viewer.js'
import { UmCodeBlock } from './elements/um-code-block.js'
import { UmMarkdownViewer } from './elements/um-markdown-viewer.js'
import { UmFormulaViewer } from './elements/um-formula-viewer.js'
import { UmExpandableText } from './elements/um-expandable-text.js'
import { UmMonthPicker } from './elements/um-month-picker.js'
import { UmWeekPicker } from './elements/um-week-picker.js'
import { UmDurationField } from './elements/um-duration-field.js'
import { UmWorkingHours } from './elements/um-working-hours.js'
import { UmRepeatRule } from './elements/um-repeat-rule.js'
import { UmConfirmPopover } from './elements/um-confirm-popover.js'
import { UmSelectionBar } from './elements/um-selection-bar.js'
import { UmUnsavedChangesBar } from './elements/um-unsaved-changes-bar.js'
import { UmConnectionBar } from './elements/um-connection-bar.js'
import { UmShortcutSheet } from './elements/um-shortcut-sheet.js'
import { UmSessionWarning } from './elements/um-session-warning.js'
import { UmCookieConsent } from './elements/um-cookie-consent.js'
import { UmNotificationCenter } from './elements/um-notification-center.js'
import { UmSwipeActions } from './elements/um-swipe-actions.js'
import { UmPullToRefresh } from './elements/um-pull-to-refresh.js'
import { UmTextEditor } from './elements/um-text-editor.js'
import { UmMarkdownEditor } from './elements/um-markdown-editor.js'
import { UmCodeField } from './elements/um-code-field.js'
import { UmFormWizard } from './elements/um-form-wizard.js'
import { UmMentionField } from './elements/um-mention-field.js'
import { UmFilterBuilder } from './elements/um-filter-builder.js'
import { UmCountryPicker } from './elements/um-country-picker.js'
import { UmLanguagePicker } from './elements/um-language-picker.js'
import { UmTimeZonePicker } from './elements/um-time-zone-picker.js'
import { UmCurrencyPicker } from './elements/um-currency-picker.js'
import { UmEmojiPicker } from './elements/um-emoji-picker.js'

customElements.define('um-empty-state', UmEmptyState)
customElements.define('um-stat', UmStat)
customElements.define('um-copy-button', UmCopyButton)
customElements.define('um-search-input', UmSearchInput)
customElements.define('um-stepper', UmStepper)
customElements.define('um-stepper-item', UmStepperItem)
customElements.define('um-nav-link', UmNavLink)
customElements.define('um-stack', UmStack)
customElements.define('um-grid', UmGrid)
customElements.define('um-container', UmContainer)
customElements.define('um-aspect-ratio', UmAspectRatio)
customElements.define('um-timeline', UmTimeline)
customElements.define('um-timeline-item', UmTimelineItem)
customElements.define('um-key-value', UmKeyValue)
customElements.define('um-key-value-item', UmKeyValueItem)
customElements.define('um-banner', UmBanner)
customElements.define('um-floating-action', UmFloatingAction)
customElements.define('um-sidebar-nav', UmSidebarNav)
customElements.define('um-sidebar-nav-group', UmSidebarNavGroup)
customElements.define('um-command-palette', UmCommandPalette)
customElements.define('um-tree-select', UmTreeSelect)
customElements.define('um-tree-view', UmTreeView)
customElements.define('um-transfer-list', UmTransferList)
customElements.define('um-carousel', UmCarousel)
customElements.define('um-carousel-slide', UmCarouselSlide)
customElements.define('um-diff-viewer', UmDiffViewer)
customElements.define('um-line-chart', UmLineChart)
customElements.define('um-bar-chart', UmBarChart)
customElements.define('um-area-chart', UmAreaChart)
customElements.define('um-combo-chart', UmComboChart)
customElements.define('um-small-multiples', UmSmallMultiples)
customElements.define('um-donut-chart', UmDonutChart)
customElements.define('um-product-tour', UmProductTour)
customElements.define('um-feature-hint', UmFeatureHint)
customElements.define('um-kanban', UmKanban)
customElements.define('um-heatmap', UmHeatmap)
customElements.define('um-calendar-heatmap', UmCalendarHeatmap)
customElements.define('um-sparkline', UmSparkline)
customElements.define('um-chat-message', UmChatMessage)
customElements.define('um-chat-message-list', UmChatMessageList)
customElements.define('um-file-viewer', UmFileViewer)
customElements.define('um-relative-time', UmRelativeTime)
customElements.define('um-countdown', UmCountdown)
customElements.define('um-count-up', UmCountUp)
customElements.define('um-meter', UmMeter)
customElements.define('um-status-dot', UmStatusDot)
customElements.define('um-reaction-bar', UmReactionBar)
customElements.define('um-result-page', UmResultPage)
customElements.define('um-error-page', UmErrorPage)
customElements.define('um-settings-list', UmSettingsList)
customElements.define('um-watermark', UmWatermark)
customElements.define('um-histogram', UmHistogram)
customElements.define('um-scatter-chart', UmScatterChart)
customElements.define('um-gauge', UmGauge)
customElements.define('um-funnel-chart', UmFunnelChart)
customElements.define('um-treemap', UmTreemap)
customElements.define('um-radar-chart', UmRadarChart)
customElements.define('um-sankey-chart', UmSankeyChart)
customElements.define('um-candlestick-chart', UmCandlestickChart)
customElements.define('um-sunburst-chart', UmSunburstChart)
customElements.define('um-live-chart', UmLiveChart)
customElements.define('um-interactive-chart', UmInteractiveChart)
customElements.define('um-image-cropper', UmImageCropper)
customElements.define('um-camera-capture', UmCameraCapture)
customElements.define('um-voice-recorder', UmVoiceRecorder)
customElements.define('um-barcode-scanner', UmBarcodeScanner)
customElements.define('um-image-annotator', UmImageAnnotator)
customElements.define('um-natural-date-input', UmNaturalDateInput)
customElements.define('um-app-frame', UmAppFrame)
customElements.define('um-bottom-nav', UmBottomNav)
customElements.define('um-page-header', UmPageHeader)
customElements.define('um-tab-bar', UmTabBar)
customElements.define('um-table-of-contents', UmTableOfContents)
customElements.define('um-navigation-progress', UmNavigationProgress)
customElements.define('um-account-switcher', UmAccountSwitcher)
customElements.define('um-mega-menu', UmMegaMenu)
customElements.define('um-help-panel', UmHelpPanel)
customElements.define('um-tag-input', UmTagInput)
customElements.define('um-repeatable-rows', UmRepeatableRows)
customElements.define('um-cascading-select', UmCascadingSelect)
customElements.define('um-password-field', UmPasswordField)
customElements.define('um-choice-cards', UmChoiceCards)
customElements.define('um-survey-grid', UmSurveyGrid)
customElements.define('um-rating', UmRating)
customElements.define('um-unit-field', UmUnitField)
customElements.define('um-ukrainian-name-field', UmUkrainianNameField)
customElements.define('um-address-field', UmAddressField)
customElements.define('um-consent-field', UmConsentField)
customElements.define('um-slug-field', UmSlugField)
customElements.define('um-overflow-list', UmOverflowList)
customElements.define('um-container-visibility', UmContainerVisibility)
customElements.define('um-sticky-section', UmStickySection)
customElements.define('um-masonry', UmMasonry)
customElements.define('um-split-tabs', UmSplitTabs)
customElements.define('um-snap-row', UmSnapRow)
customElements.define('um-auto-hide-header', UmAutoHideHeader)
customElements.define('um-text', UmText)
customElements.define('um-heading', UmHeading)
customElements.define('um-visually-hidden', UmVisuallyHidden)
customElements.define('um-qr-code', UmQrCode)
customElements.define('um-image-gallery', UmImageGallery)
customElements.define('um-image-compare', UmImageCompare)
customElements.define('um-audio-player', UmAudioPlayer)
customElements.define('um-video-player', UmVideoPlayer)
customElements.define('um-org-chart', UmOrgChart)
customElements.define('um-flow-diagram', UmFlowDiagram)
customElements.define('um-comparison-table', UmComparisonTable)
customElements.define('um-pivot-table', UmPivotTable)
customElements.define('um-splitter', UmSplitter)
customElements.define('um-hover-card', UmHoverCard)
customElements.define('um-context-menu', UmContextMenu)
customElements.define('um-menubar', UmMenubar)
customElements.define('um-range-slider', UmRangeSlider)
customElements.define('um-editable-text', UmEditableText)
customElements.define('um-rich-select', UmRichSelect)
customElements.define('um-virtual-table', UmVirtualTable)
customElements.define('um-comment-thread', UmCommentThread)
customElements.define('um-activity-feed', UmActivityFeed)
customElements.define('um-seat-map', UmSeatMap)
customElements.define('um-json-viewer', UmJsonViewer)
customElements.define('um-log-viewer', UmLogViewer)
customElements.define('um-code-block', UmCodeBlock)
customElements.define('um-markdown-viewer', UmMarkdownViewer)
customElements.define('um-formula-viewer', UmFormulaViewer)
customElements.define('um-expandable-text', UmExpandableText)
customElements.define('um-event-calendar', UmEventCalendar)
customElements.define('um-timetable', UmTimetable)
customElements.define('um-agenda-list', UmAgendaList)
customElements.define('um-gantt-chart', UmGanttChart)
customElements.define('um-resource-planner', UmResourcePlanner)
customElements.define('um-month-picker', UmMonthPicker)
customElements.define('um-week-picker', UmWeekPicker)
customElements.define('um-duration-field', UmDurationField)
customElements.define('um-working-hours', UmWorkingHours)
customElements.define('um-repeat-rule', UmRepeatRule)
customElements.define('um-confirm-popover', UmConfirmPopover)
customElements.define('um-selection-bar', UmSelectionBar)
customElements.define('um-unsaved-changes-bar', UmUnsavedChangesBar)
customElements.define('um-connection-bar', UmConnectionBar)
customElements.define('um-shortcut-sheet', UmShortcutSheet)
customElements.define('um-session-warning', UmSessionWarning)
customElements.define('um-cookie-consent', UmCookieConsent)
customElements.define('um-notification-center', UmNotificationCenter)
customElements.define('um-swipe-actions', UmSwipeActions)
customElements.define('um-pull-to-refresh', UmPullToRefresh)
customElements.define('um-text-editor', UmTextEditor)
customElements.define('um-markdown-editor', UmMarkdownEditor)
customElements.define('um-code-field', UmCodeField)
customElements.define('um-form-wizard', UmFormWizard)
customElements.define('um-mention-field', UmMentionField)
customElements.define('um-filter-builder', UmFilterBuilder)
customElements.define('um-country-picker', UmCountryPicker)
customElements.define('um-language-picker', UmLanguagePicker)
customElements.define('um-time-zone-picker', UmTimeZonePicker)
customElements.define('um-currency-picker', UmCurrencyPicker)
customElements.define('um-emoji-picker', UmEmojiPicker)
