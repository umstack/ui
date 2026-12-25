import { defineLocale } from '../i18n/context.js'
import type { LocalizedMessages } from '../i18n/keys.js'

/** Built-in German messages (not checked by a native speaker). */
export const deMessages: LocalizedMessages = {
  // Alert
  'alert.dismiss': 'Schließen',

  // Autocomplete & MultiAutocomplete
  'autocomplete.suggestions': 'Vorschläge',
  'autocomplete.loading': 'Vorschläge werden geladen…',
  'autocomplete.empty': 'Keine Ergebnisse gefunden',
  'autocomplete.results': {
    one: '{count} Vorschlag verfügbar.',
    other: '{count} Vorschläge verfügbar.',
  },
  'autocomplete.selectedValues': '{label}: ausgewählte Werte',
  'autocomplete.removeItem': '{label} entfernen',
  'autocomplete.clearSelection': 'Auswahl löschen',
  'autocomplete.clearInput': 'Eingabe löschen',
  'autocomplete.showSuggestions': 'Vorschläge anzeigen',
  'autocomplete.toggleSuggestions': 'Vorschläge umschalten',
  'autocomplete.requiredMultiple': 'Wählen Sie mindestens eine Option aus.',
  'autocomplete.requiredSingle': 'Wählen Sie eine Option aus.',
  'autocomplete.chooseFromList': 'Wählen Sie eine Option aus der Liste aus.',

  // Avatar & AvatarGroup
  'avatar.default': 'Avatar',
  'avatar.group': 'Avatare',
  'avatar.moreUsers': {
    one: '{count} weiterer Benutzer',
    other: '{count} weitere Benutzer',
  },

  // Banner
  'banner.region': 'Ankündigung',
  'banner.dismiss': 'Schließen',

  // Breadcrumbs
  'breadcrumbs.label': 'Brotkrumen-Navigation',

  // Calendar
  'calendar.label': 'Kalender',
  'calendar.previousMonth': 'Vorheriger Monat',
  'calendar.nextMonth': 'Nächster Monat',
  'calendar.month': 'Monat',
  'calendar.year': 'Jahr',

  // Carousel
  'carousel.carousel': 'Karussell',
  'carousel.slide': 'Folie',
  'carousel.viewport': 'Folien',
  'carousel.previous': 'Vorherige Folie',
  'carousel.next': 'Nächste Folie',
  'carousel.start': 'Diashow starten',
  'carousel.stop': 'Diashow anhalten',
  'carousel.indicators': 'Folie auswählen',
  'carousel.positionSingle': '{first} von {count}',
  'carousel.positionRange': '{first} bis {last} von {count}',

  // Charts
  'chart.dataTable': 'Datentabelle',
  'chart.empty': 'Keine Daten zum Anzeigen',
  'chart.missing': 'Keine Daten',
  'chart.category': 'Kategorie',
  'chart.value': 'Wert',
  'chart.share': 'Anteil',
  'chart.total': 'Gesamt',
  'chart.explore': 'Werte erkunden',
  'chart.date': 'Datum',
  'chart.previousPeriod': 'Vorheriger Zeitraum',
  'chart.change': 'Änderung',
  'chart.primaryAxis': 'Primärachse',
  'chart.secondaryAxis': 'Sekundärachse',
  'chart.compareTitle': '{current} vs. {previous}',
  'chart.valuesRange': ', Werte von {min} bis {max}',
  'chart.withoutData': ', {count} ohne Daten',
  'chart.summarySparkline': 'Verlauf von {points}{gaps}',
  'chart.summarySparklineRange': 'Verlauf von {points} von {min} bis {max}, erster {first}, letzter {last}{gaps}',
  'chart.summaryHeatmap': 'Heatmap mit {rows} und {columns}{values}{gaps}',
  'chart.summaryCalendar': 'Kalender-Heatmap{values}{gaps}',
  'chart.summaryCalendarRange': 'Kalender-Heatmap von {first} bis {last}{values}{gaps}',
  'chart.summaryDonut': 'Ringdiagramm mit {items}',
  'chart.summaryDonutTotal': 'Ringdiagramm mit {items}, gesamt {total}',
  'chart.summaryLine': 'Liniendiagramm mit {series} und {categories}{values}',
  'chart.summaryBar': 'Balkendiagramm mit {series} und {categories}{values}',
  'chart.unitValue': { one: '{count} Wert', other: '{count} Werte' },
  'chart.unitRow': { one: '{count} Zeile', other: '{count} Zeilen' },
  'chart.unitColumn': { one: '{count} Spalte', other: '{count} Spalten' },
  'chart.unitCell': { one: '{count} Zelle', other: '{count} Zellen' },
  'chart.unitDay': { one: '{count} Tag', other: '{count} Tage' },
  'chart.unitItem': { one: '{count} Eintrag', other: '{count} Einträge' },
  'chart.unitSeries': { one: '{count} Reihe', other: '{count} Reihen' },
  'chart.unitCategory': { one: '{count} Kategorie', other: '{count} Kategorien' },

  // ChatMessage & ChatMessageList
  'chat.sending': 'Wird gesendet',
  'chat.sent': 'Gesendet',
  'chat.delivered': 'Zugestellt',
  'chat.read': 'Gelesen',
  'chat.streaming': 'Schreibt',
  'chat.failed': 'Fehlgeschlagen',
  'chat.sources': 'Quellen',
  'chat.actions': 'Nachrichtenaktionen',
  'chat.newTab': 'öffnet in einem neuen Tab',
  'chat.messages': 'Nachrichten',
  'chat.latest': 'Zu den neuesten springen',
  'chat.newMessages': { one: '1 neue Nachricht', other: '{count} neue Nachrichten' },
  'chat.loadOlder': 'Ältere Nachrichten laden',
  'chat.loadingOlder': 'Ältere Nachrichten werden geladen',
  'chat.olderLoaded': { one: '1 ältere Nachricht geladen', other: '{count} ältere Nachrichten geladen' },
  'chat.writing': '{author} schreibt',

  // CheckboxGroup
  'checkboxGroup.invalid': 'Ungültige Auswahl.',
  'checkboxGroup.required': 'Wählen Sie mindestens eine Option aus.',

  // Chip
  'chip.close': 'Schließen',

  // ColorPicker
  'colorPicker.field': 'Farbe',
  'colorPicker.picker': 'Farbe auswählen',
  'colorPicker.opacity': 'Deckkraft',
  'colorPicker.swatches': 'Farbfelder',
  'colorPicker.empty': 'Keine Farbe',
  'colorPicker.invalid': 'Geben Sie eine Farbe ein, z. B. #006fee.',
  'colorPicker.opaque': 'Geben Sie eine Farbe ohne Transparenz ein.',
  'colorPicker.required': 'Wählen Sie eine Farbe aus.',

  // CommandPalette
  'commandPalette.label': 'Befehlspalette',
  'commandPalette.placeholder': 'Befehle suchen…',
  'commandPalette.close': 'Schließen',
  'commandPalette.loading': 'Befehle werden geladen…',
  'commandPalette.empty': 'Keine Befehle gefunden',
  'commandPalette.results': { one: '{count} Befehl verfügbar.', other: '{count} Befehle verfügbar.' },

  // CopyButton
  'copyButton.copy': 'Kopieren',
  'copyButton.copying': 'Wird kopiert…',
  'copyButton.copied': 'Kopiert',
  'copyButton.error': 'Kopieren fehlgeschlagen',
  'copyButton.clipboardUnavailable': 'Zugriff auf die Zwischenablage ist nicht verfügbar',

  // Date, DateInput & DatePicker
  'date.required': 'Bitte wählen Sie ein Datum aus.',
  'date.invalid': 'Geben Sie ein gültiges Datum ein.',
  'date.min': 'Das Datum muss am oder nach dem {min} liegen.',
  'date.max': 'Das Datum muss am oder vor dem {max} liegen.',
  'date.unavailable': 'Dieses Datum ist nicht verfügbar.',
  'date.incomplete': 'Vervollständigen Sie das Datum.',
  'date.empty': 'Leer',
  'date.field': 'Datum',
  'date.clear': 'Datum löschen',
  'date.openCalendar': 'Kalender öffnen',
  'date.closeCalendar': 'Kalender schließen',
  'date.chooseDate': 'Datum auswählen',
  'date.calendarWithLabel': '{label}: Kalender',

  // Dialog (Modal, Drawer, AlertDialog)
  'dialog.close': 'Schließen',

  // DiffViewer
  'diffViewer.before': 'Vorher',
  'diffViewer.after': 'Nachher',
  'diffViewer.line': 'Zeile',
  'diffViewer.text': 'Verglichener Text',
  'diffViewer.removedLine': 'Entfernte Zeile:',
  'diffViewer.addedLine': 'Hinzugefügte Zeile:',
  'diffViewer.emptyLine': 'leer',
  'diffViewer.spaces': { one: '{count} Leerzeichen', other: '{count} Leerzeichen' },
  'diffViewer.removedStart': 'entfernt:',
  'diffViewer.removedEnd': 'Ende des entfernten Texts',
  'diffViewer.addedStart': 'hinzugefügt:',
  'diffViewer.addedEnd': 'Ende des hinzugefügten Texts',
  'diffViewer.previous': 'Vorherige Änderung',
  'diffViewer.next': 'Nächste Änderung',
  'diffViewer.view': 'Ansicht',
  'diffViewer.split': 'Nebeneinander',
  'diffViewer.unified': 'Eine Spalte',
  'diffViewer.comparing': 'Wird verglichen…',
  'diffViewer.same': 'Die Texte sind identisch.',
  'diffViewer.summary': '{changes}: {removed} entfernt, {added} hinzugefügt',
  'diffViewer.changes': { one: '{count} Änderung', other: '{count} Änderungen' },
  'diffViewer.lines': { one: '{count} Zeile', other: '{count} Zeilen' },
  'diffViewer.position': 'Änderung {change} von {changes}',
  'diffViewer.showUnchanged': { one: '{count} unveränderte Zeile anzeigen', other: '{count} unveränderte Zeilen anzeigen' },
  'diffViewer.hideUnchanged': { one: '{count} unveränderte Zeile ausblenden', other: '{count} unveränderte Zeilen ausblenden' },
  'diffViewer.previousPart': 'Vorheriger Abschnitt',
  'diffViewer.nextPart': 'Nächster Abschnitt',
  'diffViewer.part': 'Abschnitt {part} von {parts}',
  'diffViewer.tooLong': 'Diese Texte sind zu lang für den Vergleich hier. Das Limit liegt bei {limit} Zeichen pro Text.',

  // FileViewer
  'fileViewer.viewer': 'Dateibetrachter',
  'fileViewer.file': 'Datei',
  'fileViewer.tools': 'Dateiwerkzeuge',
  'fileViewer.previous': 'Vorherige Datei',
  'fileViewer.next': 'Nächste Datei',
  'fileViewer.zoomIn': 'Vergrößern',
  'fileViewer.zoomOut': 'Verkleinern',
  'fileViewer.zoomReset': 'Zoom zurücksetzen',
  'fileViewer.rotate': 'Drehen',
  'fileViewer.download': 'Herunterladen',
  'fileViewer.retry': 'Erneut versuchen',
  'fileViewer.loading': 'Wird geladen…',
  'fileViewer.error': 'Diese Datei konnte nicht geladen werden.',
  'fileViewer.unsupported': 'Dieser Dateityp kann hier nicht angezeigt werden. Laden Sie die Datei herunter, um sie in einer anderen App zu öffnen.',
  'fileViewer.noPdfViewer': 'Dieser Browser kann PDF-Dateien hier nicht anzeigen. Laden Sie die Datei herunter, um sie zu öffnen.',
  'fileViewer.empty': 'Keine Datei zum Anzeigen vorhanden.',
  'fileViewer.truncated': 'Es wird nur der Anfang dieser Datei angezeigt. Laden Sie sie herunter, um den Rest zu lesen.',
  'fileViewer.downloading': 'Download wird vorbereitet…',
  'fileViewer.downloaded': 'Download gestartet.',
  'fileViewer.downloadFailed': 'Der Download ist fehlgeschlagen. Wählen Sie erneut Herunterladen, um die Datei in einem neuen Tab zu öffnen.',
  'fileViewer.position': '{index} von {count}',
  'fileViewer.rotated': 'Um {degrees}° gedreht',

  // Input
  'input.clear': 'Eingabe löschen',
  'input.showPassword': 'Passwort anzeigen',
  'input.hidePassword': 'Passwort verbergen',

  // InputMask
  'inputMask.incomplete': 'Geben Sie alle Zeichen ein.',

  // InputOTP
  'inputOtp.label': 'Einmalpasswort',
  'inputOtp.digit': 'Ziffer {index} von {length}',

  // Kanban
  'kanban.instructions': 'Drücken Sie die Leertaste oder Enter, um die Karte aufzunehmen, die Pfeiltasten, um eine Position zu wählen, die Leertaste oder Enter, um sie abzulegen, und Escape, um abzubrechen. Die Pfeiltasten allein wechseln zu anderen Karten.',
  'kanban.move': '{card} verschieben',
  'kanban.moveTo': '{card} verschieben nach…',
  'kanban.moveUp': 'Nach oben verschieben',
  'kanban.moveDown': 'Nach unten verschieben',
  'kanban.toColumn': 'Nach {column} verschieben',
  'kanban.full': 'Voll',
  'kanban.empty': 'Keine Karten',
  'kanban.cards': { one: '{count} Karte', other: '{count} Karten' },
  'kanban.cardsWithLimit': '{cards}, Limit {limit}',
  'kanban.lifted': '{card} aufgenommen. {column}, Position {position} von {count}.',
  'kanban.over': '{column}, Position {position} von {count}.',
  'kanban.columnFull': '{column} ist voll.',
  'kanban.cancelled': 'Verschieben abgebrochen. {card} bleibt in {column}.',
  'kanban.moving': '{card} wird nach {column} verschoben…',
  'kanban.moved': '{card} nach {column} verschoben, Position {position} von {count}.',
  'kanban.returned': '{card} wurde nicht verschoben und ist wieder in {column}.',
  'kanban.fixed': '{card} kann nicht verschoben werden.',

  // Kbd
  'kbd.command': 'Command',
  'kbd.shift': 'Umschalt',
  'kbd.ctrl': 'Steuerung',
  'kbd.option': 'Option',
  'kbd.enter': 'Eingabe',
  'kbd.delete': 'Entfernen',
  'kbd.escape': 'Escape',
  'kbd.tab': 'Tab',
  'kbd.capslock': 'Feststelltaste',
  'kbd.up': 'Nach oben',
  'kbd.right': 'Nach rechts',
  'kbd.down': 'Nach unten',
  'kbd.left': 'Nach links',
  'kbd.pageup': 'Bild auf',
  'kbd.pagedown': 'Bild ab',
  'kbd.home': 'Pos1',
  'kbd.end': 'Ende',
  'kbd.help': 'Hilfe',
  'kbd.space': 'Leertaste',

  // MoneyField
  'moneyField.field': 'Betrag',
  'moneyField.currency': 'Währung',
  'moneyField.increase': 'Betrag erhöhen',
  'moneyField.decrease': 'Betrag verringern',
  'moneyField.required': 'Geben Sie einen Betrag ein.',
  'moneyField.invalid': 'Geben Sie einen Betrag ein, z. B. {example}.',
  'moneyField.decimals': 'Geben Sie höchstens {digits} Nachkommastellen für {currency} ein.',
  'moneyField.whole': 'Geben Sie einen ganzen Betrag für {currency} ein.',
  'moneyField.otherCurrency': 'Geben Sie einen Betrag in {currencies} ein.',
  'moneyField.negative': 'Geben Sie einen Betrag von null oder mehr ein.',
  'moneyField.min': 'Geben Sie mindestens {min} ein.',
  'moneyField.max': 'Geben Sie höchstens {max} ein.',

  // Navbar
  'navbar.toggleNavigation': 'Navigation umschalten',

  // NaturalDateInput
  'naturalDate.field': 'Datum',
  'naturalDate.accept': 'Übernehmen',
  'naturalDate.clear': 'Datum löschen',
  'naturalDate.interpreted': 'Erkannt als {formatted}',
  'naturalDate.hint': 'Zum Bestätigen Enter oder Übernehmen drücken',
  'naturalDate.accepted': 'Datum auf {formatted} gesetzt',
  'naturalDate.cleared': 'Datum gelöscht',
  'naturalDate.required': 'Bitte ein Datum eingeben.',
  'naturalDate.invalid': 'Datum nicht erkannt. Versuchen Sie „tomorrow“, „15 Jan“ oder „2026-01-15“.',
  'naturalDate.beforeMin': 'Das Datum muss am oder nach dem {min} liegen.',
  'naturalDate.afterMax': 'Das Datum muss am oder vor dem {max} liegen.',
  'naturalDate.unavailable': 'Dieses Datum ist nicht verfügbar.',
  'naturalDate.unaccepted': 'Drücken Sie Enter oder Übernehmen, um das erkannte Datum zu bestätigen.',

  // NumberInput
  'numberInput.increase': 'Wert erhöhen',
  'numberInput.decrease': 'Wert verringern',

  // Pagination
  'pagination.label': 'Seitennavigation',
  'pagination.previous': 'Vorherige Seite',
  'pagination.next': 'Nächste Seite',
  'pagination.page': 'Seite {page}',
  'pagination.jumpBackward': 'Rückwärts springen',
  'pagination.jumpForward': 'Vorwärts springen',

  // PhoneField
  'phoneField.field': 'Telefonnummer',
  'phoneField.country': 'Land',
  'phoneField.noCountry': 'nicht ausgewählt',
  'phoneField.search': 'Länder suchen',
  'phoneField.empty': 'Keine Länder gefunden.',
  'phoneField.results': { one: '{count} Land verfügbar.', other: '{count} Länder verfügbar.' },
  'phoneField.required': 'Geben Sie eine Telefonnummer ein.',
  'phoneField.countryRequired': 'Wählen Sie ein Land aus.',
  'phoneField.unknownCountry': 'Beginnen Sie mit einer Landesvorwahl, z. B. +49.',
  'phoneField.unavailable': 'Nummern aus diesem Land werden nicht akzeptiert.',
  'phoneField.tooShort': 'Diese Nummer ist zu kurz.',
  'phoneField.tooLong': 'Diese Nummer ist zu lang.',

  // ProductTour & FeatureHint
  'productTour.progress': 'Schritt {current} von {total}',
  'productTour.previous': 'Zurück',
  'productTour.next': 'Weiter',
  'productTour.done': 'Fertig',
  'productTour.skip': 'Tour überspringen',
  'productTour.gotIt': 'Verstanden',

  // ProgressCircle
  'progressCircle.label': 'Fortschritt',

  // SearchInput
  'searchInput.placeholder': 'Suchen…',
  'searchInput.label': 'Suche',
  'searchInput.clear': '{label} löschen',
  'searchInput.clearDefault': 'Suche löschen',

  // Select
  'select.clear': 'Auswahl löschen',

  // SidebarNav
  'sidebarNav.label': 'Navigation',

  // SignaturePad
  'signaturePad.field': 'Unterschrift',
  'signaturePad.hint': 'Hier unterschreiben',
  'signaturePad.type': 'Oder geben Sie Ihren Namen ein',
  'signaturePad.undo': 'Rückgängig',
  'signaturePad.clear': 'Löschen',
  'signaturePad.empty': 'Keine Unterschrift',
  'signaturePad.drawn': 'Gezeichnete Unterschrift',
  'signaturePad.typed': 'Getippte Unterschrift',
  'signaturePad.required': 'Zeichnen Sie Ihre Unterschrift oder geben Sie Ihren Namen ein.',

  // Snippet
  'snippet.copy': 'In die Zwischenablage kopieren',

  // Spinner
  'spinner.label': 'Wird geladen',

  // Stat
  'stat.increasing': 'Steigend: ',
  'stat.decreasing': 'Fallend: ',
  'stat.unchanged': 'Unverändert: ',

  // Stepper
  'stepper.label': 'Fortschritt',
  'stepper.step': 'Schritt {step}',
  'stepper.stepWithTitle': 'Schritt {step}: {title}',

  // Textarea
  'textarea.clear': 'Textfeld löschen',

  // Timeline
  'timeline.label': 'Zeitleiste',

  // Toast
  'toast.notifications': 'Benachrichtigungen',
  'toast.dismiss': 'Schließen',

  // TransferList
  'transferList.field': 'Auswahlliste',
  'transferList.available': 'Verfügbar',
  'transferList.chosen': 'Ausgewählt',
  'transferList.search': 'Suchen',
  'transferList.selectAll': 'Alle auswählen',
  'transferList.selectShown': 'Alle angezeigten auswählen',
  'transferList.moveUp': 'Nach oben verschieben',
  'transferList.moveDown': 'Nach unten verschieben',
  'transferList.empty': 'Keine Einträge',
  'transferList.noResults': 'Keine Treffer',
  'transferList.required': 'Wählen Sie mindestens einen Eintrag aus.',
  'transferList.move': 'Auswahl nach {destination} verschieben',
  'transferList.items': { one: '{count} Eintrag', other: '{count} Einträge' },
  'transferList.selectedCount': '{selected} von {total} ausgewählt',
  'transferList.selectedCountHidden': '{selected} von {total} ausgewählt, {hidden} ausgeblendet',
  'transferList.results': { one: '1 Treffer', other: '{count} Treffer' },
  'transferList.moved': '{item} nach {destination} verschoben.',
  'transferList.reordered': '{item} auf Position {position} von {total} verschoben.',

  // TreeView
  'tree.empty': 'Keine Einträge',
  'tree.loading': 'Wird geladen…',
  'tree.loaded': 'Geladen',
  'tree.loadError': 'Einträge konnten nicht geladen werden. Erneut versuchen',

  // TreeSelect
  'treeSelect.field': 'Einträge',
  'treeSelect.placeholder': 'Auswählen…',
  'treeSelect.search': 'Suchen',
  'treeSelect.clear': 'Auswahl löschen',
  'treeSelect.matches': { one: '1 Treffer', other: '{count} Treffer' },
  'treeSelect.noMatches': 'Keine Treffer',
  'treeSelect.empty': 'Keine Einträge',
  'treeSelect.loading': 'Wird geladen…',
  'treeSelect.loaded': 'Geladen',
  'treeSelect.loadError': 'Einträge konnten nicht geladen werden. Erneut versuchen',
  'treeSelect.required': 'Wählen Sie einen Eintrag aus.',

  // Audio and video players
  'mediaPlayer.play': 'Wiedergeben',
  'mediaPlayer.pause': 'Pausieren',
  'mediaPlayer.mute': 'Stummschalten',
  'mediaPlayer.unmute': 'Stummschaltung aufheben',
  'mediaPlayer.volume': 'Lautstärke',
  'mediaPlayer.speed': 'Wiedergabegeschwindigkeit',
  'mediaPlayer.timeDisplay': '{current} von {total}',
  'mediaPlayer.loading': 'Wird geladen…',
  'mediaPlayer.playBlocked': 'Der Browser hat die Wiedergabe nicht gestartet. Drücken Sie noch einmal „Wiedergeben“.',
  'audioPlayer.player': 'Audioplayer',
  'audioPlayer.seek': 'Position in der Aufnahme',
  'audioPlayer.skipBack': {
    one: '{count} Sekunde zurück',
    other: '{count} Sekunden zurück',
  },
  'audioPlayer.skipForward': {
    one: '{count} Sekunde vor',
    other: '{count} Sekunden vor',
  },
  'audioPlayer.markers': 'Zeitmarken',
  'audioPlayer.markerAt': '{label} bei {time}',
  'audioPlayer.jumpedToMarker': 'Zu „{label}“ bei {time} gesprungen',
  'audioPlayer.loadError': 'Diese Audiodatei konnte nicht wiedergegeben werden.',
  'videoPlayer.player': 'Videoplayer',
  'videoPlayer.seek': 'Position im Video',
  'videoPlayer.captions': 'Untertitel',
  'videoPlayer.captionsOff': 'Untertitel aus',
  'videoPlayer.captionTrack': 'Sprache der Untertitel',
  'videoPlayer.trackSelected': 'Untertitel: {label}',
  'videoPlayer.fullscreen': 'Vollbild einschalten',
  'videoPlayer.exitFullscreen': 'Vollbild beenden',
  'videoPlayer.pictureInPicture': 'Bild-in-Bild einschalten',
  'videoPlayer.exitPictureInPicture': 'Bild-in-Bild beenden',
  'videoPlayer.transcript': 'Transkript',
  'videoPlayer.loadError': 'Dieses Video konnte nicht wiedergegeben werden.',

  // Image comparison
  'imageCompare.label': 'Bildvergleich',
  'imageCompare.before': 'Vorher',
  'imageCompare.after': 'Nachher',
  'imageCompare.slider': 'Vergleichsposition zwischen „{before}“ und „{after}“',
  'imageCompare.valueText': '{before}: {beforePercent} %, {after}: {afterPercent} %',

  // Image gallery
  'imageGallery.gallery': 'Bildergalerie',
  'imageGallery.fullscreen': 'Bildansicht im Vollbild',
  'imageGallery.openImage': 'Bild {index} von {total} öffnen',
  'imageGallery.openNamedImage': '„{alt}“ öffnen ({index} von {total})',
  'imageGallery.close': 'Vollbildansicht schließen',
  'imageGallery.previous': 'Vorheriges Bild',
  'imageGallery.next': 'Nächstes Bild',
  'imageGallery.zoomIn': 'Vergrößern',
  'imageGallery.zoomOut': 'Verkleinern',
  'imageGallery.resetZoom': 'Zoom zurücksetzen',
  'imageGallery.zoomLevel': 'Zoom {percent} %',
  'imageGallery.imageOf': 'Bild {index} von {total}',
  'imageGallery.namedImageOf': 'Bild {index} von {total}: {alt}',
  'imageGallery.thumbnails': 'Vorschaubilder der Galerie',
  'imageGallery.empty': 'Keine Bilder vorhanden.',
  'imageGallery.loadError': 'Dieses Bild konnte nicht geladen werden.',

  // Overflow list
  'overflowList.list': 'Elemente',
  'overflowList.showMore': {
    one: '{count} weiteres Element anzeigen',
    other: '{count} weitere Elemente anzeigen',
  },
  'overflowList.menu': 'Weitere Elemente',

  // QR code
  'qrCode.label': 'QR-Code',
  'qrCode.labelFor': 'QR-Code für {value}',
  'qrCode.empty': 'Geben Sie einen Text ein, um einen QR-Code zu erstellen.',
  'qrCode.tooLong': 'Der Text ist zu lang für einen QR-Code (höchstens {maxBytes} Byte auf dieser Stufe).',
  'qrCode.download': 'SVG herunterladen',
  'qrCode.downloaded': 'QR-Code heruntergeladen.',

  // Snap row
  'snapRow.label': 'Kartenreihe',
  'snapRow.previous': 'Vorherige Karte',
  'snapRow.next': 'Nächste Karte',
  'snapRow.item': 'Zu Karte {index} von {total}',

  // Upload
  'upload.placeholder': 'Dateien hierher ziehen oder zum Auswählen klicken',
  'upload.maxSize': 'Maximale Größe: {size}',
  'upload.removeFile': '{name} entfernen',
  'upload.label': 'Dateien hochladen',
  'upload.required': 'Bitte wählen Sie eine Datei aus.',
  'upload.rejectedType': '{name}: Dateityp ist nicht zulässig.',
  'upload.rejectedSize': '{name}: Datei ist zu groß.',
  'upload.rejectedCount': '{name}: zu viele Dateien.',
}

/** Built-in German locale dictionary. */
export const de = defineLocale('de', deMessages)
export default de
