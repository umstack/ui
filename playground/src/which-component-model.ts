import type { ComponentEntry } from './registry'
import type { Locale } from './i18n'

export interface BilingualText {
  readonly en: string
  readonly uk: string
}

export interface DecisionOption {
  readonly id: string
  readonly label: BilingualText
  readonly hint: BilingualText
  readonly nextQuestionId?: string
  readonly recommendation?: DecisionRecommendation
}

export interface DecisionQuestion {
  readonly id: string
  readonly prompt: BilingualText
  readonly subtitle: BilingualText
  readonly options: readonly DecisionOption[]
}

export interface DecisionRecommendation {
  readonly primarySlugs: readonly string[]
  readonly relatedCategories: readonly string[]
  readonly reason: BilingualText
  readonly tip: BilingualText
}

export interface ResolvedRecommendation {
  readonly primary: readonly ComponentEntry[]
  readonly moreInCategory: readonly ComponentEntry[]
  readonly reason: BilingualText
  readonly tip: BilingualText
}

export const ROOT_QUESTION_ID = 'goal'

export const DECISION_QUESTIONS: Readonly<Record<string, DecisionQuestion>> = {
  goal: {
    id: 'goal',
    prompt: {
      en: 'What does the person need to do?',
      uk: 'Що потрібно зробити користувачеві?',
    },
    subtitle: {
      en: 'Pick the closest task. You can change any answer at any time.',
      uk: 'Оберіть найближчу задачу. Будь-яку відповідь можна змінити пізніше.',
    },
    options: [
      {
        id: 'action',
        label: { en: 'Trigger an action or go to a page', uk: 'Виконати дію або перейти на сторінку' },
        hint: { en: 'Save, submit, copy, open a menu, or follow a link', uk: 'Зберегти, надіслати, скопіювати, відкрити меню чи посилання' },
        nextQuestionId: 'action-kind',
      },
      {
        id: 'enter',
        label: { en: 'Enter text, numbers, dates, or files', uk: 'Ввести текст, числа, дати або файли' },
        hint: { en: 'Forms, formatted inputs, calendars, upload, or signing', uk: 'Форми, поля з маскою, календарі, завантаження чи підпис' },
        nextQuestionId: 'enter-kind',
      },
      {
        id: 'choose',
        label: { en: 'Choose one or more options', uk: 'Обрати один або кілька варіантів' },
        hint: { en: 'Toggles, lists, searchable pickers, trees, or ranges', uk: 'Перемикачі, списки, пошук серед варіантів, дерева або діапазон' },
        nextQuestionId: 'choose-kind',
      },
      {
        id: 'data',
        label: { en: 'Show data, content, or charts', uk: 'Показати дані, контент або графіки' },
        hint: { en: 'Tables, cards, trees, timelines, code, media, or metrics', uk: 'Таблиці, картки, дерева, шкали, код, медіа або показники' },
        nextQuestionId: 'data-kind',
      },
      {
        id: 'feedback',
        label: { en: 'Show status, progress, or a message', uk: 'Показати стан, прогрес або повідомлення' },
        hint: { en: 'Alerts, toasts, banners, loaders, or empty screens', uk: 'Сповіщення, тости, банери, індикатори завантаження чи порожній стан' },
        nextQuestionId: 'feedback-kind',
      },
      {
        id: 'nav-layout',
        label: { en: 'Organize navigation or page layout', uk: 'Організувати навігацію або сітку сторінки' },
        hint: { en: 'Tabs, accordions, sidebars, breadcrumbs, steps, or grids', uk: 'Вкладки, акордеони, бічні меню, шлях, кроки або сітка' },
        nextQuestionId: 'nav-layout-kind',
      },
      {
        id: 'overlay',
        label: { en: 'Open an overlay or guide attention', uk: 'Відкрити накладку або підказати дію' },
        hint: { en: 'Dialogs, drawers, popovers, tooltips, command search, or tours', uk: 'Діалоги, панелі, підказки, палітра команд або тур по продукту' },
        nextQuestionId: 'overlay-kind',
      },
    ],
  },

  'action-kind': {
    id: 'action-kind',
    prompt: { en: 'What kind of action is it?', uk: 'Яка саме це дія?' },
    subtitle: { en: 'Use links for navigation and buttons for state changes.', uk: 'Використовуйте посилання для переходів, а кнопки — для дій.' },
    options: [
      {
        id: 'action-primary',
        label: { en: 'A single button, icon button, or grouped buttons', uk: 'Одна кнопка, кнопка з іконкою або група кнопок' },
        hint: { en: 'Submit, save, delete, toolbar actions', uk: 'Надіслати, зберегти, видалити, панель дій' },
        recommendation: {
          primarySlugs: ['button', 'icon-button', 'button-group', 'floating-action'],
          relatedCategories: ['Actions'],
          reason: {
            en: 'Use Button for labelled actions, IconButton (with aria-label) for compact icon actions, ButtonGroup for related actions, and FloatingAction for one persistent screen-level action.',
            uk: 'Використовуйте Button для дій із підписом, IconButton (з aria-label) для компактних іконок, ButtonGroup для пов’язаних дій і FloatingAction для однієї плаваючої дії.',
          },
          tip: {
            en: 'Inside a <form>, set type="button" on non-submitting buttons so Enter does not trigger the wrong action.',
            uk: 'Усередині <form> задавайте type="button" для кнопок, які не надсилають форму.',
          },
        },
      },
      {
        id: 'action-copy-toggle',
        label: { en: 'Copy text or toggle a pressed state', uk: 'Скопіювати текст або перемкнути стан натискання' },
        hint: { en: 'Copy URL/token, bold/italic toggle, mute button', uk: 'Копіювання посилання чи токена, кнопка форматування, без звуку' },
        recommendation: {
          primarySlugs: ['copy-button', 'toggle-button', 'toggle'],
          relatedCategories: ['Actions', 'Forms'],
          reason: {
            en: 'CopyButton handles clipboard writes and announces success/failure; ToggleButton exposes aria-pressed for toolbar state.',
            uk: 'CopyButton записує в буфер і озвучує результат; ToggleButton передає aria-pressed для стану панелі.',
          },
          tip: {
            en: 'If the setting belongs inside a form with on/off submission, prefer Switch or Checkbox instead of ToggleButton.',
            uk: 'Якщо налаштування надсилається у формі, краще обрати Switch або Checkbox замість ToggleButton.',
          },
        },
      },
      {
        id: 'action-menu',
        label: { en: 'Open a list of secondary actions', uk: 'Відкрити список додаткових дій' },
        hint: { en: 'Row overflow menu (“More…”), account menu', uk: 'Меню рядка («Ще…»), меню облікового запису' },
        recommendation: {
          primarySlugs: ['dropdown', 'menu'],
          relatedCategories: ['Overlay', 'Navigation'],
          reason: {
            en: 'Dropdown opens a native popover menu from a button; Menu provides keyboard-roving action items and sections.',
            uk: 'Dropdown відкриває нативне спливаюче меню з кнопки; Menu забезпечує навігацію клавіатурою та розділи.',
          },
          tip: {
            en: 'Do not use Dropdown for picking a form value — use Select for form choices.',
            uk: 'Не використовуйте Dropdown для вибору значення у формі — для цього є Select.',
          },
        },
      },
      {
        id: 'action-navigate',
        label: { en: 'Go to another URL or page', uk: 'Перейти на іншу адресу або сторінку' },
        hint: { en: 'Inline text link or navigation item with current-page state', uk: 'Текстове посилання або пункт навігації зі станом активної сторінки' },
        recommendation: {
          primarySlugs: ['link', 'nav-link'],
          relatedCategories: ['Navigation'],
          reason: {
            en: 'Link renders a native anchor for inline or external navigation; NavLink adds aria-current="page" styling for nav bars and sidebars.',
            uk: 'Link рендерить нативне посилання <a>; NavLink додає стан aria-current="page" для панелей навігації.',
          },
          tip: {
            en: 'Keep navigation as real <a> links so middle-click, right-click, and copy-link keep working.',
            uk: 'Залишайте навігацію справжніми посиланнями <a>, щоб працювали відкриття в новій вкладці та копіювання адреси.',
          },
        },
      },
    ],
  },

  'enter-kind': {
    id: 'enter-kind',
    prompt: { en: 'What kind of value is the user entering?', uk: 'Яке значення вводить користувач?' },
    subtitle: { en: 'Pick the input shape so validation and mobile keyboards match.', uk: 'Оберіть формат даних для правильної валідації та клавіатури.' },
    options: [
      {
        id: 'enter-text',
        label: { en: 'Plain text, search query, or multi-line notes', uk: 'Звичайний текст, пошук або кілька рядків' },
        hint: { en: 'Name, email, search bar, description, or full form', uk: 'Ім’я, пошта, поле пошуку, опис або ціла форма' },
        recommendation: {
          primarySlugs: ['input', 'textarea', 'search-input', 'form'],
          relatedCategories: ['Forms'],
          reason: {
            en: 'Input covers single-line fields, Textarea covers multi-line text with auto-grow, SearchInput adds clear/search submission, and Form wraps native validation.',
            uk: 'Input підходить для одного рядка, Textarea — для багаторядкового тексту, SearchInput — для пошуку, а Form об’єднує нативну валідацію.',
          },
          tip: {
            en: 'Always supply a visible label and a name attribute so native FormData and reset work out of the box.',
            uk: 'Завжди додавайте видимий label і атрибут name, щоб працювали FormData та скидання форми.',
          },
        },
      },
      {
        id: 'enter-structured',
        label: { en: 'Numbers, money, phone, masked pattern, or one-time code', uk: 'Числа, сума, телефон, маска або одноразовий код' },
        hint: { en: 'Quantity, UAH/USD amount, IBAN, phone with country, 6-digit OTP', uk: 'Кількість, сума у валюті, IBAN, телефон із країною, 6-значний код' },
        recommendation: {
          primarySlugs: ['number-input', 'money-field', 'phone-field', 'masked-input', 'input-otp'],
          relatedCategories: ['Forms'],
          reason: {
            en: 'Dedicated fields format locale decimals, currencies, international phone codes, fixed masks, and segmented OTP entry without fighting browser type="number" quirks.',
            uk: 'Спеціалізовані поля коректно форматують дроби, валюту, коди країн, маски та OTP-коди без проблем нативного type="number".',
          },
          tip: {
            en: 'Pass locale explicitly when rendering on both server and client so formatted text matches during hydration.',
            uk: 'Передавайте locale явно для SSR і клієнта, щоб форматування збігалося під час гідратації.',
          },
        },
      },
      {
        id: 'enter-date',
        label: { en: 'A date or calendar day', uk: 'Дата або день у календарі' },
        hint: { en: 'Typed date segments, popup calendar, or inline calendar grid', uk: 'Введення частинами, спливаючий календар або вбудована сітка місяця' },
        recommendation: {
          primarySlugs: ['date-picker', 'date-input', 'calendar'],
          relatedCategories: ['Forms'],
          reason: {
            en: 'DatePicker combines segmented keyboard input with a popup Calendar; use DateInput for compact forms without a popup, or Calendar when the month stays visible.',
            uk: 'DatePicker поєднує сегментне введення зі спливаючим календарем; DateInput підходить для компактних форм, а Calendar — коли місяць завжди на екрані.',
          },
          tip: {
            en: 'Set minValue/maxValue or unavailable dates so invalid bookings are blocked before submission.',
            uk: 'Задавайте minValue/maxValue або недоступні дати, щоб попереджати помилки до надсилання.',
          },
        },
      },
      {
        id: 'enter-media',
        label: { en: 'Files, colour, or handwritten signature', uk: 'Файли, колір або підпис' },
        hint: { en: 'Drag-and-drop upload, brand colour hex/swatch, signature pad', uk: 'Завантаження файлів, вибір кольору, поле для підпису' },
        recommendation: {
          primarySlugs: ['file-upload', 'color-picker', 'signature-pad'],
          relatedCategories: ['Forms'],
          reason: {
            en: 'FileUpload wraps a native file input with drop support, ColorPicker pairs swatches with hex input, and SignaturePad provides both drawing and a typed accessible alternative.',
            uk: 'FileUpload обгортає нативне поле файлів із перетягуванням, ColorPicker поєднує палітру й hex-введення, а SignaturePad має і малювання, і текстову альтернативу.',
          },
          tip: {
            en: 'Specify accept and size constraints clearly in helper text before the user picks a file.',
            uk: 'Зазначайте дозволені формати й обмеження розміру в описі ще до вибору файлу.',
          },
        },
      },
    ],
  },

  'choose-kind': {
    id: 'choose-kind',
    prompt: { en: 'How many options are there, and can the user pick several?', uk: 'Скільки є варіантів і чи можна обрати кілька?' },
    subtitle: { en: 'Keep short choices visible; use search or hierarchy when the list grows.', uk: 'Короткий список тримайте видимим; для довгих списків додавайте пошук або дерево.' },
    options: [
      {
        id: 'choose-boolean',
        label: { en: 'A single yes/no choice or immediate on/off setting', uk: 'Одне так/ні або миттєвий перемикач' },
        hint: { en: 'Accept terms (Checkbox) vs turn notifications on right away (Switch)', uk: 'Погода з умовами (Checkbox) або миттєве ввімкнення сповіщень (Switch)' },
        recommendation: {
          primarySlugs: ['checkbox', 'switch'],
          relatedCategories: ['Forms'],
          reason: {
            en: 'Use Checkbox in forms that are submitted with a Save button; use Switch for settings that take effect immediately.',
            uk: 'Використовуйте Checkbox у формах із кнопкою збереження; Switch — для налаштувань, які діють одразу.',
          },
          tip: {
            en: 'Never rely on colour alone to show the checked state — both Checkbox and Switch expose native checked semantics.',
            uk: 'Не покладайтеся лише на колір — обидва компоненти передають нативний стан checked.',
          },
        },
      },
      {
        id: 'choose-few',
        label: { en: '2–6 visible options (pick one or pick several)', uk: '2–6 видимих варіантів (один або кілька)' },
        hint: { en: 'Radio group for one choice; CheckboxGroup for several; Slider for a number range', uk: 'Radio — для одного вибору; CheckboxGroup — для кількох; Slider — для числового діапазону' },
        recommendation: {
          primarySlugs: ['radio', 'checkbox-group', 'slider'],
          relatedCategories: ['Forms'],
          reason: {
            en: 'Keeping 2–6 options visible lets people compare them in one glance without opening a menu. Use Slider for continuous numeric ranges.',
            uk: 'Коли 2–6 варіантів видно одразу, їх легше порівняти без відкриття списку. Slider підходить для плавного числового діапазону.',
          },
          tip: {
            en: 'Wrap multiple checkboxes in CheckboxGroup so they share one accessible fieldset legend and error message.',
            uk: 'Об’єднуйте кілька прапорців у CheckboxGroup, щоб вони мали спільну легенду fieldset і повідомлення про помилку.',
          },
        },
      },
      {
        id: 'choose-many',
        label: { en: 'A longer list, searchable options, or multiple tags', uk: 'Довший список, пошук серед варіантів або кілька значень' },
        hint: { en: 'Native Select for simple single choice; Autocomplete / MultiAutocomplete for filtering', uk: 'Нативний Select для простого вибору; Autocomplete / MultiAutocomplete для пошуку' },
        recommendation: {
          primarySlugs: ['select', 'autocomplete', 'multi-autocomplete'],
          relatedCategories: ['Forms'],
          reason: {
            en: 'Select uses the native <select> element for reliable mobile and keyboard single choice; Autocomplete and MultiAutocomplete add live filtering and removable chips.',
            uk: 'Select використовує нативний <select> для надійної роботи на телефонах; Autocomplete і MultiAutocomplete додають фільтрацію та чипи.',
          },
          tip: {
            en: 'Prefer Select when there are 6–25 static options and typing to filter is not required.',
            uk: 'Обирайте Select для 6–25 статичних варіантів, коли пошук текстом не потрібен.',
          },
        },
      },
      {
        id: 'choose-complex',
        label: { en: 'Hierarchical tree or moving items between two lists', uk: 'Ієрархічне дерево або перенесення між двома списками' },
        hint: { en: 'Departments/folders (TreeSelect) or assigning permissions (TransferList)', uk: 'Підрозділи/теки (TreeSelect) або призначення прав (TransferList)' },
        recommendation: {
          primarySlugs: ['tree-select', 'transfer-list', 'list'],
          relatedCategories: ['Forms', 'Data Display'],
          reason: {
            en: 'TreeSelect chooses from nested nodes inside a form; TransferList moves items between Available and Selected with search and keyboard buttons; List handles rich selectable rows.',
            uk: 'TreeSelect дозволяє обрати вузол із дерева у формі; TransferList переносить елементи між двома списками; List підходить для рядків із вибором.',
          },
          tip: {
            en: 'TransferList provides explicit Move buttons so every transfer works without drag-and-drop.',
            uk: 'TransferList має явні кнопки переміщення, тому працює без перетягування мишею.',
          },
        },
      },
    ],
  },

  'data-kind': {
    id: 'data-kind',
    prompt: { en: 'What shape is the information you want to show?', uk: 'У якому форматі дані потрібно показати?' },
    subtitle: { en: 'Match the component to how users scan and compare the data.', uk: 'Оберіть компонент відповідно до того, як користувачі переглядають дані.' },
    options: [
      {
        id: 'data-structured',
        label: { en: 'Rows and columns, key-value pairs, hierarchy, or a board', uk: 'Рядки й колонки, пари ключ-значення, дерево або дошка' },
        hint: { en: 'Table, KeyValue, TreeView, Kanban board, Timeline', uk: 'Таблиця, ключ-значення, дерево, канбан-дошка, хронологія' },
        recommendation: {
          primarySlugs: ['table', 'key-value', 'tree-view', 'kanban', 'timeline'],
          relatedCategories: ['Data Display'],
          reason: {
            en: 'Table compares records across columns; KeyValue summarizes one record cleanly; TreeView shows nested folders; Kanban tracks workflow columns; Timeline shows chronological events.',
            uk: 'Table порівнює записи за колонками; KeyValue показує деталі одного запису; TreeView — ієрархію; Kanban — етапи; Timeline — події в часі.',
          },
          tip: {
            en: 'Keep layout containers outside Table so native table semantics stay intact for screen readers.',
            uk: 'Не загортайте рядки таблиці у зайві контейнери — зберігайте нативну структуру <table>.',
          },
        },
      },
      {
        id: 'data-charts',
        label: { en: 'Numbers, trends, shares, or activity over time', uk: 'Показники, тренди, частки або активність у часі' },
        hint: { en: 'KPI Stat, LineChart, BarChart, DonutChart, Sparkline, Heatmaps', uk: 'Картка показника, лінійний/стовпчиковий/кільцевий графік, спарклайн, теплокарта' },
        recommendation: {
          primarySlugs: ['stat', 'line-chart', 'bar-chart', 'donut-chart', 'sparkline', 'heatmap', 'calendar-heatmap'],
          relatedCategories: ['Data Display'],
          reason: {
            en: 'Use Stat for a single KPI with trend, Line/Bar/Donut charts for full figures with built-in accessible data tables, Sparkline for inline trends, and Heatmaps for dense matrices or daily activity.',
            uk: 'Stat підходить для одного KPI, Line/Bar/Donut — для повноцінних графіків із таблицею даних, Sparkline — для міні-тренду, а теплокарти — для матриць і днів.',
          },
          tip: {
            en: 'Every umstack chart requires a label so screen-reader users know what the visualization measures.',
            uk: 'Кожен графік umstack потребує label, щоб користувачі з екранним диктором розуміли, що він показує.',
          },
        },
      },
      {
        id: 'data-rich',
        label: { en: 'Code, text diffs, documents, chat messages, or slides', uk: 'Код, порівняння змін, файли, чат або карусель' },
        hint: { en: 'Code, Snippet, Kbd, DiffViewer, FileViewer, ChatMessage, Carousel', uk: 'Код, фрагмент із копіюванням, клавіші, diff, перегляд файлів, повідомлення чату, слайди' },
        recommendation: {
          primarySlugs: ['snippet', 'code', 'kbd', 'diff-viewer', 'file-viewer', 'chat-message', 'carousel'],
          relatedCategories: ['Data Display'],
          reason: {
            en: 'Snippet adds one-click copy for shell commands, DiffViewer compares two texts in a native table, FileViewer previews PDFs/images/text, ChatMessage formats conversation streams, and Carousel snaps through slides.',
            uk: 'Snippet додає копіювання команд, DiffViewer порівнює тексти в таблиці, FileViewer відкриває PDF/зображення/текст, ChatMessage оформлює чат, а Carousel гортає слайди.',
          },
          tip: {
            en: 'Use Kbd only for real keyboard shortcuts, not as a generic badge.',
            uk: 'Використовуйте Kbd лише для клавіатурних скорочень, а не як звичайний бейдж.',
          },
        },
      },
      {
        id: 'data-cards-people',
        label: { en: 'Cards, people, statuses, labels, or images', uk: 'Картки, профілі, статуси, мітки або зображення' },
        hint: { en: 'Card, Avatar, User, Badge, Chip, Tag, Image', uk: 'Картка, аватар, профіль, бейдж, чип, тег, зображення' },
        recommendation: {
          primarySlugs: ['card', 'user', 'avatar', 'badge', 'chip', 'image'],
          relatedCategories: ['Data Display'],
          reason: {
            en: 'Card groups related content, Avatar/User present people with fallbacks, Badge attaches a count/dot to an element, Chip displays compact status or removable filters, and Image handles fallback/loading.',
            uk: 'Card групує вміст, Avatar/User показують користувачів, Badge додає лічильник, Chip позначає статус чи фільтр, а Image обробляє завантаження.',
          },
          tip: {
            en: 'Do not turn a whole Card with inner buttons into a clickable button — put the action on an inner button or link.',
            uk: 'Не робіть усю картку кнопкою, якщо всередині є інші кнопки чи посилання.',
          },
        },
      },
    ],
  },

  'feedback-kind': {
    id: 'feedback-kind',
    prompt: { en: 'How urgent or persistent is the feedback?', uk: 'Наскільки терміновим або тривалим є повідомлення?' },
    subtitle: { en: 'Reserve modal interruption for decisions that cannot wait.', uk: 'Модальні переривання залишайте лише для дій, які не можуть чекати.' },
    options: [
      {
        id: 'feedback-inline',
        label: { en: 'Stays visible inside the page or at the top', uk: 'Залишається видимим на сторінці або зверху' },
        hint: { en: 'Form summary error, section warning, or system-wide announcement', uk: 'Помилка форми, попередження в розділі або системне оголошення' },
        recommendation: {
          primarySlugs: ['alert', 'banner', 'empty-state'],
          relatedCategories: ['Feedback'],
          reason: {
            en: 'Alert sits near the related content; Banner spans the top of the app for service notices; EmptyState explains why a list is empty and offers the next step.',
            uk: 'Alert розміщується біля відповідного вмісту; Banner — у верхній частині сторінки; EmptyState пояснює порожній список і пропонує дію.',
          },
          tip: {
            en: 'Explain both what happened and how the person can fix it.',
            uk: 'Пояснюйте і що сталося, і як користувач може це виправити.',
          },
        },
      },
      {
        id: 'feedback-transient',
        label: { en: 'Brief confirmation that disappears automatically', uk: 'Коротке підтвердження, яке зникає саме' },
        hint: { en: '“Draft saved”, “Invitation sent” with optional Undo', uk: '«Чернетку збережено», «Запрошення надіслано» з можливістю скасувати' },
        recommendation: {
          primarySlugs: ['toast'],
          relatedCategories: ['Feedback'],
          reason: {
            en: 'Toast announces short, non-blocking updates and pauses dismissal on hover or focus so nobody misses an Undo button.',
            uk: 'Toast повідомляє про короткі оновлення без блокування сторінки та зупиняє таймер при наведенні чи фокусі.',
          },
          tip: {
            en: 'Never put critical error recovery only inside a disappearing toast — show an inline Alert too.',
            uk: 'Не ховайте критичні помилки лише в тості, що зникає — дублюйте їх в Alert.',
          },
        },
      },
      {
        id: 'feedback-loading',
        label: { en: 'Work in progress or loading content', uk: 'Триває завантаження або виконання операції' },
        hint: { en: 'Known percentage bar/ring, indeterminate spinner, or content skeleton', uk: 'Шкала відсотків, спінер невизначеного часу або скелетон контенту' },
        recommendation: {
          primarySlugs: ['progress', 'progress-circle', 'spinner', 'skeleton'],
          relatedCategories: ['Feedback'],
          reason: {
            en: 'Use Progress / ProgressCircle when you can measure completion (backed by native <progress>), Spinner for short waits, and Skeleton to hold page layout while data loads.',
            uk: 'Progress і ProgressCircle показують вимірюваний прогрес (на нативному <progress>), Spinner — коротке очікування, а Skeleton утримує верстку під час завантаження.',
          },
          tip: {
            en: 'Always provide a label on ProgressCircle and Spinner so screen readers announce what is loading.',
            uk: 'Завжди додавайте label для ProgressCircle і Spinner, щоб озвучувати, що саме завантажується.',
          },
        },
      },
    ],
  },

  'nav-layout-kind': {
    id: 'nav-layout-kind',
    prompt: { en: 'Are you moving between views, disclosing sections, or spacing elements?', uk: 'Потрібна навігація, розкриття розділів чи розташування елементів?' },
    subtitle: { en: 'Pick the structure that matches how content is grouped.', uk: 'Оберіть структуру, що відповідає групуванню вмісту.' },
    options: [
      {
        id: 'nav-views',
        label: { en: 'Switch views, navigate sections, or move through steps/pages', uk: 'Перемикати види, розділи, кроки або сторінки' },
        hint: { en: 'Tabs, Navbar, SidebarNav, Breadcrumbs, Pagination, Stepper', uk: 'Вкладки, верхня панель, бічне меню, хлібні крихти, пагінація, кроки' },
        recommendation: {
          primarySlugs: ['tabs', 'navbar', 'sidebar-nav', 'breadcrumb', 'pagination', 'stepper'],
          relatedCategories: ['Navigation'],
          reason: {
            en: 'Tabs switch sibling panels on one page, Navbar/SidebarNav hold app navigation, Breadcrumbs show hierarchy, Pagination moves across result pages, and Stepper tracks sequential steps.',
            uk: 'Tabs перемикають панелі на одній сторінці, Navbar/SidebarNav — навігація застосунку, Breadcrumbs показує шлях, Pagination — сторінки списку, Stepper — послідовні кроки.',
          },
          tip: {
            en: 'Give every navigation landmark its own aria-label when a page has more than one <nav>.',
            uk: 'Додавайте унікальний aria-label кожному <nav>, якщо їх на сторінці кілька.',
          },
        },
      },
      {
        id: 'nav-disclose',
        label: { en: 'Expand and collapse FAQ or detail sections', uk: 'Розгортати та згортати розділи деталей або FAQ' },
        hint: { en: 'Built on native <details> and <summary>', uk: 'Побудовано на нативних <details> і <summary>' },
        recommendation: {
          primarySlugs: ['accordion'],
          relatedCategories: ['Navigation'],
          reason: {
            en: 'Accordion builds on native <details>/<summary> so browser Find-in-Page can expand hidden answers automatically.',
            uk: 'Accordion побудовано на нативних <details>/<summary>, тому пошук браузера по сторінці автоматично розкриває відповіді.',
          },
          tip: {
            en: 'Keep critical instructions outside collapsed panels so users do not miss them.',
            uk: 'Не ховайте критичні інструкції у згорнутих панелях.',
          },
        },
      },
      {
        id: 'nav-layout',
        label: { en: 'Arrange spacing, columns, containers, dividers, or scroll edges', uk: 'Налаштувати відступи, колонки, контейнери, розділювачі або прокрутку' },
        hint: { en: 'Stack, Grid, Container, Divider, Spacer, AspectRatio, ScrollArea', uk: 'Stack, Grid, Container, Divider, Spacer, AspectRatio, ScrollArea' },
        recommendation: {
          primarySlugs: ['stack', 'grid', 'container', 'divider', 'spacer', 'aspect-ratio', 'scroll-area'],
          relatedCategories: ['Layout'],
          reason: {
            en: 'Stack and Grid control flex/grid rhythm, Container constrains line length, Divider separates sections with <hr>, AspectRatio locks media ratio, and ScrollArea shows fade cues on overflow.',
            uk: 'Stack і Grid задають ритм, Container обмежує ширину, Divider розділяє блоки через <hr>, AspectRatio фіксує пропорції, а ScrollArea показує тіні прокрутки.',
          },
          tip: {
            en: 'Use logical CSS spacing (inline/block) so layouts flip cleanly in RTL mode.',
            uk: 'Використовуйте логічні відступи (inline/block), щоб верстка коректно працювала в RTL.',
          },
        },
      },
    ],
  },

  'overlay-kind': {
    id: 'overlay-kind',
    prompt: { en: 'Should the overlay block the rest of the page?', uk: 'Чи повинна накладка блокувати решту сторінки?' },
    subtitle: { en: 'Blocking dialogs use native <dialog>.showModal(); non-blocking overlays use the Popover API.', uk: 'Блокуючі діалоги використовують <dialog>.showModal(), а неблокуючі — Popover API.' },
    options: [
      {
        id: 'overlay-blocking',
        label: { en: 'Yes — block the page for a focused task, destructive confirmation, or command search', uk: 'Так — заблокувати сторінку для задачі, підтвердження видалення чи пошуку команд' },
        hint: { en: 'Modal, AlertDialog, Drawer, CommandPalette', uk: 'Modal, AlertDialog, Drawer, CommandPalette' },
        recommendation: {
          primarySlugs: ['modal', 'alert-dialog', 'drawer', 'command-palette'],
          relatedCategories: ['Overlay'],
          reason: {
            en: 'Use AlertDialog for irreversible confirmations, Modal for focused forms/details, Drawer for slide-over side panels, and CommandPalette for keyboard-first search (Cmd/Ctrl+K).',
            uk: 'AlertDialog — для незворотних підтверджень, Modal — для сфокусованих форм, Drawer — для бокових панелей, CommandPalette — для швидкого пошуку команд.',
          },
          tip: {
            en: 'All four restore focus to the triggering element when closed.',
            uk: 'Усі чотири компоненти повертають фокус на елемент-тригер після закриття.',
          },
        },
      },
      {
        id: 'overlay-anchored',
        label: { en: 'No — show a small card, hint, or guided tour step next to a trigger', uk: 'Ні — показати картку, підказку або крок туру біля елемента' },
        hint: { en: 'Popover (interactive), Tooltip (plain text only), FeatureHint, ProductTour', uk: 'Popover (інтерактивний), Tooltip (лише текст), FeatureHint, ProductTour' },
        recommendation: {
          primarySlugs: ['popover', 'tooltip', 'feature-hint', 'product-tour'],
          relatedCategories: ['Overlay'],
          reason: {
            en: 'Use Tooltip for short non-interactive text labels, Popover when the floating panel has buttons or inputs, FeatureHint for one subtle onboarding beacon, and ProductTour for multi-step walkthroughs.',
            uk: 'Tooltip — для короткого тексту без кнопок, Popover — для інтерактивного вмісту, FeatureHint — для точкової підказки, ProductTour — для покрокового туру.',
          },
          tip: {
            en: 'Never put interactive links or buttons inside a Tooltip — use Popover instead.',
            uk: 'Ніколи не кладіть кнопки чи посилання в Tooltip — використовуйте для цього Popover.',
          },
        },
      },
    ],
  },
}

export interface WizardStepRecord {
  readonly questionId: string
  readonly optionId: string
}

export interface WizardState {
  readonly history: readonly WizardStepRecord[]
  readonly currentQuestionId: string | null
  readonly recommendation: DecisionRecommendation | null
}

export function evaluateWizard(answers: readonly WizardStepRecord[]): WizardState {
  let currentId: string | null = ROOT_QUESTION_ID
  let recommendation: DecisionRecommendation | null = null
  const validHistory: WizardStepRecord[] = []

  for (const step of answers) {
    if (!currentId) break
    const question: DecisionQuestion | undefined = DECISION_QUESTIONS[currentId]
    if (!question || step.questionId !== currentId) break
    const option: DecisionOption | undefined = question.options.find(item => item.id === step.optionId)
    if (!option) break
    validHistory.push({ questionId: currentId, optionId: option.id })
    if (option.recommendation) {
      recommendation = option.recommendation
      currentId = null
      break
    }
    currentId = option.nextQuestionId ?? null
  }

  return {
    history: validHistory,
    currentQuestionId: currentId,
    recommendation,
  }
}

export function resolveRecommendation(
  recommendation: DecisionRecommendation,
  entries: readonly ComponentEntry[],
): ResolvedRecommendation {
  const bySlug = new Map(entries.map(entry => [entry.slug, entry]))
  const primary: ComponentEntry[] = []
  const primarySet = new Set<string>()
  for (const slug of recommendation.primarySlugs) {
    const found = bySlug.get(slug)
    if (found) {
      primary.push(found)
      primarySet.add(found.slug)
    }
  }
  const categorySet = new Set(recommendation.relatedCategories)
  const moreInCategory = entries.filter(
    entry => categorySet.has(entry.category) && !primarySet.has(entry.slug),
  )

  return {
    primary,
    moreInCategory,
    reason: recommendation.reason,
    tip: recommendation.tip,
  }
}

export function pickText(text: BilingualText, locale: Locale): string {
  return locale === 'uk' ? text.uk : text.en
}
