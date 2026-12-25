/**
 * Item 655: One table of keyboard interactions for every component in the registry.
 * Keys match the real component implementations in @umstack/core and the adapters.
 */

export interface KeyBinding {
  readonly keys: readonly string[]
  readonly action: string
  readonly actionUk: string
}

export interface ComponentKeyboardSpec {
  readonly kind: 'interactive' | 'non-interactive' | 'undocumented'
  readonly summary?: string
  readonly summaryUk?: string
  /** True when horizontal arrow keys automatically reverse in right-to-left (RTL) layouts. */
  readonly rtlArrows?: boolean
  readonly bindings: readonly KeyBinding[]
}

const buttonKeys: readonly KeyBinding[] = [
  { keys: ['Tab'], action: 'Move focus to or away from the button.', actionUk: 'Перемістити фокус на кнопку або за її межі.' },
  { keys: ['Enter', 'Space'], action: 'Activate the button.', actionUk: 'Активувати кнопку.' },
]

const toggleKeys: readonly KeyBinding[] = [
  { keys: ['Tab'], action: 'Move focus to the toggle button.', actionUk: 'Перемістити фокус на кнопку-перемикач.' },
  { keys: ['Enter', 'Space'], action: 'Toggle the pressed state.', actionUk: 'Перемкнути натиснутий стан.' },
]

const textInputKeys: readonly KeyBinding[] = [
  { keys: ['Tab'], action: 'Move focus into the text field (and to its clear button when shown).', actionUk: 'Перемістити фокус у текстове поле (і на кнопку очищення, якщо вона показана).' },
  { keys: ['Enter'], action: 'Submit the enclosing form.', actionUk: 'Надіслати зовнішню форму.' },
]

const checkboxKeys: readonly KeyBinding[] = [
  { keys: ['Tab'], action: 'Move focus to the checkbox.', actionUk: 'Перемістити фокус на прапорець.' },
  { keys: ['Space'], action: 'Toggle the checked state.', actionUk: 'Перемкнути стан вибору.' },
]

const dialogKeys: readonly KeyBinding[] = [
  { keys: ['Tab', 'Shift + Tab'], action: 'Move focus between interactive elements inside the open dialog.', actionUk: 'Переміщати фокус між інтерактивними елементами відкритого діалогу.' },
  { keys: ['Escape'], action: 'Request closing the dialog and restore focus to the trigger.', actionUk: 'Надіслати запит на закриття діалогу та повернути фокус на кнопку відкриття.' },
]

const collectionKeys: readonly KeyBinding[] = [
  { keys: ['Tab'], action: 'Enter or leave the collection (single Tab stop).', actionUk: 'Увійти в колекцію або вийти з неї (одна зупинка Tab).' },
  { keys: ['ArrowDown', 'ArrowUp'], action: 'Move focus to the next or previous enabled item.', actionUk: 'Перемістити фокус на наступний або попередній доступний елемент.' },
  { keys: ['Home', 'End'], action: 'Move focus to the first or last enabled item.', actionUk: 'Перемістити фокус на перший або останній доступний елемент.' },
  { keys: ['Enter', 'Space'], action: 'Activate or select the focused item.', actionUk: 'Активувати або вибрати елемент у фокусі.' },
  { keys: ['A–Z'], action: 'Type characters to jump to a matching item.', actionUk: 'Введіть символи, щоб перейти до відповідного елемента.' },
]

const comboboxKeys: readonly KeyBinding[] = [
  { keys: ['ArrowDown', 'ArrowUp'], action: 'Open suggestions or move the highlighted option.', actionUk: 'Відкрити підказки або перемістити підсвічений варіант.' },
  { keys: ['Home', 'End'], action: 'Jump to the first or last matching option.', actionUk: 'Перейти до першого або останнього знайденого варіанта.' },
  { keys: ['Enter'], action: 'Select the highlighted option.', actionUk: 'Вибрати підсвічений варіант.' },
  { keys: ['Escape'], action: 'Close the popup (or clear the query when closed).', actionUk: 'Закрити список (або очистити запит, якщо список закрито).' },
]

const chartKeys: readonly KeyBinding[] = [
  { keys: ['Tab'], action: 'Focus the chart plot area and optional data table toggle.', actionUk: 'Сфокусувати область графіка та перемикач таблиці даних.' },
  { keys: ['ArrowLeft', 'ArrowRight'], action: 'Move between data points or categories.', actionUk: 'Переходити між точками даних або категоріями.' },
  { keys: ['ArrowUp', 'ArrowDown'], action: 'Switch between series when multiple series are shown.', actionUk: 'Перемикатися між рядами, якщо показано кілька рядів.' },
  { keys: ['Home', 'End'], action: 'Jump to the first or last data point.', actionUk: 'Перейти до першої або останньої точки даних.' },
  { keys: ['Escape'], action: 'Clear the active point announcement.', actionUk: 'Зняти виділення активної точки.' },
]

const dismissibleKeys: readonly KeyBinding[] = [
  { keys: ['Tab'], action: 'Move focus to the close or action button when present.', actionUk: 'Перемістити фокус на кнопку закриття або дії, якщо вона є.' },
  { keys: ['Enter', 'Space'], action: 'Activate the focused button.', actionUk: 'Активувати кнопку у фокусі.' },
]

const nonInteractive = (summary: string, summaryUk: string): ComponentKeyboardSpec => ({
  kind: 'non-interactive',
  summary,
  summaryUk,
  bindings: [],
})

const staticDisplay = nonInteractive(
  'Static display component with no component-specific keyboard shortcuts. Interactive children keep their native keyboard behavior.',
  'Статичний компонент відображення без окремих клавіатурних скорочень. Інтерактивні дочірні елементи зберігають нативну клавіатурну поведінку.',
)

const staticLayout = nonInteractive(
  'Layout container with no component-specific keyboard shortcuts. Focus moves directly through interactive descendants in DOM order.',
  'Контейнер компонування без окремих клавіатурних скорочень. Фокус переміщається безпосередньо між інтерактивними нащадками в порядку DOM.',
)

const staticFeedback = nonInteractive(
  'Non-interactive status or loading indicator. Announcements are exposed through ARIA status/progressbar semantics without taking focus.',
  'Неінтерактивний індикатор стану або завантаження. Зміни передаються через ARIA-семантику без захоплення фокуса.',
)

const keyboardSpecs: Readonly<Record<string, ComponentKeyboardSpec>> = {
  // ── Workflows & Actions ──
  'umsystem-workflow': {
    kind: 'interactive',
    summary: 'Combines native form controls, tabs, and action buttons.',
    summaryUk: 'Поєднує нативні поля форми, вкладки та кнопки дій.',
    bindings: [
      { keys: ['Tab', 'Shift + Tab'], action: 'Move across form fields, tabs, and submit/reset buttons.', actionUk: 'Переміщатися між полями форми, вкладками та кнопками надсилання й скидання.' },
      { keys: ['Enter'], action: 'Submit the form from a text field or activate the focused button.', actionUk: 'Надіслати форму з текстового поля або активувати кнопку у фокусі.' },
      { keys: ['Space'], action: 'Activate buttons, switches, or checkboxes.', actionUk: 'Активувати кнопки, перемикачі або прапорці.' },
    ],
  },
  button: { kind: 'interactive', bindings: buttonKeys },
  'icon-button': { kind: 'interactive', bindings: buttonKeys },
  toggle: { kind: 'interactive', bindings: toggleKeys },
  'toggle-button': { kind: 'interactive', bindings: toggleKeys },
  'button-group': {
    kind: 'interactive',
    bindings: [
      { keys: ['Tab', 'Shift + Tab'], action: 'Move focus between enabled buttons in the group.', actionUk: 'Переміщати фокус між доступними кнопками групи.' },
      { keys: ['Enter', 'Space'], action: 'Activate the focused button.', actionUk: 'Активувати кнопку у фокусі.' },
    ],
  },
  'copy-button': {
    kind: 'interactive',
    bindings: [
      { keys: ['Tab'], action: 'Move focus to the copy button.', actionUk: 'Перемістити фокус на кнопку копіювання.' },
      { keys: ['Enter', 'Space'], action: 'Copy the text to the clipboard and announce the result.', actionUk: 'Скопіювати текст у буфер обміну та озвучити результат.' },
    ],
  },
  'floating-action': { kind: 'interactive', bindings: buttonKeys },

  // ── Forms ──
  form: {
    kind: 'interactive',
    bindings: [
      { keys: ['Tab', 'Shift + Tab'], action: 'Move through form controls in document order.', actionUk: 'Переміщатися між елементами форми в порядку документа.' },
      { keys: ['Enter'], action: 'Submit the form from single-line inputs or activate the submit button.', actionUk: 'Надіслати форму з однорядкових полів або активувати кнопку надсилання.' },
    ],
  },
  input: { kind: 'interactive', bindings: textInputKeys },
  textarea: {
    kind: 'interactive',
    bindings: [
      { keys: ['Tab'], action: 'Move focus into or out of the multi-line text field.', actionUk: 'Перемістити фокус у багаторядкове поле або за його межі.' },
      { keys: ['Enter'], action: 'Insert a new line.', actionUk: 'Вставити новий рядок.' },
    ],
  },
  select: {
    kind: 'interactive',
    bindings: [
      { keys: ['Tab'], action: 'Move focus to the native select control.', actionUk: 'Перемістити фокус на нативний список вибору.' },
      { keys: ['Space', 'Alt + ArrowDown'], action: 'Open the option list.', actionUk: 'Відкрити список варіантів.' },
      { keys: ['ArrowDown', 'ArrowUp'], action: 'Move through available options.', actionUk: 'Переходити між доступними варіантами.' },
      { keys: ['Enter'], action: 'Confirm the selected option.', actionUk: 'Підтвердити вибраний варіант.' },
      { keys: ['Escape'], action: 'Close the option list without changing selection.', actionUk: 'Закрити список без зміни вибору.' },
    ],
  },
  'checkbox-group': {
    kind: 'interactive',
    bindings: [
      { keys: ['Tab', 'Shift + Tab'], action: 'Move focus between checkboxes in the group.', actionUk: 'Переміщати фокус між прапорцями групи.' },
      { keys: ['Space'], action: 'Toggle the focused checkbox.', actionUk: 'Перемкнути прапорець у фокусі.' },
    ],
  },
  checkbox: { kind: 'interactive', bindings: checkboxKeys },
  radio: {
    kind: 'interactive',
    rtlArrows: true,
    bindings: [
      { keys: ['Tab'], action: 'Move focus into or out of the radio group (checked option or first enabled option).', actionUk: 'Перемістити фокус у групу радіокнопок або за її межі (вибраний або перший доступний варіант).' },
      { keys: ['ArrowDown', 'ArrowRight'], action: 'Select the next enabled option.', actionUk: 'Вибрати наступний доступний варіант.' },
      { keys: ['ArrowUp', 'ArrowLeft'], action: 'Select the previous enabled option.', actionUk: 'Вибрати попередній доступний варіант.' },
      { keys: ['Space'], action: 'Select the focused option if none is selected.', actionUk: 'Вибрати варіант у фокусі, якщо жоден не вибрано.' },
    ],
  },
  switch: {
    kind: 'interactive',
    bindings: [
      { keys: ['Tab'], action: 'Move focus to the switch.', actionUk: 'Перемістити фокус на перемикач.' },
      { keys: ['Space'], action: 'Toggle the switch on or off.', actionUk: 'Увімкнути або вимкнути перемикач.' },
    ],
  },
  slider: {
    kind: 'interactive',
    rtlArrows: true,
    bindings: [
      { keys: ['ArrowRight', 'ArrowUp'], action: 'Increase the value by one step.', actionUk: 'Збільшити значення на один крок.' },
      { keys: ['ArrowLeft', 'ArrowDown'], action: 'Decrease the value by one step.', actionUk: 'Зменшити значення на один крок.' },
      { keys: ['PageUp', 'PageDown'], action: 'Increase or decrease the value by a larger step.', actionUk: 'Збільшити або зменшити значення на більший крок.' },
      { keys: ['Home', 'End'], action: 'Set the value to the minimum or maximum.', actionUk: 'Встановити мінімальне або максимальне значення.' },
    ],
  },
  'number-input': {
    kind: 'interactive',
    bindings: [
      { keys: ['ArrowUp', 'ArrowDown'], action: 'Increment or decrement the value by one step.', actionUk: 'Збільшити або зменшити значення на один крок.' },
      { keys: ['Tab'], action: 'Move between the numeric input and the stepper buttons.', actionUk: 'Переміщатися між числовим полем і кнопками кроку.' },
      { keys: ['Enter'], action: 'Commit the value and submit the enclosing form.', actionUk: 'Підтвердити значення та надіслати форму.' },
    ],
  },
  'input-otp': {
    kind: 'interactive',
    rtlArrows: true,
    bindings: [
      { keys: ['0–9'], action: 'Type a digit and advance focus to the next cell.', actionUk: 'Ввести цифру та перемістити фокус до наступної комірки.' },
      { keys: ['Backspace'], action: 'Clear the current cell or move back and clear the previous cell.', actionUk: 'Очистити поточну комірку або повернутися й очистити попередню.' },
      { keys: ['ArrowLeft', 'ArrowRight'], action: 'Move focus between digit cells.', actionUk: 'Переміщати фокус між комірками цифр.' },
      { keys: ['Home', 'End'], action: 'Jump to the first or last digit cell.', actionUk: 'Перейти до першої або останньої комірки.' },
    ],
  },
  autocomplete: { kind: 'interactive', bindings: comboboxKeys },
  'multi-autocomplete': {
    kind: 'interactive',
    bindings: [
      ...comboboxKeys,
      { keys: ['Backspace'], action: 'Remove the last selected tag when the input is empty.', actionUk: 'Видалити останній вибраний тег, коли поле порожнє.' },
    ],
  },
  calendar: {
    kind: 'interactive',
    rtlArrows: true,
    bindings: [
      { keys: ['ArrowLeft', 'ArrowRight'], action: 'Move focus to the previous or next day.', actionUk: 'Перемістити фокус на попередній або наступний день.' },
      { keys: ['ArrowUp', 'ArrowDown'], action: 'Move focus to the same weekday in the previous or next week.', actionUk: 'Перемістити фокус на той самий день попереднього або наступного тижня.' },
      { keys: ['PageUp', 'PageDown'], action: 'Move to the previous or next month (hold Shift for year).', actionUk: 'Перейти до попереднього або наступного місяця (із Shift — на рік).' },
      { keys: ['Home', 'End'], action: 'Move to the first or last day of the current week.', actionUk: 'Перейти до першого або останнього дня поточного тижня.' },
      { keys: ['Enter', 'Space'], action: 'Select the focused date.', actionUk: 'Вибрати дату у фокусі.' },
    ],
  },
  'color-picker': {
    kind: 'interactive',
    bindings: [
      { keys: ['Tab'], action: 'Move between the native color button, hex/CSS text field, opacity slider, and swatch buttons.', actionUk: 'Переміщатися між нативним вибором кольору, текстовим полем, повзунком непрозорості та зразками.' },
      { keys: ['Enter'], action: 'Commit the typed color or activate the focused swatch.', actionUk: 'Застосувати введений колір або вибрати зразок у фокусі.' },
      { keys: ['ArrowLeft', 'ArrowRight'], action: 'Adjust the opacity slider when focused.', actionUk: 'Змінити непрозорість, коли повзунок у фокусі.' },
    ],
  },
  'masked-input': {
    kind: 'interactive',
    bindings: [
      { keys: ['Tab'], action: 'Move focus into or out of the masked input.', actionUk: 'Перемістити фокус у поле з маскою або за його межі.' },
      { keys: ['Backspace', 'Delete'], action: 'Delete editable characters while keeping fixed mask literals intact.', actionUk: 'Видаляти змінювані символи, зберігаючи постійні роздільники маски.' },
      { keys: ['ArrowLeft', 'ArrowRight'], action: 'Move the caret across characters.', actionUk: 'Переміщати курсор між символами.' },
    ],
  },
  'signature-pad': {
    kind: 'interactive',
    bindings: [
      { keys: ['Tab'], action: 'Move between the typed-name alternative field, Undo button, and Clear button.', actionUk: 'Переміщатися між текстовим полем підпису, кнопкою скасування та кнопкою очищення.' },
      { keys: ['Enter', 'Space'], action: 'Activate Undo or Clear when focused.', actionUk: 'Активувати «Скасувати» або «Очистити» у фокусі.' },
    ],
  },
  'transfer-list': {
    kind: 'interactive',
    bindings: [
      { keys: ['Tab'], action: 'Move between search fields, the two item lists, and the move action buttons.', actionUk: 'Переміщатися між полями пошуку, двома списками та кнопками перенесення.' },
      { keys: ['ArrowDown', 'ArrowUp'], action: 'Move focus across items inside the active list.', actionUk: 'Переміщати фокус між елементами активного списку.' },
      { keys: ['Space'], action: 'Toggle selection of the focused item.', actionUk: 'Перемкнути вибір елемента у фокусі.' },
      { keys: ['Enter'], action: 'Activate the focused move button or transfer the item.', actionUk: 'Активувати кнопку перенесення у фокусі.' },
    ],
  },
  'tree-select': {
    kind: 'interactive',
    rtlArrows: true,
    bindings: [
      { keys: ['Enter', 'Space', 'ArrowDown'], action: 'Open the tree popup from the trigger.', actionUk: 'Відкрити дерево варіантів із кнопки виклику.' },
      { keys: ['ArrowDown', 'ArrowUp'], action: 'Move focus between visible tree options.', actionUk: 'Переміщати фокус між видимими вузлами дерева.' },
      { keys: ['ArrowRight', 'ArrowLeft'], action: 'Expand or collapse branches in the tree.', actionUk: 'Розгорнути або згорнути гілки дерева.' },
      { keys: ['Escape'], action: 'Close the popup and restore focus to the trigger.', actionUk: 'Закрити спливне дерево та повернути фокус на кнопку виклику.' },
    ],
  },
  'phone-field': {
    kind: 'interactive',
    bindings: [
      { keys: ['Tab'], action: 'Move between the country selector button and the phone number input.', actionUk: 'Переміщатися між вибором країни та полем номера телефону.' },
      { keys: ['ArrowDown', 'ArrowUp'], action: 'Navigate countries when the country list is open.', actionUk: 'Переміщатися списком країн, коли він відкритий.' },
      { keys: ['Enter'], action: 'Choose the highlighted country or submit the form.', actionUk: 'Вибрати підсвічену країну або надіслати форму.' },
      { keys: ['Escape'], action: 'Close the country list.', actionUk: 'Закрити список країн.' },
    ],
  },
  'money-field': {
    kind: 'interactive',
    bindings: [
      { keys: ['Tab'], action: 'Move between the amount input, optional currency select, and step buttons.', actionUk: 'Переміщатися між полем суми, вибором валюти та кнопками кроку.' },
      { keys: ['ArrowUp', 'ArrowDown'], action: 'Increase or decrease the amount by one step when stepping is enabled.', actionUk: 'Збільшити або зменшити суму на один крок, якщо крок увімкнено.' },
      { keys: ['Enter'], action: 'Format the amount and submit the form.', actionUk: 'Відформатувати суму та надіслати форму.' },
    ],
  },
  'date-input': {
    kind: 'interactive',
    rtlArrows: true,
    bindings: [
      { keys: ['ArrowLeft', 'ArrowRight'], action: 'Move between date segments (day, month, year, time).', actionUk: 'Переміщатися між сегментами дати (день, місяць, рік, час).' },
      { keys: ['ArrowUp', 'ArrowDown'], action: 'Increment or decrement the focused date segment.', actionUk: 'Збільшити або зменшити значення сегмента у фокусі.' },
      { keys: ['0–9'], action: 'Type a numeric value directly into the focused segment.', actionUk: 'Ввести числове значення безпосередньо у сегмент у фокусі.' },
      { keys: ['Backspace'], action: 'Clear the focused segment.', actionUk: 'Очистити сегмент у фокусі.' },
    ],
  },
  'date-picker': {
    kind: 'interactive',
    rtlArrows: true,
    bindings: [
      { keys: ['ArrowLeft', 'ArrowRight'], action: 'Move between date segments (or days when the calendar popup is open).', actionUk: 'Переміщатися між сегментами дати (або днями, коли відкрито календар).' },
      { keys: ['ArrowUp', 'ArrowDown'], action: 'Adjust the focused segment (or move by week inside the calendar).', actionUk: 'Змінити сегмент у фокусі (або переміститися на тиждень у календарі).' },
      { keys: ['Enter', 'Space'], action: 'Open the calendar from its trigger button or pick the focused day.', actionUk: 'Відкрити календар із кнопки або вибрати день у фокусі.' },
      { keys: ['Escape'], action: 'Close the calendar popup and return focus.', actionUk: 'Закрити спливний календар і повернути фокус.' },
    ],
  },
  'file-upload': {
    kind: 'interactive',
    bindings: [
      { keys: ['Tab'], action: 'Move focus to the file chooser control and any file remove buttons.', actionUk: 'Перемістити фокус на кнопку вибору файлів та кнопки видалення файлів.' },
      { keys: ['Enter', 'Space'], action: 'Open the system file picker or remove a selected file.', actionUk: 'Відкрити системний вибір файлів або видалити вибраний файл.' },
    ],
  },
  'search-input': {
    kind: 'interactive',
    bindings: [
      { keys: ['Tab'], action: 'Move focus to the search field and the clear button when a query is entered.', actionUk: 'Перемістити фокус у поле пошуку та на кнопку очищення за наявності запиту.' },
      { keys: ['Enter'], action: 'Submit the search query.', actionUk: 'Надіслати пошуковий запит.' },
      { keys: ['Escape'], action: 'Clear the current search query.', actionUk: 'Очистити поточний пошуковий запит.' },
    ],
  },

  // ── Layout ──
  stack: staticLayout,
  grid: staticLayout,
  container: staticLayout,
  divider: staticLayout,
  spacer: staticLayout,
  'aspect-ratio': staticLayout,
  'scroll-area': {
    kind: 'interactive',
    bindings: [
      { keys: ['Tab'], action: 'Focus the scrollable region when keyboard scrolling is enabled.', actionUk: 'Сфокусувати область прокручування, коли ввімкнено прокручування з клавіатури.' },
      { keys: ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'], action: 'Scroll the container incrementally.', actionUk: 'Прокручувати вміст невеликими кроками.' },
      { keys: ['PageUp', 'PageDown', 'Home', 'End'], action: 'Scroll by page or jump to the start/end.', actionUk: 'Прокручувати сторінками або перейти на початок чи в кінець.' },
    ],
  },

  // ── Data Display ──
  card: {
    kind: 'interactive',
    summary: 'Non-interactive by default; when pressable, activates like a native button.',
    summaryUk: 'Типово неінтерактивна; коли натискна, працює як нативна кнопка.',
    bindings: [
      { keys: ['Tab'], action: 'Focus the card when pressable, or move through interactive elements inside it.', actionUk: 'Сфокусувати картку, якщо вона натискна, або перейти до інтерактивних елементів усередині.' },
      { keys: ['Enter', 'Space'], action: 'Activate a pressable card.', actionUk: 'Активувати натискну картку.' },
    ],
  },
  avatar: staticDisplay,
  user: staticDisplay,
  badge: staticDisplay,
  chip: {
    kind: 'interactive',
    summary: 'Static unless dismissible.',
    summaryUk: 'Статичний, якщо не має кнопки видалення.',
    bindings: dismissibleKeys,
  },
  code: staticDisplay,
  kbd: staticDisplay,
  snippet: {
    kind: 'interactive',
    bindings: [
      { keys: ['Tab'], action: 'Move focus to the copy button.', actionUk: 'Перемістити фокус на кнопку копіювання.' },
      { keys: ['Enter', 'Space'], action: 'Copy the command or snippet to the clipboard.', actionUk: 'Скопіювати команду або фрагмент у буфер обміну.' },
    ],
  },
  image: staticDisplay,
  tag: {
    kind: 'interactive',
    summary: 'Static unless a remove button is rendered.',
    summaryUk: 'Статичний, якщо не має кнопки видалення.',
    bindings: dismissibleKeys,
  },
  counter: staticDisplay,
  list: { kind: 'interactive', rtlArrows: true, bindings: collectionKeys },
  'tree-view': {
    kind: 'interactive',
    rtlArrows: true,
    bindings: [
      { keys: ['ArrowDown', 'ArrowUp'], action: 'Move focus to the next or previous visible node.', actionUk: 'Перемістити фокус на наступний або попередній видимий вузол.' },
      { keys: ['ArrowRight'], action: 'Expand a collapsed branch or move to its first child (reversed in RTL).', actionUk: 'Розгорнути згорнуту гілку або перейти до першого нащадка (у RTL дзеркально).' },
      { keys: ['ArrowLeft'], action: 'Collapse an expanded branch or move to its parent (reversed in RTL).', actionUk: 'Згорнути розгорнуту гілку або перейти до батьківського вузла (у RTL дзеркально).' },
      { keys: ['Home', 'End'], action: 'Jump to the first or last visible node.', actionUk: 'Перейти до першого або останнього видимого вузла.' },
      { keys: ['Enter', 'Space'], action: 'Select or activate the focused node.', actionUk: 'Вибрати або активувати вузол у фокусі.' },
    ],
  },
  kanban: {
    kind: 'interactive',
    rtlArrows: true,
    bindings: [
      { keys: ['Tab'], action: 'Move between card handles, card move-menu buttons, and card content.', actionUk: 'Переміщатися між ручками карток, кнопками меню перенесення та вмістом карток.' },
      { keys: ['Space', 'Enter'], action: 'Lift or drop a card from its handle, or open the single-click move menu.', actionUk: 'Підняти чи опустити картку з ручки або відкрити меню перенесення в один клік.' },
      { keys: ['ArrowUp', 'ArrowDown'], action: 'Move a lifted card up or down within its column.', actionUk: 'Перемістити підняту картку вгору або вниз у колонці.' },
      { keys: ['ArrowLeft', 'ArrowRight'], action: 'Move a lifted card to the adjacent column.', actionUk: 'Перемістити підняту картку до сусідньої колонки.' },
      { keys: ['Escape'], action: 'Cancel the in-progress move and return the card to its original place.', actionUk: 'Скасувати переміщення та повернути картку на початкове місце.' },
    ],
  },
  table: {
    kind: 'interactive',
    bindings: [
      { keys: ['Tab'], action: 'Move across sortable column headers, row checkboxes, and interactive cell controls.', actionUk: 'Переміщатися між заголовками сортування, прапорцями рядків і елементами комірок.' },
      { keys: ['Enter', 'Space'], action: 'Toggle column sorting or row selection.', actionUk: 'Перемкнути сортування стовпця або вибір рядка.' },
    ],
  },
  stat: staticDisplay,
  timeline: staticDisplay,
  'key-value': staticDisplay,
  carousel: {
    kind: 'interactive',
    rtlArrows: true,
    bindings: [
      { keys: ['Tab'], action: 'Move between the Pause/Play button, Previous/Next buttons, active slide controls, and slide indicators.', actionUk: 'Переміщатися між кнопкою паузи, кнопками «Назад»/«Далі», вмістом активного слайда та індикаторами.' },
      { keys: ['ArrowLeft', 'ArrowRight'], action: 'Move to the previous or next slide when indicators or controls have focus.', actionUk: 'Перейти до попереднього або наступного слайда.' },
      { keys: ['Home', 'End'], action: 'Jump to the first or last slide.', actionUk: 'Перейти до першого або останнього слайда.' },
      { keys: ['Enter', 'Space'], action: 'Activate the focused control or pause/resume rotation.', actionUk: 'Активувати кнопку у фокусі або призупинити чи відновити автопрокручування.' },
    ],
  },
  'diff-viewer': {
    kind: 'interactive',
    bindings: [
      { keys: ['Tab'], action: 'Move between fold/expand buttons, next/previous change buttons, and the scrollable diff region.', actionUk: 'Переміщатися між кнопками згортання, кнопками переходу до змін та областю прокручування.' },
      { keys: ['Enter', 'Space'], action: 'Expand unchanged context lines or jump to the next/previous change.', actionUk: 'Розгорнути незмінені рядки або перейти до наступної чи попередньої зміни.' },
    ],
  },
  'line-chart': { kind: 'interactive', rtlArrows: true, bindings: chartKeys },
  'bar-chart': { kind: 'interactive', rtlArrows: true, bindings: chartKeys },
  'donut-chart': { kind: 'interactive', rtlArrows: true, bindings: chartKeys },
  sparkline: { kind: 'interactive', rtlArrows: true, bindings: chartKeys },
  heatmap: { kind: 'interactive', rtlArrows: true, bindings: chartKeys },
  'calendar-heatmap': { kind: 'interactive', rtlArrows: true, bindings: chartKeys },
  'chat-message': {
    kind: 'interactive',
    bindings: [
      { keys: ['Tab'], action: 'Move focus across source links, message actions, and the Jump-to-latest button.', actionUk: 'Переміщати фокус між посиланнями джерел, діями повідомлення та кнопкою переходу до останніх.' },
      { keys: ['Enter', 'Space'], action: 'Open a source link or activate the focused action.', actionUk: 'Відкрити посилання джерела або активувати дію у фокусі.' },
    ],
  },
  'file-viewer': {
    kind: 'interactive',
    bindings: [
      { keys: ['Tab'], action: 'Move between Previous/Next, Zoom, Rotate, Download buttons, and the scrollable stage.', actionUk: 'Переміщатися між кнопками навігації, масштабу, повороту, завантаження та областю перегляду.' },
      { keys: ['+', '-', '0'], action: 'Zoom in, zoom out, or reset zoom when the image stage is focused.', actionUk: 'Збільшити, зменшити або скинути масштаб, коли область зображення у фокусі.' },
      { keys: ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'], action: 'Scroll a zoomed image or document inside the focused stage.', actionUk: 'Прокручувати збільшене зображення або документ у фокусі.' },
    ],
  },

  // ── Feedback ──
  alert: {
    kind: 'interactive',
    summary: 'Static status banner unless dismissible or containing actions.',
    summaryUk: 'Статичне сповіщення, якщо не містить кнопки закриття чи дій.',
    bindings: dismissibleKeys,
  },
  toast: {
    kind: 'interactive',
    bindings: [
      { keys: ['Tab'], action: 'Move focus to the toast action or dismiss button (pauses auto-dismiss timer while focused).', actionUk: 'Перемістити фокус на кнопку дії або закриття (автозакриття призупиняється у фокусі).' },
      { keys: ['Enter', 'Space'], action: 'Trigger the toast action or dismiss the toast.', actionUk: 'Виконати дію або закрити сповіщення.' },
    ],
  },
  progress: staticFeedback,
  spinner: staticFeedback,
  'progress-circle': staticFeedback,
  skeleton: staticFeedback,
  banner: {
    kind: 'interactive',
    summary: 'Static banner unless dismissible or containing action links.',
    summaryUk: 'Статичний банер, якщо не містить кнопки закриття чи посилань.',
    bindings: dismissibleKeys,
  },
  'empty-state': staticDisplay,

  // ── Navigation ──
  tabs: {
    kind: 'interactive',
    rtlArrows: true,
    bindings: [
      { keys: ['Tab'], action: 'Move focus into the active tab, then into its tab panel.', actionUk: 'Перемістити фокус на активну вкладку, а потім у її панель.' },
      { keys: ['ArrowLeft', 'ArrowRight'], action: 'Move between horizontal tabs (ArrowUp/ArrowDown for vertical tabs).', actionUk: 'Перемикатися між горизонтальними вкладками (ArrowUp/ArrowDown для вертикальних).' },
      { keys: ['Home', 'End'], action: 'Jump to the first or last enabled tab.', actionUk: 'Перейти до першої або останньої доступної вкладки.' },
      { keys: ['Enter', 'Space'], action: 'Activate the focused tab in manual activation mode.', actionUk: 'Активувати вкладку у фокусі в ручному режимі.' },
    ],
  },
  accordion: {
    kind: 'interactive',
    bindings: [
      { keys: ['Tab'], action: 'Move focus between accordion item headers and open panel content.', actionUk: 'Переміщати фокус між заголовками акордеона та вмістом відкритих панелей.' },
      { keys: ['Enter', 'Space'], action: 'Expand or collapse the focused accordion item.', actionUk: 'Розгорнути або згорнути елемент акордеона у фокусі.' },
    ],
  },
  breadcrumb: {
    kind: 'interactive',
    bindings: [
      { keys: ['Tab'], action: 'Move focus across breadcrumb links.', actionUk: 'Переміщати фокус між посиланнями навігаційного шляху.' },
      { keys: ['Enter'], action: 'Follow the focused link.', actionUk: 'Перейти за посиланням у фокусі.' },
    ],
  },
  navbar: {
    kind: 'interactive',
    bindings: [
      { keys: ['Tab'], action: 'Move focus through brand link, navigation links, actions, and the mobile menu button.', actionUk: 'Переміщати фокус між логотипом, посиланнями, діями та кнопкою мобільного меню.' },
      { keys: ['Enter', 'Space'], action: 'Follow links or open/close the mobile menu toggle.', actionUk: 'Перейти за посиланням або відкрити чи закрити мобільне меню.' },
      { keys: ['Escape'], action: 'Close the open mobile menu.', actionUk: 'Закрити відкрите мобільне меню.' },
    ],
  },
  link: {
    kind: 'interactive',
    bindings: [
      { keys: ['Tab'], action: 'Move focus to the link.', actionUk: 'Перемістити фокус на посилання.' },
      { keys: ['Enter'], action: 'Follow the link.', actionUk: 'Перейти за посиланням.' },
    ],
  },
  'nav-link': {
    kind: 'interactive',
    bindings: [
      { keys: ['Tab'], action: 'Move focus to the navigation link.', actionUk: 'Перемістити фокус на навігаційне посилання.' },
      { keys: ['Enter'], action: 'Navigate to the link destination.', actionUk: 'Перейти за адресою посилання.' },
    ],
  },
  menu: { kind: 'interactive', bindings: collectionKeys },
  pagination: {
    kind: 'interactive',
    rtlArrows: true,
    bindings: [
      { keys: ['Tab'], action: 'Move focus across Previous, page number, and Next buttons.', actionUk: 'Переміщати фокус між кнопками «Попередня», номерами сторінок і «Наступна».' },
      { keys: ['ArrowLeft', 'ArrowRight'], action: 'Move focus between adjacent pagination controls.', actionUk: 'Переміщати фокус між сусідніми кнопками пагінації.' },
      { keys: ['Home', 'End'], action: 'Jump to the first or last page control.', actionUk: 'Перейти до першої або останньої сторінки.' },
      { keys: ['Enter', 'Space'], action: 'Select the focused page.', actionUk: 'Перейти на сторінку у фокусі.' },
    ],
  },
  stepper: {
    kind: 'interactive',
    rtlArrows: true,
    bindings: [
      { keys: ['Tab'], action: 'Move focus across interactive step buttons.', actionUk: 'Переміщати фокус між інтерактивними кроками.' },
      { keys: ['ArrowLeft', 'ArrowRight'], action: 'Move focus between horizontal steps (ArrowUp/ArrowDown when vertical).', actionUk: 'Переміщати фокус між горизонтальними кроками (ArrowUp/ArrowDown для вертикальних).' },
      { keys: ['Enter', 'Space'], action: 'Activate the focused step.', actionUk: 'Перейти до кроку у фокусі.' },
    ],
  },
  'sidebar-nav': {
    kind: 'interactive',
    bindings: [
      { keys: ['Tab'], action: 'Move through sidebar groups and navigation links.', actionUk: 'Переміщатися між групами та посиланнями бічної навігації.' },
      { keys: ['Enter', 'Space'], action: 'Expand/collapse a section or follow a navigation link.', actionUk: 'Розгорнути/згорнути розділ або перейти за посиланням.' },
    ],
  },

  // ── Overlay ──
  modal: { kind: 'interactive', bindings: dialogKeys },
  drawer: { kind: 'interactive', bindings: dialogKeys },
  'alert-dialog': { kind: 'interactive', bindings: dialogKeys },
  'command-palette': {
    kind: 'interactive',
    bindings: [
      { keys: ['Cmd/Ctrl + K'], action: 'Open the command palette when bound to a global hotkey.', actionUk: 'Відкрити палітру команд за глобальним скороченням.' },
      { keys: ['ArrowDown', 'ArrowUp'], action: 'Move the highlighted command.', actionUk: 'Перемістити підсвічену команду.' },
      { keys: ['Home', 'End'], action: 'Jump to the first or last matching command.', actionUk: 'Перейти до першої або останньої знайденої команди.' },
      { keys: ['Enter'], action: 'Run the highlighted command.', actionUk: 'Виконати підсвічену команду.' },
      { keys: ['Escape'], action: 'Close the palette and restore focus.', actionUk: 'Закрити палітру та повернути фокус.' },
    ],
  },
  'product-tour': {
    kind: 'interactive',
    bindings: [
      { keys: ['Tab'], action: 'Move between Back, Next/Done, and Skip buttons in the tour step.', actionUk: 'Переміщатися між кнопками «Назад», «Далі»/«Готово» та «Пропустити».' },
      { keys: ['Enter', 'Space'], action: 'Activate the focused tour button.', actionUk: 'Активувати кнопку туру у фокусі.' },
      { keys: ['Escape'], action: 'Dismiss the tour and restore focus.', actionUk: 'Закрити тур і повернути фокус.' },
    ],
  },
  'feature-hint': {
    kind: 'interactive',
    bindings: [
      { keys: ['Tab'], action: 'Move to the dismiss or action button without trapping page focus.', actionUk: 'Перейти до кнопки закриття або дії без блокування фокуса сторінки.' },
      { keys: ['Escape'], action: 'Dismiss the hint.', actionUk: 'Закрити підказку.' },
    ],
  },
  popover: {
    kind: 'interactive',
    bindings: [
      { keys: ['Enter', 'Space'], action: 'Open or close the popover from its trigger button.', actionUk: 'Відкрити або закрити спливну панель із кнопки виклику.' },
      { keys: ['Tab'], action: 'Move focus through interactive content inside the popover.', actionUk: 'Переміщати фокус між інтерактивними елементами панелі.' },
      { keys: ['Escape'], action: 'Close the popover and restore focus to the trigger.', actionUk: 'Закрити панель і повернути фокус на кнопку виклику.' },
    ],
  },
  tooltip: {
    kind: 'interactive',
    bindings: [
      { keys: ['Tab'], action: 'Focus the trigger element to show its tooltip description.', actionUk: 'Сфокусувати елемент-тригер, щоб показати підказку.' },
      { keys: ['Escape'], action: 'Dismiss the visible tooltip while keeping focus on the trigger.', actionUk: 'Приховати видиму підказку, залишаючи фокус на тригері.' },
    ],
  },
  dropdown: {
    kind: 'interactive',
    bindings: [
      { keys: ['Enter', 'Space', 'ArrowDown'], action: 'Open the dropdown menu from its trigger.', actionUk: 'Відкрити випадне меню з кнопки виклику.' },
      { keys: ['ArrowDown', 'ArrowUp'], action: 'Move focus between menu items.', actionUk: 'Переміщати фокус між пунктами меню.' },
      { keys: ['Home', 'End'], action: 'Jump to the first or last enabled menu item.', actionUk: 'Перейти до першого або останнього доступного пункту.' },
      { keys: ['Enter', 'Space'], action: 'Activate the focused menu item.', actionUk: 'Активувати пункт меню у фокусі.' },
      { keys: ['Escape'], action: 'Close the menu and return focus to the trigger.', actionUk: 'Закрити меню та повернути фокус на кнопку виклику.' },
    ],
  },

  // ── Hooks ──
  hooks: nonInteractive(
    'Utility hooks provide browser media queries, reduced motion, hotkeys, and stored preferences; keyboard behavior depends on the component using each hook.',
    'Допоміжні хуки надають медіазапити, зменшення руху, гарячі клавіші та збереження налаштувань; клавіатурна поведінка залежить від компонента, який їх використовує.',
  ),
}

/** Look up the keyboard table for any registry slug, falling back cleanly for newly added components. */
export function getComponentKeyboardSpec(slug: string): ComponentKeyboardSpec {
  return keyboardSpecs[slug] ?? {
    kind: 'undocumented',
    summary: 'Keyboard shortcuts have not been documented for this component yet.',
    summaryUk: 'Клавіатурні скорочення для цього компонента ще не задокументовано.',
    bindings: [],
  }
}

export function getDocumentedKeyboardSlugs(): string[] {
  return Object.keys(keyboardSpecs)
}
