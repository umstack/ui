import { defineLocale } from '../i18n/context.js'
import type { SlavicLocalizedMessages } from '../i18n/keys.js'

export const ukMessages: SlavicLocalizedMessages = {
  // Alert
  'alert.dismiss': 'Закрити сповіщення',

  // Autocomplete & MultiAutocomplete
  'autocomplete.suggestions': 'Підказки',
  'autocomplete.loading': 'Завантаження підказок…',
  'autocomplete.empty': 'Нічого не знайдено',
  'autocomplete.results': {
    one: 'Доступна {count} підказка.',
    few: 'Доступні {count} підказки.',
    many: 'Доступно {count} підказок.',
    other: 'Доступно {count} підказки.',
  },
  'autocomplete.selectedValues': '{label}: вибрані значення',
  'autocomplete.removeItem': 'Вилучити «{label}»',
  'autocomplete.clearSelection': 'Очистити вибір',
  'autocomplete.clearInput': 'Очистити поле',
  'autocomplete.showSuggestions': 'Показати підказки',
  'autocomplete.toggleSuggestions': 'Перемкнути список підказок',
  'autocomplete.requiredMultiple': 'Виберіть принаймні один варіант.',
  'autocomplete.requiredSingle': 'Виберіть варіант.',
  'autocomplete.chooseFromList': 'Виберіть варіант зі списку.',

  // Avatar & AvatarGroup
  'avatar.default': 'Аватар',
  'avatar.group': 'Аватари',
  'avatar.moreUsers': {
    one: 'Ще {count} користувач',
    few: 'Ще {count} користувачі',
    many: 'Ще {count} користувачів',
    other: 'Ще {count} користувача',
  },

  // Banner
  'banner.region': 'Оголошення',
  'banner.dismiss': 'Закрити оголошення',

  // Breadcrumbs
  'breadcrumbs.label': 'Навігаційний шлях',

  // Calendar
  'calendar.label': 'Календар',
  'calendar.previousMonth': 'Попередній місяць',
  'calendar.nextMonth': 'Наступний місяць',
  'calendar.month': 'Місяць',
  'calendar.year': 'Рік',

  // Carousel
  'carousel.carousel': 'карусель',
  'carousel.slide': 'слайд',
  'carousel.viewport': 'Слайди',
  'carousel.previous': 'Попередній слайд',
  'carousel.next': 'Наступний слайд',
  'carousel.start': 'Запустити показ слайдів',
  'carousel.stop': 'Зупинити показ слайдів',
  'carousel.indicators': 'Вибір слайда для показу',
  'carousel.positionSingle': '{first} із {count}',
  'carousel.positionRange': '{first}–{last} із {count}',

  // Charts
  'chart.dataTable': 'Таблиця даних',
  'chart.empty': 'Немає даних для показу',
  'chart.missing': 'Немає даних',
  'chart.category': 'Категорія',
  'chart.value': 'Значення',
  'chart.share': 'Частка',
  'chart.total': 'Разом',
  'chart.explore': 'Переглянути значення',
  'chart.date': 'Дата',
  'chart.previousPeriod': 'Попередній період',
  'chart.change': 'Зміна',
  'chart.primaryAxis': 'Основна вісь',
  'chart.secondaryAxis': 'Додаткова вісь',
  'chart.compareTitle': '{current} проти {previous}',
  'chart.valuesRange': ', значення від {min} до {max}',
  'chart.withoutData': ', {count} без даних',
  'chart.summarySparkline': 'Динаміка: {points}{gaps}',
  'chart.summarySparklineRange': 'Динаміка: {points}, від {min} до {max}, перше — {first}, останнє — {last}{gaps}',
  'chart.summaryHeatmap': 'Теплова карта: {rows} і {columns}{values}{gaps}',
  'chart.summaryCalendar': 'Календарна теплова карта{values}{gaps}',
  'chart.summaryCalendarRange': 'Календарна теплова карта з {first} до {last}{values}{gaps}',
  'chart.summaryDonut': 'Кільцева діаграма: {items}',
  'chart.summaryDonutTotal': 'Кільцева діаграма: {items}, разом {total}',
  'chart.summaryLine': 'Лінійний графік: {series} і {categories}{values}',
  'chart.summaryBar': 'Стовпчикова діаграма: {series} і {categories}{values}',
  'chart.unitValue': {
    one: '{count} значення',
    few: '{count} значення',
    many: '{count} значень',
    other: '{count} значення',
  },
  'chart.unitRow': {
    one: '{count} рядок',
    few: '{count} рядки',
    many: '{count} рядків',
    other: '{count} рядка',
  },
  'chart.unitColumn': {
    one: '{count} стовпець',
    few: '{count} стовпці',
    many: '{count} стовпців',
    other: '{count} стовпця',
  },
  'chart.unitCell': {
    one: '{count} комірка',
    few: '{count} комірки',
    many: '{count} комірок',
    other: '{count} комірки',
  },
  'chart.unitDay': {
    one: '{count} день',
    few: '{count} дні',
    many: '{count} днів',
    other: '{count} дня',
  },
  'chart.unitItem': {
    one: '{count} елемент',
    few: '{count} елементи',
    many: '{count} елементів',
    other: '{count} елемента',
  },
  'chart.unitSeries': {
    one: '{count} серія',
    few: '{count} серії',
    many: '{count} серій',
    other: '{count} серії',
  },
  'chart.unitCategory': {
    one: '{count} категорія',
    few: '{count} категорії',
    many: '{count} категорій',
    other: '{count} категорії',
  },

  // ChatMessage & ChatMessageList
  'chat.sending': 'Надсилання',
  'chat.sent': 'Надіслано',
  'chat.delivered': 'Доставлено',
  'chat.read': 'Прочитано',
  'chat.streaming': 'Пише',
  'chat.failed': 'Помилка',
  'chat.sources': 'Джерела',
  'chat.actions': 'Дії з повідомленням',
  'chat.newTab': 'відкриється в новій вкладці',
  'chat.messages': 'Повідомлення',
  'chat.latest': 'До останніх',
  'chat.newMessages': {
    one: '{count} нове повідомлення',
    few: '{count} нові повідомлення',
    many: '{count} нових повідомлень',
    other: '{count} нового повідомлення',
  },
  'chat.loadOlder': 'Завантажити давніші повідомлення',
  'chat.loadingOlder': 'Завантаження давніших повідомлень',
  'chat.olderLoaded': {
    one: 'Завантажено {count} давніше повідомлення',
    few: 'Завантажено {count} давніші повідомлення',
    many: 'Завантажено {count} давніших повідомлень',
    other: 'Завантажено {count} давнішого повідомлення',
  },
  'chat.writing': '{author} пише',

  // CheckboxGroup
  'checkboxGroup.invalid': 'Неприпустимий вибір.',
  'checkboxGroup.required': 'Виберіть принаймні один варіант.',

  // Chip
  'chip.close': 'Вилучити',

  // ColorPicker
  'colorPicker.field': 'Колір',
  'colorPicker.picker': 'Вибрати колір',
  'colorPicker.opacity': 'Непрозорість',
  'colorPicker.swatches': 'Зразки кольорів',
  'colorPicker.empty': 'Колір не вибрано',
  'colorPicker.invalid': 'Введіть колір, наприклад #006fee.',
  'colorPicker.opaque': 'Введіть колір без прозорості.',
  'colorPicker.required': 'Виберіть колір.',

  // CommandPalette
  'commandPalette.label': 'Панель команд',
  'commandPalette.placeholder': 'Пошук команд…',
  'commandPalette.close': 'Закрити',
  'commandPalette.loading': 'Завантаження команд…',
  'commandPalette.empty': 'Команд не знайдено',
  'commandPalette.results': {
    one: 'Доступна {count} команда.',
    few: 'Доступні {count} команди.',
    many: 'Доступно {count} команд.',
    other: 'Доступно {count} команди.',
  },

  // CopyButton
  'copyButton.copy': 'Скопіювати',
  'copyButton.copying': 'Копіювання…',
  'copyButton.copied': 'Скопійовано',
  'copyButton.error': 'Не вдалося скопіювати',
  'copyButton.clipboardUnavailable': 'Буфер обміну недоступний',

  // Date, DateInput & DatePicker
  'date.required': 'Виберіть дату.',
  'date.invalid': 'Введіть коректну дату.',
  'date.min': 'Дата має бути не раніше {min}.',
  'date.max': 'Дата має бути не пізніше {max}.',
  'date.unavailable': 'Ця дата недоступна.',
  'date.incomplete': 'Введіть дату повністю.',
  'date.empty': 'Порожньо',
  'date.field': 'Дата',
  'date.clear': 'Очистити дату',
  'date.openCalendar': 'Відкрити календар',
  'date.closeCalendar': 'Закрити календар',
  'date.chooseDate': 'Виберіть дату',
  'date.calendarWithLabel': '{label}: календар',

  // Dialog (Modal, Drawer, AlertDialog)
  'dialog.close': 'Закрити',

  // DiffViewer
  'diffViewer.before': 'До змін',
  'diffViewer.after': 'Після змін',
  'diffViewer.line': 'Рядок',
  'diffViewer.text': 'Порівнюваний текст',
  'diffViewer.removedLine': 'Вилучений рядок:',
  'diffViewer.addedLine': 'Доданий рядок:',
  'diffViewer.emptyLine': 'порожній',
  'diffViewer.spaces': {
    one: '{count} пробіл',
    few: '{count} пробіли',
    many: '{count} пробілів',
    other: '{count} пробіла',
  },
  'diffViewer.removedStart': 'вилучено:',
  'diffViewer.removedEnd': 'кінець вилученого тексту',
  'diffViewer.addedStart': 'додано:',
  'diffViewer.addedEnd': 'кінець доданого тексту',
  'diffViewer.previous': 'Попередня зміна',
  'diffViewer.next': 'Наступна зміна',
  'diffViewer.view': 'Вигляд',
  'diffViewer.split': 'Поруч',
  'diffViewer.unified': 'В один стовпець',
  'diffViewer.comparing': 'Порівняння…',
  'diffViewer.same': 'Тексти однакові.',
  'diffViewer.summary': '{changes}: вилучено {removed}, додано {added}',
  'diffViewer.changes': {
    one: '{count} зміна',
    few: '{count} зміни',
    many: '{count} змін',
    other: '{count} зміни',
  },
  'diffViewer.lines': {
    one: '{count} рядок',
    few: '{count} рядки',
    many: '{count} рядків',
    other: '{count} рядка',
  },
  'diffViewer.position': 'Зміна {change} із {changes}',
  'diffViewer.showUnchanged': {
    one: 'Показати {count} незмінений рядок',
    few: 'Показати {count} незмінені рядки',
    many: 'Показати {count} незмінених рядків',
    other: 'Показати {count} незміненого рядка',
  },
  'diffViewer.hideUnchanged': {
    one: 'Сховати {count} незмінений рядок',
    few: 'Сховати {count} незмінені рядки',
    many: 'Сховати {count} незмінених рядків',
    other: 'Сховати {count} незміненого рядка',
  },
  'diffViewer.previousPart': 'Попередня частина',
  'diffViewer.nextPart': 'Наступна частина',
  'diffViewer.part': 'Частина {part} із {parts}',
  'diffViewer.tooLong': 'Ці тексти завеликі для порівняння тут. Обмеження — {limit} символів для кожного тексту.',

  // FileViewer
  'fileViewer.viewer': 'Переглядач файлів',
  'fileViewer.file': 'Файл',
  'fileViewer.tools': 'Інструменти файлу',
  'fileViewer.previous': 'Попередній файл',
  'fileViewer.next': 'Наступний файл',
  'fileViewer.zoomIn': 'Збільшити',
  'fileViewer.zoomOut': 'Зменшити',
  'fileViewer.zoomReset': 'Скинути масштаб',
  'fileViewer.rotate': 'Повернути',
  'fileViewer.download': 'Завантажити',
  'fileViewer.retry': 'Спробувати знову',
  'fileViewer.loading': 'Завантаження…',
  'fileViewer.error': 'Не вдалося завантажити цей файл.',
  'fileViewer.unsupported': 'Файли цього типу тут не відображаються. Завантажте файл, щоб відкрити його в іншій програмі.',
  'fileViewer.noPdfViewer': 'Цей браузер не може показати PDF тут. Завантажте файл, щоб відкрити його.',
  'fileViewer.empty': 'Немає файлу для показу.',
  'fileViewer.truncated': 'Показано лише початок файлу. Завантажте його, щоб переглянути повністю.',
  'fileViewer.downloading': 'Підготовка завантаження…',
  'fileViewer.downloaded': 'Завантаження розпочато.',
  'fileViewer.downloadFailed': 'Не вдалося завантажити файл. Натисніть «Завантажити» ще раз, щоб відкрити його в новій вкладці.',
  'fileViewer.position': '{index} із {count}',
  'fileViewer.rotated': 'Повернуто на {degrees}°',

  // Input
  'input.clear': 'Очистити поле',
  'input.showPassword': 'Показати пароль',
  'input.hidePassword': 'Сховати пароль',

  // InputMask
  'inputMask.incomplete': 'Заповніть усі символи.',

  // InputOTP
  'inputOtp.label': 'Одноразовий код',
  'inputOtp.digit': 'Цифра {index} із {length}',

  // Kanban
  'kanban.instructions': 'Натисніть Пробіл або Enter, щоб підняти картку, стрілки — щоб вибрати місце, Пробіл або Enter — щоб покласти її, і Escape — щоб скасувати. Самі стрілки переходять до інших карток.',
  'kanban.move': 'Перемістити «{card}»',
  'kanban.moveTo': 'Перемістити «{card}» до…',
  'kanban.moveUp': 'Перемістити вгору',
  'kanban.moveDown': 'Перемістити вниз',
  'kanban.toColumn': 'Перемістити до «{column}»',
  'kanban.full': 'Заповнено',
  'kanban.empty': 'Карток немає',
  'kanban.cards': {
    one: '{count} картка',
    few: '{count} картки',
    many: '{count} карток',
    other: '{count} картки',
  },
  'kanban.cardsWithLimit': '{cards}, обмеження {limit}',
  'kanban.lifted': 'Піднято картку «{card}». {column}, позиція {position} із {count}.',
  'kanban.over': '{column}, позиція {position} із {count}.',
  'kanban.columnFull': 'Стовпець «{column}» заповнено.',
  'kanban.cancelled': 'Переміщення скасовано. «{card}» залишається в «{column}».',
  'kanban.moving': 'Переміщення «{card}» до «{column}»…',
  'kanban.moved': 'Картку «{card}» переміщено до «{column}», позиція {position} із {count}.',
  'kanban.returned': 'Картку «{card}» не переміщено. Вона повернулася до «{column}».',
  'kanban.fixed': 'Картку «{card}» не можна перемістити.',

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
  'kbd.up': 'Угору',
  'kbd.right': 'Праворуч',
  'kbd.down': 'Униз',
  'kbd.left': 'Ліворуч',
  'kbd.pageup': 'Page Up',
  'kbd.pagedown': 'Page Down',
  'kbd.home': 'Home',
  'kbd.end': 'End',
  'kbd.help': 'Довідка',
  'kbd.space': 'Пробіл',

  // MoneyField
  'moneyField.field': 'Сума',
  'moneyField.currency': 'Валюта',
  'moneyField.increase': 'Збільшити суму',
  'moneyField.decrease': 'Зменшити суму',
  'moneyField.required': 'Введіть суму.',
  'moneyField.invalid': 'Введіть суму, наприклад {example}.',
  'moneyField.decimals': 'Для {currency} допускається не більше {digits} знаків після коми.',
  'moneyField.whole': 'Для {currency} введіть цілу суму.',
  'moneyField.otherCurrency': 'Введіть суму в одній із валют: {currencies}.',
  'moneyField.negative': 'Введіть суму не менше нуля.',
  'moneyField.min': 'Введіть щонайменше {min}.',
  'moneyField.max': 'Введіть не більше {max}.',

  // Navbar
  'navbar.toggleNavigation': 'Перемкнути навігацію',

  // NaturalDateInput
  'naturalDate.field': 'Дата',
  'naturalDate.accept': 'Підтвердити',
  'naturalDate.clear': 'Очистити дату',
  'naturalDate.interpreted': 'Розпізнано як {formatted}',
  'naturalDate.hint': 'Натисніть Enter або «Підтвердити»',
  'naturalDate.accepted': 'Встановлено дату {formatted}',
  'naturalDate.cleared': 'Дату очищено',
  'naturalDate.required': 'Введіть дату.',
  'naturalDate.invalid': 'Не вдалося розпізнати дату. Спробуйте «завтра», «15 січня» або «2026-01-15».',
  'naturalDate.beforeMin': 'Дата має бути не раніше ніж {min}.',
  'naturalDate.afterMax': 'Дата має бути не пізніше ніж {max}.',
  'naturalDate.unavailable': 'Ця дата недоступна.',
  'naturalDate.unaccepted': 'Натисніть Enter або «Підтвердити», щоб зберегти розпізнану дату.',

  // NumberInput
  'numberInput.increase': 'Збільшити значення',
  'numberInput.decrease': 'Зменшити значення',

  // Pagination
  'pagination.label': 'Посторінкова навігація',
  'pagination.previous': 'Попередня сторінка',
  'pagination.next': 'Наступна сторінка',
  'pagination.page': 'Сторінка {page}',
  'pagination.jumpBackward': 'Перейти назад',
  'pagination.jumpForward': 'Перейти вперед',

  // PhoneField
  'phoneField.field': 'Номер телефону',
  'phoneField.country': 'Країна',
  'phoneField.noCountry': 'не вибрано',
  'phoneField.search': 'Пошук країн',
  'phoneField.empty': 'Країн не знайдено.',
  'phoneField.results': {
    one: 'Доступна {count} країна.',
    few: 'Доступні {count} країни.',
    many: 'Доступно {count} країн.',
    other: 'Доступно {count} країни.',
  },
  'phoneField.required': 'Введіть номер телефону.',
  'phoneField.countryRequired': 'Виберіть країну.',
  'phoneField.unknownCountry': 'Почніть із коду країни, наприклад +380.',
  'phoneField.unavailable': 'Номери з цієї країни не приймаються.',
  'phoneField.tooShort': 'Цей номер закороткий.',
  'phoneField.tooLong': 'Цей номер задовгий.',

  // ProductTour & FeatureHint
  'productTour.progress': 'Крок {current} із {total}',
  'productTour.previous': 'Назад',
  'productTour.next': 'Далі',
  'productTour.done': 'Готово',
  'productTour.skip': 'Пропустити огляд',
  'productTour.gotIt': 'Зрозуміло',

  // ProgressCircle
  'progressCircle.label': 'Перебіг',

  // SearchInput
  'searchInput.placeholder': 'Пошук…',
  'searchInput.label': 'Пошук',
  'searchInput.clear': 'Очистити: {label}',
  'searchInput.clearDefault': 'Очистити пошук',

  // Select
  'select.clear': 'Очистити вибір',

  // SidebarNav
  'sidebarNav.label': 'Навігація',

  // SignaturePad
  'signaturePad.field': 'Підпис',
  'signaturePad.hint': 'Розпишіться тут',
  'signaturePad.type': 'Або введіть своє ім’я',
  'signaturePad.undo': 'Скасувати',
  'signaturePad.clear': 'Очистити',
  'signaturePad.empty': 'Підпису немає',
  'signaturePad.drawn': 'Намальований підпис',
  'signaturePad.typed': 'Введений підпис',
  'signaturePad.required': 'Намалюйте підпис або введіть своє ім’я.',

  // Snippet
  'snippet.copy': 'Скопіювати до буфера обміну',

  // Spinner
  'spinner.label': 'Завантаження',

  // Stat
  'stat.increasing': 'Зростання: ',
  'stat.decreasing': 'Спадання: ',
  'stat.unchanged': 'Без змін: ',

  // Stepper
  'stepper.label': 'Етапи',
  'stepper.step': 'Крок {step}',
  'stepper.stepWithTitle': 'Крок {step}: {title}',

  // Textarea
  'textarea.clear': 'Очистити текстове поле',

  // Timeline
  'timeline.label': 'Хронологія',

  // Toast
  'toast.notifications': 'Сповіщення',
  'toast.dismiss': 'Закрити сповіщення',

  // TransferList
  'transferList.field': 'Список перенесення',
  'transferList.available': 'Доступні',
  'transferList.chosen': 'Вибрані',
  'transferList.search': 'Пошук',
  'transferList.selectAll': 'Вибрати всі',
  'transferList.selectShown': 'Вибрати всі показані',
  'transferList.moveUp': 'Перемістити вгору',
  'transferList.moveDown': 'Перемістити вниз',
  'transferList.empty': 'Елементів немає',
  'transferList.noResults': 'Збігів немає',
  'transferList.required': 'Виберіть принаймні один елемент.',
  'transferList.move': 'Перенести вибране до «{destination}»',
  'transferList.items': {
    one: '{count} елемент',
    few: '{count} елементи',
    many: '{count} елементів',
    other: '{count} елемента',
  },
  'transferList.selectedCount': 'Вибрано {selected} із {total}',
  'transferList.selectedCountHidden': 'Вибрано {selected} із {total}, приховано {hidden}',
  'transferList.results': {
    one: '{count} збіг',
    few: '{count} збіги',
    many: '{count} збігів',
    other: '{count} збігу',
  },
  'transferList.moved': '{item} перенесено до «{destination}».',
  'transferList.reordered': '{item} переміщено на позицію {position} із {total}.',

  // TreeView
  'tree.empty': 'Елементів немає',
  'tree.loading': 'Завантаження…',
  'tree.loaded': 'Завантажено',
  'tree.loadError': 'Не вдалося завантажити елементи. Спробуйте знову',

  // TreeSelect
  'treeSelect.field': 'Елементи',
  'treeSelect.placeholder': 'Виберіть…',
  'treeSelect.search': 'Пошук',
  'treeSelect.clear': 'Очистити вибір',
  'treeSelect.matches': {
    one: '{count} збіг',
    few: '{count} збіги',
    many: '{count} збігів',
    other: '{count} збігу',
  },
  'treeSelect.noMatches': 'Збігів немає',
  'treeSelect.empty': 'Елементів немає',
  'treeSelect.loading': 'Завантаження…',
  'treeSelect.loaded': 'Завантажено',
  'treeSelect.loadError': 'Не вдалося завантажити елементи. Спробуйте знову',
  'treeSelect.required': 'Виберіть елемент.',

  // Audio and video players
  'mediaPlayer.play': 'Відтворити',
  'mediaPlayer.pause': 'Призупинити',
  'mediaPlayer.mute': 'Вимкнути звук',
  'mediaPlayer.unmute': 'Увімкнути звук',
  'mediaPlayer.volume': 'Гучність',
  'mediaPlayer.speed': 'Швидкість відтворення',
  'mediaPlayer.timeDisplay': '{current} із {total}',
  'mediaPlayer.loading': 'Завантаження…',
  'mediaPlayer.playBlocked': 'Браузер не почав відтворення. Натисніть «Відтворити» ще раз.',
  'audioPlayer.player': 'Аудіопрогравач',
  'audioPlayer.seek': 'Перемотати',
  'audioPlayer.skipBack': {
    one: 'Назад на {count} секунду',
    few: 'Назад на {count} секунди',
    many: 'Назад на {count} секунд',
    other: 'Назад на {count} секунди',
  },
  'audioPlayer.skipForward': {
    one: 'Вперед на {count} секунду',
    few: 'Вперед на {count} секунди',
    many: 'Вперед на {count} секунд',
    other: 'Вперед на {count} секунди',
  },
  'audioPlayer.markers': 'Позначки часу',
  'audioPlayer.markerAt': '{label}, {time}',
  'audioPlayer.jumpedToMarker': 'Перехід до позначки «{label}», {time}',
  'audioPlayer.loadError': 'Не вдалося відтворити цей аудіофайл.',
  'videoPlayer.player': 'Відеопрогравач',
  'videoPlayer.seek': 'Перемотати відео',
  'videoPlayer.captions': 'Субтитри',
  'videoPlayer.captionsOff': 'Субтитри вимкнено',
  'videoPlayer.captionTrack': 'Мова субтитрів',
  'videoPlayer.trackSelected': 'Субтитри: {label}',
  'videoPlayer.fullscreen': 'На весь екран',
  'videoPlayer.exitFullscreen': 'Вийти з повноекранного режиму',
  'videoPlayer.pictureInPicture': 'Увімкнути «картинку в картинці»',
  'videoPlayer.exitPictureInPicture': 'Вимкнути «картинку в картинці»',
  'videoPlayer.transcript': 'Текст відео',
  'videoPlayer.loadError': 'Не вдалося відтворити це відео.',

  // Image comparison
  'imageCompare.label': 'Порівняння зображень',
  'imageCompare.before': 'До',
  'imageCompare.after': 'Після',
  'imageCompare.slider': 'Межа між «{before}» та «{after}»',
  'imageCompare.valueText': '{before}: {beforePercent}%, {after}: {afterPercent}%',

  // Image gallery
  'imageGallery.gallery': 'Галерея зображень',
  'imageGallery.fullscreen': 'Перегляд зображень на весь екран',
  'imageGallery.openImage': 'Відкрити зображення {index} із {total}',
  'imageGallery.openNamedImage': 'Відкрити «{alt}» ({index} із {total})',
  'imageGallery.close': 'Закрити перегляд',
  'imageGallery.previous': 'Попереднє зображення',
  'imageGallery.next': 'Наступне зображення',
  'imageGallery.zoomIn': 'Збільшити',
  'imageGallery.zoomOut': 'Зменшити',
  'imageGallery.resetZoom': 'Скинути масштаб',
  'imageGallery.zoomLevel': 'Масштаб {percent}%',
  'imageGallery.imageOf': 'Зображення {index} із {total}',
  'imageGallery.namedImageOf': 'Зображення {index} із {total}: {alt}',
  'imageGallery.thumbnails': 'Мініатюри галереї',
  'imageGallery.empty': 'Немає зображень для показу.',
  'imageGallery.loadError': 'Не вдалося завантажити це зображення.',

  // Overflow list
  'overflowList.list': 'Елементи',
  'overflowList.showMore': {
    one: 'Показати ще {count} елемент',
    few: 'Показати ще {count} елементи',
    many: 'Показати ще {count} елементів',
    other: 'Показати ще {count} елемента',
  },
  'overflowList.menu': 'Інші елементи',

  // QR code
  'qrCode.label': 'QR-код',
  'qrCode.labelFor': 'QR-код: {value}',
  'qrCode.empty': 'Введіть текст, щоб створити QR-код.',
  'qrCode.tooLong': 'Текст задовгий для QR-коду (найбільше на цьому рівні, у байтах: {maxBytes}).',
  'qrCode.download': 'Завантажити SVG',
  'qrCode.downloaded': 'QR-код завантажено.',

  // Snap row
  'snapRow.label': 'Ряд карток',
  'snapRow.previous': 'Попередня картка',
  'snapRow.next': 'Наступна картка',
  'snapRow.item': 'Перейти до картки {index} із {total}',

  // Upload
  'upload.placeholder': 'Перетягніть файли сюди або натисніть, щоб вибрати',
  'upload.maxSize': 'Максимальний розмір: {size}',
  'upload.removeFile': 'Вилучити {name}',
  'upload.label': 'Завантаження файлів',
  'upload.required': 'Виберіть файл.',
  'upload.rejectedType': '{name}: неприпустимий тип файлу.',
  'upload.rejectedSize': '{name}: файл завеликий.',
  'upload.rejectedCount': '{name}: забагато файлів.',
}

/** Built-in Ukrainian locale dictionary. */
export const uk = defineLocale('uk', ukMessages)
export default uk
