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
