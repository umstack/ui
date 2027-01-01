/**
 * Keyboard tables shown on the component pages.
 *
 * `own` keys are handled by the component. tests/accessibility-proofs.test.mjs presses each of them in the
 * real Web preview and fails when the table and the behavior differ, in either direction.
 * `browser` keys come from the native element. jsdom cannot run them, so the page says so and no test claims them.
 */

export interface KeyBinding {
  readonly keys: readonly string[]
  readonly action: string
  readonly actionUk: string
  /** The browser gives this key its behavior, not the component. */
  readonly native?: true
  /** Names the part when one key does different things in two parts of a component. Used by the tests. */
  readonly on?: string
}

export interface ComponentKeyboardSpec {
  readonly kind: 'interactive' | 'non-interactive' | 'undocumented'
  readonly summary?: string
  readonly summaryUk?: string
  /** True when the left and right arrow keys follow the reading direction. */
  readonly rtlArrows?: boolean
  readonly bindings: readonly KeyBinding[]
}

const own = (keys: readonly string[], action: string, actionUk: string, on?: string): KeyBinding =>
  ({ keys, action, actionUk, ...(on && { on }) })

const browser = (keys: readonly string[], action: string, actionUk: string): KeyBinding =>
  ({ keys, action, actionUk, native: true })

const keys = (...bindings: KeyBinding[]): ComponentKeyboardSpec => ({ kind: 'interactive', bindings })
const rtlKeys = (...bindings: KeyBinding[]): ComponentKeyboardSpec => ({ kind: 'interactive', rtlArrows: true, bindings })
const described = (summary: string, summaryUk: string, spec: ComponentKeyboardSpec): ComponentKeyboardSpec =>
  ({ ...spec, summary, summaryUk })
const nonInteractive = (summary: string, summaryUk: string): ComponentKeyboardSpec =>
  ({ kind: 'non-interactive', summary, summaryUk, bindings: [] })

const staticDisplay = nonInteractive(
  'Shows content only and handles no keys. Links and buttons placed inside it keep their own keys.',
  'Лише показує вміст і не обробляє клавіш. Посилання й кнопки всередині зберігають власні клавіші.',
)
const staticLayout = nonInteractive(
  'Arranges its content and handles no keys. Focus moves through the controls inside it in document order.',
  'Розміщує вміст і не обробляє клавіш. Фокус переходить між елементами керування всередині в порядку документа.',
)
const staticFeedback = nonInteractive(
  'Shows progress or a waiting state and never takes focus.',
  'Показує перебіг або очікування й ніколи не отримує фокус.',
)

const tokensOnly = nonInteractive(
  'Named values for styles. They take no focus and handle no keys.',
  'Іменовані значення для стилів. Вони не отримують фокус і не обробляють клавіш.',
)

const tab = (action: string, actionUk: string) => browser(['Tab'], action, actionUk)
const press = (action: string, actionUk: string) => browser(['Enter', 'Space'], action, actionUk)
const follow = browser(['Enter'], 'Open the focused link.', 'Відкрити посилання у фокусі.')
const submit = browser(['Enter'], 'Submit the form around the field.', 'Надіслати форму, у якій стоїть поле.')

const button = keys(
  tab('Move focus to the button.', 'Перейти до кнопки.'),
  press('Activate the button.', 'Натиснути кнопку.'),
)
const toggle = keys(
  tab('Move focus to the button.', 'Перейти до кнопки.'),
  press('Turn the pressed state on or off.', 'Увімкнути або вимкнути натиснутий стан.'),
)
const copy = keys(
  tab('Move focus to the copy button.', 'Перейти до кнопки копіювання.'),
  press('Copy the text. The result is announced.', 'Скопіювати текст. Результат буде оголошено.'),
)
const closable = (summary: string, summaryUk: string) => described(summary, summaryUk, keys(
  tab('Move focus to the close or action button, when there is one.', 'Перейти до кнопки закриття або дії, якщо вона є.'),
  press('Activate the focused button.', 'Натиснути кнопку у фокусі.'),
))

const guide = described(
  'A setup guide with a small live example. Its fields use the keys listed on their own pages.',
  'Посібник із налаштування з невеликим прикладом. Його поля використовують клавіші, описані на їхніх сторінках.',
  keys(
    tab('Move between the fields, links and buttons.', 'Переходити між полями, посиланнями та кнопками.'),
    press('Activate the focused button.', 'Натиснути кнопку у фокусі.'),
  ),
)

const wholeScreen = described(
  'A whole screen built from other components. Its controls use the keys listed on their own pages.',
  'Цілий екран з інших компонентів. Його елементи використовують клавіші, описані на їхніх сторінках.',
  keys(
    tab('Move between the fields, links and buttons.', 'Переходити між полями, посиланнями та кнопками.'),
    press('Activate the focused button.', 'Натиснути кнопку у фокусі.'),
  ),
)

const step = own(
  ['ArrowUp', 'ArrowDown'],
  'Raise or lower the value by one step.',
  'Збільшити або зменшити значення на один крок.',
)

const dialogTab = own(
  ['Tab', 'Shift + Tab'],
  'Move to the next or previous control. Focus stays inside the open dialog.',
  'Перейти до наступного або попереднього елемента. Фокус лишається у відкритому діалозі.',
)
const dialog = keys(
  dialogTab,
  own(
    ['Escape'],
    'Close the dialog, unless it does not allow that. Focus returns to the control that opened it.',
    'Закрити діалог, якщо це дозволено. Фокус повертається до елемента, який його відкрив.',
  ),
)

const suggestions = [
  own(['ArrowDown', 'ArrowUp'], 'Open the suggestions, then move between them.', 'Відкрити підказки, а потім переходити між ними.'),
  own(
    ['Home', 'End'],
    'Go to the first or last suggestion while the list is open (Web Components, Solid and Remix). Elsewhere the keys move the text cursor.',
    'Перейти до першої або останньої підказки, поки список відкрито (Web Components, Solid і Remix). В інших адаптерах клавіші рухають текстовий курсор.',
  ),
  own(['Enter'], 'Choose the highlighted suggestion.', 'Вибрати підсвічену підказку.'),
  own(['Escape'], 'Close the open list. The typed text stays.', 'Закрити відкритий список. Введений текст лишається.'),
] as const

const typeahead = own(['A–Z'], 'Go to the next item that starts with the typed letters.', 'Перейти до наступного елемента, що починається з введених літер.')
const range = own(
  ['Shift + ArrowDown', 'Shift + ArrowUp', 'Shift + Home', 'Shift + End'],
  'Extend the selection when several items can be selected.',
  'Розширити вибір, якщо можна вибрати кілька елементів.',
)
const selectAll = own(
  ['Ctrl/Cmd + A'],
  'Select every item, or clear the selection, when several items can be selected.',
  'Вибрати всі елементи або зняти вибір, якщо можна вибрати кілька елементів.',
)

const listItems = [
  tab('Enter or leave the list. The whole list is one stop.', 'Увійти до списку або вийти з нього. Увесь список — одна зупинка.'),
  own(['ArrowDown', 'ArrowUp'], 'Move to the next or previous item and wrap around at the ends.', 'Перейти до наступного або попереднього елемента, з переходом по колу.'),
  own(['Home', 'End'], 'Move to the first or last item.', 'Перейти до першого або останнього елемента.'),
] as const

const seriesChart = described(
  'The plot is one slider for the keyboard. It is always drawn from left to right, so the arrows never reverse.',
  'Для клавіатури графік — це один повзунок. Він завжди намальований зліва направо, тому стрілки не змінюють напрямок.',
  keys(
    tab('Move focus to the plot.', 'Перейти до графіка.'),
    browser(['ArrowLeft', 'ArrowRight'], 'Move to the previous or next value.', 'Перейти до попереднього або наступного значення.'),
    browser(['Home', 'End'], 'Move to the first or last value.', 'Перейти до першого або останнього значення.'),
    own(['Escape'], 'Hide the shown values.', 'Сховати показані значення.'),
  ),
)
/** Keys of a media player. They work while focus is anywhere inside it, except in the speed list. */
const player = (...extra: KeyBinding[]) => rtlKeys(
  tab('Move between the controls.', 'Переходити між елементами керування.'),
  press('Activate the focused button.', 'Натиснути кнопку у фокусі.'),
  own(['ArrowLeft', 'ArrowRight'], 'Go back or forward by five seconds.', 'Перейти на п’ять секунд назад або вперед.'),
  own(['ArrowUp', 'ArrowDown'], 'Go forward or back by five seconds on the timeline.', 'Перейти на п’ять секунд уперед або назад на шкалі часу.', 'timeline'),
  own(['K', 'Space'], 'Play or pause. On a button, Space presses that button.', 'Відтворити або призупинити. На кнопці пробіл натискає її.', 'timeline'),
  own(['M'], 'Turn the sound off or on.', 'Вимкнути або ввімкнути звук.'),
  ...extra,
)
const plotFocus = tab('Move focus to the plot.', 'Перейти до графіка.')
const hideValue = own(['Escape'], 'Hide the shown value.', 'Сховати показане значення.')

const pressFocused = press('Activate the focused button.', 'Натиснути кнопку у фокусі.')
const buttonsInside = keys(
  tab('Move between the buttons.', 'Переходити між кнопками.'),
  pressFocused,
)
const textField = keys(
  tab('Move focus into or out of the field.', 'Увійти до поля або вийти з нього.'),
  submit,
)
const scrollArea = browser(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'], 'Scroll the area in focus when it does not fit.', 'Прокрутити область у фокусі, якщо вона не вміщується.')
const pickOption = [
  browser(['ArrowDown', 'ArrowRight'], 'Choose the next option.', 'Вибрати наступний варіант.'),
  browser(['ArrowUp', 'ArrowLeft'], 'Choose the previous option.', 'Вибрати попередній варіант.'),
] as const

/** Keys of the zoom, which a page turns on. Only a chart that zooms in both directions moves up and down. */
const zoomKeys = (...upAndDown: readonly ('Shift + ArrowUp' | 'Shift + ArrowDown')[]) => [
  own(['+', '='], 'Zoom in, when zoom is on.', 'Збільшити, якщо масштабування ввімкнено.'),
  own(['-'], 'Zoom out.', 'Зменшити.'),
  own(['0'], 'Show the whole chart again.', 'Знову показати весь графік.'),
  own(['Shift + ArrowLeft', 'Shift + ArrowRight', ...upAndDown], 'Move a zoomed chart.', 'Зсунути збільшений графік.'),
]
const chartButtons = press('Activate the focused button of the chart.', 'Натиснути кнопку графіка у фокусі.')
/** The values of this chart are one native slider. */
const sliderChart = (...extra: readonly KeyBinding[]) => described(
  seriesChart.summary ?? '',
  seriesChart.summaryUk ?? '',
  keys(...seriesChart.bindings, ...extra, chartButtons),
)
const planChart = (...bindings: readonly KeyBinding[]) => keys(plotFocus, ...bindings, hideValue, chartButtons)

/** Country, language, time zone and currency pickers share one list with a search field. */
const catalogPicker = keys(
  tab('Move between the button and its clear button.', 'Переходити між кнопкою вибору та кнопкою очищення.'),
  press('Open or close the list from the button.', 'Відкрити або закрити список кнопкою.'),
  own(['ArrowDown', 'ArrowUp'], 'Open the list from the button.', 'Відкрити список із кнопки.', 'button'),
  own(['ArrowDown', 'ArrowUp'], 'Move to the next or previous option.', 'Перейти до наступного або попереднього варіанта.', 'search'),
  own(['PageDown', 'PageUp'], 'Move ten options down or up.', 'Перейти на десять варіантів нижче або вище.', 'search'),
  own(['Home', 'End'], 'Move to the first or last option.', 'Перейти до першого або останнього варіанта.', 'search'),
  own(['Enter'], 'Choose the highlighted option.', 'Вибрати підсвічений варіант.', 'search'),
  own(['Escape'], 'Close the list and return to the button.', 'Закрити список і повернутися до кнопки.', 'search'),
  own(['Tab'], 'Close the list and move on.', 'Закрити список і перейти далі.', 'search'),
)

/** The “Move” button and menu that every planner gives its items. `place` lists the arrow keys that change the picked-up item. */
const scheduleMoves = (place: readonly KeyBinding[]) => [
  press('Open the focused item, or open its menu from the menu button.', 'Відкрити елемент у фокусі або його меню кнопкою меню.'),
  own(['Enter', 'Space'], 'Pick up the item from its “Move” button.', 'Підняти елемент його кнопкою переміщення.', 'handle'),
  ...place,
  own(['Enter', 'Space'], 'Drop the picked-up item in the chosen place.', 'Покласти піднятий елемент на вибране місце.', 'lifted'),
  own(['Escape'], 'Return the picked-up item to its old place.', 'Повернути піднятий елемент на попереднє місце.', 'lifted'),
  own(['ArrowDown', 'ArrowUp', 'Home', 'End'], 'Move between the items of the open menu.', 'Переходити між пунктами відкритого меню.', 'menu'),
  own(['A–Z'], 'Move to the next menu item that starts with the typed letters.', 'Перейти до наступного пункту меню, що починається з введених літер.', 'menu'),
  own(['Escape'], 'Close the menu and return to its button.', 'Закрити меню й повернутися до його кнопки.', 'menu'),
  own(['Tab'], 'Close the menu.', 'Закрити меню.', 'menu'),
]
const scheduleTab = tab(
  'Move between the item in focus, its “Move” button and its menu button. The other items are not Tab stops.',
  'Переходити між елементом у фокусі, його кнопкою переміщення та кнопкою меню. Інші елементи не є зупинками Tab.',
)
/** Arrow, Home and End keys of a toolbar with one tab stop. */
const toolbarKeys = own(
  ['ArrowLeft', 'ArrowRight', 'Home', 'End'],
  'Move between the formatting buttons. Together they are one Tab stop.',
  'Переходити між кнопками форматування. Разом вони — одна зупинка Tab.',
  'toolbar',
)

const keyboardSpecs: Readonly<Record<string, ComponentKeyboardSpec>> = {
  // ── Workflows and actions ──
  'umsystem-workflow': described(
    'A form made of other components. Its tabs and number fields use the keys listed on their own pages.',
    'Форма, складена з інших компонентів. Її вкладки й числові поля використовують клавіші, описані на їхніх сторінках.',
    rtlKeys(
      browser(['Tab', 'Shift + Tab'], 'Move between fields, tabs and buttons.', 'Переходити між полями, вкладками й кнопками.'),
      own(['ArrowLeft', 'ArrowRight', 'Home', 'End'], 'Move between the tabs and open the focused one.', 'Переходити між вкладками й відкривати вкладку у фокусі.'),
      step,
      browser(['Enter'], 'Submit the form from a text field, or activate the focused button.', 'Надіслати форму з текстового поля або натиснути кнопку у фокусі.'),
      browser(['Space'], 'Change the focused checkbox or switch, or activate the focused button.', 'Змінити прапорець чи перемикач у фокусі або натиснути кнопку.'),
    ),
  ),
  button,
  'icon-button': button,
  toggle,
  'button-group': keys(
    browser(['Tab', 'Shift + Tab'], 'Move between the enabled buttons.', 'Переходити між доступними кнопками.'),
    press('Activate the focused button.', 'Натиснути кнопку у фокусі.'),
  ),
  'copy-button': copy,
  'floating-action': button,

  'settings-showcase': described(
    'A settings screen made of other components. Its tabs use the keys listed here, its fields the keys of their own pages.',
    'Екран налаштувань з інших компонентів. Його вкладки використовують описані тут клавіші, а поля — клавіші з їхніх сторінок.',
    rtlKeys(
      browser(['Tab', 'Shift + Tab'], 'Move between the open tab, the fields and the buttons.', 'Переходити між відкритою вкладкою, полями та кнопками.'),
      own(['ArrowLeft', 'ArrowRight', 'Home', 'End'], 'Move between the tabs and open the focused one.', 'Переходити між вкладками й відкривати вкладку у фокусі.'),
      browser(['Space'], 'Change the focused switch, or activate the focused button.', 'Змінити перемикач у фокусі або натиснути кнопку.'),
      browser(['ArrowLeft', 'ArrowRight'], 'Change the value of the focused slider.', 'Змінити значення повзунка у фокусі.'),
    ),
  ),
  'dashboard-showcase': described(
    'A dashboard made of other components. Each chart is one slider for the keyboard.',
    'Панель показників з інших компонентів. Кожен графік для клавіатури — це один повзунок.',
    keys(
      tab('Move between the period buttons, the charts and their tables.', 'Переходити між кнопками періоду, графіками та їхніми таблицями.'),
      press('Choose the focused period, or open the focused data table.', 'Вибрати період у фокусі або відкрити таблицю даних у фокусі.'),
      ...seriesChart.bindings.slice(1),
    ),
  ),
  'data-workbench': described(
    'A table screen made of other components. Its page buttons use the keys listed here, the rest the keys of their own pages.',
    'Екран із таблицею з інших компонентів. Кнопки сторінок використовують описані тут клавіші, решта — клавіші з їхніх сторінок.',
    rtlKeys(
      tab('Move between the search field, the filter, the checkboxes and the buttons.', 'Переходити між полем пошуку, фільтром, прапорцями та кнопками.'),
      browser(['Space'], 'Select the row of the focused checkbox, or activate the focused button.', 'Вибрати рядок із прапорцем у фокусі або натиснути кнопку.'),
      own(['ArrowLeft', 'ArrowRight'], 'Open the previous or next page from a page button.', 'Відкрити попередню або наступну сторінку з кнопки сторінки.'),
      own(['Home', 'End'], 'Open the first or last page from a page button.', 'Відкрити першу або останню сторінку з кнопки сторінки.'),
    ),
  ),

  // ── Forms ──
  form: keys(
    browser(['Tab', 'Shift + Tab'], 'Move between the fields in document order.', 'Переходити між полями в порядку документа.'),
    browser(['Enter'], 'Submit the form from a one-line field or the submit button.', 'Надіслати форму з однорядкового поля або кнопки надсилання.'),
  ),
  input: keys(
    tab('Move focus to the field, then to its clear button when it is shown.', 'Перейти до поля, а потім до кнопки очищення, якщо її показано.'),
    submit,
  ),
  textarea: keys(
    tab('Move focus into or out of the field.', 'Увійти до поля або вийти з нього.'),
    browser(['Enter'], 'Start a new line.', 'Почати новий рядок.'),
  ),
  select: described(
    'The native select element. The exact keys depend on the operating system.',
    'Нативний елемент select. Точні клавіші залежать від операційної системи.',
    keys(
      tab('Move focus to the field.', 'Перейти до поля.'),
      browser(['Space', 'Alt + ArrowDown'], 'Open the options.', 'Відкрити варіанти.'),
      browser(['ArrowDown', 'ArrowUp'], 'Move between the options.', 'Переходити між варіантами.'),
      browser(['Enter'], 'Choose the highlighted option.', 'Вибрати підсвічений варіант.'),
      browser(['Escape'], 'Close the options without a change.', 'Закрити варіанти без змін.'),
    ),
  ),
  'checkbox-group': keys(
    browser(['Tab', 'Shift + Tab'], 'Move between the checkboxes.', 'Переходити між прапорцями.'),
    browser(['Space'], 'Turn the focused checkbox on or off.', 'Увімкнути або вимкнути прапорець у фокусі.'),
  ),
  checkbox: keys(
    tab('Move focus to the checkbox.', 'Перейти до прапорця.'),
    browser(['Space'], 'Turn the checkbox on or off.', 'Увімкнути або вимкнути прапорець.'),
  ),
  radio: keys(
    tab('Enter or leave the group. The whole group is one stop.', 'Увійти до групи або вийти з неї. Уся група — одна зупинка.'),
    browser(['ArrowDown', 'ArrowRight'], 'Select the next option.', 'Вибрати наступний варіант.'),
    browser(['ArrowUp', 'ArrowLeft'], 'Select the previous option.', 'Вибрати попередній варіант.'),
    browser(['Space'], 'Select the focused option.', 'Вибрати варіант у фокусі.'),
  ),
  switch: keys(
    tab('Move focus to the switch.', 'Перейти до перемикача.'),
    browser(['Space'], 'Turn the switch on or off.', 'Увімкнути або вимкнути перемикач.'),
  ),
  slider: rtlKeys(
    tab('Move focus to the slider.', 'Перейти до повзунка.'),
    browser(['ArrowRight', 'ArrowUp'], 'Raise the value by one step.', 'Збільшити значення на один крок.'),
    browser(['ArrowLeft', 'ArrowDown'], 'Lower the value by one step.', 'Зменшити значення на один крок.'),
    browser(['PageUp', 'PageDown'], 'Raise or lower the value by a larger step.', 'Збільшити або зменшити значення на більший крок.'),
    browser(['Home', 'End'], 'Set the lowest or highest value.', 'Встановити найменше або найбільше значення.'),
  ),
  'number-input': keys(
    tab('Move focus to the field and its step buttons.', 'Перейти до поля та кнопок кроку.'),
    step,
    submit,
  ),
  'toggle-button': toggle,
  'input-otp': described(
    'A code is always written from left to right, so the arrows never reverse.',
    'Код завжди пишуть зліва направо, тому стрілки не змінюють напрямок.',
    keys(
      own(['0–9'], 'Fill the cell and move to the next one.', 'Заповнити клітинку й перейти до наступної.'),
      own(['Backspace'], 'Clear the cell. In an empty cell, clear the previous one and move there.', 'Очистити клітинку. У порожній клітинці — очистити попередню й перейти до неї.'),
      own(['ArrowLeft', 'ArrowRight'], 'Move to the cell on the left or right.', 'Перейти до клітинки ліворуч або праворуч.'),
    ),
  ),
  autocomplete: keys(...suggestions),
  'multi-autocomplete': rtlKeys(
    ...suggestions,
    own(['Backspace'], 'Remove the last tag when the field is empty.', 'Вилучити останню позначку, коли поле порожнє.'),
    own(['ArrowLeft'], 'Move from the start of an empty field to the tags.', 'Перейти з початку порожнього поля до позначок.'),
    own(['ArrowLeft', 'ArrowRight'], 'Move between the tags and back to the field.', 'Переходити між позначками й назад до поля.', 'tag'),
    own(['Backspace', 'Delete'], 'Remove the focused tag.', 'Вилучити позначку у фокусі.', 'tag'),
  ),
  calendar: rtlKeys(
    own(['ArrowLeft', 'ArrowRight'], 'Move to the previous or next day.', 'Перейти до попереднього або наступного дня.'),
    own(['ArrowUp', 'ArrowDown'], 'Move to the same day of the previous or next week.', 'Перейти до того самого дня попереднього або наступного тижня.'),
    own(['Home', 'End'], 'Move to the first or last day of the week.', 'Перейти до першого або останнього дня тижня.'),
    own(['PageUp', 'PageDown'], 'Move to the previous or next month.', 'Перейти до попереднього або наступного місяця.'),
    own(['Shift + PageUp', 'Shift + PageDown'], 'Move to the previous or next year.', 'Перейти до попереднього або наступного року.'),
    press('Select the focused day.', 'Вибрати день у фокусі.'),
  ),
  'color-picker': keys(
    tab('Move between the color button, the text field, the opacity slider and the swatches.', 'Переходити між кнопкою кольору, текстовим полем, повзунком прозорості та зразками.'),
    browser(['Enter'], 'Apply the typed color, or choose the focused swatch.', 'Застосувати введений колір або вибрати зразок у фокусі.'),
    browser(['ArrowLeft', 'ArrowRight'], 'Change the opacity on its slider.', 'Змінити прозорість на повзунку.'),
  ),
  'masked-input': keys(
    tab('Move focus into or out of the field.', 'Увійти до поля або вийти з нього.'),
    browser(['Backspace', 'Delete'], 'Delete a typed character. The fixed characters of the mask stay.', 'Видалити введений символ. Сталі символи маски лишаються.'),
    browser(['ArrowLeft', 'ArrowRight'], 'Move the text cursor.', 'Перемістити текстовий курсор.'),
  ),
  'signature-pad': described(
    'A signature can be typed instead of drawn.',
    'Підпис можна ввести текстом, а не малювати.',
    keys(
      tab('Move between the name field and the Undo and Clear buttons.', 'Переходити між полем імені та кнопками скасування й очищення.'),
      press('Activate the focused button.', 'Натиснути кнопку у фокусі.'),
    ),
  ),
  'transfer-list': keys(
    tab('Move between the search fields, the two lists and the move buttons.', 'Переходити між полями пошуку, двома списками та кнопками переміщення.'),
    own(['ArrowDown', 'ArrowUp'], 'Move to the next or previous item.', 'Перейти до наступного або попереднього елемента.'),
    own(['Home', 'End'], 'Move to the first or last item.', 'Перейти до першого або останнього елемента.'),
    own(['Space'], 'Select the focused item or clear its selection.', 'Вибрати елемент у фокусі або зняти вибір.'),
    own(['Shift + ArrowDown', 'Shift + ArrowUp', 'Shift + Home', 'Shift + End'], 'Extend the selection.', 'Розширити вибір.'),
    own(['Ctrl/Cmd + A'], 'Select every shown item, or clear the selection.', 'Вибрати всі показані елементи або зняти вибір.'),
    own(['Enter'], 'Move the selected items to the other list.', 'Перемістити вибрані елементи до іншого списку.'),
    own(
      ['Alt + ArrowUp', 'Alt + ArrowDown'],
      'Move the focused item up or down in the chosen list, when its order can change.',
      'Перемістити елемент у фокусі вище або нижче у вибраному списку, якщо його порядок можна змінювати.',
    ),
    typeahead,
  ),
  'range-slider': rtlKeys(
    tab('Move between the two handles.', 'Переходити між двома ручками.'),
    browser(['ArrowRight', 'ArrowUp'], 'Raise the value of the handle by one step.', 'Збільшити значення ручки на один крок.'),
    browser(['ArrowLeft', 'ArrowDown'], 'Lower the value of the handle by one step.', 'Зменшити значення ручки на один крок.'),
    browser(['PageUp', 'PageDown'], 'Raise or lower the value by a larger step.', 'Збільшити або зменшити значення на більший крок.'),
    browser(['Home', 'End'], 'Move the handle as far as the other handle or the end of the scale allows.', 'Посунути ручку так далеко, як дозволяє інша ручка або кінець шкали.'),
  ),
  'editable-text': keys(
    tab('Move to the text. While it is edited, move between the input, Save and Cancel. A changed text is saved when the focus leaves them.', 'Перейти до тексту. Під час редагування переходити між полем і кнопками «Зберегти» та «Скасувати». Змінений текст зберігається, коли фокус виходить за їхні межі.'),
    browser(['Enter', 'Space'], 'Open the input from the text.', 'Відкрити поле з тексту.'),
    own(['Enter'], 'Save the text and return to it. An Enter that confirms the word of an input method does not save.', 'Зберегти текст і повернутися до нього. Enter, який підтверджує слово в методі введення, не зберігає.', 'input'),
    own(['Escape'], 'Drop the change and return to the text. A dialog around it stays open.', 'Скасувати зміну й повернутися до тексту. Діалог навколо залишається відкритим.', 'input'),
  ),
  'rich-select': keys(
    own(['ArrowDown', 'ArrowUp'], 'Open the list from the button.', 'Відкрити список із кнопки.', 'button'),
    browser(['Enter', 'Space'], 'Open or close the list from the button.', 'Відкрити або закрити список кнопкою.'),
    own(['ArrowDown', 'ArrowUp'], 'Move to the next or previous option.', 'Перейти до наступного або попереднього варіанта.', 'list'),
    own(['PageDown', 'PageUp'], 'Move ten options down or up.', 'Перейти на десять варіантів нижче або вище.', 'list'),
    own(['Home', 'End'], 'Move to the first or last option. In a search field these keys move the caret.', 'Перейти до першого або останнього варіанта. У полі пошуку ці клавіші рухають курсор.', 'list'),
    own(['Enter', 'Space'], 'Choose the highlighted option. In a search field only Enter does it.', 'Вибрати підсвічений варіант. У полі пошуку це робить лише Enter.', 'list'),
    typeahead,
    own(['Escape'], 'Close the list and return to the button.', 'Закрити список і повернутися до кнопки.', 'list'),
  ),
  'virtual-table': keys(
    tab('Move between the table, the headings that sort, the checkboxes, and the rows.', 'Переходити між таблицею, заголовками сортування, прапорцями й рядками.'),
    browser(['ArrowDown', 'ArrowUp'], 'Scroll the table while it has the focus.', 'Прокрутити таблицю, коли вона у фокусі.'),
    browser(['Enter', 'Space'], 'Sort by the heading, or open the row.', 'Відсортувати за заголовком або відкрити рядок.'),
    browser(['Space'], 'Select the row or clear it.', 'Вибрати рядок або зняти вибір.'),
  ),
  'tree-select': rtlKeys(
    own(['ArrowDown', 'ArrowUp'], 'Open the tree from the button.', 'Відкрити дерево з кнопки.', 'button'),
    browser(['Enter', 'Space'], 'Open or close the tree from the button.', 'Відкрити або закрити дерево кнопкою.'),
    own(['ArrowDown', 'Enter'], 'Move from the search field to the tree.', 'Перейти з поля пошуку до дерева.', 'search'),
    own(['ArrowDown', 'ArrowUp'], 'Move to the next or previous shown item.', 'Перейти до наступного або попереднього показаного елемента.', 'tree'),
    own(['ArrowRight'], 'Open a closed branch, or move to its first item.', 'Розгорнути гілку або перейти до її першого елемента.', 'tree'),
    own(['ArrowLeft'], 'Close an open branch, or move to its parent.', 'Згорнути гілку або перейти до батьківського елемента.', 'tree'),
    own(['Home', 'End'], 'Move to the first or last shown item.', 'Перейти до першого або останнього показаного елемента.', 'tree'),
    own(['Enter', 'Space'], 'Choose the focused item.', 'Вибрати елемент у фокусі.', 'tree'),
    browser(['Escape'], 'Close the tree and return to the button.', 'Закрити дерево й повернутися до кнопки.'),
  ),
  'phone-field': keys(
    tab('Move between the country button and the number.', 'Переходити між кнопкою країни та номером.'),
    own(['ArrowDown', 'ArrowUp'], 'Open the countries from the button.', 'Відкрити країни з кнопки.', 'button'),
    own(['ArrowDown', 'ArrowUp'], 'Move to the next or previous country.', 'Перейти до наступної або попередньої країни.', 'search'),
    own(['PageDown', 'PageUp'], 'Move ten countries down or up.', 'Перейти на десять країн нижче або вище.', 'search'),
    own(['Enter'], 'Choose the highlighted country.', 'Вибрати підсвічену країну.', 'search'),
    own(['Escape'], 'Close the countries and return to the button.', 'Закрити країни й повернутися до кнопки.', 'search'),
  ),
  'money-field': keys(
    tab('Move between the amount, the currency and the step buttons.', 'Переходити між сумою, валютою та кнопками кроку.'),
    step,
    submit,
  ),
  'natural-date-input': keys(
    tab('Move between the field and its buttons.', 'Переходити між полем та його кнопками.'),
    own(['Enter'], 'Accept the understood date. With nothing to accept, the browser submits the form.', 'Прийняти розпізнану дату. Якщо приймати нічого, браузер надсилає форму.'),
    own(['Escape'], 'Drop the typed text and return to the accepted date.', 'Відкинути введений текст і повернути прийняту дату.'),
    press('Activate the focused button.', 'Натиснути кнопку у фокусі.'),
  ),
  'date-input': rtlKeys(
    own(['ArrowLeft', 'ArrowRight'], 'Move to the previous or next part of the date.', 'Перейти до попередньої або наступної частини дати.'),
    own(['ArrowUp', 'ArrowDown'], 'Raise or lower the focused part.', 'Збільшити або зменшити частину у фокусі.'),
    own(['Home', 'End'], 'Set the lowest or highest value of the part.', 'Встановити найменше або найбільше значення частини.'),
    own(['0–9'], 'Type the value of the part.', 'Ввести значення частини.'),
    own(['Backspace', 'Delete'], 'Clear the part.', 'Очистити частину.'),
  ),
  'date-picker': rtlKeys(
    own(['ArrowLeft', 'ArrowRight'], 'Move to the previous or next part of the date.', 'Перейти до попередньої або наступної частини дати.'),
    own(['ArrowUp', 'ArrowDown'], 'Raise or lower the focused part.', 'Збільшити або зменшити частину у фокусі.'),
    own(['Home', 'End'], 'Set the lowest or highest value of the part.', 'Встановити найменше або найбільше значення частини.'),
    own(['0–9'], 'Type the value of the part.', 'Ввести значення частини.'),
    own(['Backspace', 'Delete'], 'Clear the part.', 'Очистити частину.'),
    browser(['Enter', 'Space'], 'Open the calendar from its button, or choose the focused day.', 'Відкрити календар кнопкою або вибрати день у фокусі.'),
    own(['Alt + ArrowDown', 'F4'], 'Open the calendar from the field (Web Components and Remix).', 'Відкрити календар із поля (Web Components і Remix).'),
    own(
      ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'],
      'Move by one day, or by one week.',
      'Перейти на один день або на один тиждень.',
      'calendar',
    ),
    own(
      ['Home', 'End', 'PageUp', 'PageDown'],
      'Move to the start or end of the week, or to another month (Web Components and Remix).',
      'Перейти до початку чи кінця тижня або до іншого місяця (Web Components і Remix).',
      'calendar',
    ),
    own(
      ['Shift + PageUp', 'Shift + PageDown'],
      'Move to the previous or next year (Web Components and Remix).',
      'Перейти до попереднього або наступного року (Web Components і Remix).',
      'calendar',
    ),
    own(['Escape'], 'Close the calendar and return to the field.', 'Закрити календар і повернутися до поля.', 'calendar'),
  ),
  'file-upload': keys(
    tab('Move between the file button and the buttons of the chosen files.', 'Переходити між кнопкою вибору та кнопками вибраних файлів.'),
    press('Open the file window, or activate the focused button.', 'Відкрити вікно вибору файлів або натиснути кнопку у фокусі.'),
  ),
  'search-input': keys(
    tab('Move focus to the field, then to its clear button when it is shown.', 'Перейти до поля, а потім до кнопки очищення, якщо її показано.'),
    own(['Enter'], 'Search at once, without the typing delay.', 'Шукати одразу, без затримки введення.'),
    browser(['Escape'], 'Clear the text in browsers that support it for search fields.', 'Очистити текст у браузерах, які підтримують це для полів пошуку.'),
  ),

  'month-picker': rtlKeys(
    tab('Move between the year field, its buttons and the months. All months together are one stop.', 'Переходити між полем року, його кнопками та місяцями. Усі місяці разом — одна зупинка.'),
    own(['ArrowLeft', 'ArrowRight'], 'Move to the previous or next month.', 'Перейти до попереднього або наступного місяця.'),
    own(['ArrowUp', 'ArrowDown'], 'Move three months back or forward, to the row above or below.', 'Перейти на три місяці назад або вперед, у рядок вище або нижче.'),
    own(['Home', 'End'], 'Move to January or December of the year.', 'Перейти до січня або грудня року.'),
    own(['PageUp', 'PageDown'], 'Move to the same month of the previous or next year.', 'Перейти до того самого місяця попереднього або наступного року.'),
    press('Choose the focused month.', 'Вибрати місяць у фокусі.'),
  ),
  'week-picker': rtlKeys(
    tab('Move between the month buttons and the days. All days together are one stop.', 'Переходити між кнопками місяця та днями. Усі дні разом — одна зупинка.'),
    own(['ArrowLeft', 'ArrowRight'], 'Move to the previous or next day.', 'Перейти до попереднього або наступного дня.'),
    own(['ArrowUp', 'ArrowDown'], 'Move to the previous or next week.', 'Перейти до попереднього або наступного тижня.'),
    own(['Home', 'End'], 'Move to the first or last day of the row.', 'Перейти до першого або останнього дня рядка.'),
    own(['PageUp', 'PageDown'], 'Move to the previous or next month.', 'Перейти до попереднього або наступного місяця.'),
    own(['Shift + PageUp', 'Shift + PageDown'], 'Move to the previous or next year.', 'Перейти до попереднього або наступного року.'),
    press('Choose the week of the focused day.', 'Вибрати тиждень дня у фокусі.'),
  ),
  'duration-field': rtlKeys(
    tab('Move between the hours, the minutes and the buttons.', 'Переходити між годинами, хвилинами та кнопками.'),
    own(['ArrowUp', 'ArrowDown'], 'In the hours, add or take away an hour. In the minutes, one step.', 'У годинах — додати або відняти годину. У хвилинах — один крок.'),
    own(['PageUp', 'PageDown'], 'Add or take away an hour from either part.', 'Додати або відняти годину з будь-якої частини.'),
    own(['ArrowLeft', 'ArrowRight'], 'Move to the other part when the text cursor is at the edge of this one.', 'Перейти до іншої частини, коли текстовий курсор стоїть на краю цієї.'),
    submit,
  ),
  'working-hours': keys(
    tab('Move between the day checkboxes, the time fields and the buttons.', 'Переходити між прапорцями днів, полями часу та кнопками.'),
    browser(['Space'], 'Open or close the day of the focused checkbox.', 'Зробити день із прапорцем у фокусі робочим або вихідним.'),
    browser(['ArrowUp', 'ArrowDown'], 'Change the focused part of a time.', 'Змінити частину часу у фокусі.'),
    pressFocused,
  ),
  'repeat-rule': keys(
    tab('Move between the lists, the fields and the weekday buttons.', 'Переходити між списками, полями та кнопками днів тижня.'),
    press('Add the focused weekday to the rule, or remove it.', 'Додати день тижня у фокусі до правила або прибрати його.'),
    browser(['ArrowUp', 'ArrowDown'], 'Change the focused list or number.', 'Змінити список або число у фокусі.'),
  ),
  'image-cropper': described(
    'A picture has no reading direction, so the arrows never reverse. The sliders change the size of the frame.',
    'Зображення не має напрямку читання, тому стрілки не змінюють напрямок. Розмір рамки змінюють повзунки.',
    keys(
      tab('Move between the frame, the buttons and the size sliders.', 'Переходити між рамкою, кнопками та повзунками розміру.'),
      own(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'], 'Move the frame by one percent of the picture.', 'Посунути рамку на один відсоток зображення.'),
      own(
        ['Shift + ArrowLeft', 'Shift + ArrowRight', 'Shift + ArrowUp', 'Shift + ArrowDown'],
        'Move the frame by ten percent of the picture.',
        'Посунути рамку на десять відсотків зображення.',
      ),
      pressFocused,
    ),
  ),
  'image-annotator': described(
    'Every mark also has a button below the picture. A picture has no reading direction, so the arrows never reverse.',
    'Кожна позначка має також кнопку під зображенням. Зображення не має напрямку читання, тому стрілки не змінюють напрямок.',
    keys(
      tab('Move between the tools, the colors, the note field and the marks.', 'Переходити між інструментами, кольорами, полем нотатки та позначками.'),
      own(['Enter'], 'Add the typed note to the picture.', 'Додати введену нотатку на зображення.'),
      own(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'], 'Move the focused mark.', 'Посунути позначку у фокусі.'),
      own(
        ['Shift + ArrowLeft', 'Shift + ArrowRight', 'Shift + ArrowUp', 'Shift + ArrowDown'],
        'Change the size of the focused arrow or box.',
        'Змінити розмір стрілки або рамки у фокусі.',
      ),
      pressFocused,
    ),
  ),
  'camera-capture': buttonsInside,
  'voice-recorder': keys(
    tab('Move between the buttons and the player of the recording.', 'Переходити між кнопками та програвачем запису.'),
    pressFocused,
  ),
  'barcode-scanner': keys(
    tab('Move between the code field and the buttons.', 'Переходити між полем коду та кнопками.'),
    submit,
    pressFocused,
  ),
  'text-editor': rtlKeys(
    tab('Move between the formatting buttons and the text.', 'Переходити між кнопками форматування й текстом.'),
    toolbarKeys,
    own(['Ctrl/Cmd + B', 'Ctrl/Cmd + I'], 'Make the selected text bold or italic, or undo that.', 'Зробити виділений текст жирним або курсивом чи прибрати це.'),
    own(['Ctrl/Cmd + K'], 'Open the link fields.', 'Відкрити поля посилання.'),
    own(['Ctrl/Cmd + Shift + 8', 'Ctrl/Cmd + Shift + 7'], 'Turn the lines into a bulleted or numbered list, or back.', 'Перетворити рядки на маркований або нумерований список чи навпаки.'),
    own(['Ctrl/Cmd + Z'], 'Undo the last change.', 'Скасувати останню зміну.'),
    own(['Ctrl/Cmd + Shift + Z', 'Ctrl/Cmd + Y'], 'Repeat the undone change.', 'Повторити скасовану зміну.'),
    own(['Enter'], 'Apply the link from its fields.', 'Застосувати посилання з його полів.', 'link'),
    own(['Escape'], 'Close the link fields without a change and return to the text.', 'Закрити поля посилання без змін і повернутися до тексту.', 'link'),
  ),
  'markdown-editor': rtlKeys(
    tab('Move between the formatting buttons, the view buttons and the text. Tab never types in the text.', 'Переходити між кнопками форматування, кнопками вигляду й текстом. Tab нічого не друкує в тексті.'),
    toolbarKeys,
    own(['Ctrl/Cmd + B', 'Ctrl/Cmd + I'], 'Mark the selected text as bold or italic.', 'Позначити виділений текст жирним або курсивом.'),
    own(['Ctrl/Cmd + K'], 'Turn the selected text into a link.', 'Перетворити виділений текст на посилання.'),
    pressFocused,
  ),
  'code-field': described(
    'Tab leaves the field unless the page lets it indent the code. Then Escape gives Tab back.',
    'Tab виходить із поля, якщо сторінка не дозволила йому робити відступи. Тоді Escape повертає Tab звичну дію.',
    keys(
      tab('Move between the code and the list of problems.', 'Переходити між кодом і списком проблем.'),
      own(['F8', 'Shift + F8'], 'Go to the next or previous problem in the code.', 'Перейти до наступної або попередньої проблеми в коді.'),
      own(['Tab', 'Shift + Tab'], 'Indent the line or take the indent away, when the page turns that on.', 'Додати відступ рядку або прибрати його, якщо сторінка це дозволила.', 'indent'),
      own(['Escape'], 'Stop indenting, so that the next Tab leaves the field.', 'Вимкнути відступи, щоб наступний Tab вийшов із поля.', 'indent'),
      press('Go to the focused problem.', 'Перейти до проблеми у фокусі.'),
    ),
  ),
  'form-wizard': rtlKeys(
    tab('Move between the steps, the fields and the buttons. All steps together are one stop.', 'Переходити між кроками, полями та кнопками. Усі кроки разом — одна зупинка.'),
    own(['ArrowLeft', 'ArrowRight', 'Home', 'End'], 'Move focus between the steps that can be opened.', 'Переходити між кроками, які можна відкрити.'),
    press('Open the focused step, or activate the focused button.', 'Відкрити крок у фокусі або натиснути кнопку у фокусі.'),
    browser(['Enter'], 'In a one-line field, do the same as the Next or Submit button.', 'В однорядковому полі — те саме, що кнопка переходу далі або надсилання.'),
  ),
  'tag-input': rtlKeys(
    tab('Move between the remove buttons of the tags and the field.', 'Переходити між кнопками вилучення позначок і полем.'),
    own(['Enter'], 'Add the typed tag. In an empty field, the browser submits the form.', 'Додати введену позначку. У порожньому полі браузер надсилає форму.'),
    own(['Backspace'], 'Remove the last tag when the field is empty.', 'Вилучити останню позначку, коли поле порожнє.'),
    own(['ArrowLeft'], 'Move from the start of the field to the last tag.', 'Перейти з початку поля до останньої позначки.'),
    own(['ArrowLeft', 'ArrowRight'], 'Move between the tags and back to the field.', 'Переходити між позначками й назад до поля.', 'tag'),
    own(['Backspace', 'Delete'], 'Remove the focused tag.', 'Вилучити позначку у фокусі.', 'tag'),
  ),
  'repeatable-rows': keys(
    tab('Move between the fields and the buttons of the rows.', 'Переходити між полями та кнопками рядків.'),
    press('Add, copy, move or remove a row with the focused button.', 'Додати, скопіювати, перемістити або вилучити рядок кнопкою у фокусі.'),
    submit,
  ),
  'cascading-select': described(
    'Each level is the native select element. The exact keys depend on the operating system.',
    'Кожен рівень — нативний елемент select. Точні клавіші залежать від операційної системи.',
    keys(
      tab('Move to the next list that can be used.', 'Перейти до наступного доступного списку.'),
      browser(['ArrowDown', 'ArrowUp'], 'Move between the options.', 'Переходити між варіантами.'),
    ),
  ),
  'password-field': keys(
    tab('Move between the field and the button that shows the password.', 'Переходити між полем і кнопкою показу пароля.'),
    press('Show or hide the password from its button.', 'Показати або сховати пароль його кнопкою.'),
    submit,
  ),
  'choice-cards': described(
    'The cards are native radio buttons, or checkboxes when several can be chosen.',
    'Картки — це нативні перемикачі-радіо або прапорці, якщо можна вибрати кілька.',
    keys(
      tab('Move to the cards. With one choice the whole group is one stop, with several each card is.', 'Перейти до карток. З одним вибором уся група — одна зупинка, з кількома — кожна картка.'),
      browser(['ArrowDown', 'ArrowRight'], 'Choose the next card when only one can be chosen.', 'Вибрати наступну картку, якщо можна вибрати лише одну.'),
      browser(['ArrowUp', 'ArrowLeft'], 'Choose the previous card when only one can be chosen.', 'Вибрати попередню картку, якщо можна вибрати лише одну.'),
      browser(['Space'], 'Choose the focused card, or clear it when several can be chosen.', 'Вибрати картку у фокусі або зняти вибір, якщо можна вибрати кілька.'),
    ),
  ),
  'survey-grid': keys(
    tab('Move to the next question. The answers of one question are one stop.', 'Перейти до наступного запитання. Відповіді одного запитання — одна зупинка.'),
    ...pickOption,
    browser(['Space'], 'Choose the focused answer.', 'Вибрати відповідь у фокусі.'),
  ),
  rating: keys(
    tab('Move to the stars, then to the clear button when it is shown. The stars are one stop.', 'Перейти до зірок, а потім до кнопки очищення, якщо її показано. Зірки — одна зупинка.'),
    ...pickOption,
    browser(['Space'], 'Choose the focused rating.', 'Вибрати оцінку у фокусі.'),
  ),
  'unit-field': keys(
    tab('Move between the number and its unit.', 'Переходити між числом та одиницею.'),
    browser(['ArrowDown', 'ArrowUp'], 'Change the unit in its list.', 'Змінити одиницю в її списку.'),
    submit,
  ),
  'ukrainian-name-field': textField,
  'address-field': textField,
  'consent-field': keys(
    tab('Move to the checkbox and to the links in the text.', 'Перейти до прапорця та посилань у тексті.'),
    browser(['Space'], 'Give or withdraw the consent.', 'Надати або відкликати згоду.'),
  ),
  'slug-field': keys(
    tab('Move between the field and its button.', 'Переходити між полем та його кнопкою.'),
    press('Make the address follow the title again from the button.', 'Знову створювати адресу із заголовка за допомогою кнопки.'),
    submit,
  ),
  'country-picker': catalogPicker,
  'language-picker': catalogPicker,
  'time-zone-picker': catalogPicker,
  'currency-picker': catalogPicker,
  'emoji-picker': rtlKeys(
    tab('Move between the search field, the skin tones, the categories and the emojis.', 'Переходити між полем пошуку, відтінками шкіри, категоріями та емодзі.'),
    own(['ArrowDown', 'ArrowUp'], 'Open the picker from its button.', 'Відкрити вибір із кнопки.', 'button'),
    own(['ArrowDown'], 'Move from the search field to the emojis.', 'Перейти з поля пошуку до емодзі.', 'search'),
    own(['Enter'], 'Choose the first emoji that was found.', 'Вибрати перший знайдений емодзі.', 'search'),
    own(['ArrowLeft', 'ArrowRight', 'Home', 'End'], 'Move between the categories and open the focused one.', 'Переходити між категоріями й відкривати категорію у фокусі.', 'category'),
    own(['ArrowLeft', 'ArrowRight'], 'Move to the previous or next emoji.', 'Перейти до попереднього або наступного емодзі.', 'grid'),
    own(['ArrowUp', 'ArrowDown'], 'Move to the emoji above or below.', 'Перейти до емодзі вище або нижче.', 'grid'),
    own(['Home', 'End'], 'Move to the first or last emoji of the row.', 'Перейти до першого або останнього емодзі рядка.', 'grid'),
    own(['Ctrl + Home', 'Ctrl + End'], 'Move to the first or last emoji.', 'Перейти до першого або останнього емодзі.', 'grid'),
    press('Choose the focused emoji, or activate the focused button.', 'Вибрати емодзі у фокусі або натиснути кнопку у фокусі.'),
    own(['Escape'], 'Close the picker and return to its button. A picker that is always open stays.', 'Закрити вибір і повернутися до кнопки. Вибір, що завжди відкритий, лишається.'),
  ),
  'mention-field': keys(
    own(['ArrowDown', 'ArrowUp'], 'Move to the next or previous person while the suggestions are open.', 'Перейти до наступної або попередньої людини, поки підказки відкрито.'),
    own(['Enter', 'Tab'], 'Mention the highlighted person. While the suggestions are closed, the keys keep their usual meaning.', 'Згадати підсвічену людину. Поки підказки закрито, клавіші мають звичну дію.'),
    own(['Escape'], 'Close the suggestions. The typed text stays.', 'Закрити підказки. Введений текст лишається.'),
    own(['Backspace', 'Delete'], 'Next to a mention, take the whole mention away.', 'Біля згадки — прибрати її цілком.'),
  ),
  'filter-builder': keys(
    tab('Move between the lists, the values and the buttons of the conditions.', 'Переходити між списками, значеннями та кнопками умов.'),
    browser(['ArrowDown', 'ArrowUp'], 'Change the focused list.', 'Змінити список у фокусі.'),
    press('Add or remove a condition, or choose how they are joined.', 'Додати чи вилучити умову або вибрати, як їх поєднано.'),
  ),

  // ── Layout ──
  stack: staticLayout,
  grid: staticLayout,
  container: staticLayout,
  divider: staticLayout,
  spacer: staticLayout,
  'aspect-ratio': staticLayout,
  'scroll-area': keys(
    tab('Move focus to the scrolling area.', 'Перейти до області прокручування.'),
    browser(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'], 'Scroll a little.', 'Трохи прокрутити.'),
    browser(['PageUp', 'PageDown', 'Home', 'End'], 'Scroll by a page, or to the start or end.', 'Прокрутити на сторінку або до початку чи кінця.'),
  ),

  // ── Data display ──
  card: described(
    'Takes focus only when the whole card can be pressed.',
    'Отримує фокус, лише якщо можна натиснути всю картку.',
    keys(
      tab('Move focus to the card, or to the controls inside it.', 'Перейти до картки або до елементів керування в ній.'),
      press('Activate the card.', 'Натиснути картку.'),
    ),
  ),
  avatar: staticDisplay,
  user: staticDisplay,
  badge: staticDisplay,
  chip: closable('Handles keys only when it has a close button.', 'Обробляє клавіші, лише якщо має кнопку закриття.'),
  code: staticDisplay,
  kbd: staticDisplay,
  snippet: copy,
  image: staticDisplay,
  tag: closable('Handles keys only when it has a remove button.', 'Обробляє клавіші, лише якщо має кнопку вилучення.'),
  counter: described(
    'The badge itself takes no focus. The number field of this example changes the count.',
    'Сам лічильник не отримує фокус. Число змінює числове поле цього прикладу.',
    keys(step),
  ),
  list: rtlKeys(
    ...listItems,
    own(['Enter', 'Space'], 'Select or activate the focused item.', 'Вибрати або активувати елемент у фокусі.'),
    typeahead,
    range,
    selectAll,
  ),
  'tree-view': rtlKeys(
    tab('Enter or leave the tree. The whole tree is one stop.', 'Увійти до дерева або вийти з нього. Усе дерево — одна зупинка.'),
    own(['ArrowDown', 'ArrowUp'], 'Move to the next or previous shown item.', 'Перейти до наступного або попереднього показаного елемента.'),
    own(['ArrowRight'], 'Open a closed branch, or move to its first item.', 'Розгорнути гілку або перейти до її першого елемента.'),
    own(['ArrowLeft'], 'Close an open branch, or move to its parent.', 'Згорнути гілку або перейти до батьківського елемента.'),
    own(['Home', 'End'], 'Move to the first or last shown item.', 'Перейти до першого або останнього показаного елемента.'),
    own(['Enter', 'Space'], 'Select or activate the focused item.', 'Вибрати або активувати елемент у фокусі.'),
    own(['*'], 'Open every branch on the same level.', 'Розгорнути всі гілки цього рівня.'),
    typeahead,
    range,
    selectAll,
  ),
  kanban: rtlKeys(
    tab('Enter or leave the board. All cards together are one stop.', 'Увійти до дошки або вийти з неї. Усі картки разом — одна зупинка.'),
    own(['ArrowUp', 'ArrowDown'], 'Move focus to the card above or below.', 'Перейти до картки вище або нижче.'),
    own(['ArrowLeft', 'ArrowRight'], 'Move focus to the previous or next column.', 'Перейти до попередньої або наступної колонки.'),
    own(['Home', 'End'], 'Move focus to the first or last card of the column.', 'Перейти до першої або останньої картки колонки.'),
    own(['Enter', 'Space'], 'Pick up the card.', 'Підняти картку.'),
    own(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'], 'Choose a new place for the picked-up card.', 'Вибрати нове місце для піднятої картки.', 'lifted'),
    own(['Enter', 'Space'], 'Drop the card in the chosen place.', 'Покласти картку на вибране місце.', 'lifted'),
    own(['Escape'], 'Return the card to its old place.', 'Повернути картку на попереднє місце.', 'lifted'),
    own(['ArrowDown', 'ArrowUp', 'Home', 'End'], 'Move between the items of the open “Move” menu.', 'Переходити між пунктами відкритого меню переміщення.', 'menu'),
    own(['Escape'], 'Close the “Move” menu.', 'Закрити меню переміщення.', 'menu'),
  ),
  table: keys(
    tab('Move between the sort buttons, the row checkboxes and the controls in cells.', 'Переходити між кнопками сортування, прапорцями рядків та елементами в клітинках.'),
    press('Sort by the focused column.', 'Сортувати за колонкою у фокусі.'),
    browser(['Space'], 'Select the row of the focused checkbox.', 'Вибрати рядок із прапорцем у фокусі.'),
  ),
  stat: staticDisplay,
  timeline: staticDisplay,
  'key-value': staticDisplay,
  carousel: rtlKeys(
    tab('Move between the pause button, the slides, the arrow buttons and the dots.', 'Переходити між кнопкою паузи, слайдами, кнопками-стрілками та крапками.'),
    own(['ArrowLeft', 'ArrowRight'], 'Show the previous or next slide while the slide area has focus.', 'Показати попередній або наступний слайд, коли область слайдів у фокусі.'),
    own(['Home', 'End'], 'Show the first or last slide while the slide area has focus.', 'Показати перший або останній слайд, коли область слайдів у фокусі.'),
    press('Activate the focused button.', 'Натиснути кнопку у фокусі.'),
  ),
  'diff-viewer': keys(
    tab('Move between the change buttons, the hidden lines and the scrolling area.', 'Переходити між кнопками змін, прихованими рядками та областю прокручування.'),
    press('Go to another change, or show the hidden lines.', 'Перейти до іншої зміни або показати приховані рядки.'),
  ),
  'line-chart': seriesChart,
  'bar-chart': seriesChart,
  'donut-chart': seriesChart,
  'area-chart': seriesChart,
  'combo-chart': seriesChart,
  'radar-chart': described(
    'The plot is one slider for the keyboard. The right arrow goes clockwise in every language.',
    'Для клавіатури графік — це один повзунок. Стрілка праворуч веде за годинниковою стрілкою в будь-якій мові.',
    keys(
      tab('Move focus to the plot.', 'Перейти до графіка.'),
      browser(['ArrowRight', 'ArrowLeft'], 'Move to the next or previous category.', 'Перейти до наступної або попередньої категорії.'),
      browser(['Home', 'End'], 'Move to the first or last category.', 'Перейти до першої або останньої категорії.'),
      hideValue,
    ),
  ),
  'sankey-chart': described(
    'The plot is always drawn from left to right, so the arrows never reverse. A zoomed chart moves along with the value that is read.',
    'Графік завжди намальований зліва направо, тому стрілки не змінюють напрямок. Збільшений графік рухається за значенням, яке читають.',
    keys(
      plotFocus,
      own(['ArrowRight'], 'Move from a node to its first flow, and from a flow to its target.', 'Перейти від вузла до його першого потоку, а від потоку до його кінця.'),
      own(['ArrowLeft'], 'Move from a node to its first incoming flow, and from a flow to its source.', 'Перейти від вузла до першого вхідного потоку, а від потоку до його початку.'),
      own(['ArrowUp', 'ArrowDown'], 'Move between the nodes of a column, or between the flows of one node.', 'Переходити між вузлами стовпця або між потоками одного вузла.'),
      own(['Home', 'End'], 'Move to the first node or the last flow.', 'Перейти до першого вузла або останнього потоку.'),
      ...zoomKeys('Shift + ArrowUp', 'Shift + ArrowDown'),
      hideValue,
    ),
  ),
  'candlestick-chart': described(
    'The plot is one slider for the keyboard. It is always drawn from left to right, so the arrows never reverse.',
    'Для клавіатури графік — це один повзунок. Він завжди намальований зліва направо, тому стрілки не змінюють напрямок.',
    keys(
      ...seriesChart.bindings.filter(({ keys: names }) => !names.includes('Escape')),
      ...zoomKeys(),
      hideValue,
    ),
  ),
  'sunburst-chart': described(
    'The rings run clockwise in every language.',
    'Кільця йдуть за годинниковою стрілкою в будь-якій мові.',
    keys(
      plotFocus,
      own(['ArrowRight', 'ArrowLeft'], 'Move to the next or previous part of the ring.', 'Перейти до наступної або попередньої частини кільця.'),
      own(['ArrowDown', 'ArrowUp'], 'Move to the first part inside this one, or back to the part around it.', 'Перейти до першої вкладеної частини або назад до тієї, що її містить.'),
      own(['Home', 'End'], 'Move to the first or last part of the ring.', 'Перейти до першої або останньої частини кільця.'),
      own(['Ctrl + Home', 'Ctrl + End'], 'Move to the first or last part of the chart.', 'Перейти до першої або останньої частини діаграми.'),
      hideValue,
    ),
  ),
  'small-multiples': described(
    'Each small chart is its own slider. It is always drawn from left to right, so the arrows never reverse.',
    'Кожен малий графік — окремий повзунок. Він завжди намальований зліва направо, тому стрілки не змінюють напрямок.',
    keys(
      tab('Move to the next small chart.', 'Перейти до наступного малого графіка.'),
      ...seriesChart.bindings.slice(1),
    ),
  ),
  'chart-colorblind': seriesChart,
  'qr-code': nonInteractive(
    'A picture with a spoken name. Only the optional download link takes focus.',
    'Зображення з озвученою назвою. Фокус отримує лише необов’язкове посилання для завантаження.',
  ),
  'image-gallery': rtlKeys(
    tab('Move between the pictures, or between the buttons of the open viewer.', 'Переходити між зображеннями або між кнопками відкритого перегляду.'),
    press('Open the focused picture, or activate the focused button.', 'Відкрити зображення у фокусі або натиснути кнопку у фокусі.'),
    own(['ArrowLeft', 'ArrowRight'], 'Show the previous or next picture.', 'Показати попереднє або наступне зображення.', 'viewer'),
    own(['Home', 'End'], 'Show the first or last picture.', 'Показати перше або останнє зображення.', 'viewer'),
    own(['+', '=', '-'], 'Zoom in or out.', 'Збільшити або зменшити масштаб.', 'viewer'),
    own(['0'], 'Return to the normal size.', 'Повернути звичайний розмір.', 'viewer'),
    own(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'], 'Move across an enlarged picture.', 'Рухатися збільшеним зображенням.', 'enlarged'),
    browser(['Escape'], 'Close the viewer and return to the picture.', 'Закрити перегляд і повернутися до зображення.'),
  ),
  'image-compare': rtlKeys(
    tab('Move focus to the divider.', 'Перейти до роздільника.'),
    own(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'], 'Move the divider by one step.', 'Посунути роздільник на один крок.'),
    own(['Shift + ArrowLeft', 'Shift + ArrowRight'], 'Move the divider by ten steps.', 'Посунути роздільник на десять кроків.'),
    own(['PageUp', 'PageDown'], 'Move the divider by a larger step.', 'Посунути роздільник на більший крок.'),
    own(['Home', 'End'], 'Move the divider to the start or the end.', 'Посунути роздільник на початок або в кінець.'),
  ),
  'audio-player': player(
    own(['J', 'L'], 'Skip back or forward by the time on the buttons.', 'Перейти назад або вперед на час, указаний на кнопках.'),
  ),
  'video-player': player(
    own(['C'], 'Turn the captions on or off.', 'Увімкнути або вимкнути субтитри.'),
    own(['F'], 'Enter or leave full screen.', 'Увімкнути або вимкнути повний екран.'),
  ),
  icons: nonInteractive(
    'An icon is a picture. It takes no focus and handles no keys. The button or link around it does.',
    'Іконка — це зображення. Вона не отримує фокус і не обробляє клавіш. Це робить кнопка чи посилання навколо неї.',
  ),
  'chat-message': keys(
    tab('Move between the links and buttons of the messages.', 'Переходити між посиланнями та кнопками повідомлень.'),
    press('Open the focused link or activate the focused button.', 'Відкрити посилання або натиснути кнопку у фокусі.'),
  ),
  sparkline: nonInteractive(
    'A small picture of a trend. It takes no focus, and its text summary is read by screen readers.',
    'Маленьке зображення тенденції. Воно не отримує фокус, а його текстовий опис читають програми екранного доступу.',
  ),
  heatmap: keys(
    plotFocus,
    own(['ArrowLeft', 'ArrowRight'], 'Move to the cell on the left or right.', 'Перейти до клітинки ліворуч або праворуч.'),
    own(['ArrowUp', 'ArrowDown'], 'Move to the row above or below.', 'Перейти до рядка вище або нижче.'),
    own(['Home', 'End'], 'Move to the first or last cell of the row.', 'Перейти до першої або останньої клітинки рядка.'),
    own(['Ctrl + Home', 'Ctrl + End'], 'Move to the first or last cell of the map.', 'Перейти до першої або останньої клітинки карти.'),
    own(['PageUp', 'PageDown'], 'Move to the first or last row.', 'Перейти до першого або останнього рядка.'),
    hideValue,
  ),
  'calendar-heatmap': keys(
    plotFocus,
    own(['ArrowLeft', 'ArrowRight'], 'Move to the previous or next week.', 'Перейти до попереднього або наступного тижня.'),
    own(['ArrowUp', 'ArrowDown'], 'Move to the previous or next day.', 'Перейти до попереднього або наступного дня.'),
    own(['Home', 'End'], 'Move to the first or last day of the week.', 'Перейти до першого або останнього дня тижня.'),
    own(['Ctrl + Home', 'Ctrl + End'], 'Move to the first or last day of the map.', 'Перейти до першого або останнього дня карти.'),
    own(['PageUp', 'PageDown'], 'Move to the previous or next month.', 'Перейти до попереднього або наступного місяця.'),
    hideValue,
  ),
  'file-viewer': keys(
    tab('Move between the buttons and the page area.', 'Переходити між кнопками та областю сторінки.'),
    own(['+', '=', '-'], 'Zoom in or out while the page area has focus.', 'Збільшити або зменшити масштаб, коли область сторінки у фокусі.'),
    own(['0'], 'Return to the normal size.', 'Повернути звичайний розмір.'),
    browser(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'], 'Scroll a zoomed page.', 'Прокрутити збільшену сторінку.'),
  ),

  histogram: sliderChart(...zoomKeys()),
  'live-chart': sliderChart(...zoomKeys()),
  'interactive-chart': sliderChart(...zoomKeys()),
  gauge: described(
    'The arrows go through the value and the zones of the scale. They never reverse.',
    'Стрілки переходять від значення до зон шкали. Вони не змінюють напрямок.',
    keys(...seriesChart.bindings, chartButtons),
  ),
  'scatter-chart': planChart(
    own(['ArrowLeft', 'ArrowRight'], 'Move to the previous or next point.', 'Перейти до попередньої або наступної точки.'),
    own(['ArrowUp', 'ArrowDown'], 'Move to the nearest point with a higher or lower value.', 'Перейти до найближчої точки з більшим або меншим значенням.'),
    own(['Home', 'End'], 'Move to the first or last point.', 'Перейти до першої або останньої точки.'),
    ...zoomKeys('Shift + ArrowUp', 'Shift + ArrowDown'),
  ),
  'funnel-chart': planChart(
    own(['ArrowUp', 'ArrowLeft'], 'Move to the previous stage.', 'Перейти до попереднього етапу.'),
    own(['ArrowDown', 'ArrowRight'], 'Move to the next stage.', 'Перейти до наступного етапу.'),
    own(['Home', 'End'], 'Move to the first or last stage.', 'Перейти до першого або останнього етапу.'),
  ),
  treemap: planChart(
    own(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'], 'Move to the nearest tile in that direction.', 'Перейти до найближчої плитки в цьому напрямку.'),
    own(['Home', 'End'], 'Move to the first or last tile.', 'Перейти до першої або останньої плитки.'),
    ...zoomKeys('Shift + ArrowUp', 'Shift + ArrowDown'),
  ),
  'chart-zoom': described(
    'These keys work in every chart that turns zoom on. The keys that read the values are on the page of each chart.',
    'Ці клавіші працюють у кожному графіку з увімкненим масштабуванням. Клавіші для перегляду значень описано на сторінці кожного графіка.',
    keys(
      plotFocus,
      ...zoomKeys('Shift + ArrowUp', 'Shift + ArrowDown'),
      own(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'], 'Move between the values of the scatter chart of this demo.', 'Переходити між значеннями точкового графіка цієї демонстрації.'),
      hideValue,
      chartButtons,
    ),
  ),
  'chart-export': described(
    'The helpers have no keys. The chart of this demo is a FunnelChart and uses the keys listed here.',
    'Ці функції не мають клавіш. Графік цієї демонстрації — FunnelChart, він використовує описані тут клавіші.',
    planChart(
      own(['ArrowUp', 'ArrowLeft'], 'Move to the previous stage.', 'Перейти до попереднього етапу.'),
      own(['ArrowDown', 'ArrowRight'], 'Move to the next stage.', 'Перейти до наступного етапу.'),
      own(['Home', 'End'], 'Move to the first or last stage.', 'Перейти до першого або останнього етапу.'),
    ),
  ),
  'relative-time': keys(
    tab('Move focus to the time. The exact date appears.', 'Перейти до часу. З’явиться точна дата.'),
    own(['Escape'], 'Hide the exact date. Focus stays.', 'Сховати точну дату. Фокус лишається.'),
  ),
  countdown: staticDisplay,
  'count-up': staticDisplay,
  meter: staticDisplay,
  'status-dot': staticDisplay,
  watermark: staticDisplay,
  'reaction-bar': rtlKeys(
    tab('Move between the reactions and the button that adds one.', 'Переходити між реакціями та кнопкою додавання.'),
    press('Add or remove the focused reaction, or open the choice of reactions.', 'Додати або прибрати реакцію у фокусі чи відкрити вибір реакцій.'),
    own(['ArrowLeft', 'ArrowRight', 'Home', 'End'], 'Move between the reactions.', 'Переходити між реакціями.'),
    own(['ArrowLeft', 'ArrowRight', 'Home', 'End'], 'Move between the reactions that can be added.', 'Переходити між реакціями, які можна додати.', 'picker'),
    own(['Escape'], 'Close the choice of reactions and return to its button.', 'Закрити вибір реакцій і повернутися до його кнопки.', 'picker'),
    own(['Escape'], 'Hide the names of the people who reacted.', 'Сховати імена людей, які відреагували.'),
  ),
  'result-page': closable('Handles keys only when it has buttons or links.', 'Обробляє клавіші, лише якщо має кнопки або посилання.'),
  'error-page': closable('Handles keys only when it has buttons or links.', 'Обробляє клавіші, лише якщо має кнопки або посилання.'),
  'settings-list': described(
    'The list handles no keys. The controls in its rows do.',
    'Список не обробляє клавіш. Це роблять елементи в його рядках.',
    keys(
      tab('Move between the controls of the rows.', 'Переходити між елементами рядків.'),
      browser(['Space'], 'Turn the focused switch on or off.', 'Увімкнути або вимкнути перемикач у фокусі.'),
    ),
  ),
  'org-chart': rtlKeys(
    tab('Move between the search field, the buttons and the chart. All people together are one stop.', 'Переходити між полем пошуку, кнопками та схемою. Усі люди разом — одна зупинка.'),
    own(['ArrowDown', 'ArrowUp'], 'Move to the next or previous shown person.', 'Перейти до наступної або попередньої показаної людини.'),
    own(['ArrowRight'], 'Show the hidden reports, or move to the first of them.', 'Показати приховану команду або перейти до її першої людини.'),
    own(['ArrowLeft'], 'Hide the reports, or move to the manager.', 'Сховати команду або перейти до керівника.'),
    own(['Home', 'End'], 'Move to the first or last shown person.', 'Перейти до першої або останньої показаної людини.'),
    own(['Enter', 'Space'], 'Choose the focused person.', 'Вибрати людину у фокусі.'),
    own(['*'], 'Show the reports of everyone on the same level.', 'Показати команди всіх людей цього рівня.'),
    typeahead,
  ),
  'flow-diagram': rtlKeys(
    tab('Move to the steps, then to the links between them. All steps together are one stop.', 'Перейти до кроків, а потім до зв’язків між ними. Усі кроки разом — одна зупинка.'),
    own(['ArrowLeft', 'ArrowRight'], 'Follow the line to the previous or next step. A vertical diagram uses the up and down arrows.', 'Перейти лінією до попереднього або наступного кроку. Вертикальна схема використовує стрілки вгору та вниз.'),
    own(['ArrowUp', 'ArrowDown'], 'Move to another step of the same stage. A vertical diagram uses the left and right arrows.', 'Перейти до іншого кроку того самого етапу. Вертикальна схема використовує стрілки вліво та вправо.'),
    own(['Home', 'End'], 'Move to the first or last step.', 'Перейти до першого або останнього кроку.'),
    press('Choose the focused step, or follow the focused link.', 'Вибрати крок у фокусі або перейти за зв’язком у фокусі.'),
  ),
  'comparison-table': keys(
    tab('Move between the buttons and the table.', 'Переходити між кнопками й таблицею.'),
    scrollArea,
    press('Show only the differences, open or close a group, or choose a plan.', 'Показати лише відмінності, розгорнути чи згорнути групу або вибрати варіант.'),
  ),
  'pivot-table': keys(
    tab('Move between the list of calculations, the table and its buttons.', 'Переходити між списком обчислень, таблицею та її кнопками.'),
    scrollArea,
    press('Sort by the focused column, or open or close the focused row.', 'Сортувати за колонкою у фокусі або розгорнути чи згорнути рядок у фокусі.'),
  ),
  'comment-thread': keys(
    tab('Move between the buttons of the comments and the text field.', 'Переходити між кнопками коментарів і текстовим полем.'),
    own(['Ctrl/Cmd + Enter'], 'Send the comment or the reply from its text field.', 'Надіслати коментар або відповідь із текстового поля.'),
    browser(['Enter'], 'Start a new line in the text field.', 'Почати новий рядок у текстовому полі.'),
    own(['Escape'], 'Close the reply field.', 'Закрити поле відповіді.'),
    pressFocused,
  ),
  'activity-feed': keys(
    tab('Move between the filters and the buttons of the list.', 'Переходити між фільтрами та кнопками списку.'),
    press('Choose the focused filter, or open the focused group.', 'Вибрати фільтр у фокусі або розгорнути групу у фокусі.'),
  ),
  'seat-map': rtlKeys(
    tab('Move between the zoom buttons and the seats. All seats together are one stop.', 'Переходити між кнопками масштабу та місцями. Усі місця разом — одна зупинка.'),
    own(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'], 'Move to the nearest seat in that direction.', 'Перейти до найближчого місця в цьому напрямку.'),
    own(['Home', 'End'], 'Move to the first or last seat.', 'Перейти до першого або останнього місця.'),
    own(['+', '=', '-'], 'Zoom in or out.', 'Збільшити або зменшити масштаб.'),
    own(['0'], 'Return to the normal size.', 'Повернути звичайний розмір.'),
    press('Choose the focused seat or clear the choice.', 'Вибрати місце у фокусі або зняти вибір.'),
  ),
  'json-viewer': rtlKeys(
    tab('Move between the search field, the buttons and the data. All data together is one stop.', 'Переходити між полем пошуку, кнопками та даними. Усі дані разом — одна зупинка.'),
    own(['ArrowDown', 'ArrowUp'], 'Move to the next or previous shown line.', 'Перейти до наступного або попереднього показаного рядка.'),
    own(['ArrowRight'], 'Open a closed part, or move to its first line.', 'Розгорнути частину або перейти до її першого рядка.'),
    own(['ArrowLeft'], 'Close an open part, or move to the part around it.', 'Згорнути частину або перейти до частини, що її містить.'),
    own(['Home', 'End'], 'Move to the first or last shown line.', 'Перейти до першого або останнього показаного рядка.'),
    own(['Enter', 'Space'], 'Open or close the focused part.', 'Розгорнути або згорнути частину у фокусі.'),
    own(['*'], 'Open every part on the same level.', 'Розгорнути всі частини цього рівня.'),
    own(['A–Z'], 'Go to the next name that starts with the typed letters.', 'Перейти до наступної назви, що починається з введених літер.'),
  ),
  'log-viewer': keys(
    tab('Move between the level buttons, the search field and the log.', 'Переходити між кнопками рівнів, полем пошуку та журналом.'),
    scrollArea,
    press('Show or hide a level, or open the details of a line.', 'Показати чи сховати рівень або відкрити подробиці рядка.'),
  ),
  'code-block': keys(
    tab('Move between the copy button and the code.', 'Переходити між кнопкою копіювання та кодом.'),
    scrollArea,
    press('Copy the code. The result is announced.', 'Скопіювати код. Результат буде оголошено.'),
  ),
  'markdown-viewer': described(
    'The text handles no keys. Its links, copy buttons, wide tables and code blocks take focus.',
    'Текст не обробляє клавіш. Фокус отримують його посилання, кнопки копіювання, широкі таблиці та блоки коду.',
    keys(
      tab('Move between the links, the buttons and the scrolling areas.', 'Переходити між посиланнями, кнопками та областями прокручування.'),
      scrollArea,
      follow,
      press('Copy the code from the focused button.', 'Скопіювати код кнопкою у фокусі.'),
    ),
  ),
  'formula-viewer': keys(
    tab('Move between the formulas on their own line and the copy buttons.', 'Переходити між формулами в окремому рядку та кнопками копіювання.'),
    browser(['ArrowLeft', 'ArrowRight'], 'Scroll the focused formula when it does not fit.', 'Прокрутити формулу у фокусі, якщо вона не вміщується.'),
    press('Copy the formula from the focused button.', 'Скопіювати формулу кнопкою у фокусі.'),
  ),
  'expandable-text': keys(
    tab('Move focus to the button.', 'Перейти до кнопки.'),
    press('Show the whole text or a part of it.', 'Показати весь текст або його частину.'),
  ),
  'event-calendar': described(
    'These are the keys of the week and day views. In the month view the up and down arrows go on to the next day of the column.',
    'Тут описано клавіші вигляду тижня та дня. У вигляді місяця стрілки вгору та вниз переходять далі до наступного дня колонки.',
    rtlKeys(
      scheduleTab,
      own(['ArrowDown', 'ArrowUp'], 'Move to the next or previous event of the day.', 'Перейти до наступної або попередньої події дня.'),
      own(['ArrowLeft', 'ArrowRight'], 'Move to the previous or next day.', 'Перейти до попереднього або наступного дня.'),
      own(['Home', 'End'], 'Move to the name or to the last event of the day.', 'Перейти до назви або останньої події дня.'),
      ...scheduleMoves([
        own(['ArrowLeft', 'ArrowRight'], 'Move the picked-up event to the previous or next day.', 'Перенести підняту подію на попередній або наступний день.', 'lifted'),
        own(['ArrowUp', 'ArrowDown'], 'Move the picked-up event earlier or later. An event for the whole day keeps its time.', 'Перенести підняту подію на раніше або пізніше. Подія на весь день не змінює часу.', 'lifted'),
        own(['Shift + ArrowUp', 'Shift + ArrowDown'], 'Make the picked-up event shorter or longer.', 'Скоротити або подовжити підняту подію.', 'lifted'),
      ]),
    ),
  ),
  timetable: rtlKeys(
    scheduleTab,
    own(['ArrowDown', 'ArrowUp'], 'Move to the next or previous lesson of the day.', 'Перейти до наступного або попереднього заняття дня.'),
    own(['ArrowLeft', 'ArrowRight'], 'Move to the previous or next day that has lessons.', 'Перейти до попереднього або наступного дня, що має заняття.'),
    own(['Home', 'End'], 'Move to the first or last lesson of the day.', 'Перейти до першого або останнього заняття дня.'),
    ...scheduleMoves([
      own(['ArrowLeft', 'ArrowRight'], 'Choose the previous or next day for the picked-up lesson.', 'Вибрати попередній або наступний день для піднятого заняття.', 'lifted'),
      own(['ArrowUp', 'ArrowDown'], 'Choose an earlier or later lesson time.', 'Вибрати ранішу або пізнішу пару.', 'lifted'),
    ]),
  ),
  'agenda-list': rtlKeys(
    tab('Move between the event in focus and its two move buttons. The other events are not Tab stops.', 'Переходити між подією у фокусі та її двома кнопками переміщення. Інші події не є зупинками Tab.'),
    own(['ArrowDown', 'ArrowUp'], 'Move to the next or previous event, also across days.', 'Перейти до наступної або попередньої події, зокрема іншого дня.'),
    own(['ArrowLeft', 'ArrowRight'], 'Move to the previous or next day.', 'Перейти до попереднього або наступного дня.'),
    own(['Home', 'End'], 'Move to the first or last event of the day.', 'Перейти до першої або останньої події дня.'),
    press('Open the focused event, or move it by a day from its buttons.', 'Відкрити подію у фокусі або перенести її на день кнопками.'),
  ),
  'gantt-chart': rtlKeys(
    scheduleTab,
    own(['ArrowDown', 'ArrowUp'], 'Move to the next or previous task.', 'Перейти до наступного або попереднього завдання.'),
    own(['Home', 'End'], 'Move to the first or last task.', 'Перейти до першого або останнього завдання.'),
    ...scheduleMoves([
      own(['ArrowLeft', 'ArrowRight'], 'Move the picked-up task a day earlier or later.', 'Перенести підняте завдання на день раніше або пізніше.', 'lifted'),
      own(['Shift + ArrowLeft', 'Shift + ArrowRight'], 'Make the picked-up task a day shorter or longer.', 'Скоротити або подовжити підняте завдання на день.', 'lifted'),
    ]),
  ),
  'resource-planner': rtlKeys(
    scheduleTab,
    own(['ArrowLeft', 'ArrowRight'], 'Move to the previous or next booking of the same row.', 'Перейти до попереднього або наступного бронювання того самого рядка.'),
    own(['ArrowUp', 'ArrowDown'], 'Move to the row above or below that has bookings.', 'Перейти до рядка вище або нижче, що має бронювання.'),
    own(['Home', 'End'], 'Move to the first or last booking of the row.', 'Перейти до першого або останнього бронювання рядка.'),
    ...scheduleMoves([
      own(['ArrowLeft', 'ArrowRight'], 'Move the picked-up booking earlier or later.', 'Перенести підняте бронювання на раніше або пізніше.', 'lifted'),
      own(['ArrowUp', 'ArrowDown'], 'Give the picked-up booking to the person or room above or below.', 'Передати підняте бронювання людині або аудиторії вище чи нижче.', 'lifted'),
    ]),
  ),
  'list-benchmark': described(
    'A page that measures speed. The lists that it draws use the keys of their own pages.',
    'Сторінка для вимірювання швидкості. Намальовані нею списки використовують клавіші з їхніх сторінок.',
    buttonsInside,
  ),

  // ── Feedback ──
  alert: closable('Handles keys only when it has buttons.', 'Обробляє клавіші, лише якщо має кнопки.'),
  toast: described(
    'A message with focus inside does not close by itself.',
    'Повідомлення з фокусом усередині не закривається саме.',
    keys(
      tab('Move focus to the action or close button.', 'Перейти до кнопки дії або закриття.'),
      press('Activate the focused button.', 'Натиснути кнопку у фокусі.'),
    ),
  ),
  progress: staticFeedback,
  spinner: staticFeedback,
  'progress-circle': staticFeedback,
  skeleton: staticFeedback,
  banner: closable('Handles keys only when it has buttons or links.', 'Обробляє клавіші, лише якщо має кнопки або посилання.'),
  'empty-state': staticDisplay,

  // ── Navigation ──
  tabs: rtlKeys(
    tab('Move focus to the open tab, then into its panel.', 'Перейти до відкритої вкладки, а потім до її вмісту.'),
    own(['ArrowLeft', 'ArrowRight'], 'Move to the previous or next tab and open it.', 'Перейти до попередньої або наступної вкладки й відкрити її.'),
    own(['Home', 'End'], 'Move to the first or last tab and open it.', 'Перейти до першої або останньої вкладки й відкрити її.'),
  ),
  accordion: keys(
    tab('Move between the headers and the open content.', 'Переходити між заголовками та відкритим вмістом.'),
    press('Open or close the focused item.', 'Відкрити або закрити елемент у фокусі.'),
    own(['ArrowDown', 'ArrowUp'], 'Move to the next or previous header (Web Components and Remix).', 'Перейти до наступного або попереднього заголовка (Web Components і Remix).'),
    own(['Home', 'End'], 'Move to the first or last header (Web Components and Remix).', 'Перейти до першого або останнього заголовка (Web Components і Remix).'),
  ),
  breadcrumb: keys(
    tab('Move between the links and the button of the collapsed steps.', 'Переходити між посиланнями та кнопкою згорнутих кроків.'),
    follow,
    own(['ArrowDown', 'ArrowUp'], 'Open the menu of the collapsed steps from its button.', 'Відкрити меню згорнутих кроків з його кнопки.', 'button'),
    own(['ArrowDown', 'ArrowUp'], 'Move to the next or previous step and wrap around at the ends.', 'Перейти до наступного або попереднього кроку, з переходом по колу.', 'menu'),
    own(['Home', 'End'], 'Move to the first or last step in the menu.', 'Перейти до першого або останнього кроку в меню.', 'menu'),
    own(['Escape'], 'Close the menu and return to its button.', 'Закрити меню й повернутися до його кнопки.', 'menu'),
    own(['Tab'], 'Close the menu and move on.', 'Закрити меню й перейти далі.', 'menu'),
  ),
  navbar: keys(
    tab('Move between the links and buttons of the bar.', 'Переходити між посиланнями та кнопками панелі.'),
    press('Open a link, or open and close the menu.', 'Відкрити посилання або відкрити чи закрити меню.'),
    own(['Escape'], 'Close the open menu (Web Components).', 'Закрити відкрите меню (Web Components).'),
  ),
  link: keys(tab('Move focus to the link.', 'Перейти до посилання.'), follow),
  menu: keys(
    ...listItems,
    own(['Enter', 'Space'], 'Activate the focused item.', 'Активувати пункт у фокусі.'),
    own(['Escape'], 'Ask the page to close the menu.', 'Попросити сторінку закрити меню.'),
    typeahead,
    range,
    selectAll,
  ),
  pagination: rtlKeys(
    tab('Move between the page buttons.', 'Переходити між кнопками сторінок.'),
    own(['ArrowLeft', 'ArrowRight'], 'Open the previous or next page.', 'Відкрити попередню або наступну сторінку.'),
    own(['Home', 'End'], 'Open the first or last page.', 'Відкрити першу або останню сторінку.'),
    press('Open the focused page.', 'Відкрити сторінку у фокусі.'),
  ),
  stepper: rtlKeys(
    tab('Enter or leave the steps. All steps together are one stop.', 'Увійти до кроків або вийти з них. Усі кроки разом — одна зупинка.'),
    own(['ArrowLeft', 'ArrowRight'], 'Open the previous or next step. A vertical stepper uses the up and down arrows.', 'Відкрити попередній або наступний крок. Вертикальний варіант використовує стрілки вгору та вниз.'),
    own(['Home', 'End'], 'Open the first or last step.', 'Відкрити перший або останній крок.'),
    press('Open the focused step.', 'Відкрити крок у фокусі.'),
  ),
  'nav-link': keys(tab('Move focus to the link.', 'Перейти до посилання.'), follow),
  'sidebar-nav': keys(
    tab('Move between the groups and links.', 'Переходити між групами та посиланнями.'),
    press('Open or close a group, or open a link.', 'Відкрити або закрити групу чи відкрити посилання.'),
  ),

  'app-frame': described(
    'On a wide screen the frame handles no keys. The bottom links of this demo use the keys listed on the BottomNav page.',
    'На широкому екрані каркас не обробляє клавіш. Нижні посилання цієї демонстрації використовують клавіші зі сторінки BottomNav.',
    rtlKeys(
      tab('Move through the page. The first stop is the link that skips to the content.', 'Переходити сторінкою. Перша зупинка — посилання для переходу до вмісту.'),
      follow,
      own(['Tab', 'Shift + Tab'], 'Stay inside the open menu of a phone.', 'Лишатися у відкритому меню телефона.', 'menu'),
      own(['Escape'], 'Close the open menu of a phone and return to its button.', 'Закрити відкрите меню телефона й повернутися до його кнопки.', 'menu'),
      own(['ArrowLeft', 'ArrowRight', 'Home', 'End'], 'Move focus between the bottom links.', 'Переходити між нижніми посиланнями.'),
    ),
  ),
  'bottom-nav': rtlKeys(
    tab('Move between the links.', 'Переходити між посиланнями.'),
    own(['ArrowLeft', 'ArrowRight'], 'Move focus to the previous or next link and wrap around at the ends.', 'Перейти до попереднього або наступного посилання, з переходом по колу.'),
    own(['Home', 'End'], 'Move focus to the first or last link.', 'Перейти до першого або останнього посилання.'),
    follow,
  ),
  'tab-bar': rtlKeys(
    tab('Move between the open tab and the buttons after the tabs.', 'Переходити між відкритою вкладкою та кнопками після вкладок.'),
    own(['ArrowLeft', 'ArrowRight', 'Home', 'End'], 'Move between the visible tabs and open the focused one. A tab that is a link waits for Enter.', 'Переходити між видимими вкладками й відкривати вкладку у фокусі. Вкладка-посилання чекає на Enter.'),
    own(['Delete', 'Backspace'], 'Close the focused tab, when it can be closed.', 'Закрити вкладку у фокусі, якщо її можна закрити.'),
    own(['Alt + ArrowLeft', 'Alt + ArrowRight'], 'Move the focused tab to another place, when the order can change.', 'Перемістити вкладку у фокусі, якщо порядок можна змінювати.'),
    own(['ArrowDown', 'ArrowUp'], 'Open the menu of the other tabs on its first or last item.', 'Відкрити меню решти вкладок на першому або останньому пункті.', 'button'),
    own(['ArrowDown', 'ArrowUp'], 'Move to the next or previous item and wrap around at the ends.', 'Перейти до наступного або попереднього пункту, з переходом по колу.', 'menu'),
    own(['Home', 'End'], 'Move to the first or last item.', 'Перейти до першого або останнього пункту.', 'menu'),
    own(['Delete', 'Backspace'], 'Close the tab of the focused item.', 'Закрити вкладку пункту у фокусі.', 'menu'),
    own(['Escape'], 'Close the menu and return to its button.', 'Закрити меню й повернутися до його кнопки.', 'menu'),
    own(['Tab'], 'Close the menu and move on.', 'Закрити меню й перейти далі.', 'menu'),
    press('Open the focused item, or activate the focused button.', 'Відкрити пункт у фокусі або натиснути кнопку у фокусі.'),
  ),
  'table-of-contents': keys(
    tab('Move between the links.', 'Переходити між посиланнями.'),
    browser(['Enter'], 'Go to the section of the focused link.', 'Перейти до розділу посилання у фокусі.'),
  ),
  'page-header': keys(
    tab('Move between the links and buttons of the header.', 'Переходити між посиланнями та кнопками шапки.'),
    follow,
    pressFocused,
  ),
  'account-switcher': keys(
    press('Open or close the list from its button, or choose the focused account.', 'Відкрити або закрити список його кнопкою чи вибрати обліковий запис у фокусі.'),
    own(['ArrowDown', 'ArrowUp'], 'Open the list from its button.', 'Відкрити список із його кнопки.', 'button'),
    own(['ArrowDown'], 'Move from the search field to the first account.', 'Перейти з поля пошуку до першого облікового запису.', 'search'),
    own(['ArrowDown', 'ArrowUp'], 'Move to the next or previous item and wrap around at the ends.', 'Перейти до наступного або попереднього пункту, з переходом по колу.', 'list'),
    own(['Home', 'End'], 'Move to the first or last item.', 'Перейти до першого або останнього пункту.', 'list'),
    own(['Escape'], 'Close the list and return to its button.', 'Закрити список і повернутися до його кнопки.'),
    tab('Move through the list. It closes when focus leaves it.', 'Переходити списком. Він закривається, коли фокус виходить із нього.'),
  ),
  'navigation-progress': staticFeedback,
  'mega-menu': rtlKeys(
    tab('Move through the bar and the links of the open panel. The panel closes when focus leaves the menu.', 'Переходити рядком і посиланнями відкритої панелі. Панель закривається, коли фокус виходить із меню.'),
    press('Open or close the panel of the focused button, or open a link.', 'Відкрити або закрити панель кнопки у фокусі чи відкрити посилання.'),
    own(['ArrowLeft', 'ArrowRight'], 'Move to the previous or next item of the bar. An open panel follows.', 'Перейти до попереднього або наступного пункту рядка. Відкрита панель змінюється разом із ним.'),
    own(['Home', 'End'], 'Move to the first or last item of the bar.', 'Перейти до першого або останнього пункту рядка.'),
    own(['ArrowDown'], 'Open the panel and move to its first link.', 'Відкрити панель і перейти до її першого посилання.'),
    own(['Escape'], 'Close the panel and return to its button.', 'Закрити панель і повернутися до її кнопки.'),
  ),
  'help-panel': keys(
    tab('Move between the search field, the buttons, the articles and the links.', 'Переходити між полем пошуку, кнопками, статтями та посиланнями.'),
    press('Open or close the focused article, or activate the focused button.', 'Розгорнути або згорнути статтю у фокусі чи натиснути кнопку.'),
    own(['Escape'], 'Close the panel while focus is inside it.', 'Закрити панель, поки фокус усередині неї.'),
  ),

  // ── Overlays ──
  modal: dialog,
  drawer: dialog,
  'alert-dialog': keys(
    dialogTab,
    own(
      ['Escape'],
      'Nothing by default: the person has to choose a button. Closes the dialog only when the page turns that on.',
      'Типово нічого: людина має вибрати кнопку. Закриває діалог, лише якщо сторінка це дозволила.',
    ),
  ),
  'command-palette': described(
    'The page chooses a shortcut that opens the palette. There is none by default.',
    'Сторінка сама вибирає скорочення, яке відкриває палітру. Типово його немає.',
    keys(
      own(['ArrowDown', 'ArrowUp'], 'Move to the next or previous command and wrap around at the ends.', 'Перейти до наступної або попередньої команди, з переходом по колу.'),
      own(['PageDown', 'PageUp'], 'Move ten commands down or up.', 'Перейти на десять команд нижче або вище.'),
      own(['Home', 'End'], 'Move to the first or last command.', 'Перейти до першої або останньої команди.'),
      own(['Enter'], 'Run the highlighted command, or open its page of commands.', 'Виконати підсвічену команду або відкрити її сторінку команд.'),
      own(['Shift + Enter'], 'Add the highlighted command to the favourites, or remove it, when favourites are on.', 'Додати підсвічену команду до обраних або прибрати, якщо обране увімкнено.'),
      own(['Backspace'], 'Go back one page while the search is empty. Escape does the same at any time.', 'Повернутися на сторінку назад, коли пошук порожній. Escape робить це будь-коли.'),
      ...dialog.bindings,
    ),
  ),
  'product-tour': keys(
    tab('Move between the buttons of the step.', 'Переходити між кнопками кроку.'),
    press('Activate the focused button.', 'Натиснути кнопку у фокусі.'),
    own(['Escape'], 'End the tour. Focus returns to where it was.', 'Завершити тур. Фокус повертається туди, де був.'),
  ),
  'feature-hint': keys(
    tab('Move to the buttons of the hint. The rest of the page stays reachable.', 'Перейти до кнопок підказки. Решта сторінки лишається доступною.'),
    own(['Escape'], 'Close the hint.', 'Закрити підказку.'),
  ),
  popover: keys(
    press('Open or close the popover from its button.', 'Відкрити або закрити вікно його кнопкою.'),
    tab('Move through the controls in the popover.', 'Переходити між елементами у вікні.'),
    browser(['Escape'], 'Close the popover and return to its button.', 'Закрити вікно й повернутися до його кнопки.'),
  ),
  tooltip: keys(
    tab('Move focus to the control. Its tooltip appears.', 'Перейти до елемента. З’явиться його підказка.'),
    own(['Escape'], 'Hide the tooltip. Focus stays.', 'Сховати підказку. Фокус лишається.'),
  ),
  'hover-card': keys(
    tab('Focus on the link opens the card after a moment. Tab again moves into it.', 'Фокус на посиланні за мить відкриває картку. Ще один Tab переходить у неї.'),
    follow,
    own(['Escape'], 'Close the card and stay on the link.', 'Закрити картку й залишитися на посиланні.'),
  ),
  'context-menu': rtlKeys(
    own(['Shift + F10', 'ContextMenu'], 'Open the menu for the focused element.', 'Відкрити меню для елемента у фокусі.', 'area'),
    own(['ArrowDown', 'ArrowUp'], 'Move to the next or previous item and wrap around at the ends.', 'Перейти до наступного або попереднього пункту, з переходом по колу.', 'menu'),
    own(['Home', 'End'], 'Move to the first or last item.', 'Перейти до першого або останнього пункту.', 'menu'),
    own(['A–Z'], 'Move to the next item that starts with the letter.', 'Перейти до наступного пункту на цю літеру.', 'menu'),
    own(['ArrowRight'], 'Open the submenu.', 'Відкрити підменю.', 'menu'),
    own(['ArrowLeft'], 'Close the submenu.', 'Закрити підменю.', 'menu'),
    own(['Enter', 'Space'], 'Run the action or open the submenu.', 'Виконати дію або відкрити підменю.', 'menu'),
    own(['Escape'], 'Close the submenu, or the menu, and go back.', 'Закрити підменю або меню й повернутися.', 'menu'),
    own(['Tab'], 'Close the menu.', 'Закрити меню.', 'menu'),
  ),
  menubar: rtlKeys(
    tab('Move to the bar. It is one Tab stop.', 'Перейти до рядка меню. Він має одну зупинку Tab.'),
    own(['ArrowLeft', 'ArrowRight', 'Home', 'End'], 'Move between the menus of the bar.', 'Переходити між меню в рядку.', 'bar'),
    own(['A–Z'], 'Move to the next menu that starts with the letter.', 'Перейти до наступного меню на цю літеру.', 'bar'),
    own(['ArrowDown', 'Enter', 'Space'], 'Open the menu at its first item.', 'Відкрити меню на першому пункті.', 'bar'),
    own(['ArrowUp'], 'Open the menu at its last item.', 'Відкрити меню на останньому пункті.', 'bar'),
    own(['ArrowDown', 'ArrowUp'], 'Move to the next or previous item and wrap around at the ends.', 'Перейти до наступного або попереднього пункту, з переходом по колу.', 'menu'),
    own(['Home', 'End'], 'Move to the first or last item.', 'Перейти до першого або останнього пункту.', 'menu'),
    own(['A–Z'], 'Move to the next item that starts with the letter.', 'Перейти до наступного пункту на цю літеру.', 'menu'),
    own(['ArrowRight'], 'Open the submenu, or the next menu.', 'Відкрити підменю або наступне меню.', 'menu'),
    own(['ArrowLeft'], 'Close the submenu, or open the previous menu.', 'Закрити підменю або відкрити попереднє меню.', 'menu'),
    own(['Enter', 'Space'], 'Run the action or open the submenu.', 'Виконати дію або відкрити підменю.', 'menu'),
    own(['Escape'], 'Close the submenu, or the menu, and go back.', 'Закрити підменю або меню й повернутися.', 'menu'),
    own(['Tab'], 'Close the menu.', 'Закрити меню.', 'menu'),
  ),
  dropdown: keys(
    press('Open or close the menu from its button.', 'Відкрити або закрити меню його кнопкою.'),
    own(['ArrowDown', 'ArrowUp'], 'Open the menu from its button.', 'Відкрити меню з його кнопки.', 'button'),
    own(['ArrowDown', 'ArrowUp'], 'Move to the next or previous item and wrap around at the ends.', 'Перейти до наступного або попереднього пункту, з переходом по колу.', 'menu'),
    own(['Home', 'End'], 'Move to the first or last item.', 'Перейти до першого або останнього пункту.', 'menu'),
    own(['Enter', 'Space'], 'Activate the focused item.', 'Активувати пункт у фокусі.', 'menu'),
    own(['Escape'], 'Close the menu and return to its button.', 'Закрити меню й повернутися до його кнопки.', 'menu'),
    own(['Tab'], 'Close the menu and move on.', 'Закрити меню й перейти далі.', 'menu'),
  ),
  'notification-center': rtlKeys(
    press('Open or close the panel from its button, or activate the focused button.', 'Відкрити або закрити панель її кнопкою чи натиснути кнопку у фокусі.'),
    tab('Move between the open tab and the buttons of the messages.', 'Переходити між відкритою вкладкою та кнопками повідомлень.'),
    own(['ArrowLeft', 'ArrowRight', 'Home', 'End'], 'Switch between all and unread messages.', 'Перемикатися між усіма та непрочитаними повідомленнями.'),
    own(['Escape'], 'Close the panel and return to its button.', 'Закрити панель і повернутися до її кнопки.'),
  ),
  'selection-bar': keys(
    tab('Move between the buttons of the bar.', 'Переходити між кнопками панелі.'),
    pressFocused,
    own(['Escape'], 'Clear the selection from anywhere on the page, unless a text field or an open window uses the key.', 'Зняти вибір з будь-якого місця сторінки, якщо клавішу не використовує текстове поле або відкрите вікно.'),
  ),
  'unsaved-changes-bar': buttonsInside,
  'confirm-popover': keys(
    press('Open the question from its button, or give the focused answer.', 'Відкрити запитання його кнопкою або дати відповідь у фокусі.'),
    own(['Tab', 'Shift + Tab'], 'Move between the two answers. Focus stays inside the question.', 'Переходити між двома відповідями. Фокус лишається в запитанні.'),
    own(['Escape'], 'Cancel and return to the button.', 'Скасувати й повернутися до кнопки.'),
  ),
  'swipe-actions': described(
    'Every swipe action is also in a menu, so nobody has to swipe.',
    'Кожна дія жесту є також у меню, тому жест не обов’язковий.',
    keys(
      tab('Move focus to the menu button.', 'Перейти до кнопки меню.'),
      own(['ArrowDown', 'ArrowUp'], 'Open the menu from its button.', 'Відкрити меню з його кнопки.', 'button'),
      own(['ArrowDown', 'ArrowUp', 'Home', 'End'], 'Move between the items of the menu.', 'Переходити між пунктами меню.', 'menu'),
      own(['A–Z'], 'Go to the next item that starts with the typed letters.', 'Перейти до наступного пункту, що починається з введених літер.', 'menu'),
      own(['Enter', 'Space'], 'Run the focused action.', 'Виконати дію у фокусі.', 'menu'),
      own(['Escape'], 'Close the menu and return to its button.', 'Закрити меню й повернутися до його кнопки.', 'menu'),
      own(['Tab'], 'Close the menu and move on.', 'Закрити меню й перейти далі.', 'menu'),
      own(['Escape'], 'Hide the actions that a swipe has shown.', 'Сховати дії, показані жестом.', 'swiped'),
    ),
  ),
  'pull-to-refresh': described(
    'The button does the same as the pull, so nobody has to pull.',
    'Кнопка робить те саме, що й жест, тому жест не обов’язковий.',
    button,
  ),
  'shortcut-sheet': described(
    'The page can choose another key for the sheet, or none.',
    'Сторінка може вибрати для довідки іншу клавішу або жодної.',
    keys(
      own(['?'], 'Open or close the sheet, unless a text field has focus.', 'Відкрити або закрити довідку, якщо фокус не в текстовому полі.'),
      ...dialog.bindings,
    ),
  ),
  'connection-bar': closable('Handles keys only when it has a button. Focus inside keeps the message on the page.', 'Обробляє клавіші, лише якщо має кнопку. Фокус усередині втримує повідомлення на сторінці.'),
  'session-warning': described(
    'Escape does nothing: the person has to choose a button.',
    'Escape нічого не робить: людина має вибрати кнопку.',
    keys(
      dialogTab,
      press('Stay signed in or sign out with the focused button.', 'Лишитися в системі або вийти кнопкою у фокусі.'),
    ),
  ),
  'cookie-consent': described(
    'These are the keys of the window that blocks the page. The banner at the edge lets Tab out, and Escape does nothing there.',
    'Тут описано клавіші вікна, що блокує сторінку. Із банера на краю Tab виходить на сторінку, а Escape там нічого не робить.',
    keys(
      dialogTab,
      browser(['Space'], 'Turn the focused kind of cookies on or off.', 'Увімкнути або вимкнути вид файлів cookie у фокусі.'),
      pressFocused,
      own(['Escape'], 'Close the window. No choice is saved.', 'Закрити вікно. Вибір не зберігається.'),
    ),
  ),

  // ── Layout ──
  density: described(
    'Density only changes sizes and has no keys. The tabs of this demo use the keys listed here.',
    'Щільність змінює лише розміри й не має клавіш. Вкладки цієї демонстрації використовують описані тут клавіші.',
    rtlKeys(
      tab('Move between the controls.', 'Переходити між елементами керування.'),
      press('Activate the focused button.', 'Натиснути кнопку у фокусі.'),
      own(['ArrowLeft', 'ArrowRight', 'Home', 'End'], 'Move between the tabs and open the focused one.', 'Переходити між вкладками й відкривати вкладку у фокусі.'),
    ),
  ),
  'motion-tokens': tokensOnly,
  'native-tokens': tokensOnly,
  'email-styles': nonInteractive(
    'Styles for an email. They handle no keys. The links in the email use the keys of the mail program.',
    'Стилі для листа. Вони не обробляють клавіш. Посилання в листі використовують клавіші поштової програми.',
  ),
  'overflow-list': keys(
    tab('Move between the visible items and the “+N” button.', 'Переходити між видимими елементами та кнопкою «+N».'),
    press('Choose an item, or open and close the menu from its button.', 'Вибрати елемент або відкрити чи закрити меню його кнопкою.'),
    own(['ArrowDown', 'ArrowUp'], 'Open the menu on its first or last item.', 'Відкрити меню на першому або останньому пункті.', 'button'),
    own(['ArrowDown', 'ArrowUp'], 'Move to the next or previous item and wrap around at the ends.', 'Перейти до наступного або попереднього пункту, з переходом по колу.', 'menu'),
    own(['Home', 'End'], 'Move to the first or last item.', 'Перейти до першого або останнього пункту.', 'menu'),
    own(['Escape'], 'Close the menu and return to its button.', 'Закрити меню й повернутися до його кнопки.', 'menu'),
    own(['Tab'], 'Close the menu and move on.', 'Закрити меню й перейти далі.', 'menu'),
  ),
  'container-visibility': nonInteractive(
    'Handles no keys. Controls in hidden content cannot take focus.',
    'Не обробляє клавіш. Елементи в прихованому вмісті не отримують фокус.',
  ),
  'sticky-section': described(
    'Handles no keys. The focused control scrolls clear of the header and footer bars.',
    'Не обробляє клавіш. Елемент у фокусі прокручується так, щоб панелі зверху та знизу його не закривали.',
    keys(tab('Move between the controls of the section.', 'Переходити між елементами керування розділу.')),
  ),
  masonry: staticLayout,
  splitter: rtlKeys(
    tab('Move focus to the border between the panels.', 'Перейти до межі між панелями.'),
    own(['ArrowLeft', 'ArrowRight'], 'Move the border by one step when the panels stand side by side.', 'Посунути межу на один крок, коли панелі стоять поруч.'),
    own(['ArrowUp', 'ArrowDown'], 'Move the border by one step when one panel is above the other.', 'Посунути межу на один крок, коли панелі стоять одна над одною.'),
    own(['Home', 'End'], 'Make the first panel as small or as large as it can be.', 'Зробити першу панель найменшою або найбільшою.'),
    own(['Enter'], 'Close or open the first panel, when it can be closed.', 'Закрити або відкрити першу панель, якщо її можна закрити.'),
  ),
  'split-tabs': described(
    'On a narrow container the two sides are tabs. On a wide one both are visible and there are no tab keys.',
    'У вузькому контейнері дві сторони — це вкладки. У широкому видно обидві, і клавіш вкладок немає.',
    rtlKeys(
      tab('Move focus to the open tab, then into its side.', 'Перейти до відкритої вкладки, а потім до її вмісту.'),
      own(['ArrowLeft', 'ArrowRight'], 'Open the other side.', 'Відкрити іншу сторону.'),
      own(['Home', 'End'], 'Open the first or the second side.', 'Відкрити першу або другу сторону.'),
    ),
  ),
  'snap-row': rtlKeys(
    tab('Move between the row, its cards and its buttons.', 'Переходити між рядком, його картками та кнопками.'),
    own(['ArrowLeft', 'ArrowRight', 'PageUp', 'PageDown'], 'Move to the previous or next card while the row has focus.', 'Перейти до попередньої або наступної картки, коли рядок у фокусі.'),
    own(['Home', 'End'], 'Move to the first or last card.', 'Перейти до першої або останньої картки.'),
    press('Go to a card with the focused button.', 'Перейти до картки кнопкою у фокусі.'),
  ),
  'auto-hide-header': described(
    'Handles no keys. A hidden header comes back when focus enters it.',
    'Не обробляє клавіш. Прихована шапка повертається, коли в неї входить фокус.',
    keys(tab('Move into the header and show it.', 'Перейти до шапки й показати її.')),
  ),
  text: staticDisplay,
  heading: staticDisplay,
  'visually-hidden': described(
    'Handles no keys. Focusable hidden content, such as a skip link, appears while it has focus.',
    'Не обробляє клавіш. Прихований вміст, який може отримати фокус, як-от посилання для пропуску, з’являється у фокусі.',
    keys(tab('Move to the hidden link and show it.', 'Перейти до прихованого посилання й показати його.'), follow),
  ),

  // ── Frameworks ──
  'nextjs-guide': guide,
  'nuxt-module': guide,
  'sveltekit-guide': guide,
  'angular-ng-add': guide,
  'aspnet-razor-guide': guide,
  'astro-guide': guide,
  'cdn-standalone': guide,
  'tanstack-form-recipe': guide,
  'angular-signal-forms-recipe': guide,
  'html-form-participation': described(
    'A form made of other components. The rest of their keys are on their own pages.',
    'Форма з інших компонентів. Решту їхніх клавіш описано на їхніх сторінках.',
    keys(
      tab('Move between the fields and buttons.', 'Переходити між полями та кнопками.'),
      step,
      submit,
    ),
  ),

  // ── Hooks ──
  languages: described(
    'The helpers have no keys. The search field of this demo is an Autocomplete and uses the keys listed here.',
    'Ці функції не мають клавіш. Поле пошуку в цій демонстрації — Autocomplete, воно використовує описані тут клавіші.',
    keys(...suggestions),
  ),
  'browser-features': described(
    'The demos use native controls and handle no keys themselves.',
    'Демонстрації використовують стандартні елементи й самі не обробляють клавіш.',
    keys(
      tab('Move between the controls.', 'Переходити між елементами керування.'),
      press('Activate the focused button.', 'Натиснути кнопку у фокусі.'),
    ),
  ),
  hooks: described(
    'A hook adds keys only to the element you give it. These are the keys of the demos on this page.',
    'Хук додає клавіші лише до переданого елемента. Тут описано клавіші демонстрацій цієї сторінки.',
    rtlKeys(
      own(['Ctrl/Cmd + K'], 'Run the shortcut of the hotkey demo.', 'Виконати скорочення з демонстрації гарячих клавіш.'),
      own(['ArrowLeft', 'ArrowRight'], 'Move to the previous or next button of the toolbar.', 'Перейти до попередньої або наступної кнопки панелі інструментів.', 'toolbar'),
      own(['Home', 'End'], 'Move to the first or last button of the toolbar.', 'Перейти до першої або останньої кнопки панелі інструментів.', 'toolbar'),
      own(['Tab', 'Shift + Tab'], 'Stay inside the panel while the focus trap is on.', 'Лишатися в панелі, поки фокус утримується.', 'trap'),
      own(['Escape'], 'Turn the focus trap off.', 'Вимкнути утримання фокуса.', 'trap'),
      own(['Enter', 'Space'], 'Pick up the card, then drop it.', 'Взяти картку, а потім відпустити її.', 'card'),
      own(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'], 'Move the card you picked up. Hold Shift for bigger steps.', 'Рухати взяту картку. Утримуйте Shift для більших кроків.', 'card'),
      own(['Escape'], 'Put the card back.', 'Повернути картку на місце.', 'card'),
      own(['Enter', 'Space'], 'Hold for half a second to run the long press.', 'Утримувати пів секунди, щоб спрацювало довге натискання.', 'hold'),
    ),
  ),

  locale: described(
    'Sets the language and handles no keys. The fields of this demo use the keys listed here.',
    'Задає мову й не обробляє клавіш. Поля цієї демонстрації використовують описані тут клавіші.',
    rtlKeys(
      tab('Move between the page buttons and the date.', 'Переходити між кнопками сторінок і датою.'),
      own(['ArrowLeft', 'ArrowRight', 'Home', 'End'], 'Open another page from a page button.', 'Відкрити іншу сторінку з кнопки сторінки.', 'pages'),
      own(['ArrowLeft', 'ArrowRight'], 'Move to the previous or next part of the date.', 'Перейти до попередньої або наступної частини дати.', 'date'),
      own(['ArrowUp', 'ArrowDown', 'Home', 'End'], 'Change the focused part of the date.', 'Змінити частину дати у фокусі.', 'date'),
      own(['0–9'], 'Type the value of the part.', 'Ввести значення частини.', 'date'),
      own(['Backspace', 'Delete'], 'Clear the part.', 'Очистити частину.', 'date'),
    ),
  ),
  'testing-helpers': described(
    'The helpers are for tests and have no keys. The fields of this demo use the keys of their own pages, such as these.',
    'Ці функції призначено для тестів, і вони не мають клавіш. Поля цієї демонстрації використовують клавіші з їхніх сторінок, зокрема ці.',
    rtlKeys(
      tab('Move between the fields, the tabs and the buttons.', 'Переходити між полями, вкладками та кнопками.'),
      own(['ArrowLeft', 'ArrowRight', 'Home', 'End'], 'Move between the tabs and open the focused one.', 'Переходити між вкладками й відкривати вкладку у фокусі.', 'tabs'),
      own(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'], 'Move between the days of the calendar.', 'Переходити між днями календаря.', 'calendar'),
      own(['PageUp', 'PageDown', 'Shift + PageUp', 'Shift + PageDown'], 'Move to another month or year of the calendar.', 'Перейти до іншого місяця або року календаря.', 'calendar'),
      pressFocused,
    ),
  ),

  // ── Screens ──
  'screen-auth': wholeScreen,
  'screen-list': wholeScreen,
  'screen-detail': wholeScreen,
  'screen-settings': wholeScreen,
  'screen-members': wholeScreen,
  'screen-approvals': wholeScreen,
  'screen-dashboard': wholeScreen,
  'screen-chat': wholeScreen,
  'screen-files': wholeScreen,
  'screen-notifications': wholeScreen,
  'screen-audit-log': wholeScreen,
  'screen-report': wholeScreen,
  'screen-onboarding': wholeScreen,
  'screen-shop': wholeScreen,
}

export function getComponentKeyboardSpec(slug: string): ComponentKeyboardSpec {
  return keyboardSpecs[slug] ?? {
    kind: 'undocumented',
    summary: 'The keys of this component are not documented yet.',
    summaryUk: 'Клавіші цього компонента ще не описано.',
    bindings: [],
  }
}

/** Ids of the keys the component handles itself, such as `ArrowDown` or `menu:Escape`. */
export function componentKeyIds(spec: ComponentKeyboardSpec): string[] {
  return spec.bindings.filter(binding => !binding.native)
    .flatMap(binding => binding.keys.map(key => binding.on ? `${binding.on}:${key}` : key))
}
