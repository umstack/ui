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
  readonly 'calendar.selectedCount': string
  readonly 'calendar.selectedCountOfMax': string
  readonly 'calendar.added': string
  readonly 'calendar.removed': string
  readonly 'calendar.limitReached': string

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
  readonly 'chart.secondaryAxisName': string
  readonly 'chart.compareTitle': string
  readonly 'chart.valuesRange': string
  readonly 'chart.axisRange': string
  readonly 'chart.withoutData': string
  readonly 'chart.summarySparkline': string
  readonly 'chart.summarySparklineRange': string
  readonly 'chart.summaryHeatmap': string
  readonly 'chart.summaryCalendar': string
  readonly 'chart.summaryCalendarRange': string
  readonly 'chart.summaryDonut': string
  readonly 'chart.summaryDonutTotal': string
  readonly 'chart.summaryLine': string
  readonly 'chart.summaryArea': string
  readonly 'chart.summaryBar': string
  readonly 'chart.summaryCombo': string
  readonly 'chart.unitValue': PluralMessage
  readonly 'chart.unitRow': PluralMessage
  readonly 'chart.unitColumn': PluralMessage
  readonly 'chart.unitCell': PluralMessage
  readonly 'chart.unitDay': PluralMessage
  readonly 'chart.unitItem': PluralMessage
  readonly 'chart.unitSeries': PluralMessage
  readonly 'chart.unitCategory': PluralMessage

  // RadarChart, SankeyChart, CandlestickChart & SunburstChart
  readonly 'radarChart.summary': string
  readonly 'sankeyChart.from': string
  readonly 'sankeyChart.to': string
  readonly 'sankeyChart.note': string
  readonly 'sankeyChart.incoming': string
  readonly 'sankeyChart.outgoing': string
  readonly 'sankeyChart.loop': string
  readonly 'sankeyChart.loops': PluralMessage
  readonly 'sankeyChart.flow': string
  readonly 'sankeyChart.shareOf': string
  readonly 'sankeyChart.nodes': PluralMessage
  readonly 'sankeyChart.flows': PluralMessage
  readonly 'sankeyChart.summary': string
  readonly 'candlestickChart.period': string
  readonly 'candlestickChart.open': string
  readonly 'candlestickChart.high': string
  readonly 'candlestickChart.low': string
  readonly 'candlestickChart.close': string
  readonly 'candlestickChart.rising': string
  readonly 'candlestickChart.falling': string
  readonly 'candlestickChart.unchanged': string
  readonly 'candlestickChart.periods': PluralMessage
  readonly 'candlestickChart.summary': string
  readonly 'sunburstChart.shareOfParent': string
  readonly 'sunburstChart.shareOf': string
  readonly 'sunburstChart.levels': PluralMessage
  readonly 'sunburstChart.summary': string
  readonly 'sunburstChart.summaryTotal': string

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
  readonly 'commandPalette.back': string
  readonly 'commandPalette.favorites': string
  readonly 'commandPalette.recent': string
  readonly 'commandPalette.addFavorite': string
  readonly 'commandPalette.removeFavorite': string
  readonly 'commandPalette.favoriteAdded': string
  readonly 'commandPalette.favoriteRemoved': string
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
  readonly 'date.invalidParts': string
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

  // Activity feed
  readonly 'activityFeed.feed': string
  readonly 'activityFeed.empty': string
  readonly 'activityFeed.allTypes': string
  readonly 'activityFeed.filterLabel': string
  readonly 'activityFeed.showDetails': PluralMessage
  readonly 'activityFeed.hideDetails': PluralMessage
  readonly 'activityFeed.groupActors': PluralMessage
  readonly 'activityFeed.groupEvents': PluralMessage
  readonly 'activityFeed.groupTypeEvents': PluralMessage
  readonly 'activityFeed.groupTarget': string
  readonly 'activityFeed.showRemaining': string
  readonly 'activityFeed.loadMore': string
  readonly 'activityFeed.loadingMore': string
  readonly 'activityFeed.groupExpanded': PluralMessage
  readonly 'activityFeed.groupCollapsed': string
  readonly 'activityFeed.filteredAnnouncement': PluralMessage

  // Agenda list
  readonly 'agendaList.allDay': string
  readonly 'agendaList.today': string
  readonly 'agendaList.empty': string
  readonly 'agendaList.emptyDay': string
  readonly 'agendaList.continuesBefore': string
  readonly 'agendaList.continuesAfter': string
  readonly 'agendaList.movePreviousDay': string
  readonly 'agendaList.moveNextDay': string
  readonly 'agendaList.moving': string
  readonly 'agendaList.movedTo': string
  readonly 'agendaList.returned': string
  readonly 'agendaList.eventCount': PluralMessage

  // Code block
  readonly 'codeBlock.region': string
  readonly 'codeBlock.copy': string
  readonly 'codeBlock.copied': string
  readonly 'codeBlock.copyFailed': string
  readonly 'codeBlock.markedLine': string

  // Comment thread
  readonly 'commentThread.thread': string
  readonly 'commentThread.empty': string
  readonly 'commentThread.resolvedBadge': string
  readonly 'commentThread.resolveThread': string
  readonly 'commentThread.reopenThread': string
  readonly 'commentThread.resolveComment': string
  readonly 'commentThread.reopenComment': string
  readonly 'commentThread.showResolved': string
  readonly 'commentThread.hideResolved': string
  readonly 'commentThread.reply': string
  readonly 'commentThread.deleteComment': string
  readonly 'commentThread.cancel': string
  readonly 'commentThread.submitReply': string
  readonly 'commentThread.submitComment': string
  readonly 'commentThread.replyPlaceholder': string
  readonly 'commentThread.commentPlaceholder': string
  readonly 'commentThread.replyInputLabel': string
  readonly 'commentThread.newCommentLabel': string
  readonly 'commentThread.emptyError': string
  readonly 'commentThread.posting': string
  readonly 'commentThread.postError': string
  readonly 'commentThread.edited': string
  readonly 'commentThread.repliesCount': PluralMessage
  readonly 'commentThread.hideReplies': PluralMessage
  readonly 'commentThread.threadCount': PluralMessage
  readonly 'commentThread.resolvedAnnouncement': string
  readonly 'commentThread.reopenedAnnouncement': string
  readonly 'commentThread.commentResolvedAnnouncement': string
  readonly 'commentThread.commentReopenedAnnouncement': string
  readonly 'commentThread.replyPostedAnnouncement': string
  readonly 'commentThread.deletedAnnouncement': string

  // Comparison table
  readonly 'comparisonTable.table': string
  readonly 'comparisonTable.featureColumn': string
  readonly 'comparisonTable.differencesOnly': string
  readonly 'comparisonTable.included': string
  readonly 'comparisonTable.notIncluded': string
  readonly 'comparisonTable.partial': string
  readonly 'comparisonTable.notSpecified': string
  readonly 'comparisonTable.empty': string
  readonly 'comparisonTable.noDifferences': string
  readonly 'comparisonTable.summary': PluralMessage
  readonly 'comparisonTable.expandGroup': string
  readonly 'comparisonTable.collapseGroup': string
  readonly 'comparisonTable.showingDifferences': PluralMessage
  readonly 'comparisonTable.showingAll': PluralMessage

  // Duration field
  readonly 'durationField.field': string
  readonly 'durationField.hours': string
  readonly 'durationField.minutes': string
  readonly 'durationField.hoursUnit': string
  readonly 'durationField.minutesUnit': string
  readonly 'durationField.increase': string
  readonly 'durationField.decrease': string
  readonly 'durationField.clear': string
  readonly 'durationField.cleared': string
  readonly 'durationField.required': string
  readonly 'durationField.invalid': string
  readonly 'durationField.unreadable': string
  readonly 'durationField.zero': string
  readonly 'durationField.min': string
  readonly 'durationField.max': string
  readonly 'editableText.field': string
  readonly 'editableText.edit': string
  readonly 'editableText.editNamed': string
  readonly 'editableText.save': string
  readonly 'editableText.cancel': string
  readonly 'editableText.empty': string
  readonly 'editableText.saving': string
  readonly 'editableText.saved': string
  readonly 'editableText.failed': string
  readonly 'editableText.required': string

  // Event calendar
  readonly 'eventCalendar.previous': string
  readonly 'eventCalendar.next': string
  readonly 'eventCalendar.today': string
  readonly 'eventCalendar.viewGroup': string
  readonly 'eventCalendar.month': string
  readonly 'eventCalendar.week': string
  readonly 'eventCalendar.day': string
  readonly 'eventCalendar.allDay': string
  readonly 'eventCalendar.noEvents': string
  readonly 'eventCalendar.moreEvents': string
  readonly 'eventCalendar.moveHandle': string
  readonly 'eventCalendar.moveMenu': string
  readonly 'eventCalendar.moveEarlier': string
  readonly 'eventCalendar.moveLater': string
  readonly 'eventCalendar.movePreviousDay': string
  readonly 'eventCalendar.moveNextDay': string
  readonly 'eventCalendar.extendDuration': string
  readonly 'eventCalendar.shortenDuration': string
  readonly 'eventCalendar.continuesBefore': string
  readonly 'eventCalendar.continuesAfter': string
  readonly 'eventCalendar.lifted': string
  readonly 'eventCalendar.target': string
  readonly 'eventCalendar.moving': string
  readonly 'eventCalendar.movedTo': string
  readonly 'eventCalendar.returned': string
  readonly 'eventCalendar.cancelled': string
  readonly 'eventCalendar.keyboardInstructions': string
  readonly 'eventCalendar.openDay': string
  readonly 'eventCalendar.weekNumber': string
  readonly 'eventCalendar.repeatedHour': string

  // Expandable text
  readonly 'expandableText.showMore': string
  readonly 'expandableText.showLess': string

  // Flow diagram
  readonly 'flowDiagram.diagram': string
  readonly 'flowDiagram.empty': string
  readonly 'flowDiagram.stage': string
  readonly 'flowDiagram.statusPending': string
  readonly 'flowDiagram.statusActive': string
  readonly 'flowDiagram.statusApproved': string
  readonly 'flowDiagram.statusRejected': string
  readonly 'flowDiagram.statusSkipped': string
  readonly 'flowDiagram.incoming': string
  readonly 'flowDiagram.outgoing': string
  readonly 'flowDiagram.returnsTo': string
  readonly 'flowDiagram.details': string
  readonly 'flowDiagram.cycleWarning': string
  readonly 'flowDiagram.summary': string
  readonly 'flowDiagram.selected': string

  // Formula viewer
  readonly 'formulaViewer.copy': string
  readonly 'formulaViewer.copied': string
  readonly 'formulaViewer.copyFailed': string
  readonly 'formulaViewer.showSource': string
  readonly 'formulaViewer.hideSource': string
  readonly 'formulaViewer.invalidFormula': string
  readonly 'formulaViewer.unsupportedCommand': string
  readonly 'formulaViewer.empty': string

  // Gantt chart
  readonly 'ganttChart.taskColumn': string
  readonly 'ganttChart.scaleGroup': string
  readonly 'ganttChart.day': string
  readonly 'ganttChart.week': string
  readonly 'ganttChart.month': string
  readonly 'ganttChart.empty': string
  readonly 'ganttChart.milestone': string
  readonly 'ganttChart.today': string
  readonly 'ganttChart.noEnd': string
  readonly 'ganttChart.dependsOn': string
  readonly 'ganttChart.dependencyConflict': string
  readonly 'ganttChart.dependencyCycle': string
  readonly 'ganttChart.dependencyMissing': string
  readonly 'ganttChart.progress': string
  readonly 'ganttChart.moveHandle': string
  readonly 'ganttChart.moveMenu': string
  readonly 'ganttChart.shiftEarlier': string
  readonly 'ganttChart.shiftLater': string
  readonly 'ganttChart.extendTask': string
  readonly 'ganttChart.shortenTask': string
  readonly 'ganttChart.lifted': string
  readonly 'ganttChart.moving': string
  readonly 'ganttChart.movedTo': string
  readonly 'ganttChart.returned': string
  readonly 'ganttChart.cancelled': string
  readonly 'ganttChart.keyboardInstructions': string

  // JSON viewer
  readonly 'jsonViewer.tree': string
  readonly 'jsonViewer.search': string
  readonly 'jsonViewer.searchPlaceholder': string
  readonly 'jsonViewer.clearSearch': string
  readonly 'jsonViewer.expandAll': string
  readonly 'jsonViewer.collapseAll': string
  readonly 'jsonViewer.copy': string
  readonly 'jsonViewer.copied': string
  readonly 'jsonViewer.copyFailed': string
  readonly 'jsonViewer.invalidJson': string
  readonly 'jsonViewer.empty': string
  readonly 'jsonViewer.noMatches': string
  readonly 'jsonViewer.circular': string
  readonly 'jsonViewer.items': PluralMessage
  readonly 'jsonViewer.keys': PluralMessage
  readonly 'jsonViewer.matches': PluralMessage
  readonly 'jsonViewer.truncated': string

  // Log viewer
  readonly 'logViewer.region': string
  readonly 'logViewer.search': string
  readonly 'logViewer.searchPlaceholder': string
  readonly 'logViewer.clearSearch': string
  readonly 'logViewer.levelsGroup': string
  readonly 'logViewer.debug': string
  readonly 'logViewer.info': string
  readonly 'logViewer.warn': string
  readonly 'logViewer.error': string
  readonly 'logViewer.follow': string
  readonly 'logViewer.jumpToLatest': string
  readonly 'logViewer.copy': string
  readonly 'logViewer.copied': string
  readonly 'logViewer.copyFailed': string
  readonly 'logViewer.empty': string
  readonly 'logViewer.noMatches': string
  readonly 'logViewer.showDetails': string
  readonly 'logViewer.hideDetails': string
  readonly 'logViewer.summary': string
  readonly 'logViewer.followingEnabled': string
  readonly 'logViewer.followingPaused': string
  readonly 'logViewer.newEntries': string

  // Markdown viewer
  readonly 'markdownViewer.copyCode': string
  readonly 'markdownViewer.copied': string
  readonly 'markdownViewer.copyFailed': string
  readonly 'markdownViewer.newTab': string
  readonly 'markdownViewer.tableRegion': string
  readonly 'markdownViewer.tooLong': string
  readonly 'markdownViewer.taskCompleted': string
  readonly 'markdownViewer.taskIncomplete': string

  // Month picker
  readonly 'monthPicker.field': string
  readonly 'monthPicker.previousYear': string
  readonly 'monthPicker.nextYear': string
  readonly 'monthPicker.year': string
  readonly 'monthPicker.clear': string
  readonly 'monthPicker.required': string
  readonly 'monthPicker.invalid': string
  readonly 'monthPicker.min': string
  readonly 'monthPicker.max': string
  readonly 'monthPicker.unavailable': string
  readonly 'monthPicker.selected': string
  readonly 'monthPicker.cleared': string

  // Org chart
  readonly 'orgChart.chart': string
  readonly 'orgChart.empty': string
  readonly 'orgChart.expandNode': string
  readonly 'orgChart.collapseNode': string
  readonly 'orgChart.expandAll': string
  readonly 'orgChart.collapseAll': string
  readonly 'orgChart.searchLabel': string
  readonly 'orgChart.searchPlaceholder': string
  readonly 'orgChart.clearSearch': string
  readonly 'orgChart.directReports': PluralMessage
  readonly 'orgChart.noResults': string
  readonly 'orgChart.searchFound': PluralMessage
  readonly 'orgChart.expanded': string
  readonly 'orgChart.collapsed': string
  readonly 'orgChart.selected': string
  readonly 'orgChart.deselected': string

  // Pivot table
  readonly 'richSelect.field': string
  readonly 'richSelect.placeholder': string
  readonly 'richSelect.search': string
  readonly 'richSelect.clear': string
  readonly 'richSelect.empty': string
  readonly 'richSelect.loading': string
  readonly 'richSelect.required': string
  readonly 'richSelect.results': PluralMessage
  readonly 'richSelect.selected': PluralMessage
  readonly 'virtualTable.table': string
  readonly 'virtualTable.empty': string
  readonly 'virtualTable.loading': string
  readonly 'virtualTable.loadingRow': string
  readonly 'virtualTable.selection': string
  readonly 'virtualTable.selectAll': string
  readonly 'virtualTable.selectRow': string
  readonly 'virtualTable.selected': PluralMessage
  readonly 'virtualTable.sortedAscending': string
  readonly 'virtualTable.sortedDescending': string
  readonly 'contextMenu.menu': string
  readonly 'menubar.bar': string
  readonly 'hoverCard.card': string
  readonly 'rangeSlider.field': string
  readonly 'rangeSlider.start': string
  readonly 'rangeSlider.end': string
  readonly 'rangeSlider.range': string
  readonly 'splitter.handle': string
  readonly 'splitter.value': string
  readonly 'pivotTable.table': string
  readonly 'pivotTable.rowsHeader': string
  readonly 'pivotTable.valueHeader': string
  readonly 'pivotTable.total': string
  readonly 'pivotTable.grandTotal': string
  readonly 'pivotTable.empty': string
  readonly 'pivotTable.aggregatorLabel': string
  readonly 'pivotTable.aggregatorSum': string
  readonly 'pivotTable.aggregatorCount': string
  readonly 'pivotTable.aggregatorAvg': string
  readonly 'pivotTable.aggregatorMin': string
  readonly 'pivotTable.aggregatorMax': string
  readonly 'pivotTable.expandRow': string
  readonly 'pivotTable.collapseRow': string
  readonly 'pivotTable.sortedAscending': string
  readonly 'pivotTable.sortedDescending': string
  readonly 'pivotTable.aggregatorAnnouncement': string
  readonly 'pivotTable.noValue': string
  readonly 'pivotTable.cell': string
  readonly 'pivotTable.groups': PluralMessage
  readonly 'pivotTable.fromRecords': PluralMessage

  // Repeat rule
  readonly 'repeatRule.field': string
  readonly 'repeatRule.frequency': string
  readonly 'repeatRule.interval': string
  readonly 'repeatRule.weekdays': string
  readonly 'repeatRule.monthlyMode': string
  readonly 'repeatRule.monthlyByDay': string
  readonly 'repeatRule.monthlyByWeekday': string
  readonly 'repeatRule.dayOfMonth': string
  readonly 'repeatRule.lastDay': string
  readonly 'repeatRule.ordinal': string
  readonly 'repeatRule.weekday': string
  readonly 'repeatRule.month': string
  readonly 'repeatRule.ends': string
  readonly 'repeatRule.endNever': string
  readonly 'repeatRule.endUntil': string
  readonly 'repeatRule.endCount': string
  readonly 'repeatRule.untilDate': string
  readonly 'repeatRule.occurrences': string
  readonly 'repeatRule.previewHeading': string
  readonly 'repeatRule.previewEmpty': string
  readonly 'repeatRule.unavailableBadge': string
  readonly 'repeatRule.freqDaily': string
  readonly 'repeatRule.freqWeekly': string
  readonly 'repeatRule.freqMonthly': string
  readonly 'repeatRule.freqYearly': string
  readonly 'repeatRule.freqNone': string
  readonly 'repeatRule.freqCustom': string
  readonly 'repeatRule.unsupported': string
  readonly 'repeatRule.ordinalFirst': string
  readonly 'repeatRule.ordinalSecond': string
  readonly 'repeatRule.ordinalThird': string
  readonly 'repeatRule.ordinalFourth': string
  readonly 'repeatRule.ordinalLast': string
  readonly 'repeatRule.required': string
  readonly 'repeatRule.invalid': string
  readonly 'repeatRule.untilBeforeStart': string
  readonly 'repeatRule.untilOutOfRange': string
  readonly 'repeatRule.untilRequired': string
  readonly 'repeatRule.countInvalid': string
  readonly 'repeatRule.intervalInvalid': string
  readonly 'repeatRule.weekdaysRequired': string
  readonly 'repeatRule.everyDays': PluralMessage
  readonly 'repeatRule.everyWeeks': PluralMessage
  readonly 'repeatRule.everyMonths': PluralMessage
  readonly 'repeatRule.everyYears': PluralMessage
  readonly 'repeatRule.onWeekdays': string
  readonly 'repeatRule.onDay': string
  readonly 'repeatRule.onLastDay': string
  readonly 'repeatRule.onFirst': string
  readonly 'repeatRule.onSecond': string
  readonly 'repeatRule.onThird': string
  readonly 'repeatRule.onFourth': string
  readonly 'repeatRule.onLast': string
  readonly 'repeatRule.onDate': string
  readonly 'repeatRule.onLastDayOfMonth': string
  readonly 'repeatRule.inMonth': string
  readonly 'repeatRule.until': string
  readonly 'repeatRule.times': PluralMessage

  // Resource planner
  readonly 'resourcePlanner.resourceColumn': string
  readonly 'resourcePlanner.previous': string
  readonly 'resourcePlanner.next': string
  readonly 'resourcePlanner.today': string
  readonly 'resourcePlanner.viewGroup': string
  readonly 'resourcePlanner.day': string
  readonly 'resourcePlanner.week': string
  readonly 'resourcePlanner.groupFilter': string
  readonly 'resourcePlanner.allGroups': string
  readonly 'resourcePlanner.empty': string
  readonly 'resourcePlanner.conflict': string
  readonly 'resourcePlanner.unavailable': string
  readonly 'resourcePlanner.allDay': string
  readonly 'resourcePlanner.repeatedHour': string
  readonly 'resourcePlanner.capacity': string
  readonly 'resourcePlanner.moveHandle': string
  readonly 'resourcePlanner.moveMenu': string
  readonly 'resourcePlanner.shiftEarlier': string
  readonly 'resourcePlanner.shiftLater': string
  readonly 'resourcePlanner.moveToResource': string
  readonly 'resourcePlanner.place': string
  readonly 'resourcePlanner.lifted': string
  readonly 'resourcePlanner.target': string
  readonly 'resourcePlanner.moving': string
  readonly 'resourcePlanner.movedTo': string
  readonly 'resourcePlanner.returned': string
  readonly 'resourcePlanner.cancelled': string
  readonly 'resourcePlanner.keyboardInstructions': string

  // Seat map
  readonly 'seatMap.map': string
  readonly 'seatMap.empty': string
  readonly 'seatMap.stage': string
  readonly 'seatMap.zoomIn': string
  readonly 'seatMap.zoomOut': string
  readonly 'seatMap.zoomReset': string
  readonly 'seatMap.clearSelection': string
  readonly 'seatMap.available': string
  readonly 'seatMap.selected': string
  readonly 'seatMap.occupied': string
  readonly 'seatMap.reserved': string
  readonly 'seatMap.disabled': string
  readonly 'seatMap.accessible': string
  readonly 'seatMap.selectedCount': string
  readonly 'seatMap.selectedCountOfMax': string
  readonly 'seatMap.row': string
  readonly 'seatMap.selectedItem': string
  readonly 'seatMap.deselectedItem': string
  readonly 'seatMap.limitReachedAnnouncement': string
  readonly 'seatMap.zoomAnnouncement': string
  readonly 'seatMap.removedItem': string
  readonly 'seatMap.required': string

  // Timetable
  readonly 'timetable.periodColumn': string
  readonly 'timetable.roomFilter': string
  readonly 'timetable.allRooms': string
  readonly 'timetable.weekFilter': string
  readonly 'timetable.bothWeeks': string
  readonly 'timetable.oddWeek': string
  readonly 'timetable.evenWeek': string
  readonly 'timetable.today': string
  readonly 'timetable.emptyCell': string
  readonly 'timetable.emptyDay': string
  readonly 'timetable.continued': string
  readonly 'timetable.conflict': string
  readonly 'timetable.moveHandle': string
  readonly 'timetable.moveMenu': string
  readonly 'timetable.previousPeriod': string
  readonly 'timetable.nextPeriod': string
  readonly 'timetable.previousDay': string
  readonly 'timetable.nextDay': string
  readonly 'timetable.place': string
  readonly 'timetable.lifted': string
  readonly 'timetable.target': string
  readonly 'timetable.moving': string
  readonly 'timetable.movedTo': string
  readonly 'timetable.returned': string
  readonly 'timetable.cancelled': string
  readonly 'timetable.keyboardInstructions': string

  // Week picker
  readonly 'weekPicker.field': string
  readonly 'weekPicker.previousMonth': string
  readonly 'weekPicker.nextMonth': string
  readonly 'weekPicker.weekHeader': string
  readonly 'weekPicker.weekShort': string
  readonly 'weekPicker.weekLabel': string
  readonly 'weekPicker.clear': string
  readonly 'weekPicker.required': string
  readonly 'weekPicker.invalid': string
  readonly 'weekPicker.min': string
  readonly 'weekPicker.max': string
  readonly 'weekPicker.unavailable': string
  readonly 'weekPicker.selected': string
  readonly 'weekPicker.cleared': string

  // Working hours
  readonly 'workingHours.field': string
  readonly 'workingHours.closed': string
  readonly 'workingHours.open': string
  readonly 'workingHours.startTime': string
  readonly 'workingHours.endTime': string
  readonly 'workingHours.addBreak': string
  readonly 'workingHours.removeShift': string
  readonly 'workingHours.copy': string
  readonly 'workingHours.copyHeading': string
  readonly 'workingHours.copyAll': string
  readonly 'workingHours.copyWeekdays': string
  readonly 'workingHours.copyWeekend': string
  readonly 'workingHours.copyApply': string
  readonly 'workingHours.copyCancel': string
  readonly 'workingHours.overnightBadge': string
  readonly 'workingHours.breakBadge': string
  readonly 'workingHours.hoursUnit': string
  readonly 'workingHours.minutesUnit': string
  readonly 'workingHours.required': string
  readonly 'workingHours.invalidTime': string
  readonly 'workingHours.emptyShift': string
  readonly 'workingHours.overnightDisallowed': string
  readonly 'workingHours.overlap': string
  readonly 'workingHours.overnightOverlap': string
  readonly 'workingHours.copiedStatus': string

  // Drag
  readonly 'drag.lifted': string
  readonly 'drag.moved': string
  readonly 'drag.dropped': string
  readonly 'drag.cancelled': string
  readonly 'drag.unnamed': string

  // SplitTabs
  readonly 'splitTabs.label': string
  readonly 'splitTabs.start': string
  readonly 'splitTabs.end': string

  // AccountSwitcher
  readonly 'accountSwitcher.switcher': string
  readonly 'accountSwitcher.search': string
  readonly 'accountSwitcher.empty': string
  readonly 'accountSwitcher.actions': string
  readonly 'accountSwitcher.selected': string

  // AddressField
  readonly 'addressField.group': string
  readonly 'addressField.region': string
  readonly 'addressField.city': string
  readonly 'addressField.street': string
  readonly 'addressField.building': string
  readonly 'addressField.postcode': string
  readonly 'addressField.required': string
  readonly 'addressField.invalidPostcode': string
  readonly 'addressField.otherPostcode': string

  // AppFrame
  readonly 'appFrame.skipToContent': string
  readonly 'appFrame.openMenu': string
  readonly 'appFrame.closeMenu': string
  readonly 'appFrame.collapseSidebar': string
  readonly 'appFrame.expandSidebar': string
  readonly 'appFrame.mobileNavigation': string
  readonly 'appFrame.sidebarNavigation': string

  // BarcodeScanner
  readonly 'barcodeScanner.field': string
  readonly 'barcodeScanner.inputLabel': string
  readonly 'barcodeScanner.startScan': string
  readonly 'barcodeScanner.stopScan': string
  readonly 'barcodeScanner.scanFromImage': string
  readonly 'barcodeScanner.clear': string
  readonly 'barcodeScanner.livePreviewLabel': string
  readonly 'barcodeScanner.required': string
  readonly 'barcodeScanner.scanning': string
  readonly 'barcodeScanner.stopped': string
  readonly 'barcodeScanner.scanned': string
  readonly 'barcodeScanner.noBarcodeFound': string
  readonly 'barcodeScanner.cleared': string
  readonly 'barcodeScanner.detectorUnsupported': string
  readonly 'barcodeScanner.errorInsecure': string
  readonly 'barcodeScanner.errorDenied': string
  readonly 'barcodeScanner.errorNotFound': string
  readonly 'barcodeScanner.errorInUse': string
  readonly 'barcodeScanner.errorUnsupported': string
  readonly 'barcodeScanner.errorUnknown': string

  // Breadcrumbs
  readonly 'breadcrumbs.expandLabel': string
  readonly 'breadcrumbs.collapsedMenuLabel': string

  // CameraCapture
  readonly 'cameraCapture.field': string
  readonly 'cameraCapture.openCamera': string
  readonly 'cameraCapture.closeCamera': string
  readonly 'cameraCapture.takePhoto': string
  readonly 'cameraCapture.switchCamera': string
  readonly 'cameraCapture.retake': string
  readonly 'cameraCapture.uploadPhoto': string
  readonly 'cameraCapture.removePhoto': string
  readonly 'cameraCapture.empty': string
  readonly 'cameraCapture.previewAlt': string
  readonly 'cameraCapture.livePreviewLabel': string
  readonly 'cameraCapture.required': string
  readonly 'cameraCapture.invalidFile': string
  readonly 'cameraCapture.tooLarge': string
  readonly 'cameraCapture.captureFailed': string
  readonly 'cameraCapture.cameraOpening': string
  readonly 'cameraCapture.cameraActive': string
  readonly 'cameraCapture.cameraClosed': string
  readonly 'cameraCapture.processing': string
  readonly 'cameraCapture.photoCaptured': string
  readonly 'cameraCapture.photoUploaded': string
  readonly 'cameraCapture.photoRemoved': string
  readonly 'cameraCapture.errorInsecure': string
  readonly 'cameraCapture.errorDenied': string
  readonly 'cameraCapture.errorNotFound': string
  readonly 'cameraCapture.errorInUse': string
  readonly 'cameraCapture.errorUnsupported': string
  readonly 'cameraCapture.errorUnknown': string

  // CascadingSelect
  readonly 'cascadingSelect.group': string
  readonly 'cascadingSelect.placeholder': string
  readonly 'cascadingSelect.loading': string
  readonly 'cascadingSelect.loadError': string
  readonly 'cascadingSelect.retry': string
  readonly 'cascadingSelect.empty': string
  readonly 'cascadingSelect.loaded': string
  readonly 'cascadingSelect.required': string
  readonly 'cascadingSelect.removed': string

  // ChartShape
  readonly 'chartShape.controls': string
  readonly 'chartShape.bin': string
  readonly 'chartShape.count': string
  readonly 'chartShape.density': string
  readonly 'chartShape.series': string
  readonly 'chartShape.size': string
  readonly 'chartShape.stage': string
  readonly 'chartShape.conversion': string
  readonly 'chartShape.overallShare': string
  readonly 'chartShape.group': string
  readonly 'chartShape.item': string
  readonly 'chartShape.metric': string
  readonly 'chartShape.target': string
  readonly 'chartShape.zone': string
  readonly 'chartShape.scale': string
  readonly 'chartShape.overlapping': string
  readonly 'chartShape.zoomIn': string
  readonly 'chartShape.zoomOut': string
  readonly 'chartShape.zoomReset': string
  readonly 'chartShape.panLeft': string
  readonly 'chartShape.panRight': string
  readonly 'chartShape.panUp': string
  readonly 'chartShape.panDown': string
  readonly 'chartShape.zoomLevel': string
  readonly 'chartShape.exportSvg': string
  readonly 'chartShape.exportPng': string
  readonly 'chartShape.exportCsv': string
  readonly 'chartShape.exportDone': string
  readonly 'chartShape.exportFailed': string
  readonly 'chartShape.pause': string
  readonly 'chartShape.resume': string
  readonly 'chartShape.liveActive': string
  readonly 'chartShape.livePaused': string
  readonly 'chartShape.liveBuffered': string
  readonly 'chartShape.unitBin': PluralMessage
  readonly 'chartShape.unitPoint': PluralMessage
  readonly 'chartShape.unitStage': PluralMessage
  readonly 'chartShape.unitSample': PluralMessage
  readonly 'chartShape.missingValues': string
  readonly 'chartShape.outsideValues': string
  readonly 'chartShape.meanValue': string
  readonly 'chartShape.scaleRange': string
  readonly 'chartShape.startingAt': string
  readonly 'chartShape.totalValue': string
  readonly 'chartShape.summaryHistogram': string
  readonly 'chartShape.summaryScatter': string
  readonly 'chartShape.summaryGauge': string
  readonly 'chartShape.summaryGaugeEmpty': string
  readonly 'chartShape.summaryFunnel': string
  readonly 'chartShape.summaryTreemap': string
  readonly 'chartShape.summaryLive': string

  // ChoiceCards
  readonly 'choiceCards.group': string
  readonly 'choiceCards.required': string
  readonly 'choiceCards.selected': string
  readonly 'choiceCards.deselected': string

  // ConfirmPopover
  readonly 'confirmPopover.title': string
  readonly 'confirmPopover.failed': string
  readonly 'confirmPopover.cancel': string
  readonly 'confirmPopover.confirm': string

  // ConnectionBar
  readonly 'connectionBar.offline': string
  readonly 'connectionBar.reconnecting': string
  readonly 'connectionBar.online': string
  readonly 'connectionBar.dismiss': string
  readonly 'connectionBar.retry': string

  // ConsentField
  readonly 'consentField.versionPrefix': string
  readonly 'consentField.required': string
  readonly 'consentField.textUpdated': string

  // CookieConsent
  readonly 'cookieConsent.title': string
  readonly 'cookieConsent.description': string
  readonly 'cookieConsent.policy': string
  readonly 'cookieConsent.rejectAll': string
  readonly 'cookieConsent.acceptAll': string
  readonly 'cookieConsent.customize': string
  readonly 'cookieConsent.save': string
  readonly 'cookieConsent.essential': string
  readonly 'cookieConsent.essentialDescription': string
  readonly 'cookieConsent.preferences': string
  readonly 'cookieConsent.preferencesDescription': string
  readonly 'cookieConsent.analytics': string
  readonly 'cookieConsent.analyticsDescription': string
  readonly 'cookieConsent.marketing': string
  readonly 'cookieConsent.marketingDescription': string

  // Countdown
  readonly 'countdown.invalid': string
  readonly 'countdown.completed': string

  // CountryPicker
  readonly 'countryPicker.field': string
  readonly 'countryPicker.placeholder': string
  readonly 'countryPicker.search': string
  readonly 'countryPicker.clear': string
  readonly 'countryPicker.empty': string
  readonly 'countryPicker.results': PluralMessage
  readonly 'countryPicker.required': string

  // CurrencyPicker
  readonly 'currencyPicker.field': string
  readonly 'currencyPicker.placeholder': string
  readonly 'currencyPicker.search': string
  readonly 'currencyPicker.clear': string
  readonly 'currencyPicker.empty': string
  readonly 'currencyPicker.results': PluralMessage
  readonly 'currencyPicker.required': string

  // LanguagePicker
  readonly 'languagePicker.field': string
  readonly 'languagePicker.placeholder': string
  readonly 'languagePicker.search': string
  readonly 'languagePicker.clear': string
  readonly 'languagePicker.empty': string
  readonly 'languagePicker.results': PluralMessage
  readonly 'languagePicker.required': string

  // TimeZonePicker
  readonly 'timeZonePicker.field': string
  readonly 'timeZonePicker.placeholder': string
  readonly 'timeZonePicker.search': string
  readonly 'timeZonePicker.clear': string
  readonly 'timeZonePicker.empty': string
  readonly 'timeZonePicker.results': PluralMessage
  readonly 'timeZonePicker.required': string

  // EmojiPicker
  readonly 'emojiPicker.field': string
  readonly 'emojiPicker.placeholder': string
  readonly 'emojiPicker.search': string
  readonly 'emojiPicker.clear': string
  readonly 'emojiPicker.empty': string
  readonly 'emojiPicker.results': PluralMessage
  readonly 'emojiPicker.selected': string
  readonly 'emojiPicker.skinTone': string
  readonly 'emojiPicker.required': string
  readonly 'emojiPicker.recent': string
  readonly 'emojiPicker.smileys': string
  readonly 'emojiPicker.gestures': string
  readonly 'emojiPicker.nature': string
  readonly 'emojiPicker.food': string
  readonly 'emojiPicker.travel': string
  readonly 'emojiPicker.activities': string
  readonly 'emojiPicker.objects': string
  readonly 'emojiPicker.symbols': string
  readonly 'emojiPicker.toneDefault': string
  readonly 'emojiPicker.toneLight': string
  readonly 'emojiPicker.toneMediumLight': string
  readonly 'emojiPicker.toneMedium': string
  readonly 'emojiPicker.toneMediumDark': string
  readonly 'emojiPicker.toneDark': string

  // FilterBuilder
  readonly 'filterBuilder.field': string
  readonly 'filterBuilder.combinator': string
  readonly 'filterBuilder.rule': string
  readonly 'filterBuilder.group': string
  readonly 'filterBuilder.matchAll': string
  readonly 'filterBuilder.matchAny': string
  readonly 'filterBuilder.selectField': string
  readonly 'filterBuilder.selectOperator': string
  readonly 'filterBuilder.value': string
  readonly 'filterBuilder.valueFrom': string
  readonly 'filterBuilder.valueTo': string
  readonly 'filterBuilder.booleanTrue': string
  readonly 'filterBuilder.booleanFalse': string
  readonly 'filterBuilder.addRule': string
  readonly 'filterBuilder.addGroup': string
  readonly 'filterBuilder.removeRule': string
  readonly 'filterBuilder.removeGroup': string
  readonly 'filterBuilder.clear': string
  readonly 'filterBuilder.empty': string
  readonly 'filterBuilder.required': string
  readonly 'filterBuilder.invalid': string
  readonly 'filterBuilder.ruleAdded': string
  readonly 'filterBuilder.ruleRemoved': string
  readonly 'filterBuilder.groupAdded': string
  readonly 'filterBuilder.groupRemoved': string
  readonly 'filterBuilder.cleared': string
  readonly 'filterBuilder.equals': string
  readonly 'filterBuilder.notEquals': string
  readonly 'filterBuilder.contains': string
  readonly 'filterBuilder.notContains': string
  readonly 'filterBuilder.startsWith': string
  readonly 'filterBuilder.endsWith': string
  readonly 'filterBuilder.gt': string
  readonly 'filterBuilder.gte': string
  readonly 'filterBuilder.lt': string
  readonly 'filterBuilder.lte': string
  readonly 'filterBuilder.between': string
  readonly 'filterBuilder.in': string
  readonly 'filterBuilder.isEmpty': string
  readonly 'filterBuilder.isNotEmpty': string
  readonly 'filterBuilder.summaryEquals': string
  readonly 'filterBuilder.summaryNotEquals': string
  readonly 'filterBuilder.summaryIn': string
  readonly 'filterBuilder.summaryAnd': string
  readonly 'filterBuilder.summaryOr': string

  // HelpPanel
  readonly 'helpPanel.panel': string
  readonly 'helpPanel.close': string
  readonly 'helpPanel.search': string
  readonly 'helpPanel.searchPlaceholder': string
  readonly 'helpPanel.currentPage': string
  readonly 'helpPanel.allTopics': string
  readonly 'helpPanel.linksHeading': string
  readonly 'helpPanel.shortcutsHeading': string
  readonly 'helpPanel.empty': string
  readonly 'helpPanel.contextChanged': string

  // ImageAnnotator
  readonly 'imageAnnotator.field': string
  readonly 'imageAnnotator.chooseImage': string
  readonly 'imageAnnotator.toolPen': string
  readonly 'imageAnnotator.toolArrow': string
  readonly 'imageAnnotator.toolRect': string
  readonly 'imageAnnotator.toolText': string
  readonly 'imageAnnotator.colorGroup': string
  readonly 'imageAnnotator.noteLabel': string
  readonly 'imageAnnotator.notePlaceholder': string
  readonly 'imageAnnotator.addNote': string
  readonly 'imageAnnotator.addShape': string
  readonly 'imageAnnotator.undo': string
  readonly 'imageAnnotator.redo': string
  readonly 'imageAnnotator.clear': string
  readonly 'imageAnnotator.penItem': string
  readonly 'imageAnnotator.arrowItem': string
  readonly 'imageAnnotator.rectItem': string
  readonly 'imageAnnotator.moveItem': string
  readonly 'imageAnnotator.moved': string
  readonly 'imageAnnotator.removeItem': string
  readonly 'imageAnnotator.emptyImage': string
  readonly 'imageAnnotator.canvasLabel': string
  readonly 'imageAnnotator.drawing': string
  readonly 'imageAnnotator.noMarks': string
  readonly 'imageAnnotator.required': string
  readonly 'imageAnnotator.invalidFile': string
  readonly 'imageAnnotator.tooLarge': string
  readonly 'imageAnnotator.loadFailed': string
  readonly 'imageAnnotator.exportBlocked': string
  readonly 'imageAnnotator.loading': string
  readonly 'imageAnnotator.limitReached': string
  readonly 'imageAnnotator.addedPen': string
  readonly 'imageAnnotator.addedArrow': string
  readonly 'imageAnnotator.addedRect': string
  readonly 'imageAnnotator.addedText': string
  readonly 'imageAnnotator.removedItem': string
  readonly 'imageAnnotator.cleared': string
  readonly 'imageAnnotator.undone': string
  readonly 'imageAnnotator.redone': string
  readonly 'imageAnnotator.imageLoaded': string
  readonly 'imageAnnotator.colorRed': string
  readonly 'imageAnnotator.colorBlue': string
  readonly 'imageAnnotator.colorGreen': string
  readonly 'imageAnnotator.colorAmber': string
  readonly 'imageAnnotator.colorBlack': string
  readonly 'imageAnnotator.colorWhite': string

  // ImageCropper
  readonly 'imageCropper.field': string
  readonly 'imageCropper.chooseImage': string
  readonly 'imageCropper.replaceImage': string
  readonly 'imageCropper.removeImage': string
  readonly 'imageCropper.rotateLeft': string
  readonly 'imageCropper.rotateRight': string
  readonly 'imageCropper.flipHorizontal': string
  readonly 'imageCropper.size': string
  readonly 'imageCropper.width': string
  readonly 'imageCropper.height': string
  readonly 'imageCropper.resetCrop': string
  readonly 'imageCropper.empty': string
  readonly 'imageCropper.stageLabel': string
  readonly 'imageCropper.cropFrameLabel': string
  readonly 'imageCropper.required': string
  readonly 'imageCropper.invalidFile': string
  readonly 'imageCropper.tooLarge': string
  readonly 'imageCropper.loadFailed': string
  readonly 'imageCropper.exportBlocked': string
  readonly 'imageCropper.loading': string
  readonly 'imageCropper.result': string
  readonly 'imageCropper.rotated': string
  readonly 'imageCropper.flipped': string
  readonly 'imageCropper.unflipped': string
  readonly 'imageCropper.loaded': string
  readonly 'imageCropper.removed': string
  readonly 'imageCropper.cropReset': string

  // MentionField
  readonly 'mentionField.field': string
  readonly 'mentionField.suggestions': string
  readonly 'mentionField.empty': string
  readonly 'mentionField.loading': string
  readonly 'mentionField.failed': string
  readonly 'mentionField.results': PluralMessage
  readonly 'mentionField.inserted': string
  readonly 'mentionField.required': string

  // NotificationCenter
  readonly 'notificationCenter.title': string
  readonly 'notificationCenter.unreadCount': string
  readonly 'notificationCenter.markAllRead': string
  readonly 'notificationCenter.unread': string
  readonly 'notificationCenter.all': string
  readonly 'notificationCenter.markedAll': string
  readonly 'notificationCenter.newCount': PluralMessage
  readonly 'notificationCenter.markRead': string
  readonly 'notificationCenter.markUnread': string
  readonly 'notificationCenter.dismiss': string
  readonly 'notificationCenter.emptyUnread': string
  readonly 'notificationCenter.empty': string

  // PasswordField
  readonly 'passwordField.field': string
  readonly 'passwordField.show': string
  readonly 'passwordField.hide': string
  readonly 'passwordField.shownStatus': string
  readonly 'passwordField.hiddenStatus': string
  readonly 'passwordField.rulesHeading': string
  readonly 'passwordField.ruleMet': string
  readonly 'passwordField.ruleUnmet': string
  readonly 'passwordField.required': string
  readonly 'passwordField.rulesIncomplete': string
  readonly 'passwordField.tooShort': string
  readonly 'passwordField.tooLong': string
  readonly 'passwordField.ruleMinLength': string
  readonly 'passwordField.ruleMaxLength': string
  readonly 'passwordField.ruleEdgeSpaces': string

  // PullToRefresh
  readonly 'pullToRefresh.refresh': string
  readonly 'pullToRefresh.refreshing': string
  readonly 'pullToRefresh.complete': string
  readonly 'pullToRefresh.failed': string
  readonly 'pullToRefresh.release': string
  readonly 'pullToRefresh.pull': string

  // Rating
  readonly 'rating.group': string
  readonly 'rating.item': string
  readonly 'rating.itemSingular': string
  readonly 'rating.clear': string
  readonly 'rating.required': string
  readonly 'rating.selected': string
  readonly 'rating.cleared': string

  // RelativeTime
  readonly 'relativeTime.invalid': string

  // RepeatableRows
  readonly 'repeatableRows.group': string
  readonly 'repeatableRows.rowLabel': string
  readonly 'repeatableRows.add': string
  readonly 'repeatableRows.duplicateText': string
  readonly 'repeatableRows.duplicate': string
  readonly 'repeatableRows.removeText': string
  readonly 'repeatableRows.remove': string
  readonly 'repeatableRows.moveUp': string
  readonly 'repeatableRows.moveDown': string
  readonly 'repeatableRows.empty': string
  readonly 'repeatableRows.fieldRequired': string
  readonly 'repeatableRows.choose': string
  readonly 'repeatableRows.required': string
  readonly 'repeatableRows.minRows': string
  readonly 'repeatableRows.maxRows': string
  readonly 'repeatableRows.added': string
  readonly 'repeatableRows.duplicated': string
  readonly 'repeatableRows.removed': string
  readonly 'repeatableRows.moved': string

  // ResultPage
  readonly 'resultPage.success': string
  readonly 'resultPage.error': string
  readonly 'resultPage.waiting': string
  readonly 'resultPage.warning': string
  readonly 'resultPage.info': string
  readonly 'resultPage.deniedTitle': string
  readonly 'resultPage.deniedDescription': string
  readonly 'resultPage.notFoundTitle': string
  readonly 'resultPage.notFoundDescription': string
  readonly 'resultPage.serverTitle': string
  readonly 'resultPage.serverDescription': string
  readonly 'resultPage.offlineBadge': string
  readonly 'resultPage.offlineTitle': string
  readonly 'resultPage.offlineDescription': string
  readonly 'resultPage.referencePrefix': string

  // SelectionBar
  readonly 'selectionBar.count': string
  readonly 'selectionBar.countOfTotal': string
  readonly 'selectionBar.label': string
  readonly 'selectionBar.selectAll': string
  readonly 'selectionBar.clear': string

  // SessionWarning
  readonly 'sessionWarning.title': string
  readonly 'sessionWarning.description': string
  readonly 'sessionWarning.failed': string
  readonly 'sessionWarning.stay': string
  readonly 'sessionWarning.signOut': string
  readonly 'sessionWarning.expired': string
  readonly 'sessionWarning.expiresIn': string
  readonly 'sessionWarning.minutes': PluralMessage
  readonly 'sessionWarning.seconds': PluralMessage

  // ShortcutSheet
  readonly 'shortcutSheet.label': string
  readonly 'shortcutSheet.search': string
  readonly 'shortcutSheet.close': string
  readonly 'shortcutSheet.empty': string
  readonly 'shortcutSheet.results': PluralMessage

  // SidebarNav
  readonly 'sidebarNav.collapseLabel': string
  readonly 'sidebarNav.expandLabel': string

  // SlugField
  readonly 'slugField.field': string
  readonly 'slugField.followTitle': string
  readonly 'slugField.followingStatus': string
  readonly 'slugField.required': string
  readonly 'slugField.invalid': string
  readonly 'slugField.tooLong': string
  readonly 'slugField.titleUnusable': string

  // SurveyGrid
  readonly 'surveyGrid.group': string
  readonly 'surveyGrid.questionColumn': string
  readonly 'surveyGrid.required': string
  readonly 'surveyGrid.answered': string

  // SwipeActions
  readonly 'swipeActions.menu': string

  // TabBar
  readonly 'tabBar.moreCount': string
  readonly 'tabBar.moreMenu': string
  readonly 'tabBar.add': string
  readonly 'tabBar.close': string
  readonly 'tabBar.movePrevious': string
  readonly 'tabBar.moveNext': string
  readonly 'tabBar.moved': string
  readonly 'tabBar.closed': string
  readonly 'tabBar.label': string

  // TagInput
  readonly 'tagInput.field': string
  readonly 'tagInput.list': string
  readonly 'tagInput.remove': string
  readonly 'tagInput.required': string
  readonly 'tagInput.invalid': string
  readonly 'tagInput.invalidEmail': string
  readonly 'tagInput.invalidUrl': string
  readonly 'tagInput.duplicate': string
  readonly 'tagInput.maxTags': string
  readonly 'tagInput.added': string
  readonly 'tagInput.addedMany': string
  readonly 'tagInput.removed': string
  readonly 'tagInput.pasteSummary': string
  readonly 'tagInput.skippedDuplicates': string
  readonly 'tagInput.skippedInvalid': string
  readonly 'tagInput.skippedLimit': string

  // NameField
  readonly 'nameField.group': string
  readonly 'nameField.surname': string
  readonly 'nameField.firstName': string
  readonly 'nameField.patronymic': string
  readonly 'nameField.patronymicHint': string
  readonly 'nameField.required': string
  readonly 'nameField.pastedFullName': string
  readonly 'nameField.undoPaste': string
  readonly 'nameField.pasteUndone': string

  // UnitField
  readonly 'unitField.field': string
  readonly 'unitField.unit': string
  readonly 'unitField.required': string
  readonly 'unitField.invalid': string
  readonly 'unitField.negative': string
  readonly 'unitField.min': string
  readonly 'unitField.max': string
  readonly 'unitField.step': string

  // UnsavedChanges
  readonly 'unsavedChanges.message': string
  readonly 'unsavedChanges.saving': string
  readonly 'unsavedChanges.label': string
  readonly 'unsavedChanges.failed': string
  readonly 'unsavedChanges.discard': string
  readonly 'unsavedChanges.save': string
  readonly 'unsavedChanges.saved': string
  readonly 'unsavedChanges.leave': string

  // VoiceRecorder
  readonly 'voiceRecorder.field': string
  readonly 'voiceRecorder.record': string
  readonly 'voiceRecorder.stop': string
  readonly 'voiceRecorder.pause': string
  readonly 'voiceRecorder.resume': string
  readonly 'voiceRecorder.rerecord': string
  readonly 'voiceRecorder.uploadAudio': string
  readonly 'voiceRecorder.remove': string
  readonly 'voiceRecorder.empty': string
  readonly 'voiceRecorder.playbackLabel': string
  readonly 'voiceRecorder.required': string
  readonly 'voiceRecorder.invalidFile': string
  readonly 'voiceRecorder.tooLarge': string
  readonly 'voiceRecorder.recordingFailed': string
  readonly 'voiceRecorder.finishFirst': string
  readonly 'voiceRecorder.requesting': string
  readonly 'voiceRecorder.recording': string
  readonly 'voiceRecorder.paused': string
  readonly 'voiceRecorder.recorded': string
  readonly 'voiceRecorder.uploaded': string
  readonly 'voiceRecorder.removed': string
  readonly 'voiceRecorder.maxDurationReached': string
  readonly 'voiceRecorder.errorInsecure': string
  readonly 'voiceRecorder.errorDenied': string
  readonly 'voiceRecorder.errorNotFound': string
  readonly 'voiceRecorder.errorInUse': string
  readonly 'voiceRecorder.errorUnsupported': string
  readonly 'voiceRecorder.errorUnknown': string

  // CodeField
  readonly 'codeField.field': string
  readonly 'codeField.diagnostics': string
  readonly 'codeField.noDiagnostics': string
  readonly 'codeField.errorLabel': string
  readonly 'codeField.warningLabel': string
  readonly 'codeField.infoLabel': string
  readonly 'codeField.lineColumn': string
  readonly 'codeField.diagnosticItem': string
  readonly 'codeField.diagnosticLine': string
  readonly 'codeField.errorCount': PluralMessage
  readonly 'codeField.warningCount': PluralMessage
  readonly 'codeField.moreDiagnostics': string
  readonly 'codeField.jumpedTo': string
  readonly 'codeField.tabHint': string
  readonly 'codeField.tabEscaped': string
  readonly 'codeField.required': string

  // FormWizard
  readonly 'formWizard.wizard': string
  readonly 'formWizard.stepsNav': string
  readonly 'formWizard.previous': string
  readonly 'formWizard.next': string
  readonly 'formWizard.submit': string
  readonly 'formWizard.saveDraft': string
  readonly 'formWizard.restoreDraft': string
  readonly 'formWizard.discardDraft': string
  readonly 'formWizard.draftAvailable': string
  readonly 'formWizard.draftSaved': string
  readonly 'formWizard.draftNotSaved': string
  readonly 'formWizard.draftRestored': string
  readonly 'formWizard.draftDiscarded': string
  readonly 'formWizard.optional': string
  readonly 'formWizard.stepPosition': string
  readonly 'formWizard.errorsHeading': PluralMessage
  readonly 'formWizard.errorCount': PluralMessage
  readonly 'formWizard.stepCompleted': string
  readonly 'formWizard.stepErrors': string
  readonly 'formWizard.invalidField': string

  // MarkdownEditor
  readonly 'markdownEditor.field': string
  readonly 'markdownEditor.toolbar': string
  readonly 'markdownEditor.modeGroup': string
  readonly 'markdownEditor.write': string
  readonly 'markdownEditor.preview': string
  readonly 'markdownEditor.split': string
  readonly 'markdownEditor.previewRegion': string
  readonly 'markdownEditor.emptyPreview': string
  readonly 'markdownEditor.bold': string
  readonly 'markdownEditor.italic': string
  readonly 'markdownEditor.heading': string
  readonly 'markdownEditor.link': string
  readonly 'markdownEditor.bulletList': string
  readonly 'markdownEditor.orderedList': string
  readonly 'markdownEditor.quote': string
  readonly 'markdownEditor.code': string
  readonly 'markdownEditor.sampleText': string
  readonly 'markdownEditor.sampleLinkText': string
  readonly 'markdownEditor.required': string
  readonly 'markdownEditor.modeChanged': string

  // TextEditor
  readonly 'textEditor.field': string
  readonly 'textEditor.toolbar': string
  readonly 'textEditor.bold': string
  readonly 'textEditor.italic': string
  readonly 'textEditor.bulletList': string
  readonly 'textEditor.orderedList': string
  readonly 'textEditor.link': string
  readonly 'textEditor.undo': string
  readonly 'textEditor.redo': string
  readonly 'textEditor.clearFormat': string
  readonly 'textEditor.linkPanel': string
  readonly 'textEditor.linkUrl': string
  readonly 'textEditor.linkText': string
  readonly 'textEditor.linkTextPlaceholder': string
  readonly 'textEditor.linkApply': string
  readonly 'textEditor.linkRemove': string
  readonly 'textEditor.linkCancel': string
  readonly 'textEditor.invalidUrl': string
  readonly 'textEditor.required': string
  readonly 'textEditor.tooLong': string
  readonly 'textEditor.characters': PluralMessage
  readonly 'textEditor.formatApplied': string
  readonly 'textEditor.formatRemoved': string
  readonly 'textEditor.pasted': string
  readonly 'textEditor.undone': string
  readonly 'textEditor.redone': string

  // ReactionBar
  readonly 'reactionBar.group': string
  readonly 'reactionBar.add': string
  readonly 'reactionBar.picker': string
  readonly 'reactionBar.item': PluralMessage
  readonly 'reactionBar.added': string
  readonly 'reactionBar.removed': string
  readonly 'reactionBar.you': string
  readonly 'reactionBar.more': string

  // StatusDot
  readonly 'statusDot.default': string
  readonly 'statusDot.online': string
  readonly 'statusDot.offline': string
  readonly 'statusDot.busy': string
  readonly 'statusDot.away': string
  readonly 'statusDot.success': string
  readonly 'statusDot.warning': string
  readonly 'statusDot.danger': string
  readonly 'statusDot.info': string

  // Navigation
  readonly 'navigation.bottom': string
  readonly 'navigation.main': string
  readonly 'navigation.pageLoading': string
  readonly 'navigation.back': string
  readonly 'navigation.pageSections': string
  readonly 'navigation.onThisPage': string

  // Modal
  readonly 'modal.moveWindow': string

  // Speech
  readonly 'speech.dictationUnsupported': string
  readonly 'speech.synthesisUnsupported': string

  // Date
  readonly 'date.placeholderYear': string
  readonly 'date.placeholderMonth': string
  readonly 'date.placeholderDay': string
  readonly 'date.placeholderHour': string
  readonly 'date.placeholderMinute': string
  readonly 'date.placeholderSecond': string
  readonly 'date.placeholderIso': string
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
