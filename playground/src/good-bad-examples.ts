import type { ComponentEntry } from './registry'

export interface BilingualCopy {
  readonly en: string
  readonly uk: string
}

export interface PracticeCase {
  readonly title: BilingualCopy
  readonly reason: BilingualCopy
  readonly code: string
}

export interface GoodBadExample {
  readonly good: PracticeCase
  readonly bad: PracticeCase
}

function pair(
  goodEn: string, goodUk: string, goodReasonEn: string, goodReasonUk: string, goodCode: string,
  badEn: string, badUk: string, badReasonEn: string, badReasonUk: string, badCode: string,
): GoodBadExample {
  return {
    good: {
      title: { en: goodEn, uk: goodUk },
      reason: { en: goodReasonEn, uk: goodReasonUk },
      code: goodCode,
    },
    bad: {
      title: { en: badEn, uk: badUk },
      reason: { en: badReasonEn, uk: badReasonUk },
      code: badCode,
    },
  }
}

export const goodBadExamples: Readonly<Record<string, GoodBadExample>> = {
  'umsystem-workflow': pair(
    'Submit and reset through native form events', 'Надсилання й скидання через нативні події форми',
    'Let the <form> collect FormData and validate required fields before saving.', 'Дозвольте <form> збирати FormData та перевіряти обов’язкові поля перед збереженням.',
    '<form id="course-form">\n  <um-input name="courseName" label="Course name" required></um-input>\n  <um-button type="submit" color="primary">Save</um-button>\n  <um-button type="reset" variant="bordered">Reset</um-button>\n</form>',
    'Scrape inputs manually on a click handler', 'Зчитування полів вручну в обробнику кліку',
    'Bypassing form submit breaks Enter submission, browser validation, and native reset.', 'Обхід submit ламає надсилання клавішею Enter, валідацію браузера й скидання.',
    '<div>\n  <um-input id="course"></um-input>\n  <um-button onclick="saveById()">Save</um-button>\n</div>',
  ),

  button: pair(
    'Set explicit button type and clear verb label', 'Явний type кнопки та дієслово в підписі',
    'Explicit type="button" avoids accidental form submits, and a verb tells the user what happens.', 'Явний type="button" запобігає випадковому надсиланню форми, а дієслово пояснює дію.',
    '<um-button type="button" color="primary">Publish course</um-button>',
    'Use a button to navigate or leave the label vague', 'Використання кнопки для навігації або нечіткий підпис',
    'Navigation belongs on an <a> link; vague text like “OK” hides the outcome.', 'Навігація належить <a>, а підпис «ОК» приховує наслідок дії.',
    '<um-button onclick="location.href=\'/courses\'">OK</um-button>',
  ),

  'icon-button': pair(
    'Provide an accessible name for icon-only actions', 'Доступна назва для кнопки лише з іконкою',
    'Screen readers and voice control need aria-label when there is no visible text.', 'Екранні диктори та голосове керування потребують aria-label без видимого тексту.',
    '<um-button icon-only aria-label="Delete draft" variant="light">\n  <svg aria-hidden="true">...</svg>\n</um-button>',
    'Render an icon-only button with no name', 'Кнопка з іконкою без доступної назви',
    'Assistive technology only announces “button”, leaving the purpose unknown.', 'Асистивні технології озвучують лише «кнопка» без пояснення дії.',
    '<um-button icon-only variant="light">\n  <svg>...</svg>\n</um-button>',
  ),

  toggle: pair(
    'Use Toggle for pressed toolbar states', 'Використання Toggle для стану панелі інструментів',
    'Toggle exposes aria-pressed cleanly for formatting or filter buttons.', 'Toggle передає aria-pressed для кнопок форматування чи фільтрів.',
    '<um-toggle-button aria-label="Pin course">Pinned</um-toggle-button>',
    'Use Toggle instead of Checkbox in a consent form', 'Toggle замість Checkbox у формі згоди',
    'Toggle buttons do not submit a form field value with FormData.', 'Кнопки-перемикачі не передають значення поля у FormData.',
    '<form><um-toggle-button>I agree to terms</um-toggle-button></form>',
  ),

  'button-group': pair(
    'Group closely related actions with one primary choice', 'Групування пов’язаних дій з одним акцентом',
    'Limit a group to related options and keep labels short so narrow screens wrap cleanly.', 'Об’єднуйте лише пов’язані дії й тримайте підписи короткими для вузьких екранів.',
    '<um-button-group aria-label="View mode">\n  <um-button variant="bordered">Day</um-button>\n  <um-button variant="bordered">Week</um-button>\n  <um-button variant="bordered">Month</um-button>\n</um-button-group>',
    'Pack unrelated destructive and navigation actions together', 'Поєднання непов’язаних дій і видалення в одній групі',
    'Placing Delete right beside Save increases accidental clicks.', 'Розміщення «Видалити» поруч із «Зберегти» провокує помилкові натискання.',
    '<um-button-group>\n  <um-button color="primary">Save</um-button>\n  <um-button color="danger">Delete all</um-button>\n</um-button-group>',
  ),

  'copy-button': pair(
    'Name what will be copied and provide exact text', 'Назва об’єкта копіювання та точний текст',
    'A specific label lets users distinguish multiple copy buttons on the same page.', 'Конкретний підпис відрізняє кілька кнопок копіювання на одній сторінці.',
    '<um-copy-button text="https://umstack.dev/invite/42" label="Copy invite link"></um-copy-button>',
    'Use identical “Copy” labels with empty text', 'Однакові підписи «Копіювати» без тексту',
    'Repeated generic labels confuse screen-reader lists, and empty text fails silently.', 'Однакові підписи плутають у списку елементів, а порожній текст нічого не копіює.',
    '<um-copy-button label="Copy"></um-copy-button>',
  ),

  'floating-action': pair(
    'Use one primary floating action with a clear label', 'Одна плаваюча кнопка з чітким підписом',
    'Reserve a floating action for the single most frequent creation task on the screen.', 'Залишайте плаваючу кнопку для однієї головної дії створення на екрані.',
    '<um-floating-action label="New announcement" color="primary">+ New</um-floating-action>',
    'Stack multiple floating buttons over page content', 'Кілька плаваючих кнопок поверх контенту',
    'Multiple floating buttons cover table actions and fail narrow-viewport readability.', 'Кілька плаваючих кнопок перекривають елементи керування на вузьких екранах.',
    '<um-floating-action>+</um-floating-action>\n<um-floating-action>?</um-floating-action>',
  ),

  form: pair(
    'Group fields inside Form with named controls', 'Поля з name усередині Form',
    'Native constraint validation and reset work automatically across all umstack controls.', 'Нативна валідація та скидання працюють автоматично для всіх елементів umstack.',
    '<um-form>\n  <um-input name="email" type="email" label="Work email" required></um-input>\n  <um-button type="submit" color="primary">Continue</um-button>\n</um-form>',
    'Disable the submit button without explaining why', 'Вимкнена кнопка надсилання без пояснення',
    'A disabled button gives no hint which required field is missing or invalid.', 'Вимкнена кнопка не пояснює, яке саме поле заповнене неправильно.',
    '<um-form>\n  <um-input label="Email"></um-input>\n  <um-button type="submit" disabled>Continue</um-button>\n</um-form>',
  ),

  input: pair(
    'Use a visible label, name, and actionable error text', 'Видимий підпис, name і корисна помилка',
    'Placeholders disappear on typing; visible labels and clear fixes stay readable.', 'Placeholder зникає під час введення; видимий label і підказка залишаються.',
    '<um-input name="email" type="email" label="Email" error-message="Enter an address with @, such as ada@uni.edu"></um-input>',
    'Rely on placeholder text instead of a label', 'Використання placeholder замість label',
    'Users lose context as soon as they type and assistive tech may miss the field name.', 'Користувач втрачає контекст після введення, а диктор не читає назву поля.',
    '<um-input placeholder="Email" error-message="Invalid"></um-input>',
  ),

  textarea: pair(
    'State length expectations and keep the label visible', 'Підказка щодо обсягу та видимий підпис',
    'Description text explains what belongs in a multi-line field before the user submits.', 'Опис одразу пояснює, що саме написати у багаторядковому полі.',
    '<um-textarea name="notes" label="Review summary" description="Include key changes for students." rows="4"></um-textarea>',
    'Use a single-line Input for paragraphs or omit label', 'Однорядковий Input для абзаців або поле без підпису',
    'Long notes become unreadable in one line and unnamed textareas fail accessibility.', 'Довгий текст незручно редагувати в один рядок, а поле без назви недоступне.',
    '<um-textarea placeholder="Write here..."></um-textarea>',
  ),

  select: pair(
    'Use native Select for 6–25 static single choices', 'Нативний Select для 6–25 статичних варіантів',
    'Native <select> delivers reliable mobile wheels, typeahead, and FormData submission.', 'Нативний <select> забезпечує зручний вибір на телефонах, набір із клавіатури та FormData.',
    '<um-select name="department" label="Department" required>\n  <option value="">Choose a department</option>\n  <option value="cs">Computer Science</option>\n  <option value="math">Mathematics</option>\n</um-select>',
    'Put 500 unsearchable items into Select', '500 варіантів без пошуку у Select',
    'Very long lists need text filtering — use Autocomplete instead.', 'Для дуже довгих списків потрібен пошук — використовуйте Autocomplete.',
    '<um-select label="Student"><!-- 500 options without search --></um-select>',
  ),

  'checkbox-group': pair(
    'Group related checkboxes under one fieldset label', 'Групування прапорців під спільною назвою',
    'CheckboxGroup exposes a shared legend and group-level error message to screen readers.', 'CheckboxGroup об’єднує спільний заголовок fieldset і повідомлення про помилку.',
    '<um-checkbox-group name="channels" label="Notify via">\n  <um-checkbox value="email">Email</um-checkbox>\n  <um-checkbox value="sms">SMS</um-checkbox>\n</um-checkbox-group>',
    'Use independent checkboxes with no group heading', 'Окремі прапорці без спільної назви групи',
    'Without a shared legend, “Email” and “SMS” lose the question they answer.', 'Без спільної назви групи незрозуміло, до чого належать пункти «Email» та «SMS».',
    '<um-checkbox>Email</um-checkbox>\n<um-checkbox>SMS</um-checkbox>',
  ),

  checkbox: pair(
    'Write affirmative labels for form opt-ins', 'Стверджувальні підписи для прапорців',
    'Positive wording avoids double negatives when unchecked.', 'Стверджувальне формулювання усуває подвійне заперечення.',
    '<um-checkbox name="terms" required>Send weekly digest emails</um-checkbox>',
    'Use double-negative phrasing', 'Формулювання з подвійним запереченням',
    'Users cannot tell whether checking the box opts in or opts out.', 'Користувачеві важко зрозуміти, вмикає чи вимикає позначка цю опцію.',
    '<um-checkbox name="noDigest">Do not disable weekly emails</um-checkbox>',
  ),

  radio: pair(
    'Use Radio for mutually exclusive visible choices', 'Radio для взаємовиключних видимих варіантів',
    'Keep 2–6 options visible so users can compare them at once.', 'Тримайте 2–6 варіантів видимими для миттєвого порівняння.',
    '<um-radio-group name="grading" label="Grading scale" value="ects">\n  <um-radio value="ects">ECTS (A–F)</um-radio>\n  <um-radio value="pass">Pass / Fail</um-radio>\n</um-radio-group>',
    'Render a single Radio that cannot be unchecked', 'Один Radio, який неможливо зняти',
    'A lone radio button traps the user once clicked — use Checkbox for a single opt-in.', 'Одинарну радіокнопку не можна зняти після натискання — для цього є Checkbox.',
    '<um-radio value="yes">Subscribe</um-radio>',
  ),

  switch: pair(
    'Use Switch for immediate on/off preferences', 'Switch для миттєвих налаштувань увімк./вимк.',
    'Label the setting clearly without changing the label text when toggled.', 'Підпис має називати налаштування і не змінювати зміст після перемикання.',
    '<um-switch name="autoSave" checked>Auto-save drafts</um-switch>',
    'Flip the label meaning when toggled', 'Зміна змісту підпису при перемиканні',
    'Changing “Enable alerts” to “Disable alerts” makes the checked state ambiguous.', 'Зміна підпису між «Увімкнути» й «Вимкнути» плутає поточний стан.',
    '<um-switch>Disable notifications (on)</um-switch>',
  ),

  slider: pair(
    'Show label, units, and current numeric value', 'Підпис, одиниці виміру та поточне значення',
    'Native range input plus formatted output lets keyboard and touch users tune values accurately.', 'Нативний повзунок із видимим значенням дозволяє точно налаштовувати параметри.',
    '<um-slider name="volume" label="Playback speed" min="0.5" max="2" step="0.25" value="1"></um-slider>',
    'Use Slider for exact entry like a birth year or price', 'Slider для точного числа, наприклад року чи суми',
    'Dragging a thumb across hundreds of values is tedious — use NumberInput or MoneyField.', 'Виставляти точне значення серед сотень позицій незручно — краще NumberInput.',
    '<um-slider label="Invoice amount (UAH)" min="0" max="100000"></um-slider>',
  ),

  'number-input': pair(
    'Set min, max, step, and clear units in the label', 'Межі min/max, крок і одиниці в підписі',
    'Clear constraints prevent out-of-range guesses and make stepper buttons predictable.', 'Явні межі й одиниці виміру роблять кнопки +/- передбачуваними.',
    '<um-number-input name="credits" label="Course credits" min="1" max="12" step="1" value="4"></um-number-input>',
    'Use NumberInput for phone numbers or postal codes', 'NumberInput для телефонів чи індексів',
    'Steppers and numeric formatting strip leading zeros and break phone/ZIP input.', 'Числовий формат обрізає початкові нулі та псує телефони й індекси.',
    '<um-number-input name="zip" label="Postal code"></um-number-input>',
  ),

  'toggle-button': pair(
    'Use ToggleButton for pressed toolbar controls', 'ToggleButton для кнопок стану на панелі',
    'Paired with a group label, aria-pressed announces whether the formatting option is active.', 'Разом із назвою групи aria-pressed озвучує активність параметра.',
    '<um-toggle-button-group aria-label="Text style">\n  <um-toggle-button value="bold">Bold</um-toggle-button>\n  <um-toggle-button value="italic">Italic</um-toggle-button>\n</um-toggle-button-group>',
    'Use ToggleButton as a regular submit action', 'ToggleButton замість звичайної кнопки дії',
    'A pressed toggle state confuses one-shot actions like “Download PDF”.', 'Стан натискання збиває з пантелику для одноразових дій на кшталт «Завантажити».',
    '<um-toggle-button>Download PDF</um-toggle-button>',
  ),

  'input-otp': pair(
    'Match exact code length and support pasting', 'Точна довжина коду та підтримка вставлення',
    'InputOTP distributes pasted 6-digit codes across segments and announces the group label.', 'InputOTP розподіляє вставлений код по клітинках і має спільну назву.',
    '<um-input-otp name="code" label="Verification code" length="6"></um-input-otp>',
    'Use InputOTP for passwords or free-form strings', 'InputOTP для паролів або довільного тексту',
    'Segmented boxes slow down typing for variable-length secrets and break password managers.', 'Окремі клітинки заважають менеджерам паролів і введенню змінної довжини.',
    '<um-input-otp label="Account password" length="12"></um-input-otp>',
  ),

  autocomplete: pair(
    'Use Autocomplete when filtering a large list', 'Autocomplete для пошуку у великому списку',
    'Typing narrows dozens or hundreds of items while preserving keyboard listbox navigation.', 'Введення тексту звужує великий список зі збереженням навігації клавіатурою.',
    '<um-autocomplete name="instructor" label="Instructor" placeholder="Type a name…"></um-autocomplete>',
    'Use Autocomplete for three static choices', 'Autocomplete для трьох простих варіантів',
    'For 2–5 static options, Radio or Select is simpler and needs fewer clicks.', 'Для 2–5 варіантів Radio або Select простіші та зрозуміліші.',
    '<um-autocomplete label="Status"><!-- Open, Draft, Closed --></um-autocomplete>',
  ),

  'multi-autocomplete': pair(
    'Allow searching and removing selected tags cleanly', 'Пошук і зручне видалення обраних тегів',
    'Users can filter a large pool of skills or reviewers and remove chips with Backspace or click.', 'Користувач шукає у великому списку та прибирає чипи клавішею Backspace або кліком.',
    '<um-multi-autocomplete name="reviewers" label="Reviewers" placeholder="Add reviewers…"></um-multi-autocomplete>',
    'Use MultiAutocomplete for 3 fixed checkboxes', 'MultiAutocomplete для 3 фіксованих прапорців',
    'A CheckboxGroup lets people see all three options immediately without opening a popup.', 'CheckboxGroup одразу показує всі варіанти без відкриття списку.',
    '<um-multi-autocomplete label="Meal preference"><!-- Vegan, Halal, None --></um-multi-autocomplete>',
  ),

  calendar: pair(
    'Use inline Calendar when dates are the main task', 'Вбудований Calendar, коли дата — головна дія',
    'Always provide a label and explicit locale so month headings and week start match.', 'Завжди задавайте label і locale, щоб назви місяців і початок тижня збігалися.',
    '<um-calendar label="Exam date" locale="uk-UA" min-value="2026-09-01"></um-calendar>',
    'Embed a full inline Calendar inside a tiny sidebar form', 'Повний Calendar у вузькій формі',
    'Use DatePicker or DateInput when vertical space is tight.', 'Коли мало місця, обирайте DatePicker або DateInput.',
    '<aside style="width:200px"><um-calendar></um-calendar></aside>',
  ),

  'color-picker': pair(
    'Pair preset swatches with hex input and label', 'Готові зразки кольору разом із hex-полем',
    'Swatches speed up brand-safe selection while hex input supports exact values.', 'Зразки пришвидшують вибір брендових кольорів, а hex-поле дає точність.',
    '<um-color-picker name="accent" label="Brand accent" value="#006fee"></um-color-picker>',
    'Let users pick text colour without contrast guidance', 'Вибір кольору тексту без підказки про контраст',
    'Unconstrained colour pickers without labels or presets invite illegible combinations.', 'Довільний вибір кольору без підпису й палітри призводить до низького контрасту.',
    '<um-color-picker></um-color-picker>',
  ),

  'masked-input': pair(
    'Explain the expected format and submit raw value', 'Пояснення формату та передача чистого значення',
    'MaskedInput formats display text while keeping clean unformatted data in the form.', 'MaskedInput форматує відображення й передає чисте значення у форму.',
    '<um-masked-input name="iban" mask="iban" label="IBAN" description="UA followed by 27 digits"></um-masked-input>',
    'Mask free-form names or international addresses', 'Маска для імен або довільних адрес',
    'Rigid masks reject valid names with hyphens, apostrophes, or varying lengths.', 'Жорсткі маски відхиляють коректні імена з апострофами чи різною довжиною.',
    '<um-masked-input mask="aaaa-aaaa" label="Full name"></um-masked-input>',
  ),

  'signature-pad': pair(
    'Keep the typed-name alternative accessible', 'Збереження текстової альтернативи підпису',
    'Not everyone can draw with a mouse; SignaturePad includes a keyboard-accessible typed mode.', 'Не кожен може малювати мишею; SignaturePad надає текстову альтернативу з клавіатури.',
    '<um-signature-pad name="signature" label="Student signature" required></um-signature-pad>',
    'Require canvas drawing with no label or fallback', 'Обов’язкове малювання без підпису й альтернативи',
    'Blocking keyboard users from signing fails WCAG 2.2 dragging-movement requirements.', 'Заборона введення з клавіатури порушує вимоги доступності WCAG 2.2.',
    '<canvas width="300" height="120"></canvas>',
  ),

  'transfer-list': pair(
    'Name both lists and support keyboard Move buttons', 'Назви обох списків і кнопки переміщення',
    'Clear Available/Selected headings let users assign permissions or courses confidently.', 'Чіткі заголовки «Доступні» / «Обрані» спрощують призначення ролей або курсів.',
    '<um-transfer-list label="Assign modules" source-label="Available" target-label="Assigned"></um-transfer-list>',
    'Use TransferList for choosing one item', 'TransferList для вибору одного елемента',
    'Two side-by-side lists are overkill for single selection — use Select or Autocomplete.', 'Два списки поруч зайві для одного вибору — краще Select або Autocomplete.',
    '<um-transfer-list label="Pick your country"></um-transfer-list>',
  ),

  'tree-select': pair(
    'Use TreeSelect for nested categories inside a form', 'TreeSelect для вкладених категорій у формі',
    'Preserves hierarchy (faculty → department → group) while submitting a native form value.', 'Зберігає ієрархію (факультет → кафедра → група) і передає нативне значення форми.',
    '<um-tree-select name="unit" label="Academic unit" placeholder="Select department"></um-tree-select>',
    'Use TreeSelect for a flat list of 5 options', 'TreeSelect для плоского списку з 5 пунктів',
    'Tree keyboard navigation adds unnecessary complexity when there are no child nodes.', 'Деревоподібна навігація зайва, якщо у списку немає вкладеності.',
    '<um-tree-select label="Priority"><!-- Low, Medium, High --></um-tree-select>',
  ),

  'phone-field': pair(
    'Set a sensible default country and submit E.164', 'Типова країна та передача формату E.164',
    'PhoneField lets users pick any country code while submitting a normalized international number.', 'PhoneField дозволяє змінити код країни та надсилає нормалізований міжнародний номер.',
    '<um-phone-field name="phone" label="Phone number" default-country="UA" required></um-phone-field>',
    'Restrict a phone input with a single country regex', 'Жорстка перевірка лише одного формату країни',
    'International students or partners cannot enter valid numbers with different lengths.', 'Користувачі з інших країн не зможуть ввести дійсний номер іншої довжини.',
    '<um-input label="Phone" pattern="^0\\d{9}$"></um-input>',
  ),

  'money-field': pair(
    'Pass explicit currency and locale for formatting', 'Явна валюта та locale для форматування',
    'MoneyField handles decimal separators and currency precision without type="number" bugs.', 'MoneyField коректно працює з розділювачами та валютами без помилок type="number".',
    '<um-money-field name="tuition" label="Tuition fee" currency="UAH" locale="uk-UA" min="0"></um-money-field>',
    'Use a plain float input without currency context', 'Звичайне числове поле без валюти',
    'Users cannot tell whether to type UAH, USD, or cents, and decimal commas get rejected.', 'Незрозуміло, у якій валюті вводити суму, а кома в десятковому числі відхиляється.',
    '<um-input type="number" label="Amount"></um-input>',
  ),

  'date-input': pair(
    'Use DateInput for fast keyboard entry of known dates', 'DateInput для швидкого введення відомих дат',
    'Dates like birth dates are much faster to type segment-by-segment than clicking through years.', 'Дати на кшталт дати народження значно швидше ввести з клавіатури, ніж гортати календар.',
    '<um-date-input name="birthDate" label="Date of birth" locale="uk-UA"></um-date-input>',
    'Force users to browse 30 years in a month grid', 'Гортання 30 років у сітці календаря',
    'Picking a distant year with month arrows takes dozens of clicks.', 'Пошук далекого року стрілками місяців вимагає десятків натискань.',
    '<um-calendar label="Date of birth"></um-calendar>',
  ),

  'date-picker': pair(
    'Combine keyboard segments with a popup calendar', 'Поєднання сегментів із клавіатури та календаря',
    'DatePicker works both for users who type dates and those who check days of the week.', 'DatePicker зручний і для введення з клавіатури, і для перевірки дня тижня.',
    '<um-date-picker name="deadline" label="Submission deadline" locale="uk-UA" required></um-date-picker>',
    'Disable typing and force mouse-only calendar picking', 'Заборона введення з клавіатури в полі дати',
    'Read-only inputs that only open on click slow down keyboard and screen-reader users.', 'Поле лише для читання ускладнює роботу з клавіатури та екранного диктора.',
    '<um-input readonly placeholder="Click to pick date"></um-input>',
  ),

  'file-upload': pair(
    'State accepted formats, size limit, and label', 'Дозволені формати, обмеження розміру й підпис',
    'Telling users requirements up front prevents failed uploads and wasted time.', 'Попередження про формати та розмір зменшує кількість невдалих завантажень.',
    '<um-upload name="syllabus" label="Syllabus PDF" accept=".pdf" description="PDF up to 10 MB"></um-upload>',
    'Hide the native file control without a reachable label', 'Приховане поле файлу без доступного підпису',
    'Div-only dropzones without a real file input cannot be activated by keyboard.', 'Зона перетягування без нативного input[type=file] недоступна з клавіатури.',
    '<div class="dropzone">Drop files here</div>',
  ),

  'search-input': pair(
    'Label the search scope and keep clear accessible', 'Конкретна назва пошуку та кнопка очищення',
    'Naming what is searched (“Search courses”) makes multiple search fields unambiguous.', 'Уточнення «Пошук курсів» робить поле зрозумілим серед інших елементів.',
    '<um-search-input name="q" label="Search courses" placeholder="Title or code…"></um-search-input>',
    'Use a generic Input without search semantics or clear', 'Звичайний Input без ролі пошуку й очищення',
    'Users lose Escape-to-clear, clear button, and mobile search-key ergonomics.', 'Користувач втрачає очищення клавішею Escape та кнопку пошуку на мобільній клавіатурі.',
    '<um-input placeholder="Search"></um-input>',
  ),

  stack: pair(
    'Use Stack for consistent one-dimensional spacing', 'Stack для рівномірних відступів в одному напрямку',
    'Design-token gap values stay consistent across breakpoints and RTL layouts.', 'Токени відступів працюють узгоджено на всіх ширинах екрана та в RTL.',
    '<um-stack direction="horizontal" gap="3" align="center" wrap>\n  <um-button color="primary">Save</um-button>\n  <um-button variant="bordered">Cancel</um-button>\n</um-stack>',
    'Hard-code physical margin-right spacing everywhere', 'Жорсткі фізичні margin-right між елементами',
    'Physical left/right margins break when wrapping or switching to dir="rtl".', 'Фізичні відступи margin-right ламаються при перенесенні рядка та в RTL.',
    '<div><um-button style="margin-right:12px">Save</um-button><um-button>Cancel</um-button></div>',
  ),

  grid: pair(
    'Use responsive Grid tracks that collapse on mobile', 'Адаптивна сітка Grid для вузьких екранів',
    'Responsive columns prevent horizontal overflow at 320px width and 400% zoom.', 'Адаптивні колонки запобігають горизонтальній прокрутці при 320px і масштабі 400%.',
    '<um-grid columns="auto" min-column-width="240px" gap="4">\n  <um-card>Card 1</um-card>\n  <um-card>Card 2</um-card>\n</um-grid>',
    'Force 4 fixed columns regardless of viewport width', 'Фіксовані 4 колонки на будь-якій ширині',
    'Fixed multi-column tracks crush cards on phones and fail WCAG reflow.', 'Фіксовані колонки стискають картки на телефонах і порушують WCAG Reflow.',
    '<div style="display:grid;grid-template-columns:repeat(4,1fr)">...</div>',
  ),

  container: pair(
    'Constrain reading width with Container', 'Обмеження ширини тексту через Container',
    'Keeping prose and forms within a readable measure improves scanning on wide monitors.', 'Помірна ширина рядка полегшує читання на широких моніторах.',
    '<um-container size="lg">\n  <h1>Course settings</h1>\n  <p>Manage enrollment and grading rules.</p>\n</um-container>',
    'Stretch body paragraphs across an ultra-wide viewport', 'Розтягування абзаців на всю ширину монітора',
    'Lines longer than 80–90 characters slow reading and make jumping to the next line harder.', 'Надто довгі рядки втомлюють очі та ускладнюють перехід на наступний рядок.',
    '<div style="width:100%"><p>Very long instructions spanning 2400px...</p></div>',
  ),

  divider: pair(
    'Separate distinct sections with semantic Divider', 'Відокремлення розділів через семантичний Divider',
    'Divider renders a native <hr> that screen readers recognize as a thematic break.', 'Divider рендерить нативний <hr>, який позначає змістовну межу.',
    '<section>...</section>\n<um-divider></um-divider>\n<section>...</section>',
    'Draw decorative borders between every single row', 'Декоративні лінії після кожного рядка без потреби',
    'Visual noise hides actual section boundaries; use whitespace (Stack gap) for related rows.', 'Зайві лінії створюють шум — для споріднених рядків достатньо відступів.',
    '<um-divider></um-divider><um-divider></um-divider>',
  ),

  spacer: pair(
    'Use Spacer intentionally inside flex toolbars', 'Використання Spacer у гнучких панелях',
    'Spacer pushes trailing toolbar actions cleanly in both LTR and RTL.', 'Spacer коректно відсуває дії на кінець панелі в LTR та RTL.',
    '<um-stack direction="horizontal" align="center">\n  <strong>Courses</strong>\n  <um-spacer></um-spacer>\n  <um-button size="sm">Export</um-button>\n</um-stack>',
    'Insert multiple empty Spacers instead of Stack gap', 'Кілька порожніх Spacer замість gap у Stack',
    'Repeated spacers bloat the DOM and drift out of sync across screens.', 'Повторювані spacer-елементи засмічують DOM і порушують ритм відступів.',
    '<p>Title</p><um-spacer y="4"></um-spacer><um-spacer y="4"></um-spacer><p>Body</p>',
  ),

  'aspect-ratio': pair(
    'Reserve media dimensions to prevent layout shift', 'Фіксація пропорцій медіа без стрибків верстки',
    'AspectRatio holds space while images or video load, preventing CLS jumps.', 'AspectRatio резервує місце під час завантаження, усуваючи стрибки сторінки.',
    '<um-aspect-ratio ratio="16/9">\n  <img src="/avatar-demo.svg" alt="Lecture preview" />\n</um-aspect-ratio>',
    'Crop tall text forms inside a fixed aspect ratio', 'Обрізання текстових форм у фіксованих пропорціях',
    'Text grows at 200% zoom and gets clipped when trapped in an aspect-ratio box.', 'Текст збільшується при масштабуванні 200% і обрізається у жорсткій рамці.',
    '<um-aspect-ratio ratio="16/9"><form>...</form></um-aspect-ratio>',
  ),

  'scroll-area': pair(
    'Cue overflow on scrollable panels with ScrollArea', 'Підказка прокрутки через ScrollArea',
    'Scroll shadows show that more items exist below or to the side, including in RTL.', 'Тіні прокрутки показують, що є ще вміст, зокрема й у режимі RTL.',
    '<um-scroll-shadow style="max-height:220px">\n  <ul>...</ul>\n</um-scroll-shadow>',
    'Nest multiple small scrollable boxes inside each other', 'Вкладені одна в одну малі області прокрутки',
    'Nested scroll traps frustrate wheel and touch scrolling.', 'Вкладені прокрутки перехоплюють колесо миші та жест свайпу.',
    '<um-scroll-shadow><um-scroll-shadow>...</um-scroll-shadow></um-scroll-shadow>',
  ),

  card: pair(
    'Keep interactive actions on inner buttons or links', 'Інтерактивні дії на кнопках або посиланнях усередині Card',
    'Card stays a structural container so nested controls remain valid HTML and keyboard-reachable.', 'Card лишається контейнером, тому вкладені кнопки й посилання зберігають валідний HTML.',
    '<um-card>\n  <div slot="header">Algorithms 101</div>\n  <p>Fall semester · 4 credits</p>\n  <div slot="footer"><um-button size="sm">Open syllabus</um-button></div>\n</um-card>',
    'Wrap a whole Card containing buttons inside a button', 'Обгортання картки з кнопками в одну кнопку',
    'Nested interactive elements violate HTML specs and break screen readers.', 'Вкладені інтерактивні елементи порушують HTML і ламають екранні диктори.',
    '<button><um-card><a href="#edit">Edit</a></um-card></button>',
  ),

  avatar: pair(
    'Supply initials fallback and meaningful alt text', 'Ініціали як запасний варіант і змістовний alt',
    'When a photo fails to load, initials keep the person identifiable.', 'Якщо фото не завантажиться, ініціали дозволяють упізнати людину.',
    '<um-avatar src="/avatar-demo.svg" name="Olena Koval" alt="Olena Koval"></um-avatar>',
    'Use Avatar with an empty fallback and no name', 'Avatar без імені, ініціалів та alt',
    'A broken image leaves a blank circle with no identity for any user.', 'Помилка завантаження залишає порожнє коло без підпису.',
    '<um-avatar src="/broken.png"></um-avatar>',
  ),

  user: pair(
    'Show name with concise role or handle context', 'Ім’я разом із короткою роллю або підписом',
    'Pairing Avatar, display name, and one-line metadata fits list rows and headers cleanly.', 'Поєднання аватара, імені та короткої ролі добре читається в рядках і заголовках.',
    '<um-user name="Taras Bondar" description="Course lead · CS"></um-user>',
    'Pack paragraphs or action buttons into description', 'Довгі абзаци або кнопки в полі description',
    'Keep User compact and place row actions beside it in a flex row.', 'Залишайте User компактним, а кнопки дій розміщуйте поруч.',
    '<um-user name="Taras" description="Teaches 4 courses and manages all grading rules in the faculty since 2019"></um-user>',
  ),

  badge: pair(
    'Keep counts concise and name what the badge counts', 'Короткі числа й зрозумілий контекст бейджа',
    'Short counts like “3” or “99+” avoid overflowing the corner of the target control.', 'Короткі значення на кшталт «3» або «99+» не перекривають елемент.',
    '<um-badge content="4" color="primary">\n  <um-button variant="bordered" aria-label="Notifications (4 unread)">Inbox</um-button>\n</um-badge>',
    'Put full sentences inside a floating corner Badge', 'Цілі речення всередині кутового Badge',
    'Long strings obscure the underlying icon or button — use Chip or Alert instead.', 'Довгий текст перекриває кнопку — для цього краще Chip або Alert.',
    '<um-badge content="Updated 5 minutes ago"><um-button>Inbox</um-button></um-badge>',
  ),

  chip: pair(
    'Use Chip for compact status labels or removable filters', 'Chip для компактних статусів і фільтрів',
    'Combine colour with clear text so status does not rely on colour alone.', 'Поєднуйте колір із текстом, щоб статус не залежав лише від кольору.',
    '<um-chip color="success" variant="flat">Published</um-chip>',
    'Use a clickable Chip instead of a primary action Button', 'Клікабельний Chip замість кнопки основної дії',
    'Chips represent attributes or filters; actions like “Submit” belong in Button.', 'Чипи позначають властивості чи фільтри; дії належать компоненту Button.',
    '<um-chip color="primary" onclick="submitForm()">Submit</um-chip>',
  ),

  code: pair(
    'Use Code for inline identifiers, flags, and tokens', 'Code для вбудованих ідентифікаторів і токенів',
    'Inline monospace styling distinguishes API names from surrounding prose.', 'Моноширинний стиль чітко відокремлює імена API від звичайного тексту.',
    '<p>Import <um-code>@umstack/core/css</um-code> once at startup.</p>',
    'Use inline Code for multi-line scripts', 'Вбудований Code для багаторядкових скриптів',
    'Multi-line commands need horizontal scroll and copy — use Snippet instead.', 'Багаторядкові команди потребують прокрутки й копіювання — використовуйте Snippet.',
    '<um-code>pnpm install && pnpm build && pnpm test</um-code>',
  ),

  kbd: pair(
    'Display real keyboard shortcuts with Kbd', 'Відображення реальних гарячих клавіш через Kbd',
    'Kbd marks actual keystrokes that match what the application listens for.', 'Kbd позначає справжні комбінації клавіш, які підтримує застосунок.',
    '<p>Open search with <um-kbd keys="command">K</um-kbd>.</p>',
    'Use Kbd as a visual tag for statuses or categories', 'Kbd як декоративний бейдж статусу',
    'Screen readers interpret <kbd> as keyboard input; use Chip or Badge for statuses.', 'Екранні диктори читають <kbd> як клавішу; для статусів є Chip або Badge.',
    '<um-kbd>Beta</um-kbd>',
  ),

  snippet: pair(
    'Use Snippet for copyable commands or tokens', 'Snippet для команд, які зручно копіювати',
    'Built-in clipboard copy and status feedback save users from manual selection errors.', 'Вбудоване копіювання з підтвердженням усуває помилки виділення.',
    '<um-snippet symbol="$">pnpm add @umstack/core @umstack/web</um-snippet>',
    'Include prompt symbols inside copied text manually', 'Вставлення символу $ у текст, що копіюється',
    'Let the symbol attribute render visually so pasted commands run cleanly.', 'Передавайте $ через атрибут symbol, щоб скопійована команда запускалася без правок.',
    '<pre>$ pnpm add @umstack/core</pre>',
  ),

  image: pair(
    'Always provide meaningful alt text or alt="" for decor', 'Змістовний alt або порожній alt="" для декору',
    'Explicit width/height or aspect ratio avoids layout shift while loading.', 'Явні розміри або пропорції запобігають стрибкам верстки.',
    '<um-image src="/avatar-demo.svg" alt="Student portal preview" width="320" height="180"></um-image>',
    'Omit alt or repeat “Image of...” filler text', 'Відсутній alt або зайве «Зображення...»',
    'Missing alt makes screen readers read raw file URLs.', 'Без alt екранний диктор зачитує шлях до файлу.',
    '<um-image src="/uploads/img_9281.png"></um-image>',
  ),

  tag: pair(
    'Keep Tag text short and provide clear remove labels', 'Короткий текст тегу та зрозуміле видалення',
    'Tags categorize items cleanly without crowding card headers.', 'Теги акуратно класифікують елементи, не перевантажуючи заголовки.',
    '<um-chip variant="flat" color="secondary">TypeScript</um-chip>',
    'Add 20 tags to every card in a dense grid', '20 тегів на кожній картці в сітці',
    'Too many tags hide the title and make scanning impossible.', 'Надмірна кількість тегів заважає зчитувати заголовки карток.',
    '<!-- 15+ chips wrapping over 4 lines inside one small card -->',
  ),

  counter: pair(
    'Bound Counter with min/max and clear item label', 'Обмеження min/max і чітка назва лічильника',
    'Users immediately see what quantity is changing and its allowed bounds.', 'Користувач одразу бачить, яку кількість змінює і які межі дозволені.',
    '<um-number-input name="seats" label="Lab seats" min="1" max="30" value="12"></um-number-input>',
    'Render +/- buttons with no accessible label', 'Кнопки +/- без доступної назви поля',
    'Unlabelled steppers give no context to keyboard or screen-reader users.', 'Непідписаний лічильник не пояснює, що саме збільшується.',
    '<um-number-input value="1"></um-number-input>',
  ),

  list: pair(
    'Use Listbox with an accessible label for rich selection', 'Listbox із назвою для списків із вибором',
    'Supports single/multiple selection, disabled keys, and keyboard roving focus.', 'Підтримує одиничний і множинний вибір, вимкнені пункти та клавіатурну навігацію.',
    '<um-listbox label="Enrolled sections" selection-mode="multiple">\n  <um-listbox-item value="lab-a">Lab A · Monday</um-listbox-item>\n  <um-listbox-item value="lab-b">Lab B · Wednesday</um-listbox-item>\n</um-listbox>',
    'Use Listbox for a simple navigation menu', 'Listbox замість навігаційних посилань',
    'Navigation items should be <a> links inside <nav>, not ARIA options.', 'Навігація має бути посиланнями <a> у <nav>, а не ARIA-опціями.',
    '<um-listbox><um-listbox-item value="/home">Home</um-listbox-item></um-listbox>',
  ),

  'tree-view': pair(
    'Use TreeView for real multi-level hierarchies', 'TreeView для багаторівневих ієрархій',
    'Arrow keys expand, collapse, and move across parent/child branches cleanly.', 'Стрілки клавіатури зручно розгортають і згортають вкладені гілки.',
    '<um-tree-view label="Project files"></um-tree-view>',
    'Use TreeView for a flat FAQ or two-link nav', 'TreeView для плоского FAQ або короткого меню',
    'Plain disclosures belong in Accordion and site links belong in SidebarNav.', 'Для розкриття тексту є Accordion, а для меню сайту — SidebarNav.',
    '<um-tree-view label="FAQ"><!-- flat Q&A items --></um-tree-view>',
  ),

  kanban: pair(
    'Keep column limits clear and keep the Move menu intact', 'Чіткі колонки й клавіатурне меню переміщення',
    'Kanban’s “Move to…” menu makes moving cards work for keyboard, touch, and screen readers.', 'Меню «Перемістити в…» дозволяє рухати картки з клавіатури й на сенсорних екранах.',
    '<um-kanban label="Sprint board"></um-kanban>',
    'Rely only on mouse drag-and-drop without button moves', 'Тільки перетягування мишею без альтернативи кнопкою',
    'Mouse-only drag fails WCAG 2.2 Dragging Movements and mobile usability.', 'Лише drag-and-drop порушує вимоги WCAG 2.2 і погано працює на телефонах.',
    '<div draggable="true">Task card (no keyboard move)</div>',
  ),

  table: pair(
    'Use native Table headers and scope attributes', 'Нативні заголовки таблиці та атрибути scope',
    'Real <thead>, <th scope="col">, and clear labels make rows navigable with screen readers.', 'Справжні <thead> і <th scope="col"> дозволяють читати таблицю за колонками.',
    '<um-table label="Semester grades">\n  <thead><tr><th scope="col">Course</th><th scope="col">Grade</th></tr></thead>\n  <tbody><tr><td>Algorithms</td><td>95</td></tr></tbody>\n</um-table>',
    'Build a data table out of nested flex divs', 'Верстка таблиці даних на вкладених div',
    'Div grids lose column-header announcements and table navigation shortcuts.', 'Сітка з div втрачає зв’язок між клітинкою та заголовком колонки.',
    '<div class="row"><div>Algorithms</div><div>95</div></div>',
  ),

  stat: pair(
    'Pair the metric value with label and trend direction', 'Значення показника з назвою та трендом',
    'Trend text explains the period and direction instead of relying on green/red colour alone.', 'Текст тренду пояснює період і напрямок, не покладаючись лише на колір.',
    '<um-stat label="Active students" value="1 240" trend="+8% vs last term" direction="up" tone="success"></um-stat>',
    'Show a bare number with colour-only delta', 'Голе число зі зміною лише кольором',
    'Without a unit or direction word, colour-blind users cannot tell if the figure rose or fell.', 'Без підпису й напрямку неможливо зрозуміти, виріс показник чи впав.',
    '<um-stat value="1240" trend="8%" tone="danger"></um-stat>',
  ),

  timeline: pair(
    'Order events consistently with exact timestamps', 'Послідовний порядок подій і зрозумілі дати',
    'Clear headings and dates let users trace status history at a glance.', 'Чіткі заголовки й дати дозволяють швидко простежити історію подій.',
    '<um-timeline>\n  <um-timeline-item title="Submitted" time="10:15">Assignment uploaded</um-timeline-item>\n  <um-timeline-item title="Reviewed" time="14:30">Grade published</um-timeline-item>\n</um-timeline>',
    'Dump huge multi-paragraph articles into timeline nodes', 'Величезні статті всередині пунктів шкали',
    'Timeline entries should stay scannable; link to a detail view for full logs.', 'Пункти хронології мають бути стислими; повний журнал відкривайте окремо.',
    '<um-timeline><um-timeline-item title="Log"><!-- 500 lines --></um-timeline-item></um-timeline>',
  ),

  'key-value': pair(
    'Summarize one record with concise label-value pairs', 'Стислий опис одного запису парами ключ-значення',
    'Definition-list semantics pair each property with its value cleanly.', 'Семантика списку визначень чітко пов’язує назву поля та його значення.',
    '<um-key-value>\n  <um-key-value-item label="Course code">CS-301</um-key-value-item>\n  <um-key-value-item label="Credits">4 ECTS</um-key-value-item>\n</um-key-value>',
    'Use KeyValue to compare 20 records side by side', 'KeyValue для порівняння 20 записів',
    'Multi-record comparison belongs in Table so columns align.', 'Для порівняння багатьох записів використовуйте Table.',
    '<!-- 20 repeated KeyValue blocks instead of one Table -->',
  ),

  carousel: pair(
    'Name the Carousel and keep rotation optional/pausable', 'Назва каруселі та керування автопрокруткою',
    'Users can step slide-by-slide with buttons or keyboard, and reduced motion stops rotation.', 'Користувач може гортати слайди кнопками чи клавіатурою, а reduced motion зупиняє рух.',
    '<um-carousel label="Campus photos">\n  <um-carousel-slide>Library</um-carousel-slide>\n  <um-carousel-slide>Lab</um-carousel-slide>\n</um-carousel>',
    'Hide critical warnings inside an auto-advancing slide', 'Критичні повідомлення на слайді з автопрокруткою',
    'Users miss key alerts hidden on slide 3; show important notices in Alert or Banner.', 'Важливі попередження на слайді легко пропустити — показуйте їх в Alert або Banner.',
    '<um-carousel autoplay interval="2000"><um-carousel-slide>Urgent deadline!</um-carousel-slide></um-carousel>',
  ),

  'diff-viewer': pair(
    'Provide clear before/after titles and accessible label', 'Назви версій «до/після» та доступний label',
    'DiffViewer renders semantic <del>/<ins> inside a table so changes are clear without colour.', 'DiffViewer використовує <del>/<ins> у таблиці, тому зміни зрозумілі навіть без кольору.',
    '<um-diff-viewer label="Policy changes" before-label="v1.0" after-label="v1.1"></um-diff-viewer>',
    'Show two colour-only blocks without labels or <del>/<ins>', 'Два блоки лише з кольором без міток',
    'Colour-blind and screen-reader users cannot distinguish additions from deletions.', 'Без маркерів +/- і <del>/<ins> неможливо відрізнити додане від видаленого.',
    '<pre style="color:red">old</pre><pre style="color:green">new</pre>',
  ),

  'line-chart': pair(
    'Set label, description with units, and explicit locale', 'Назва, опис з одиницями та явний locale',
    'Built-in data table and explicit units make trends understandable to everyone.', 'Вбудована таблиця даних та одиниці виміру роблять тренди зрозумілими всім.',
    '<um-line-chart label="Weekly active students" description="Count per week" locale="en-US"></um-line-chart>',
    'Plot 12 overlapping lines with no title or units', '12 ліній, що перекриваються, без назви й одиниць',
    'Spaghetti charts obscure trends; limit to 3–5 series or split into small charts.', 'Надмірна кількість серій заважає читати графік — обмежуйтеся 3–5 лініями.',
    '<um-line-chart></um-line-chart>',
  ),

  'bar-chart': pair(
    'Use BarChart for categorical comparisons starting at zero', 'BarChart для порівняння категорій від нуля',
    'Starting at zero preserves truthful visual proportions across categories.', 'Початок осі з нуля зберігає чесні пропорції між категоріями.',
    '<um-bar-chart label="Enrollments by faculty" description="Students" locale="en-US"></um-bar-chart>',
    'Use BarChart for 100 daily time-series points', 'BarChart для 100 щоденних точок у часі',
    'Dense continuous time series read much better as LineChart or CalendarHeatmap.', 'Для щільних часових рядів краще підходить LineChart або CalendarHeatmap.',
    '<um-bar-chart label="100 days"><!-- cramped bars --></um-bar-chart>',
  ),

  'donut-chart': pair(
    'Limit DonutChart to 2–6 slices that sum to a whole', '2–6 секторів у DonutChart, що складають ціле',
    'Grouping tiny slices into “Other” keeps labels legible and proportions clear.', 'Об’єднання дрібних часток в «Інше» зберігає читабельність.',
    '<um-donut-chart label="Budget share" description="Percent of total" locale="en-US"></um-donut-chart>',
    'Put 15 slices or unrelated percentages in DonutChart', '15 секторів або відсотки, що не дають 100%',
    'Too many slices become unreadable slivers — use BarChart for many categories.', 'Забагато секторів неможливо порівняти — використовуйте BarChart.',
    '<um-donut-chart label="15 categories"></um-donut-chart>',
  ),

  'chat-message': pair(
    'Include author, timestamp, and accessible feed region', 'Автор, час і доступна область чату',
    'ChatMessageList announces finished replies cleanly without spamming screen readers mid-stream.', 'ChatMessageList озвучує завершені відповіді, не перебиваючи під час стрімінгу.',
    '<um-chat-message author="Assistant" role="assistant" timestamp="14:02">Here is the syllabus link.</um-chat-message>',
    'Emit live-region announcements on every streamed token', 'Озвучування кожного окремого токена під час стрімінгу',
    'Token-by-token aria-live floods assistive technology with gibberish.', 'Постійна зміна aria-live на кожній літері робить чат нечитабельним.',
    '<div aria-live="assertive">H... He... Hel...</div>',
  ),

  sparkline: pair(
    'Give Sparkline a clear label alongside the headline stat', 'Підпис Sparkline поруч із головним числом',
    'Sparklines show direction quickly when paired with the exact current figure.', 'Спарклайн швидко показує напрямок поруч із точним поточним значенням.',
    '<um-sparkline label="7-day attendance trend" values="[82,85,84,88,91,90,94]"></um-sparkline>',
    'Use Sparkline when users need to read exact axis values', 'Sparkline там, де потрібні точні значення по осях',
    'Sparklines omit axes by design — use LineChart when exact ticks matter.', 'Спарклайн не має осей — для точних значень потрібен LineChart.',
    '<um-sparkline values="[10,20,30]"></um-sparkline>',
  ),

  heatmap: pair(
    'Name rows, columns, and share min/max across comparisons', 'Назви рядків, колонок і спільний масштаб min/max',
    'Consistent scale bounds let users compare two heatmaps honestly.', 'Спільні межі min/max дозволяють чесно порівнювати дві теплокарти.',
    '<um-heatmap label="Room utilization by hour" min="0" max="100"></um-heatmap>',
    'Rely on colour shade alone without labels or values', 'Лише відтінки кольору без підписів і значень',
    'Always provide accessible cell values and clear row/column headers.', 'Завжди додавайте доступні значення клітинок і підписи осей.',
    '<um-heatmap></um-heatmap>',
  ),

  'calendar-heatmap': pair(
    'Set explicit locale and clear legend for daily activity', 'Явний locale та зрозуміла легенда активності',
    'Shows daily streaks and seasonal clusters across months cleanly.', 'Наочно показує щоденну активність і сезонні сплески.',
    '<um-calendar-heatmap label="Daily submissions" locale="uk-UA"></um-calendar-heatmap>',
    'Use CalendarHeatmap for only 3 days of data', 'CalendarHeatmap лише для 3 днів даних',
    'A sparse 3-day dataset looks empty on a full calendar grid — use Stat or BarChart.', 'Для 3 днів календарна сітка майже порожня — краще Stat або BarChart.',
    '<um-calendar-heatmap label="3 days"></um-calendar-heatmap>',
  ),

  'file-viewer': pair(
    'Provide file name, type, and download fallback', 'Назва файлу, тип і посилання для завантаження',
    'Users can zoom, rotate, or download the original file even if inline preview is limited.', 'Користувач може масштабувати, повертати або завантажити файл у будь-якому разі.',
    '<um-file-viewer name="syllabus.pdf" src="/syllabus.pdf" mime-type="application/pdf"></um-file-viewer>',
    'Pass untrusted javascript: URLs or omit filename', 'Передача неперевіреного URL або відсутня назва файлу',
    'Always pass safe https/blob/relative URLs and a readable title for the viewer.', 'Передавайте лише безпечні URL і зрозумілу назву документа.',
    '<um-file-viewer src="javascript:alert(1)"></um-file-viewer>',
  ),

  alert: pair(
    'State what happened and how to fix it', 'Пояснення проблеми та способу виправлення',
    'Specific guidance saves users from guessing what went wrong.', 'Конкретна порада позбавляє користувача здогадок.',
    '<um-alert color="danger" title="Could not save grades">Check your connection and click Retry.</um-alert>',
    'Show vague error codes with no next step', 'Незрозумілий код помилки без наступного кроку',
    '“Error 500” tells a student or teacher nothing actionable.', '«Помилка 500» не пояснює, що робити далі.',
    '<um-alert color="danger">Error 500</um-alert>',
  ),

  toast: pair(
    'Use Toast for brief, non-blocking confirmations', 'Toast для коротких неблокуючих підтверджень',
    'Keep messages concise so users can read them before auto-dismissal (which pauses on hover/focus).', 'Тримайте текст коротким; автозакриття призупиняється при наведенні або фокусі.',
    'queue.add({ title: "Course archived", actionLabel: "Undo" })',
    'Put critical form validation errors only in a Toast', 'Критичні помилки форми лише у Toast',
    'A toast disappears before the user finishes fixing the fields — use inline Alert and field errors.', 'Тост зникає до виправлення полів — використовуйте Alert і помилки біля полів.',
    'queue.add({ title: "Fix 5 form errors above", timeout: 2000 })',
  ),

  progress: pair(
    'Use determinate Progress with clear label when measurable', 'Визначений Progress із підписом, коли прогрес відомий',
    'Backed by native <progress>, announcing exact percentage completion.', 'Побудовано на нативному <progress>, що озвучує точний відсоток.',
    '<um-progress label="Uploading assignment" value="65" max="100"></um-progress>',
    'Fake progress stuck at 99% for an unknown duration', 'Імітація прогресу на 99% для невідомого часу',
    'Use indeterminate mode (omit value) when completion time is unknown.', 'Якщо час невідомий, використовуйте невизначений режим без value.',
    '<um-progress value="99"></um-progress>',
  ),

  spinner: pair(
    'Give Spinner an accessible label describing the wait', 'Доступна назва Spinner про те, що завантажується',
    'Screen-reader users hear “Loading schedule” instead of silence.', 'Екранний диктор озвучує «Завантаження розкладу» замість тиші.',
    '<um-spinner label="Loading schedule"></um-spinner>',
    'Flash a Spinner for 50ms requests with no label', 'Спалах спінера на 50 мс без підпису',
    'Immediate flashes look like glitches and silent spinners leave assistive tech uninformed.', 'Короткі спалахи виглядають як збій, а спінер без label незрозумілий.',
    '<um-spinner></um-spinner>',
  ),

  'progress-circle': pair(
    'Always set a task label on ProgressCircle', 'Обов’язкова назва задачі для ProgressCircle',
    'Circular tracks need a text label so their meaning is clear in small cards.', 'Кільцевий індикатор потребує label, щоб було зрозуміло, що вимірюється.',
    '<um-progress-circle label="Storage used" value="72" show-value-label></um-progress-circle>',
    'Omit value and label for a bare coloured ring', 'Порожнє кольорове кільце без значення й підпису',
    'Without label or value, users cannot tell whether it shows progress or a decorative ring.', 'Без підпису й значення незрозуміло, чи це прогрес, чи декор.',
    '<um-progress-circle value="72"></um-progress-circle>',
  ),

  skeleton: pair(
    'Match Skeleton shape to the real content layout', 'Форма Skeleton відповідає реальній верстці',
    'Matching heights and widths prevents jarring layout jumps when data arrives.', 'Відповідні розміри прибирають різкі стрибки сторінки після завантаження.',
    '<um-skeleton style="height:1.5rem;width:60%"></um-skeleton>\n<um-skeleton style="height:1rem;width:90%"></um-skeleton>',
    'Keep Skeleton stuck forever when a request fails', 'Вічний Skeleton при помилці запиту',
    'Always replace Skeleton with an Alert + Retry button on error.', 'При помилці завжди замінюйте Skeleton на Alert із кнопкою повтору.',
    '<!-- Never switches out of skeleton on network error -->',
  ),

  banner: pair(
    'Use Banner sparingly for app-wide notices', 'Помірне використання Banner для системних оголошень',
    'One clear top notice with an action link keeps the workspace readable.', 'Одне чітке оголошення зверху з посиланням не заважає роботі.',
    '<um-banner tone="warning">Scheduled maintenance on Sunday 02:00–03:00 UTC.</um-banner>',
    'Stack three full-width Banners at the top of the screen', 'Три банери один під одним зверху сторінки',
    'Multiple banners push real content below the fold on laptops and phones.', 'Кілька банерів витісняють основний вміст за межі екрана.',
    '<um-banner>Notice 1</um-banner><um-banner>Notice 2</um-banner><um-banner>Notice 3</um-banner>',
  ),

  'empty-state': pair(
    'Explain why the view is empty and offer the next step', 'Пояснення порожнього стану та наступна дія',
    'Distinguishing “no results for filter” from “nothing created yet” helps users recover immediately.', 'Розрізнення «немає збігів фільтра» і «ще нічого не створено» підказує дію.',
    '<um-empty-state title="No matching courses" description="Clear the search filter or create a new course.">\n  <um-button slot="action" color="primary">Create course</um-button>\n</um-empty-state>',
    'Show a blank screen or terse “No data”', 'Порожній екран або сухе «Немає даних»',
    'Users cannot tell if the page failed to load or simply has no items yet.', 'Користувач не розуміє, чи стався збій, чи список справді порожній.',
    '<p>No data</p>',
  ),

  tabs: pair(
    'Use Tabs for sibling views within the same context', 'Tabs для пов’язаних розділів в одному контексті',
    'Arrow keys switch tabs in both LTR and RTL while keeping users on the same page.', 'Стрілки перемикають вкладки в LTR і RTL без переходу на іншу сторінку.',
    '<um-tabs aria-label="Course sections">\n  <um-tab slot="tab" value="overview">Overview</um-tab>\n  <um-tab slot="tab" value="grades">Grades</um-tab>\n  <um-tab-panel value="overview">Summary</um-tab-panel>\n  <um-tab-panel value="grades">Gradebook</um-tab-panel>\n</um-tabs>',
    'Use Tabs for a multi-step checkout or sequential wizard', 'Tabs для послідовного майстра кроків',
    'Sequential steps with validation belong in Stepper, not free-jumping Tabs.', 'Послідовні кроки з перевіркою краще будувати на Stepper.',
    '<um-tabs><um-tab value="1">Step 1</um-tab><um-tab value="2">Step 2</um-tab></um-tabs>',
  ),

  accordion: pair(
    'Use native Accordion for independent FAQ or detail panels', 'Нативний Accordion для FAQ і додаткових розділів',
    'Built on <details>/<summary>, so browser Find-in-Page opens matching answers automatically.', 'Побудовано на <details>/<summary>, тому пошук на сторінці автоматично розкриває відповіді.',
    '<um-accordion>\n  <um-accordion-item value="grading" title="How is attendance graded?">Attendance counts for 10%.</um-accordion-item>\n</um-accordion>',
    'Hide required form fields inside collapsed accordion items', 'Обов’язкові поля форми у згорнутих секціях',
    'Hidden invalid fields confuse users when form submission fails silently.', 'Приховані невалідні поля збивають із пантелику при надсиланні форми.',
    '<um-accordion><um-accordion-item title="Required"><um-input required></um-input></um-accordion-item></um-accordion>',
  ),

  breadcrumb: pair(
    'Show the path hierarchy with the current page marked', 'Ієрархія шляху з позначеною поточною сторінкою',
    'Breadcrumbs help users jump up a level and expose aria-current="page" on the last item.', 'Хлібні крихти дозволяють піднятися на рівень вище й позначають поточну сторінку.',
    '<um-breadcrumbs aria-label="Breadcrumb">\n  <um-breadcrumb-item href="#courses">Courses</um-breadcrumb-item>\n  <um-breadcrumb-item current>Algorithms 101</um-breadcrumb-item>\n</um-breadcrumbs>',
    'Use Breadcrumbs for linear wizard steps', 'Хлібні крихти для кроків майстра',
    'Breadcrumbs represent parent-child hierarchy, not sequential progress — use Stepper.', 'Хлібні крихти показують ієрархію, а не етапи процесу — для етапів є Stepper.',
    '<um-breadcrumbs><um-breadcrumb-item>Step 1</um-breadcrumb-item><um-breadcrumb-item>Step 2</um-breadcrumb-item></um-breadcrumbs>',
  ),

  navbar: pair(
    'Keep top-level links concise with a mobile menu toggle', 'Стисла верхня навігація з мобільним меню',
    'A focused set of 4–6 links prevents wrapping collisions and scales down to mobile cleanly.', '4–6 головних пунктів не перекриваються та акуратно згортаються на телефонах.',
    '<um-navbar aria-label="Primary">\n  <a slot="brand" href="#home">UMSystem</a>\n  <um-nav-link href="#courses" active>Courses</um-nav-link>\n</um-navbar>',
    'Stuff 15 top-level links and nested dropdowns into Navbar', '15 посилань у верхній панелі навігації',
    'Overcrowded headers wrap awkwardly and hide the brand on smaller laptops.', 'Перевантажена панель переноситься в кілька рядків і ховає бренд.',
    '<um-navbar><!-- 15 top-level links --></um-navbar>',
  ),

  link: pair(
    'Write descriptive link text that makes sense out of context', 'Описовий текст посилання, зрозумілий без контексту',
    'Screen-reader users often scan a list of links without surrounding sentences.', 'Користувачі дикторів часто переглядають список усіх посилань на сторінці.',
    '<um-link href="#syllabus">Read the Fall 2026 syllabus</um-link>',
    'Use “Click here” or bare URLs as link text', 'Текст «Натисніть тут» або сирий URL',
    '“Click here” gives zero information about where the link goes.', '«Натисніть тут» не пояснює, куди веде посилання.',
    '<um-link href="#syllabus">Click here</um-link>',
  ),

  menu: pair(
    'Group Menu actions logically with short verb labels', 'Логічне групування дій у Menu з дієсловами',
    'Sections and dividers separate safe actions from destructive ones.', 'Розділи й розділювачі відокремлюють безпечні дії від видалення.',
    '<um-menu label="Course actions">\n  <um-menu-item value="edit">Edit details</um-menu-item>\n  <um-menu-divider></um-menu-divider>\n  <um-menu-item value="delete" color="danger">Delete course</um-menu-item>\n</um-menu>',
    'Use Menu to pick a form value', 'Menu для вибору значення у формі',
    'Menus run commands; form selection belongs in Select or Radio.', 'Меню виконує команди; вибір значення у формі належить Select або Radio.',
    '<um-menu label="Choose country"><!-- 100 countries --></um-menu>',
  ),

  pagination: pair(
    'Sync Pagination with URL or table state and label nav', 'Синхронізація Pagination зі станом і назвою',
    'Explicit total pages and accessible prev/next labels keep keyboard and RTL navigation clear.', 'Явна кількість сторінок і підписи стрілок працюють передбачувано в LTR і RTL.',
    '<um-pagination total="12" page="3" aria-label="Course pages"></um-pagination>',
    'Hide total count or reset focus to body on page change', 'Приховування кількості сторінок або втрата фокусу',
    'Keep focus stable and announce the current page cleanly.', 'Зберігайте фокус стабільним і чітко позначайте активну сторінку.',
    '<um-pagination total="0"></um-pagination>',
  ),

  stepper: pair(
    'Use Stepper for 3–6 clear sequential workflow steps', 'Stepper для 3–6 зрозумілих послідовних кроків',
    'Shows completed, active, and upcoming steps with concise labels.', 'Показує виконані, поточний і наступні кроки зі стислими назвами.',
    '<um-stepper label="Course setup">\n  <um-stepper-item value="details" title="Details"></um-stepper-item>\n  <um-stepper-item value="students" title="Students"></um-stepper-item>\n  <um-stepper-item value="review" title="Review"></um-stepper-item>\n</um-stepper>',
    'Create a 12-step horizontal Stepper', 'Горизонтальний Stepper із 12 кроків',
    'Too many horizontal steps overflow narrow screens — consolidate into 3–6 stages.', 'Занадто багато горизонтальних кроків ламають верстку — об’єднайте їх у 3–6 етапів.',
    '<um-stepper><!-- 12 horizontal steps --></um-stepper>',
  ),

  'nav-link': pair(
    'Mark the active route with active (aria-current="page")', 'Позначення активного маршруту через active',
    'NavLink styles and announces the current page consistently across sidebars and navbars.', 'NavLink однаково оформлює й озвучує поточну сторінку в меню.',
    '<nav aria-label="Course sections">\n  <um-nav-link href="#overview" active>Overview</um-nav-link>\n  <um-nav-link href="#students">Students</um-nav-link>\n</nav>',
    'Use an onclick div instead of a real NavLink anchor', 'Звичайний div з onclick замість NavLink',
    'Divs cannot be opened in a new tab, bookmarked, or focused by default.', 'Div не відкривається в новій вкладці й не працює як справжнє посилання.',
    '<div class="nav-item active" onclick="go(\'overview\')">Overview</div>',
  ),

  'sidebar-nav': pair(
    'Organize links into clear labelled sections', 'Організація посилань у зрозумілі розділи',
    'SidebarNav gives large workspaces clear grouping and keyboard focus order.', 'SidebarNav впорядковує великі інтерфейси та зберігає порядок фокусу.',
    '<um-sidebar-nav label="Workspace">\n  <um-nav-link href="#courses" active>Courses</um-nav-link>\n  <um-nav-link href="#reports">Reports</um-nav-link>\n</um-sidebar-nav>',
    'Nest four levels of collapsing menus inside SidebarNav', 'Чотири рівні вкладених меню в SidebarNav',
    'Deep nesting hides destinations; keep sidebar navigation to 1–2 levels.', 'Глибока вкладеність ховає розділи — обмежуйтеся 1–2 рівнями.',
    '<um-sidebar-nav><!-- 4 nested levels --></um-sidebar-nav>',
  ),

  modal: pair(
    'Provide a clear heading and restore focus on close', 'Чіткий заголовок і повернення фокусу після закриття',
    'Native <dialog>.showModal() traps focus, handles Escape, and returns focus to the trigger.', 'Нативний <dialog>.showModal() утримує фокус, обробляє Escape і повертає фокус на кнопку.',
    '<um-modal open>\n  <um-modal-header>Edit course title</um-modal-header>\n  <um-modal-body><um-input label="Title"></um-input></um-modal-body>\n  <um-modal-footer><um-button color="primary">Save</um-button></um-modal-footer>\n</um-modal>',
    'Open a Modal on top of another Modal', 'Відкриття одного Modal поверх іншого Modal',
    'Stacked modals disorient users and complicate focus restoration — use one flow or a dedicated page.', 'Накладені діалоги дезорієнтують і ламають повернення фокусу.',
    '<um-modal open><um-modal open>Nested modal</um-modal></um-modal>',
  ),

  drawer: pair(
    'Use Drawer for contextual editing or filter panels', 'Drawer для контекстного редагування або фільтрів',
    'Slide-over drawers keep context visible while providing room for forms and filters.', 'Бічна панель залишає контекст поруч і дає простір для фільтрів або деталей.',
    '<um-drawer placement="right" label="Filter courses">\n  <um-select label="Faculty"></um-select>\n</um-drawer>',
    'Use Drawer for a tiny two-word confirmation', 'Drawer для короткого підтвердження з двох слів',
    'Destructive confirmations belong in AlertDialog so the decision is centered and unmistakable.', 'Підтвердження видалення належить AlertDialog, а не бічній панелі.',
    '<um-drawer><p>Delete?</p><um-button color="danger">Yes</um-button></um-drawer>',
  ),

  'alert-dialog': pair(
    'Name the specific item and label buttons with verbs', 'Конкретна назва об’єкта й дієслова на кнопках',
    'Saying “Delete Algorithms 101” and “Delete course” / “Cancel” prevents costly mistakes.', 'Конкретні кнопки «Видалити курс» і «Скасувати» зменшують ризик помилки.',
    '<um-alert-dialog title="Delete Algorithms 101?" confirm-label="Delete course" cancel-label="Cancel">\n  This removes all draft modules permanently.\n</um-alert-dialog>',
    'Ask “Are you sure?” with “Yes” and “No” buttons', 'Запитання «Ви впевнені?» з кнопками «Так» і «Ні»',
    'Users scanning quickly cannot tell what “Yes” confirms.', 'При швидкому перегляді незрозуміло, що саме підтверджує «Так».',
    '<um-alert-dialog title="Are you sure?" confirm-label="Yes" cancel-label="No"></um-alert-dialog>',
  ),

  'command-palette': pair(
    'Provide a visible trigger alongside the keyboard shortcut', 'Видима кнопка запуску разом із гарячою клавішею',
    'Touch and first-time users need a visible Search button, not only Cmd/Ctrl+K.', 'Користувачі на сенсорних екранах потребують видимої кнопки, а не лише Cmd/Ctrl+K.',
    '<um-button type="button" onclick="palette.showModal()">Search (⌘K)</um-button>\n<um-command-palette id="palette" label="Quick search" hotkey="mod+k"></um-command-palette>',
    'Hide essential navigation exclusively behind Cmd+K', 'Приховування основної навігації лише за Cmd+K',
    'Shortcuts speed up power users but must never replace visible navigation.', 'Гарячі клавіші доповнюють, але не замінюють видиму навігацію.',
    '<um-command-palette hotkey="mod+k"><!-- no visible trigger --></um-command-palette>',
  ),

  'product-tour': pair(
    'Keep tours short, skippable, and user-initiated', 'Короткий тур із можливістю пропустити',
    '3–5 focused steps with a clear Skip button respect users’ time and restore focus cleanly.', '3–5 коротких кроків із кнопкою «Пропустити» поважають час користувача.',
    '<um-product-tour label="Workspace tour"></um-product-tour>',
    'Force a 15-step unskippable tour on every sign-in', 'Примусовий 15-кроковий тур при кожному вході',
    'Blocking experienced users from their task causes instant frustration.', 'Блокування роботи на кожному вході дратує користувачів.',
    '<!-- 15 mandatory steps with no Skip button -->',
  ),

  'feature-hint': pair(
    'Use FeatureHint for one subtle new-feature callout', 'FeatureHint для однієї ненав’язливої підказки',
    'Point to a real control with a short explanation and a Dismiss button.', 'Вказуйте на реальний елемент коротким поясненням і кнопкою закриття.',
    '<um-feature-hint title="Export CSV" description="Download filtered grades in one click."></um-feature-hint>',
    'Cover the interface with five pulsing hints at once', 'П’ять пульсуючих підказок одночасно на екрані',
    'Multiple beacons compete for attention and distract from the primary workflow.', 'Кілька підказок водночас створюють візуальний шум.',
    '<um-feature-hint></um-feature-hint><um-feature-hint></um-feature-hint>',
  ),

  popover: pair(
    'Use Popover for small interactive floating panels', 'Popover для невеликих інтерактивних панелей',
    'Popover uses the native Popover API and allows inputs, links, and buttons inside.', 'Popover працює на нативному Popover API й підтримує поля, посилання та кнопки всередині.',
    '<um-popover>\n  <um-button slot="trigger" type="button">Filter</um-button>\n  <div><um-checkbox>Only active</um-checkbox></div>\n</um-popover>',
    'Put a full multi-section form inside a tiny Popover', 'Велика форма в маленькому Popover',
    'Large editing flows belong in Modal or Drawer so they have proper scroll and focus trapping.', 'Великі форми краще відкривати в Modal або Drawer.',
    '<um-popover><form><!-- 15 fields --></form></um-popover>',
  ),

  tooltip: pair(
    'Use Tooltip only for brief non-interactive hints', 'Tooltip лише для короткого тексту без кнопок',
    'Tooltips open on hover and focus and add supplementary context via aria-describedby.', 'Tooltip відкривається при наведенні та фокусі й додає опис через aria-describedby.',
    '<um-tooltip content="Export current view as CSV">\n  <um-button type="button" variant="bordered">Export</um-button>\n</um-tooltip>',
    'Put clickable links or essential error messages inside Tooltip', 'Посилання або критичні помилки всередині Tooltip',
    'Touch users cannot hover, and links inside tooltips are unreachable — use Popover or Alert.', 'На сенсорних екранах немає наведення, а посилання в підказці недосяжні — краще Popover.',
    '<um-tooltip content="Click here for help"><um-button>?</um-button></um-tooltip>',
  ),

  dropdown: pair(
    'Trigger Dropdown from a clear native button', 'Запуск Dropdown із чіткої нативної кнопки',
    'Dropdown items render native buttons with proper disabled state and keyboard arrow navigation.', 'Пункти Dropdown — це нативні кнопки з коректним disabled і навігацією стрілками.',
    '<um-dropdown>\n  <um-button slot="trigger" variant="bordered">Actions</um-button>\n  <um-dropdown-item value="duplicate">Duplicate</um-dropdown-item>\n  <um-dropdown-item value="archive">Archive</um-dropdown-item>\n</um-dropdown>',
    'Use Dropdown as a replacement for form Select', 'Dropdown замість Select у формі',
    'Dropdown does not participate in native FormData or Constraint Validation.', 'Dropdown не бере участі у FormData та нативній валідації форми.',
    '<form><um-dropdown><um-dropdown-item>Option A</um-dropdown-item></um-dropdown></form>',
  ),

  hooks: pair(
    'Clean up subscriptions and respect reduced motion', 'Очищення підписок і повага до reduced motion',
    'Always dispose media-query or controller subscriptions on unmount to avoid leaks.', 'Завжди скасовуйте підписки під час розмонтування, щоб уникнути витоків пам’яті.',
    'const media = createMediaQuery("(prefers-reduced-motion: reduce)")\nconst stop = media.subscribe(reduced => applyMotion(!reduced))\n// On unmount:\nstop()',
    'Subscribe to window listeners without cleanup', 'Підписка на події window без очищення',
    'Unremoved listeners keep firing after navigation and retain detached DOM nodes.', 'Невидалені слухачі продовжують спрацьовувати після переходу й тримають старий DOM.',
    'window.matchMedia("(prefers-reduced-motion: reduce)").addEventListener("change", update)',
  ),
}

export function getGoodBadExample(slug: string): GoodBadExample | undefined {
  return goodBadExamples[slug]
}

export interface GoodBadCoverageIssue {
  readonly slug: string
  readonly name: string
  readonly issues: readonly string[]
}

export function findMissingGoodBadExamples(
  entries: readonly Pick<ComponentEntry, 'slug' | 'name'>[],
  examples: Readonly<Record<string, GoodBadExample>> = goodBadExamples,
): GoodBadCoverageIssue[] {
  const failures: GoodBadCoverageIssue[] = []

  for (const entry of entries) {
    const item = examples[entry.slug]
    if (!item) {
      failures.push({
        slug: entry.slug,
        name: entry.name,
        issues: ['missing good and bad example'],
      })
      continue
    }

    const issues: string[] = []
    for (const side of ['good', 'bad'] as const) {
      const part = item[side]
      if (!part.title.en.trim()) issues.push(`${side}.title.en is empty`)
      if (!part.title.uk.trim()) issues.push(`${side}.title.uk is empty`)
      if (!part.reason.en.trim()) issues.push(`${side}.reason.en is empty`)
      if (!part.reason.uk.trim()) issues.push(`${side}.reason.uk is empty`)
      if (!part.code.trim()) issues.push(`${side}.code is empty`)
    }
    if (item.good.code.trim() && item.good.code.trim() === item.bad.code.trim()) {
      issues.push('good.code and bad.code must differ')
    }

    if (issues.length > 0) {
      failures.push({ slug: entry.slug, name: entry.name, issues })
    }
  }

  return failures
}
