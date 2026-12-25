import { defineLocale } from '../i18n/context.js'
import type { SlavicLocalizedMessages } from '../i18n/keys.js'

/** Built-in Polish messages (not checked by a native speaker). */
export const plMessages: SlavicLocalizedMessages = {
  // Alert
  'alert.dismiss': 'Zamknij',

  // Autocomplete & MultiAutocomplete
  'autocomplete.suggestions': 'Podpowiedzi',
  'autocomplete.loading': 'Ładowanie podpowiedzi…',
  'autocomplete.empty': 'Brak wyników',
  'autocomplete.results': {
    one: 'Dostępna {count} podpowiedź.',
    few: 'Dostępne {count} podpowiedzi.',
    many: 'Dostępnych {count} podpowiedzi.',
    other: 'Dostępnych {count} podpowiedzi.',
  },
  'autocomplete.selectedValues': '{label}: wybrane wartości',
  'autocomplete.removeItem': 'Usuń {label}',
  'autocomplete.clearSelection': 'Wyczyść wybór',
  'autocomplete.clearInput': 'Wyczyść pole',
  'autocomplete.showSuggestions': 'Pokaż podpowiedzi',
  'autocomplete.toggleSuggestions': 'Przełącz listę podpowiedzi',
  'autocomplete.requiredMultiple': 'Wybierz co najmniej jedną opcję.',
  'autocomplete.requiredSingle': 'Wybierz opcję.',
  'autocomplete.chooseFromList': 'Wybierz opcję z listy.',

  // Avatar & AvatarGroup
  'avatar.default': 'Awatar',
  'avatar.group': 'Awatary',
  'avatar.moreUsers': {
    one: 'Jeszcze {count} użytkownik',
    few: 'Jeszcze {count} użytkowników',
    many: 'Jeszcze {count} użytkowników',
    other: 'Jeszcze {count} użytkownika',
  },

  // Banner
  'banner.region': 'Ogłoszenie',
  'banner.dismiss': 'Zamknij',

  // Breadcrumbs
  'breadcrumbs.label': 'Ścieżka nawigacji',

  // Calendar
  'calendar.label': 'Kalendarz',
  'calendar.previousMonth': 'Poprzedni miesiąc',
  'calendar.nextMonth': 'Następny miesiąc',
  'calendar.month': 'Miesiąc',
  'calendar.year': 'Rok',

  // Carousel
  'carousel.carousel': 'karuzela',
  'carousel.slide': 'slajd',
  'carousel.viewport': 'Slajdy',
  'carousel.previous': 'Poprzedni slajd',
  'carousel.next': 'Następny slajd',
  'carousel.start': 'Rozpocznij przewijanie slajdów',
  'carousel.stop': 'Zatrzymaj przewijanie slajdów',
  'carousel.indicators': 'Wybierz slajd do wyświetlenia',
  'carousel.positionSingle': '{first} z {count}',
  'carousel.positionRange': '{first} do {last} z {count}',

  // Charts
  'chart.dataTable': 'Tabela danych',
  'chart.empty': 'Brak danych do wyświetlenia',
  'chart.missing': 'Brak danych',
  'chart.category': 'Kategoria',
  'chart.value': 'Wartość',
  'chart.share': 'Udział',
  'chart.total': 'Razem',
  'chart.explore': 'Przeglądaj wartości',
  'chart.date': 'Data',
  'chart.previousPeriod': 'Poprzedni okres',
  'chart.change': 'Zmiana',
  'chart.primaryAxis': 'Oś główna',
  'chart.secondaryAxis': 'Oś dodatkowa',
  'chart.compareTitle': '{current} vs {previous}',
  'chart.valuesRange': ', wartości od {min} do {max}',
  'chart.withoutData': ', {count} bez danych',
  'chart.summarySparkline': 'Trend: {points}{gaps}',
  'chart.summarySparklineRange': 'Trend: {points} od {min} do {max}, pierwsza {first}, ostatnia {last}{gaps}',
  'chart.summaryHeatmap': 'Mapa ciepła: {rows} i {columns}{values}{gaps}',
  'chart.summaryCalendar': 'Kalendarzowa mapa ciepła{values}{gaps}',
  'chart.summaryCalendarRange': 'Kalendarzowa mapa ciepła od {first} do {last}{values}{gaps}',
  'chart.summaryDonut': 'Wykres pierścieniowy: {items}',
  'chart.summaryDonutTotal': 'Wykres pierścieniowy: {items}, razem {total}',
  'chart.summaryLine': 'Wykres liniowy: {series} i {categories}{values}',
  'chart.summaryBar': 'Wykres słupkowy: {series} i {categories}{values}',
  'chart.unitValue': {
    one: '{count} wartość',
    few: '{count} wartości',
    many: '{count} wartości',
    other: '{count} wartości',
  },
  'chart.unitRow': {
    one: '{count} wiersz',
    few: '{count} wiersze',
    many: '{count} wierszy',
    other: '{count} wiersza',
  },
  'chart.unitColumn': {
    one: '{count} kolumna',
    few: '{count} kolumny',
    many: '{count} kolumn',
    other: '{count} kolumny',
  },
  'chart.unitCell': {
    one: '{count} komórka',
    few: '{count} komórki',
    many: '{count} komórek',
    other: '{count} komórki',
  },
  'chart.unitDay': {
    one: '{count} dzień',
    few: '{count} dni',
    many: '{count} dni',
    other: '{count} dnia',
  },
  'chart.unitItem': {
    one: '{count} element',
    few: '{count} elementy',
    many: '{count} elementów',
    other: '{count} elementu',
  },
  'chart.unitSeries': {
    one: '{count} seria',
    few: '{count} serie',
    many: '{count} serii',
    other: '{count} serii',
  },
  'chart.unitCategory': {
    one: '{count} kategoria',
    few: '{count} kategorie',
    many: '{count} kategorii',
    other: '{count} kategorii',
  },

  // ChatMessage & ChatMessageList
  'chat.sending': 'Wysyłanie',
  'chat.sent': 'Wysłano',
  'chat.delivered': 'Dostarczono',
  'chat.read': 'Przeczytano',
  'chat.streaming': 'Pisze',
  'chat.failed': 'Błąd',
  'chat.sources': 'Źródła',
  'chat.actions': 'Akcje wiadomości',
  'chat.newTab': 'otwiera się w nowej karcie',
  'chat.messages': 'Wiadomości',
  'chat.latest': 'Przejdź do najnowszych',
  'chat.newMessages': {
    one: '{count} nowa wiadomość',
    few: '{count} nowe wiadomości',
    many: '{count} nowych wiadomości',
    other: '{count} nowej wiadomości',
  },
  'chat.loadOlder': 'Załaduj starsze wiadomości',
  'chat.loadingOlder': 'Ładowanie starszych wiadomości',
  'chat.olderLoaded': {
    one: 'Załadowano {count} starszą wiadomość',
    few: 'Załadowano {count} starsze wiadomości',
    many: 'Załadowano {count} starszych wiadomości',
    other: 'Załadowano {count} starszej wiadomości',
  },
  'chat.writing': '{author} pisze',

  // CheckboxGroup
  'checkboxGroup.invalid': 'Nieprawidłowy wybór.',
  'checkboxGroup.required': 'Wybierz co najmniej jedną opcję.',

  // Chip
  'chip.close': 'Zamknij',

  // ColorPicker
  'colorPicker.field': 'Kolor',
  'colorPicker.picker': 'Wybierz kolor',
  'colorPicker.opacity': 'Krycie',
  'colorPicker.swatches': 'Próbki kolorów',
  'colorPicker.empty': 'Brak koloru',
  'colorPicker.invalid': 'Wpisz kolor, np. #006fee.',
  'colorPicker.opaque': 'Wpisz kolor bez przezroczystości.',
  'colorPicker.required': 'Wybierz kolor.',

  // CommandPalette
  'commandPalette.label': 'Paleta poleceń',
  'commandPalette.placeholder': 'Szukaj poleceń…',
  'commandPalette.close': 'Zamknij',
  'commandPalette.loading': 'Ładowanie poleceń…',
  'commandPalette.empty': 'Nie znaleziono poleceń',
  'commandPalette.results': {
    one: 'Dostępne {count} polecenie.',
    few: 'Dostępne {count} polecenia.',
    many: 'Dostępnych {count} poleceń.',
    other: 'Dostępnych {count} polecenia.',
  },

  // CopyButton
  'copyButton.copy': 'Kopiuj',
  'copyButton.copying': 'Kopiowanie…',
  'copyButton.copied': 'Skopiowano',
  'copyButton.error': 'Nie udało się skopiować',
  'copyButton.clipboardUnavailable': 'Dostęp do schowka jest niedostępny',

  // Date, DateInput & DatePicker
  'date.required': 'Wybierz datę.',
  'date.invalid': 'Wpisz prawidłową datę.',
  'date.min': 'Data musi być równa lub późniejsza niż {min}.',
  'date.max': 'Data musi być równa lub wcześniejsza niż {max}.',
  'date.unavailable': 'Ta data jest niedostępna.',
  'date.incomplete': 'Uzupełnij datę.',
  'date.empty': 'Puste',
  'date.field': 'Data',
  'date.clear': 'Wyczyść datę',
  'date.openCalendar': 'Otwórz kalendarz',
  'date.closeCalendar': 'Zamknij kalendarz',
  'date.chooseDate': 'Wybierz datę',
  'date.calendarWithLabel': '{label}: kalendarz',

  // Dialog (Modal, Drawer, AlertDialog)
  'dialog.close': 'Zamknij',

  // DiffViewer
  'diffViewer.before': 'Przed',
  'diffViewer.after': 'Po',
  'diffViewer.line': 'Wiersz',
  'diffViewer.text': 'Porównywany tekst',
  'diffViewer.removedLine': 'Usunięty wiersz:',
  'diffViewer.addedLine': 'Dodany wiersz:',
  'diffViewer.emptyLine': 'pusty',
  'diffViewer.spaces': {
    one: '{count} spacja',
    few: '{count} spacje',
    many: '{count} spacji',
    other: '{count} spacji',
  },
  'diffViewer.removedStart': 'usunięto:',
  'diffViewer.removedEnd': 'koniec usuniętego tekstu',
  'diffViewer.addedStart': 'dodano:',
  'diffViewer.addedEnd': 'koniec dodanego tekstu',
  'diffViewer.previous': 'Poprzednia zmiana',
  'diffViewer.next': 'Następna zmiana',
  'diffViewer.view': 'Widok',
  'diffViewer.split': 'Obok siebie',
  'diffViewer.unified': 'Jedna kolumna',
  'diffViewer.comparing': 'Porównywanie…',
  'diffViewer.same': 'Teksty są identyczne.',
  'diffViewer.summary': '{changes}: usunięto {removed}, dodano {added}',
  'diffViewer.changes': {
    one: '{count} zmiana',
    few: '{count} zmiany',
    many: '{count} zmian',
    other: '{count} zmiany',
  },
  'diffViewer.lines': {
    one: '{count} wiersz',
    few: '{count} wiersze',
    many: '{count} wierszy',
    other: '{count} wiersza',
  },
  'diffViewer.position': 'Zmiana {change} z {changes}',
  'diffViewer.showUnchanged': {
    one: 'Pokaż {count} niezmieniony wiersz',
    few: 'Pokaż {count} niezmienione wiersze',
    many: 'Pokaż {count} niezmienionych wierszy',
    other: 'Pokaż {count} niezmienionego wiersza',
  },
  'diffViewer.hideUnchanged': {
    one: 'Ukryj {count} niezmieniony wiersz',
    few: 'Ukryj {count} niezmienione wiersze',
    many: 'Ukryj {count} niezmienionych wierszy',
    other: 'Ukryj {count} niezmienionego wiersza',
  },
  'diffViewer.previousPart': 'Poprzednia część',
  'diffViewer.nextPart': 'Następna część',
  'diffViewer.part': 'Część {part} z {parts}',
  'diffViewer.tooLong': 'Te teksty są za długie do porównania tutaj. Limit wynosi {limit} znaków dla każdego tekstu.',

  // FileViewer
  'fileViewer.viewer': 'Przeglądarka plików',
  'fileViewer.file': 'Plik',
  'fileViewer.tools': 'Narzędzia pliku',
  'fileViewer.previous': 'Poprzedni plik',
  'fileViewer.next': 'Następny plik',
  'fileViewer.zoomIn': 'Powiększ',
  'fileViewer.zoomOut': 'Pomniejsz',
  'fileViewer.zoomReset': 'Resetuj powiększenie',
  'fileViewer.rotate': 'Obróć',
  'fileViewer.download': 'Pobierz',
  'fileViewer.retry': 'Spróbuj ponownie',
  'fileViewer.loading': 'Ładowanie…',
  'fileViewer.error': 'Nie udało się załadować tego pliku.',
  'fileViewer.unsupported': 'Ten typ pliku nie może zostać tutaj wyświetlony. Pobierz plik, aby otworzyć go w innej aplikacji.',
  'fileViewer.noPdfViewer': 'Ta przeglądarka nie może wyświetlić pliku PDF tutaj. Pobierz plik, aby go otworzyć.',
  'fileViewer.empty': 'Brak pliku do wyświetlenia.',
  'fileViewer.truncated': 'Wyświetlany jest tylko początek pliku. Pobierz go, aby przeczytać resztę.',
  'fileViewer.downloading': 'Przygotowywanie pobierania…',
  'fileViewer.downloaded': 'Rozpoczęto pobieranie.',
  'fileViewer.downloadFailed': 'Pobieranie nie powiodło się. Wybierz ponownie Pobierz, aby otworzyć plik w nowej karcie.',
  'fileViewer.position': '{index} z {count}',
  'fileViewer.rotated': 'Obrócono o {degrees}°',

  // Input
  'input.clear': 'Wyczyść pole',
  'input.showPassword': 'Pokaż hasło',
  'input.hidePassword': 'Ukryj hasło',

  // InputMask
  'inputMask.incomplete': 'Wpisz wszystkie znaki.',

  // InputOTP
  'inputOtp.label': 'Kod jednorazowy',
  'inputOtp.digit': 'Cyfra {index} z {length}',

  // Kanban
  'kanban.instructions': 'Naciśnij Spację lub Enter, aby podnieść kartę, klawisze strzałek, aby wybrać miejsce, Spację lub Enter, aby ją upuścić, oraz Escape, aby anulować. Same strzałki przechodzą między kartami.',
  'kanban.move': 'Przenieś {card}',
  'kanban.moveTo': 'Przenieś {card} do…',
  'kanban.moveUp': 'Przenieś w górę',
  'kanban.moveDown': 'Przenieś w dół',
  'kanban.toColumn': 'Przenieś do {column}',
  'kanban.full': 'Pełna',
  'kanban.empty': 'Brak kart',
  'kanban.cards': {
    one: '{count} karta',
    few: '{count} karty',
    many: '{count} kart',
    other: '{count} karty',
  },
  'kanban.cardsWithLimit': '{cards}, limit {limit}',
  'kanban.lifted': 'Podniesiono {card}. {column}, pozycja {position} z {count}.',
  'kanban.over': '{column}, pozycja {position} z {count}.',
  'kanban.columnFull': 'Kolumna {column} jest pełna.',
  'kanban.cancelled': 'Anulowano przenoszenie. {card} pozostaje w {column}.',
  'kanban.moving': 'Przenoszenie {card} do {column}…',
  'kanban.moved': 'Przeniesiono {card} do {column}, pozycja {position} z {count}.',
  'kanban.returned': 'Nie przeniesiono {card}. Karta wróciła do {column}.',
  'kanban.fixed': 'Nie można przenieść {card}.',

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
  'kbd.up': 'W górę',
  'kbd.right': 'W prawo',
  'kbd.down': 'W dół',
  'kbd.left': 'W lewo',
  'kbd.pageup': 'Page Up',
  'kbd.pagedown': 'Page Down',
  'kbd.home': 'Home',
  'kbd.end': 'End',
  'kbd.help': 'Pomoc',
  'kbd.space': 'Spacja',

  // MoneyField
  'moneyField.field': 'Kwota',
  'moneyField.currency': 'Waluta',
  'moneyField.increase': 'Zwiększ kwotę',
  'moneyField.decrease': 'Zmniejsz kwotę',
  'moneyField.required': 'Wpisz kwotę.',
  'moneyField.invalid': 'Wpisz kwotę, np. {example}.',
  'moneyField.decimals': 'Wpisz maksymalnie {digits} miejsca po przecinku dla {currency}.',
  'moneyField.whole': 'Wpisz pełną kwotę dla {currency}.',
  'moneyField.otherCurrency': 'Wpisz kwotę w walucie: {currencies}.',
  'moneyField.negative': 'Wpisz kwotę większą lub równą zero.',
  'moneyField.min': 'Wpisz co najmniej {min}.',
  'moneyField.max': 'Wpisz maksymalnie {max}.',

  // Navbar
  'navbar.toggleNavigation': 'Przełącz nawigację',

  // NaturalDateInput
  'naturalDate.field': 'Data',
  'naturalDate.accept': 'Zatwierdź',
  'naturalDate.clear': 'Wyczyść datę',
  'naturalDate.interpreted': 'Rozpoznano jako {formatted}',
  'naturalDate.hint': 'Naciśnij Enter lub Zatwierdź, aby potwierdzić',
  'naturalDate.accepted': 'Ustawiono datę {formatted}',
  'naturalDate.cleared': 'Wyczyszczono datę',
  'naturalDate.required': 'Wpisz datę.',
  'naturalDate.invalid': 'Nie rozpoznano daty. Spróbuj „tomorrow”, „15 Jan” lub „2026-01-15”.',
  'naturalDate.beforeMin': 'Data nie może być wcześniejsza niż {min}.',
  'naturalDate.afterMax': 'Data nie może być późniejsza niż {max}.',
  'naturalDate.unavailable': 'Ta data jest niedostępna.',
  'naturalDate.unaccepted': 'Naciśnij Enter lub Zatwierdź, aby potwierdzić rozpoznaną datę.',

  // NumberInput
  'numberInput.increase': 'Zwiększ wartość',
  'numberInput.decrease': 'Zmniejsz wartość',

  // Pagination
  'pagination.label': 'Paginacja',
  'pagination.previous': 'Poprzednia strona',
  'pagination.next': 'Następna strona',
  'pagination.page': 'Strona {page}',
  'pagination.jumpBackward': 'Skocz wstecz',
  'pagination.jumpForward': 'Skocz naprzód',

  // PhoneField
  'phoneField.field': 'Numer telefonu',
  'phoneField.country': 'Kraj',
  'phoneField.noCountry': 'nie wybrano',
  'phoneField.search': 'Szukaj krajów',
  'phoneField.empty': 'Nie znaleziono krajów.',
  'phoneField.results': {
    one: 'Dostępny {count} kraj.',
    few: 'Dostępne {count} kraje.',
    many: 'Dostępnych {count} krajów.',
    other: 'Dostępnych {count} kraju.',
  },
  'phoneField.required': 'Wpisz numer telefonu.',
  'phoneField.countryRequired': 'Wybierz kraj.',
  'phoneField.unknownCountry': 'Zacznij od numeru kierunkowego kraju, np. +48.',
  'phoneField.unavailable': 'Numery z tego kraju nie są akceptowane.',
  'phoneField.tooShort': 'Ten numer jest za krótki.',
  'phoneField.tooLong': 'Ten numer jest za długi.',

  // ProductTour & FeatureHint
  'productTour.progress': 'Krok {current} z {total}',
  'productTour.previous': 'Wstecz',
  'productTour.next': 'Dalej',
  'productTour.done': 'Gotowe',
  'productTour.skip': 'Pomiń przewodnik',
  'productTour.gotIt': 'Rozumiem',

  // ProgressCircle
  'progressCircle.label': 'Postęp',

  // SearchInput
  'searchInput.placeholder': 'Szukaj…',
  'searchInput.label': 'Szukaj',
  'searchInput.clear': 'Wyczyść: {label}',
  'searchInput.clearDefault': 'Wyczyść wyszukiwanie',

  // Select
  'select.clear': 'Wyczyść wybór',

  // SidebarNav
  'sidebarNav.label': 'Nawigacja',

  // SignaturePad
  'signaturePad.field': 'Podpis',
  'signaturePad.hint': 'Podpisz tutaj',
  'signaturePad.type': 'Lub wpisz swoje imię i nazwisko',
  'signaturePad.undo': 'Cofnij',
  'signaturePad.clear': 'Wyczyść',
  'signaturePad.empty': 'Brak podpisu',
  'signaturePad.drawn': 'Podpis odręczny',
  'signaturePad.typed': 'Podpis wpisany',
  'signaturePad.required': 'Narysuj podpis lub wpisz swoje imię i nazwisko.',

  // Snippet
  'snippet.copy': 'Kopiuj do schowka',

  // Spinner
  'spinner.label': 'Ładowanie',

  // Stat
  'stat.increasing': 'Wzrost: ',
  'stat.decreasing': 'Spadek: ',
  'stat.unchanged': 'Bez zmian: ',

  // Stepper
  'stepper.label': 'Postęp',
  'stepper.step': 'Krok {step}',
  'stepper.stepWithTitle': 'Krok {step}: {title}',

  // Textarea
  'textarea.clear': 'Wyczyść pole tekstowe',

  // Timeline
  'timeline.label': 'Oś czasu',

  // Toast
  'toast.notifications': 'Powiadomienia',
  'toast.dismiss': 'Zamknij',

  // TransferList
  'transferList.field': 'Lista przenoszenia',
  'transferList.available': 'Dostępne',
  'transferList.chosen': 'Wybrane',
  'transferList.search': 'Szukaj',
  'transferList.selectAll': 'Zaznacz wszystko',
  'transferList.selectShown': 'Zaznacz wszystkie widoczne',
  'transferList.moveUp': 'Przenieś w górę',
  'transferList.moveDown': 'Przenieś w dół',
  'transferList.empty': 'Brak elementów',
  'transferList.noResults': 'Brak dopasowań',
  'transferList.required': 'Wybierz co najmniej jeden element.',
  'transferList.move': 'Przenieś wybrane do {destination}',
  'transferList.items': {
    one: '{count} element',
    few: '{count} elementy',
    many: '{count} elementów',
    other: '{count} elementu',
  },
  'transferList.selectedCount': 'Zaznaczono {selected} z {total}',
  'transferList.selectedCountHidden': 'Zaznaczono {selected} z {total}, ukryto {hidden}',
  'transferList.results': {
    one: '{count} dopasowanie',
    few: '{count} dopasowania',
    many: '{count} dopasowań',
    other: '{count} dopasowania',
  },
  'transferList.moved': '{item} przeniesiono do {destination}.',
  'transferList.reordered': '{item} przeniesiono na pozycję {position} z {total}.',

  // TreeView
  'tree.empty': 'Brak elementów',
  'tree.loading': 'Ładowanie…',
  'tree.loaded': 'Załadowano',
  'tree.loadError': 'Nie udało się załadować elementów. Spróbuj ponownie',

  // TreeSelect
  'treeSelect.field': 'Elementy',
  'treeSelect.placeholder': 'Wybierz…',
  'treeSelect.search': 'Szukaj',
  'treeSelect.clear': 'Wyczyść wybór',
  'treeSelect.matches': {
    one: '{count} dopasowanie',
    few: '{count} dopasowania',
    many: '{count} dopasowań',
    other: '{count} dopasowania',
  },
  'treeSelect.noMatches': 'Brak dopasowań',
  'treeSelect.empty': 'Brak elementów',
  'treeSelect.loading': 'Ładowanie…',
  'treeSelect.loaded': 'Załadowano',
  'treeSelect.loadError': 'Nie udało się załadować elementów. Spróbuj ponownie',
  'treeSelect.required': 'Wybierz element.',

  // Audio and video players
  'mediaPlayer.play': 'Odtwórz',
  'mediaPlayer.pause': 'Wstrzymaj',
  'mediaPlayer.mute': 'Wycisz',
  'mediaPlayer.unmute': 'Wyłącz wyciszenie',
  'mediaPlayer.volume': 'Głośność',
  'mediaPlayer.speed': 'Szybkość odtwarzania',
  'mediaPlayer.timeDisplay': '{current} z {total}',
  'mediaPlayer.loading': 'Wczytywanie…',
  'mediaPlayer.playBlocked': 'Przeglądarka nie rozpoczęła odtwarzania. Naciśnij „Odtwórz” jeszcze raz.',
  'audioPlayer.player': 'Odtwarzacz audio',
  'audioPlayer.seek': 'Przewiń nagranie',
  'audioPlayer.skipBack': {
    one: 'Cofnij o {count} sekundę',
    few: 'Cofnij o {count} sekundy',
    many: 'Cofnij o {count} sekund',
    other: 'Cofnij o {count} sekundy',
  },
  'audioPlayer.skipForward': {
    one: 'Przewiń o {count} sekundę',
    few: 'Przewiń o {count} sekundy',
    many: 'Przewiń o {count} sekund',
    other: 'Przewiń o {count} sekundy',
  },
  'audioPlayer.markers': 'Znaczniki czasu',
  'audioPlayer.markerAt': '{label}, {time}',
  'audioPlayer.jumpedToMarker': 'Przejście do znacznika „{label}”, {time}',
  'audioPlayer.loadError': 'Nie udało się odtworzyć tego pliku audio.',
  'videoPlayer.player': 'Odtwarzacz wideo',
  'videoPlayer.seek': 'Przewiń wideo',
  'videoPlayer.captions': 'Napisy',
  'videoPlayer.captionsOff': 'Napisy wyłączone',
  'videoPlayer.captionTrack': 'Język napisów',
  'videoPlayer.trackSelected': 'Napisy: {label}',
  'videoPlayer.fullscreen': 'Pełny ekran',
  'videoPlayer.exitFullscreen': 'Zamknij pełny ekran',
  'videoPlayer.pictureInPicture': 'Włącz obraz w obrazie',
  'videoPlayer.exitPictureInPicture': 'Wyłącz obraz w obrazie',
  'videoPlayer.transcript': 'Transkrypcja',
  'videoPlayer.loadError': 'Nie udało się odtworzyć tego filmu.',

  // Image comparison
  'imageCompare.label': 'Porównanie obrazów',
  'imageCompare.before': 'Przed',
  'imageCompare.after': 'Po',
  'imageCompare.slider': 'Granica między „{before}” a „{after}”',
  'imageCompare.valueText': '{before}: {beforePercent}%, {after}: {afterPercent}%',

  // Image gallery
  'imageGallery.gallery': 'Galeria obrazów',
  'imageGallery.fullscreen': 'Podgląd obrazów na pełnym ekranie',
  'imageGallery.openImage': 'Otwórz obraz {index} z {total}',
  'imageGallery.openNamedImage': 'Otwórz „{alt}” ({index} z {total})',
  'imageGallery.close': 'Zamknij podgląd',
  'imageGallery.previous': 'Poprzedni obraz',
  'imageGallery.next': 'Następny obraz',
  'imageGallery.zoomIn': 'Powiększ',
  'imageGallery.zoomOut': 'Pomniejsz',
  'imageGallery.resetZoom': 'Resetuj powiększenie',
  'imageGallery.zoomLevel': 'Powiększenie {percent}%',
  'imageGallery.imageOf': 'Obraz {index} z {total}',
  'imageGallery.namedImageOf': 'Obraz {index} z {total}: {alt}',
  'imageGallery.thumbnails': 'Miniatury galerii',
  'imageGallery.empty': 'Brak obrazów do wyświetlenia.',
  'imageGallery.loadError': 'Nie udało się wczytać tego obrazu.',

  // Overflow list
  'overflowList.list': 'Elementy',
  'overflowList.showMore': {
    one: 'Pokaż jeszcze {count} element',
    few: 'Pokaż jeszcze {count} elementy',
    many: 'Pokaż jeszcze {count} elementów',
    other: 'Pokaż jeszcze {count} elementu',
  },
  'overflowList.menu': 'Więcej elementów',

  // QR code
  'qrCode.label': 'Kod QR',
  'qrCode.labelFor': 'Kod QR: {value}',
  'qrCode.empty': 'Wpisz tekst, aby utworzyć kod QR.',
  'qrCode.tooLong': 'Tekst jest za długi na kod QR (maksimum na tym poziomie, w bajtach: {maxBytes}).',
  'qrCode.download': 'Pobierz SVG',
  'qrCode.downloaded': 'Pobrano kod QR.',

  // Snap row
  'snapRow.label': 'Rząd kart',
  'snapRow.previous': 'Poprzednia karta',
  'snapRow.next': 'Następna karta',
  'snapRow.item': 'Przejdź do karty {index} z {total}',

  // Upload
  'upload.placeholder': 'Upuść pliki tutaj lub kliknij, aby wybrać',
  'upload.maxSize': 'Maksymalny rozmiar: {size}',
  'upload.removeFile': 'Usuń {name}',
  'upload.label': 'Prześlij pliki',
  'upload.required': 'Wybierz plik.',
  'upload.rejectedType': '{name}: niedozwolony typ pliku.',
  'upload.rejectedSize': '{name}: plik jest za duży.',
  'upload.rejectedCount': '{name}: za dużo plików.',
}

/** Built-in Polish locale dictionary. */
export const pl = defineLocale('pl', plMessages)
export default pl
