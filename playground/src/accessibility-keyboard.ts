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

const zoomKeys = [
  own(['+', '='], 'Zoom in.', 'Збільшити.'),
  own(['-'], 'Zoom out.', 'Зменшити.'),
  own(['0'], 'Show the whole chart again.', 'Знову показати весь графік.'),
]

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
      ...zoomKeys,
      own(['Shift + ArrowLeft', 'Shift + ArrowRight', 'Shift + ArrowUp', 'Shift + ArrowDown'], 'Move a zoomed chart.', 'Зсунути збільшений графік.'),
      hideValue,
    ),
  ),
  'candlestick-chart': described(
    'The plot is one slider for the keyboard. It is always drawn from left to right, so the arrows never reverse.',
    'Для клавіатури графік — це один повзунок. Він завжди намальований зліва направо, тому стрілки не змінюють напрямок.',
    keys(
      ...seriesChart.bindings.filter(({ keys: names }) => !names.includes('Escape')),
      ...zoomKeys,
      own(['Shift + ArrowLeft', 'Shift + ArrowRight'], 'Move a zoomed chart.', 'Зсунути збільшений графік.'),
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
