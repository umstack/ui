import type { PluralMessage, SlavicPluralMessage } from './plural.js'

/**
 * Complete typed map of every built-in UI text across umstack.
 * Missing a key in any built-in language pack is a TypeScript compile error.
 */
export interface LocalizedMessages {
  // Alert
  readonly 'alert.dismiss': string

  // Autocomplete & MultiAutocomplete
  readonly 'autocomplete.suggestions': string
  readonly 'autocomplete.loading': string
  readonly 'autocomplete.empty': string
  readonly 'autocomplete.results': PluralMessage
  readonly 'autocomplete.selectedValues': string
  readonly 'autocomplete.removeItem': string
  readonly 'autocomplete.clearSelection': string
  readonly 'autocomplete.clearInput': string
  readonly 'autocomplete.showSuggestions': string
  readonly 'autocomplete.toggleSuggestions': string
  readonly 'autocomplete.requiredMultiple': string
  readonly 'autocomplete.requiredSingle': string
  readonly 'autocomplete.chooseFromList': string

  // Avatar & AvatarGroup
  readonly 'avatar.default': string
  readonly 'avatar.group': string
  readonly 'avatar.moreUsers': PluralMessage

  // Banner
  readonly 'banner.region': string
  readonly 'banner.dismiss': string

  // Breadcrumbs
  readonly 'breadcrumbs.label': string

  // Calendar
  readonly 'calendar.label': string
  readonly 'calendar.previousMonth': string
  readonly 'calendar.nextMonth': string
  readonly 'calendar.month': string
  readonly 'calendar.year': string

  // Carousel
  readonly 'carousel.carousel': string
  readonly 'carousel.slide': string
  readonly 'carousel.viewport': string
  readonly 'carousel.previous': string
  readonly 'carousel.next': string
  readonly 'carousel.start': string
  readonly 'carousel.stop': string
  readonly 'carousel.indicators': string
  readonly 'carousel.positionSingle': string
  readonly 'carousel.positionRange': string

  // Charts (Line, Bar, Donut, Sparkline, Heatmap, CalendarHeatmap)
  readonly 'chart.dataTable': string
  readonly 'chart.empty': string
  readonly 'chart.missing': string
  readonly 'chart.category': string
  readonly 'chart.value': string
  readonly 'chart.share': string
  readonly 'chart.total': string
  readonly 'chart.explore': string
  readonly 'chart.date': string
  readonly 'chart.previousPeriod': string
  readonly 'chart.change': string
  readonly 'chart.primaryAxis': string
  readonly 'chart.secondaryAxis': string
  readonly 'chart.compareTitle': string
  readonly 'chart.valuesRange': string
  readonly 'chart.withoutData': string
  readonly 'chart.summarySparkline': string
  readonly 'chart.summarySparklineRange': string
  readonly 'chart.summaryHeatmap': string
  readonly 'chart.summaryCalendar': string
  readonly 'chart.summaryCalendarRange': string
  readonly 'chart.summaryDonut': string
  readonly 'chart.summaryDonutTotal': string
  readonly 'chart.summaryLine': string
  readonly 'chart.summaryBar': string
  readonly 'chart.unitValue': PluralMessage
  readonly 'chart.unitRow': PluralMessage
  readonly 'chart.unitColumn': PluralMessage
  readonly 'chart.unitCell': PluralMessage
  readonly 'chart.unitDay': PluralMessage
  readonly 'chart.unitItem': PluralMessage
  readonly 'chart.unitSeries': PluralMessage
  readonly 'chart.unitCategory': PluralMessage

  // ChatMessage & ChatMessageList
  readonly 'chat.sending': string
  readonly 'chat.sent': string
  readonly 'chat.delivered': string
  readonly 'chat.read': string
  readonly 'chat.streaming': string
  readonly 'chat.failed': string
  readonly 'chat.sources': string
  readonly 'chat.actions': string
  readonly 'chat.newTab': string
  readonly 'chat.messages': string
  readonly 'chat.latest': string
  readonly 'chat.newMessages': PluralMessage
  readonly 'chat.loadOlder': string
  readonly 'chat.loadingOlder': string
  readonly 'chat.olderLoaded': PluralMessage
  readonly 'chat.writing': string

  // CheckboxGroup
  readonly 'checkboxGroup.invalid': string
  readonly 'checkboxGroup.required': string

  // Chip
  readonly 'chip.close': string

  // ColorPicker
  readonly 'colorPicker.field': string
  readonly 'colorPicker.picker': string
  readonly 'colorPicker.opacity': string
  readonly 'colorPicker.swatches': string
  readonly 'colorPicker.empty': string
  readonly 'colorPicker.invalid': string
  readonly 'colorPicker.opaque': string
  readonly 'colorPicker.required': string

  // CommandPalette
  readonly 'commandPalette.label': string
  readonly 'commandPalette.placeholder': string
  readonly 'commandPalette.close': string
  readonly 'commandPalette.loading': string
  readonly 'commandPalette.empty': string
  readonly 'commandPalette.results': PluralMessage

  // CopyButton
  readonly 'copyButton.copy': string
  readonly 'copyButton.copying': string
  readonly 'copyButton.copied': string
  readonly 'copyButton.error': string
  readonly 'copyButton.clipboardUnavailable': string

  // Date, DateInput & DatePicker
  readonly 'date.required': string
  readonly 'date.invalid': string
  readonly 'date.min': string
  readonly 'date.max': string
  readonly 'date.unavailable': string
  readonly 'date.incomplete': string
  readonly 'date.empty': string
  readonly 'date.field': string
  readonly 'date.clear': string
  readonly 'date.openCalendar': string
  readonly 'date.closeCalendar': string
  readonly 'date.chooseDate': string
  readonly 'date.calendarWithLabel': string

  // Dialog (Modal, Drawer, AlertDialog)
  readonly 'dialog.close': string

  // DiffViewer
  readonly 'diffViewer.before': string
  readonly 'diffViewer.after': string
  readonly 'diffViewer.line': string
  readonly 'diffViewer.text': string
  readonly 'diffViewer.removedLine': string
  readonly 'diffViewer.addedLine': string
  readonly 'diffViewer.emptyLine': string
  readonly 'diffViewer.spaces': PluralMessage
  readonly 'diffViewer.removedStart': string
  readonly 'diffViewer.removedEnd': string
  readonly 'diffViewer.addedStart': string
  readonly 'diffViewer.addedEnd': string
  readonly 'diffViewer.previous': string
  readonly 'diffViewer.next': string
  readonly 'diffViewer.view': string
  readonly 'diffViewer.split': string
  readonly 'diffViewer.unified': string
  readonly 'diffViewer.comparing': string
  readonly 'diffViewer.same': string
  readonly 'diffViewer.summary': string
  readonly 'diffViewer.changes': PluralMessage
  readonly 'diffViewer.lines': PluralMessage
  readonly 'diffViewer.position': string
  readonly 'diffViewer.showUnchanged': PluralMessage
  readonly 'diffViewer.hideUnchanged': PluralMessage
  readonly 'diffViewer.previousPart': string
  readonly 'diffViewer.nextPart': string
  readonly 'diffViewer.part': string
  readonly 'diffViewer.tooLong': string

  // FileViewer
  readonly 'fileViewer.viewer': string
  readonly 'fileViewer.file': string
  readonly 'fileViewer.tools': string
  readonly 'fileViewer.previous': string
  readonly 'fileViewer.next': string
  readonly 'fileViewer.zoomIn': string
  readonly 'fileViewer.zoomOut': string
  readonly 'fileViewer.zoomReset': string
  readonly 'fileViewer.rotate': string
  readonly 'fileViewer.download': string
  readonly 'fileViewer.retry': string
  readonly 'fileViewer.loading': string
  readonly 'fileViewer.error': string
  readonly 'fileViewer.unsupported': string
  readonly 'fileViewer.noPdfViewer': string
  readonly 'fileViewer.empty': string
  readonly 'fileViewer.truncated': string
  readonly 'fileViewer.downloading': string
  readonly 'fileViewer.downloaded': string
  readonly 'fileViewer.downloadFailed': string
  readonly 'fileViewer.position': string
  readonly 'fileViewer.rotated': string

  // Input
  readonly 'input.clear': string
  readonly 'input.showPassword': string
  readonly 'input.hidePassword': string

  // InputMask
  readonly 'inputMask.incomplete': string

  // InputOTP
  readonly 'inputOtp.label': string
  readonly 'inputOtp.digit': string

  // Kanban
  readonly 'kanban.instructions': string
  readonly 'kanban.move': string
  readonly 'kanban.moveTo': string
  readonly 'kanban.moveUp': string
  readonly 'kanban.moveDown': string
  readonly 'kanban.toColumn': string
  readonly 'kanban.full': string
  readonly 'kanban.empty': string
  readonly 'kanban.cards': PluralMessage
  readonly 'kanban.cardsWithLimit': string
  readonly 'kanban.lifted': string
  readonly 'kanban.over': string
  readonly 'kanban.columnFull': string
  readonly 'kanban.cancelled': string
  readonly 'kanban.moving': string
  readonly 'kanban.moved': string
  readonly 'kanban.returned': string
  readonly 'kanban.fixed': string

  // Kbd
  readonly 'kbd.command': string
  readonly 'kbd.shift': string
  readonly 'kbd.ctrl': string
  readonly 'kbd.option': string
  readonly 'kbd.enter': string
  readonly 'kbd.delete': string
  readonly 'kbd.escape': string
  readonly 'kbd.tab': string
  readonly 'kbd.capslock': string
  readonly 'kbd.up': string
  readonly 'kbd.right': string
  readonly 'kbd.down': string
  readonly 'kbd.left': string
  readonly 'kbd.pageup': string
  readonly 'kbd.pagedown': string
  readonly 'kbd.home': string
  readonly 'kbd.end': string
  readonly 'kbd.help': string
  readonly 'kbd.space': string

  // MoneyField
  readonly 'moneyField.field': string
  readonly 'moneyField.currency': string
  readonly 'moneyField.increase': string
  readonly 'moneyField.decrease': string
  readonly 'moneyField.required': string
  readonly 'moneyField.invalid': string
  readonly 'moneyField.decimals': string
  readonly 'moneyField.whole': string
  readonly 'moneyField.otherCurrency': string
  readonly 'moneyField.negative': string
  readonly 'moneyField.min': string
  readonly 'moneyField.max': string

  // Navbar
  readonly 'navbar.toggleNavigation': string

  // NaturalDateInput
  readonly 'naturalDate.field': string
  readonly 'naturalDate.accept': string
  readonly 'naturalDate.clear': string
  readonly 'naturalDate.interpreted': string
  readonly 'naturalDate.hint': string
  readonly 'naturalDate.accepted': string
  readonly 'naturalDate.cleared': string
  readonly 'naturalDate.required': string
  readonly 'naturalDate.invalid': string
  readonly 'naturalDate.beforeMin': string
  readonly 'naturalDate.afterMax': string
  readonly 'naturalDate.unavailable': string
  readonly 'naturalDate.unaccepted': string

  // NumberInput
  readonly 'numberInput.increase': string
  readonly 'numberInput.decrease': string

  // Pagination
  readonly 'pagination.label': string
  readonly 'pagination.previous': string
  readonly 'pagination.next': string
  readonly 'pagination.page': string
  readonly 'pagination.jumpBackward': string
  readonly 'pagination.jumpForward': string

  // PhoneField
  readonly 'phoneField.field': string
  readonly 'phoneField.country': string
  readonly 'phoneField.noCountry': string
  readonly 'phoneField.search': string
  readonly 'phoneField.empty': string
  readonly 'phoneField.results': PluralMessage
  readonly 'phoneField.required': string
  readonly 'phoneField.countryRequired': string
  readonly 'phoneField.unknownCountry': string
  readonly 'phoneField.unavailable': string
  readonly 'phoneField.tooShort': string
  readonly 'phoneField.tooLong': string

  // ProductTour & FeatureHint
  readonly 'productTour.progress': string
  readonly 'productTour.previous': string
  readonly 'productTour.next': string
  readonly 'productTour.done': string
  readonly 'productTour.skip': string
  readonly 'productTour.gotIt': string

  // ProgressCircle
  readonly 'progressCircle.label': string

  // SearchInput
  readonly 'searchInput.placeholder': string
  readonly 'searchInput.label': string
  readonly 'searchInput.clear': string
  readonly 'searchInput.clearDefault': string

  // Select
  readonly 'select.clear': string

  // SidebarNav
  readonly 'sidebarNav.label': string

  // SignaturePad
  readonly 'signaturePad.field': string
  readonly 'signaturePad.hint': string
  readonly 'signaturePad.type': string
  readonly 'signaturePad.undo': string
  readonly 'signaturePad.clear': string
  readonly 'signaturePad.empty': string
  readonly 'signaturePad.drawn': string
  readonly 'signaturePad.typed': string
  readonly 'signaturePad.required': string

  // Snippet
  readonly 'snippet.copy': string

  // Spinner
  readonly 'spinner.label': string

  // Stat
  readonly 'stat.increasing': string
  readonly 'stat.decreasing': string
  readonly 'stat.unchanged': string

  // Stepper
  readonly 'stepper.label': string
  readonly 'stepper.step': string
  readonly 'stepper.stepWithTitle': string

  // Textarea
  readonly 'textarea.clear': string

  // Timeline
  readonly 'timeline.label': string

  // Toast
  readonly 'toast.notifications': string
  readonly 'toast.dismiss': string

  // TransferList
  readonly 'transferList.field': string
  readonly 'transferList.available': string
  readonly 'transferList.chosen': string
  readonly 'transferList.search': string
  readonly 'transferList.selectAll': string
  readonly 'transferList.selectShown': string
  readonly 'transferList.moveUp': string
  readonly 'transferList.moveDown': string
  readonly 'transferList.empty': string
  readonly 'transferList.noResults': string
  readonly 'transferList.required': string
  readonly 'transferList.move': string
  readonly 'transferList.items': PluralMessage
  readonly 'transferList.selectedCount': string
  readonly 'transferList.selectedCountHidden': string
  readonly 'transferList.results': PluralMessage
  readonly 'transferList.moved': string
  readonly 'transferList.reordered': string

  // TreeView
  readonly 'tree.empty': string
  readonly 'tree.loading': string
  readonly 'tree.loaded': string
  readonly 'tree.loadError': string

  // TreeSelect
  readonly 'treeSelect.field': string
  readonly 'treeSelect.placeholder': string
  readonly 'treeSelect.search': string
  readonly 'treeSelect.clear': string
  readonly 'treeSelect.matches': PluralMessage
  readonly 'treeSelect.noMatches': string
  readonly 'treeSelect.empty': string
  readonly 'treeSelect.loading': string
  readonly 'treeSelect.loaded': string
  readonly 'treeSelect.loadError': string
  readonly 'treeSelect.required': string

  // Audio and video players
  readonly 'mediaPlayer.play': string
  readonly 'mediaPlayer.pause': string
  readonly 'mediaPlayer.mute': string
  readonly 'mediaPlayer.unmute': string
  readonly 'mediaPlayer.volume': string
  readonly 'mediaPlayer.speed': string
  readonly 'mediaPlayer.timeDisplay': string
  readonly 'mediaPlayer.loading': string
  readonly 'mediaPlayer.playBlocked': string
  readonly 'audioPlayer.player': string
  readonly 'audioPlayer.seek': string
  readonly 'audioPlayer.skipBack': PluralMessage
  readonly 'audioPlayer.skipForward': PluralMessage
  readonly 'audioPlayer.markers': string
  readonly 'audioPlayer.markerAt': string
  readonly 'audioPlayer.jumpedToMarker': string
  readonly 'audioPlayer.loadError': string
  readonly 'videoPlayer.player': string
  readonly 'videoPlayer.seek': string
  readonly 'videoPlayer.captions': string
  readonly 'videoPlayer.captionsOff': string
  readonly 'videoPlayer.captionTrack': string
  readonly 'videoPlayer.trackSelected': string
  readonly 'videoPlayer.fullscreen': string
  readonly 'videoPlayer.exitFullscreen': string
  readonly 'videoPlayer.pictureInPicture': string
  readonly 'videoPlayer.exitPictureInPicture': string
  readonly 'videoPlayer.transcript': string
  readonly 'videoPlayer.loadError': string

  // Image comparison
  readonly 'imageCompare.label': string
  readonly 'imageCompare.before': string
  readonly 'imageCompare.after': string
  readonly 'imageCompare.slider': string
  readonly 'imageCompare.valueText': string

  // Image gallery
  readonly 'imageGallery.gallery': string
  readonly 'imageGallery.fullscreen': string
  readonly 'imageGallery.openImage': string
  readonly 'imageGallery.openNamedImage': string
  readonly 'imageGallery.close': string
  readonly 'imageGallery.previous': string
  readonly 'imageGallery.next': string
  readonly 'imageGallery.zoomIn': string
  readonly 'imageGallery.zoomOut': string
  readonly 'imageGallery.resetZoom': string
  readonly 'imageGallery.zoomLevel': string
  readonly 'imageGallery.imageOf': string
  readonly 'imageGallery.namedImageOf': string
  readonly 'imageGallery.thumbnails': string
  readonly 'imageGallery.empty': string
  readonly 'imageGallery.loadError': string

  // Overflow list
  readonly 'overflowList.list': string
  readonly 'overflowList.showMore': PluralMessage
  readonly 'overflowList.menu': string

  // QR code
  readonly 'qrCode.label': string
  readonly 'qrCode.labelFor': string
  readonly 'qrCode.empty': string
  readonly 'qrCode.tooLong': string
  readonly 'qrCode.download': string
  readonly 'qrCode.downloaded': string

  // Snap row
  readonly 'snapRow.label': string
  readonly 'snapRow.previous': string
  readonly 'snapRow.next': string
  readonly 'snapRow.item': string

  // Upload
  readonly 'upload.placeholder': string
  readonly 'upload.maxSize': string
  readonly 'upload.removeFile': string
  readonly 'upload.label': string
  readonly 'upload.required': string
  readonly 'upload.rejectedType': string
  readonly 'upload.rejectedSize': string
  readonly 'upload.rejectedCount': string
}

export type MessageKey = keyof LocalizedMessages

export type PluralMessageKey = {
  [K in MessageKey]: LocalizedMessages[K] extends PluralMessage ? K : never
}[MessageKey]

export type StringMessageKey = Exclude<MessageKey, PluralMessageKey>

/** Strict catalog type for Slavic languages (Ukrainian, Polish) requiring `one`, `few`, `many`, and `other`. */
export type SlavicLocalizedMessages = {
  readonly [K in MessageKey]: LocalizedMessages[K] extends PluralMessage ? SlavicPluralMessage : string
}

/** Partial override dictionary for single-text overrides or partial custom languages. */
export type PartialLocalizedMessages = {
  readonly [K in MessageKey]?: LocalizedMessages[K]
}
