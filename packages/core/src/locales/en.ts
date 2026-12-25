import { defineLocale } from '../i18n/context.js'
import type { LocalizedMessages } from '../i18n/keys.js'

export const enMessages: LocalizedMessages = {
  // Alert
  'alert.dismiss': 'Dismiss',

  // Autocomplete & MultiAutocomplete
  'autocomplete.suggestions': 'Suggestions',
  'autocomplete.loading': 'Loading suggestions…',
  'autocomplete.empty': 'No results found',
  'autocomplete.results': {
    one: '{count} suggestion available.',
    other: '{count} suggestions available.',
  },
  'autocomplete.selectedValues': '{label} selected values',
  'autocomplete.removeItem': 'Remove {label}',
  'autocomplete.clearSelection': 'Clear selection',
  'autocomplete.clearInput': 'Clear input',
  'autocomplete.showSuggestions': 'Show suggestions',
  'autocomplete.toggleSuggestions': 'Toggle suggestions',
  'autocomplete.requiredMultiple': 'Select at least one option.',
  'autocomplete.requiredSingle': 'Select an option.',
  'autocomplete.chooseFromList': 'Choose an option from the list.',

  // Avatar & AvatarGroup
  'avatar.default': 'Avatar',
  'avatar.group': 'Avatars',
  'avatar.moreUsers': {
    one: '{count} more user',
    other: '{count} more users',
  },

  // Banner
  'banner.region': 'Announcement',
  'banner.dismiss': 'Dismiss',

  // Breadcrumbs
  'breadcrumbs.label': 'Breadcrumb',

  // Calendar
  'calendar.label': 'Calendar',
  'calendar.previousMonth': 'Previous month',
  'calendar.nextMonth': 'Next month',
  'calendar.month': 'Month',
  'calendar.year': 'Year',

  // Carousel
  'carousel.carousel': 'carousel',
  'carousel.slide': 'slide',
  'carousel.viewport': 'Slides',
  'carousel.previous': 'Previous slide',
  'carousel.next': 'Next slide',
  'carousel.start': 'Start slide rotation',
  'carousel.stop': 'Stop slide rotation',
  'carousel.indicators': 'Choose slide to display',
  'carousel.positionSingle': '{first} of {count}',
  'carousel.positionRange': '{first} to {last} of {count}',

  // Charts
  'chart.dataTable': 'Data table',
  'chart.empty': 'No data to display',
  'chart.missing': 'No data',
  'chart.category': 'Category',
  'chart.value': 'Value',
  'chart.share': 'Share',
  'chart.total': 'Total',
  'chart.explore': 'Explore values',
  'chart.date': 'Date',
  'chart.previousPeriod': 'Previous period',
  'chart.change': 'Change',
  'chart.primaryAxis': 'Primary axis',
  'chart.secondaryAxis': 'Secondary axis',
  'chart.compareTitle': '{current} vs {previous}',
  'chart.valuesRange': ', values from {min} to {max}',
  'chart.withoutData': ', {count} without data',
  'chart.summarySparkline': 'Trend of {points}{gaps}',
  'chart.summarySparklineRange': 'Trend of {points} from {min} to {max}, first {first}, last {last}{gaps}',
  'chart.summaryHeatmap': 'Heatmap with {rows} and {columns}{values}{gaps}',
  'chart.summaryCalendar': 'Calendar heatmap{values}{gaps}',
  'chart.summaryCalendarRange': 'Calendar heatmap from {first} to {last}{values}{gaps}',
  'chart.summaryDonut': 'Donut chart with {items}',
  'chart.summaryDonutTotal': 'Donut chart with {items}, total {total}',
  'chart.summaryLine': 'Line chart with {series} and {categories}{values}',
  'chart.summaryBar': 'Bar chart with {series} and {categories}{values}',
  'chart.unitValue': { one: '{count} value', other: '{count} values' },
  'chart.unitRow': { one: '{count} row', other: '{count} rows' },
  'chart.unitColumn': { one: '{count} column', other: '{count} columns' },
  'chart.unitCell': { one: '{count} cell', other: '{count} cells' },
  'chart.unitDay': { one: '{count} day', other: '{count} days' },
  'chart.unitItem': { one: '{count} item', other: '{count} items' },
  'chart.unitSeries': { one: '{count} series', other: '{count} series' },
  'chart.unitCategory': { one: '{count} category', other: '{count} categories' },

  // ChatMessage & ChatMessageList
  'chat.sending': 'Sending',
  'chat.sent': 'Sent',
  'chat.delivered': 'Delivered',
  'chat.read': 'Read',
  'chat.streaming': 'Writing',
  'chat.failed': 'Failed',
  'chat.sources': 'Sources',
  'chat.actions': 'Message actions',
  'chat.newTab': 'opens in a new tab',
  'chat.messages': 'Messages',
  'chat.latest': 'Jump to latest',
  'chat.newMessages': { one: '1 new message', other: '{count} new messages' },
  'chat.loadOlder': 'Load older messages',
  'chat.loadingOlder': 'Loading older messages',
  'chat.olderLoaded': { one: '1 older message loaded', other: '{count} older messages loaded' },
  'chat.writing': '{author} is writing',

  // CheckboxGroup
  'checkboxGroup.invalid': 'Invalid selection.',
  'checkboxGroup.required': 'Select at least one option.',

  // Chip
  'chip.close': 'Close',

  // ColorPicker
  'colorPicker.field': 'Color',
  'colorPicker.picker': 'Choose color',
  'colorPicker.opacity': 'Opacity',
  'colorPicker.swatches': 'Swatches',
  'colorPicker.empty': 'No color',
  'colorPicker.invalid': 'Enter a color such as #006fee.',
  'colorPicker.opaque': 'Enter a color without transparency.',
  'colorPicker.required': 'Choose a color.',

  // CommandPalette
  'commandPalette.label': 'Command palette',
  'commandPalette.placeholder': 'Search commands…',
  'commandPalette.close': 'Close',
  'commandPalette.loading': 'Loading commands…',
  'commandPalette.empty': 'No commands found',
  'commandPalette.results': { one: '{count} command available.', other: '{count} commands available.' },

  // CopyButton
  'copyButton.copy': 'Copy',
  'copyButton.copying': 'Copying…',
  'copyButton.copied': 'Copied',
  'copyButton.error': 'Copy failed',
  'copyButton.clipboardUnavailable': 'Clipboard access is unavailable',

  // Date, DateInput & DatePicker
  'date.required': 'Please select a date.',
  'date.invalid': 'Enter a valid date.',
  'date.min': 'Date must be on or after {min}.',
  'date.max': 'Date must be on or before {max}.',
  'date.unavailable': 'This date is unavailable.',
  'date.incomplete': 'Complete the date.',
  'date.empty': 'Empty',
  'date.field': 'Date',
  'date.clear': 'Clear date',
  'date.openCalendar': 'Open calendar',
  'date.closeCalendar': 'Close calendar',
  'date.chooseDate': 'Choose date',
  'date.calendarWithLabel': '{label} calendar',

  // Dialog (Modal, Drawer, AlertDialog)
  'dialog.close': 'Close',

  // DiffViewer
  'diffViewer.before': 'Before',
  'diffViewer.after': 'After',
  'diffViewer.line': 'Line',
  'diffViewer.text': 'Compared text',
  'diffViewer.removedLine': 'Removed line:',
  'diffViewer.addedLine': 'Added line:',
  'diffViewer.emptyLine': 'empty',
  'diffViewer.spaces': { one: '{count} space', other: '{count} spaces' },
  'diffViewer.removedStart': 'removed:',
  'diffViewer.removedEnd': 'end of removed text',
  'diffViewer.addedStart': 'added:',
  'diffViewer.addedEnd': 'end of added text',
  'diffViewer.previous': 'Previous change',
  'diffViewer.next': 'Next change',
  'diffViewer.view': 'View',
  'diffViewer.split': 'Side by side',
  'diffViewer.unified': 'One column',
  'diffViewer.comparing': 'Comparing…',
  'diffViewer.same': 'The texts are the same.',
  'diffViewer.summary': '{changes}: {removed} removed, {added} added',
  'diffViewer.changes': { one: '{count} change', other: '{count} changes' },
  'diffViewer.lines': { one: '{count} line', other: '{count} lines' },
  'diffViewer.position': 'Change {change} of {changes}',
  'diffViewer.showUnchanged': { one: 'Show {count} unchanged line', other: 'Show {count} unchanged lines' },
  'diffViewer.hideUnchanged': { one: 'Hide {count} unchanged line', other: 'Hide {count} unchanged lines' },
  'diffViewer.previousPart': 'Previous part',
  'diffViewer.nextPart': 'Next part',
  'diffViewer.part': 'Part {part} of {parts}',
  'diffViewer.tooLong': 'These texts are too long to compare here. The limit is {limit} characters for each text.',

  // FileViewer
  'fileViewer.viewer': 'File viewer',
  'fileViewer.file': 'File',
  'fileViewer.tools': 'File tools',
  'fileViewer.previous': 'Previous file',
  'fileViewer.next': 'Next file',
  'fileViewer.zoomIn': 'Zoom in',
  'fileViewer.zoomOut': 'Zoom out',
  'fileViewer.zoomReset': 'Reset zoom',
  'fileViewer.rotate': 'Rotate',
  'fileViewer.download': 'Download',
  'fileViewer.retry': 'Try again',
  'fileViewer.loading': 'Loading…',
  'fileViewer.error': 'This file could not be loaded.',
  'fileViewer.unsupported': 'This type of file cannot be shown here. Download it to open it in another app.',
  'fileViewer.noPdfViewer': 'This browser cannot show PDF files here. Download the file to open it.',
  'fileViewer.empty': 'There is no file to show.',
  'fileViewer.truncated': 'Only the beginning of this file is shown. Download it to read the rest.',
  'fileViewer.downloading': 'Preparing the download…',
  'fileViewer.downloaded': 'Download started.',
  'fileViewer.downloadFailed': 'The download failed. Select Download again to open the file in a new tab.',
  'fileViewer.position': '{index} of {count}',
  'fileViewer.rotated': 'Rotated {degrees}°',

  // Input
  'input.clear': 'Clear input',
  'input.showPassword': 'Show password',
  'input.hidePassword': 'Hide password',

  // InputMask
  'inputMask.incomplete': 'Fill in every character.',

  // InputOTP
  'inputOtp.label': 'One-time password',
  'inputOtp.digit': 'Digit {index} of {length}',

  // Kanban
  'kanban.instructions': 'Press Space or Enter to pick up the card, the arrow keys to choose a place, Space or Enter to drop it, and Escape to cancel. The arrow keys alone go to other cards.',
  'kanban.move': 'Move {card}',
  'kanban.moveTo': 'Move {card} to…',
  'kanban.moveUp': 'Move up',
  'kanban.moveDown': 'Move down',
  'kanban.toColumn': 'Move to {column}',
  'kanban.full': 'Full',
  'kanban.empty': 'No cards',
  'kanban.cards': { one: '{count} card', other: '{count} cards' },
  'kanban.cardsWithLimit': '{cards}, limit {limit}',
  'kanban.lifted': 'Picked up {card}. {column}, position {position} of {count}.',
  'kanban.over': '{column}, position {position} of {count}.',
  'kanban.columnFull': '{column} is full.',
  'kanban.cancelled': 'Move cancelled. {card} stays in {column}.',
  'kanban.moving': 'Moving {card} to {column}…',
  'kanban.moved': '{card} moved to {column}, position {position} of {count}.',
  'kanban.returned': '{card} was not moved. It is back in {column}.',
  'kanban.fixed': '{card} cannot be moved.',

  // Kbd
  'kbd.command': 'Command',
  'kbd.shift': 'Shift',
  'kbd.ctrl': 'Control',
  'kbd.option': 'Option',
  'kbd.enter': 'Enter',
  'kbd.delete': 'Delete',
  'kbd.escape': 'Escape',
  'kbd.tab': 'Tab',
  'kbd.capslock': 'Caps Lock',
  'kbd.up': 'Up',
  'kbd.right': 'Right',
  'kbd.down': 'Down',
  'kbd.left': 'Left',
  'kbd.pageup': 'Page Up',
  'kbd.pagedown': 'Page Down',
  'kbd.home': 'Home',
  'kbd.end': 'End',
  'kbd.help': 'Help',
  'kbd.space': 'Space',

  // MoneyField
  'moneyField.field': 'Amount',
  'moneyField.currency': 'Currency',
  'moneyField.increase': 'Increase amount',
  'moneyField.decrease': 'Decrease amount',
  'moneyField.required': 'Enter an amount.',
  'moneyField.invalid': 'Enter an amount such as {example}.',
  'moneyField.decimals': 'Enter no more than {digits} decimal places for {currency}.',
  'moneyField.whole': 'Enter a whole amount for {currency}.',
  'moneyField.otherCurrency': 'Enter an amount in {currencies}.',
  'moneyField.negative': 'Enter an amount of zero or more.',
  'moneyField.min': 'Enter {min} or more.',
  'moneyField.max': 'Enter {max} or less.',

  // Navbar
  'navbar.toggleNavigation': 'Toggle navigation',

  // NaturalDateInput
  'naturalDate.field': 'Date',
  'naturalDate.accept': 'Accept',
  'naturalDate.clear': 'Clear date',
  'naturalDate.interpreted': 'Interpreted as {formatted}',
  'naturalDate.hint': 'Press Enter or Accept to confirm',
  'naturalDate.accepted': 'Date set to {formatted}',
  'naturalDate.cleared': 'Date cleared',
  'naturalDate.required': 'Please enter a date.',
  'naturalDate.invalid': 'Could not understand this date. Try "tomorrow", "15 Jan", or "2026-01-15".',
  'naturalDate.beforeMin': 'Date must be on or after {min}.',
  'naturalDate.afterMax': 'Date must be on or before {max}.',
  'naturalDate.unavailable': 'This date is unavailable.',
  'naturalDate.unaccepted': 'Press Enter or Accept to confirm the interpreted date.',

  // NumberInput
  'numberInput.increase': 'Increase value',
  'numberInput.decrease': 'Decrease value',

  // Pagination
  'pagination.label': 'Pagination',
  'pagination.previous': 'Previous page',
  'pagination.next': 'Next page',
  'pagination.page': 'Page {page}',
  'pagination.jumpBackward': 'Jump backward',
  'pagination.jumpForward': 'Jump forward',

  // PhoneField
  'phoneField.field': 'Phone number',
  'phoneField.country': 'Country',
  'phoneField.noCountry': 'not selected',
  'phoneField.search': 'Search countries',
  'phoneField.empty': 'No countries found.',
  'phoneField.results': { one: '{count} country available.', other: '{count} countries available.' },
  'phoneField.required': 'Enter a phone number.',
  'phoneField.countryRequired': 'Choose a country.',
  'phoneField.unknownCountry': 'Start with a country code, such as +380.',
  'phoneField.unavailable': 'Numbers from this country are not accepted.',
  'phoneField.tooShort': 'This number is too short.',
  'phoneField.tooLong': 'This number is too long.',

  // ProductTour & FeatureHint
  'productTour.progress': 'Step {current} of {total}',
  'productTour.previous': 'Back',
  'productTour.next': 'Next',
  'productTour.done': 'Done',
  'productTour.skip': 'Skip tour',
  'productTour.gotIt': 'Got it',

  // ProgressCircle
  'progressCircle.label': 'Progress',

  // SearchInput
  'searchInput.placeholder': 'Search…',
  'searchInput.label': 'Search',
  'searchInput.clear': 'Clear {label}',
  'searchInput.clearDefault': 'Clear search',

  // Select
  'select.clear': 'Clear selection',

  // SidebarNav
  'sidebarNav.label': 'Navigation',

  // SignaturePad
  'signaturePad.field': 'Signature',
  'signaturePad.hint': 'Sign here',
  'signaturePad.type': 'Or type your name',
  'signaturePad.undo': 'Undo',
  'signaturePad.clear': 'Clear',
  'signaturePad.empty': 'No signature',
  'signaturePad.drawn': 'Drawn signature',
  'signaturePad.typed': 'Typed signature',
  'signaturePad.required': 'Draw your signature or type your name.',

  // Snippet
  'snippet.copy': 'Copy to clipboard',

  // Spinner
  'spinner.label': 'Loading',

  // Stat
  'stat.increasing': 'Increasing: ',
  'stat.decreasing': 'Decreasing: ',
  'stat.unchanged': 'Unchanged: ',

  // Stepper
  'stepper.label': 'Progress',
  'stepper.step': 'Step {step}',
  'stepper.stepWithTitle': 'Step {step}: {title}',

  // Textarea
  'textarea.clear': 'Clear textarea',

  // Timeline
  'timeline.label': 'Timeline',

  // Toast
  'toast.notifications': 'Notifications',
  'toast.dismiss': 'Dismiss',

  // TransferList
  'transferList.field': 'Transfer list',
  'transferList.available': 'Available',
  'transferList.chosen': 'Chosen',
  'transferList.search': 'Search',
  'transferList.selectAll': 'Select all',
  'transferList.selectShown': 'Select all shown',
  'transferList.moveUp': 'Move up',
  'transferList.moveDown': 'Move down',
  'transferList.empty': 'No items',
  'transferList.noResults': 'No matches',
  'transferList.required': 'Choose at least one item.',
  'transferList.move': 'Move selected to {destination}',
  'transferList.items': { one: '{count} item', other: '{count} items' },
  'transferList.selectedCount': '{selected} of {total} selected',
  'transferList.selectedCountHidden': '{selected} of {total} selected, {hidden} not shown',
  'transferList.results': { one: '1 match', other: '{count} matches' },
  'transferList.moved': '{item} moved to {destination}.',
  'transferList.reordered': '{item} moved to position {position} of {total}.',

  // TreeView
  'tree.empty': 'No items',
  'tree.loading': 'Loading…',
  'tree.loaded': 'Loaded',
  'tree.loadError': 'Could not load items. Try again',

  // TreeSelect
  'treeSelect.field': 'Items',
  'treeSelect.placeholder': 'Choose…',
  'treeSelect.search': 'Search',
  'treeSelect.clear': 'Clear selection',
  'treeSelect.matches': { one: '1 match', other: '{count} matches' },
  'treeSelect.noMatches': 'No matches',
  'treeSelect.empty': 'No items',
  'treeSelect.loading': 'Loading…',
  'treeSelect.loaded': 'Loaded',
  'treeSelect.loadError': 'Could not load items. Try again',
  'treeSelect.required': 'Choose an item.',

  // Audio and video players
  'mediaPlayer.play': 'Play',
  'mediaPlayer.pause': 'Pause',
  'mediaPlayer.mute': 'Mute',
  'mediaPlayer.unmute': 'Unmute',
  'mediaPlayer.volume': 'Volume',
  'mediaPlayer.speed': 'Playback speed',
  'mediaPlayer.timeDisplay': '{current} of {total}',
  'mediaPlayer.loading': 'Loading…',
  'mediaPlayer.playBlocked': 'The browser did not start playback. Press Play again.',
  'audioPlayer.player': 'Audio player',
  'audioPlayer.seek': 'Seek timeline',
  'audioPlayer.skipBack': {
    one: 'Skip back {count} second',
    other: 'Skip back {count} seconds',
  },
  'audioPlayer.skipForward': {
    one: 'Skip forward {count} second',
    other: 'Skip forward {count} seconds',
  },
  'audioPlayer.markers': 'Time marks',
  'audioPlayer.markerAt': '{label} at {time}',
  'audioPlayer.jumpedToMarker': 'Jumped to {label} at {time}',
  'audioPlayer.loadError': 'This audio file could not be played.',
  'videoPlayer.player': 'Video player',
  'videoPlayer.seek': 'Seek video',
  'videoPlayer.captions': 'Captions',
  'videoPlayer.captionsOff': 'Captions off',
  'videoPlayer.captionTrack': 'Caption language',
  'videoPlayer.trackSelected': 'Captions: {label}',
  'videoPlayer.fullscreen': 'Enter full screen',
  'videoPlayer.exitFullscreen': 'Exit full screen',
  'videoPlayer.pictureInPicture': 'Enter picture in picture',
  'videoPlayer.exitPictureInPicture': 'Exit picture in picture',
  'videoPlayer.transcript': 'Transcript',
  'videoPlayer.loadError': 'This video could not be played.',

  // Image comparison
  'imageCompare.label': 'Image comparison',
  'imageCompare.before': 'Before',
  'imageCompare.after': 'After',
  'imageCompare.slider': 'Comparison position between {before} and {after}',
  'imageCompare.valueText': '{beforePercent}% {before}, {afterPercent}% {after}',

  // Image gallery
  'imageGallery.gallery': 'Image gallery',
  'imageGallery.fullscreen': 'Full-screen image viewer',
  'imageGallery.openImage': 'Open image {index} of {total}',
  'imageGallery.openNamedImage': 'Open {alt} ({index} of {total})',
  'imageGallery.close': 'Close full-screen view',
  'imageGallery.previous': 'Previous image',
  'imageGallery.next': 'Next image',
  'imageGallery.zoomIn': 'Zoom in',
  'imageGallery.zoomOut': 'Zoom out',
  'imageGallery.resetZoom': 'Reset zoom',
  'imageGallery.zoomLevel': 'Zoom {percent}%',
  'imageGallery.imageOf': 'Image {index} of {total}',
  'imageGallery.namedImageOf': 'Image {index} of {total}: {alt}',
  'imageGallery.thumbnails': 'Gallery thumbnails',
  'imageGallery.empty': 'No images to display.',
  'imageGallery.loadError': 'This image could not be loaded.',

  // Overflow list
  'overflowList.list': 'Items',
  'overflowList.showMore': {
    one: 'Show {count} more item',
    other: 'Show {count} more items',
  },
  'overflowList.menu': 'More items',

  // QR code
  'qrCode.label': 'QR code',
  'qrCode.labelFor': 'QR code for {value}',
  'qrCode.empty': 'Enter text to generate a QR code.',
  'qrCode.tooLong': 'Text is too long for a QR code (maximum {maxBytes} bytes at this level).',
  'qrCode.download': 'Download SVG',
  'qrCode.downloaded': 'QR code downloaded.',

  // Snap row
  'snapRow.label': 'Card row',
  'snapRow.previous': 'Previous card',
  'snapRow.next': 'Next card',
  'snapRow.item': 'Go to card {index} of {total}',

  // Upload
  'upload.placeholder': 'Drop files here or click to browse',
  'upload.maxSize': 'Max size: {size}',
  'upload.removeFile': 'Remove {name}',
  'upload.label': 'Upload files',
  'upload.required': 'Please select a file.',
  'upload.rejectedType': '{name}: file type is not allowed.',
  'upload.rejectedSize': '{name}: file is too large.',
  'upload.rejectedCount': '{name}: too many files.',
}

/** Built-in English locale dictionary. */
export const en = defineLocale('en', enMessages)
export default en
