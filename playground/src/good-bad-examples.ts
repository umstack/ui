import type { ComponentEntry } from './registry'

export interface BilingualCopy {
  readonly en: string
  readonly uk: string
}

export interface ExampleSide {
  readonly title: BilingualCopy
  readonly reason: BilingualCopy
  readonly code: string
}

export interface GoodBadExample {
  readonly good: ExampleSide
  readonly bad: ExampleSide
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
    'Let the form collect, check and reset the fields', 'Дайте формі самій зібрати, перевірити й скинути поля',
    'With a real <form>, Enter submits, empty required fields are reported, and Reset returns the starting values.', 'Зі справжнім <form> клавіша Enter надсилає дані, порожні обов’язкові поля підсвічуються, а «Скинути» повертає початкові значення.',
    `<form id="course-form">
  <um-input name="courseName" label="Course name" required></um-input>
  <um-button type="submit" color="primary">Save</um-button>
  <um-button type="reset" variant="bordered">Reset</um-button>
</form>`,
    'Read every field by hand in a click handler', 'Зчитувати кожне поле вручну після натискання',
    'Without a form, Enter does nothing, required fields are not checked, and you must write the reset yourself.', 'Без форми Enter не працює, обов’язкові поля не перевіряються, а скидання доведеться писати самостійно.',
    `<div>
  <um-input id="course" label="Course name"></um-input>
  <um-button onclick="saveById('course')">Save</um-button>
</div>`,
  ),

  button: pair(
    'Say what happens after the click', 'Напишіть, що станеться після натискання',
    'A verb and an object, such as “Publish course”, is clear even when a person reads only the button.', 'Дієслово з об’єктом, як-от «Опублікувати курс», зрозуміле навіть без решти сторінки.',
    `<um-button type="button" color="primary">Publish course</um-button>`,
    'Open another page from a button with a vague label', 'Відкривати іншу сторінку кнопкою з нечітким підписом',
    'A click handler cannot be opened in a new tab, and “OK” does not say where it leads. Use Link for pages.', 'Такий перехід не відкрити в новій вкладці, а «ОК» не пояснює, куди він веде. Для сторінок є Link.',
    `<um-button onclick="location.href='/courses'">OK</um-button>`,
  ),

  'icon-button': pair(
    'Name the action when only an icon is visible', 'Назвіть дію, якщо видно лише іконку',
    'aria-label is what a screen reader says and what voice control listens for.', 'Саме aria-label озвучує програма зчитування з екрана, і за ним працює голосове керування.',
    `<um-button icon-only aria-label="Delete draft" variant="light">
  <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M6 7h12l-1 13H7L6 7Zm3-3h6" /></svg>
</um-button>`,
    'Leave the icon without a name', 'Залишити іконку без назви',
    'A screen reader says only “button”, so nobody knows that it deletes something.', 'Програма зчитування з екрана скаже лише «кнопка», і ніхто не дізнається, що вона видаляє.',
    `<um-button icon-only variant="light">
  <svg viewBox="0 0 24 24"><path d="M6 7h12l-1 13H7L6 7Zm3-3h6" /></svg>
</um-button>`,
  ),

  toggle: pair(
    'Keep the label the same in both states', 'Не змінюйте підпис разом зі станом',
    'The pressed look and aria-pressed already show the state, so “Show archived” stays true either way.', 'Стан уже видно з вигляду кнопки та aria-pressed, тому «Показати архівні» лишається правильним завжди.',
    `<um-toggle-button selected>Show archived courses</um-toggle-button>`,
    'Collect consent in a form with Toggle', 'Збирати згоду у формі через Toggle',
    'Toggle sends nothing with the form, so the answer is lost. Use Checkbox.', 'Toggle нічого не надсилає разом із формою, тому відповідь загубиться. Використовуйте Checkbox.',
    `<form>
  <um-toggle-button>I agree to the terms</um-toggle-button>
  <um-button type="submit">Continue</um-button>
</form>`,
  ),

  'button-group': pair(
    'Join two or three actions on the same thing', 'Об’єднуйте дві-три дії над одним об’єктом',
    'Buttons that touch look related, so they should be: here both move through the same slides.', 'З’єднані кнопки сприймаються як пов’язані. Тут обидві гортають ті самі слайди.',
    `<um-button-group>
  <um-button type="button">Previous slide</um-button>
  <um-button type="button">Next slide</um-button>
</um-button-group>`,
    'Put Save and Delete side by side in one group', 'Ставити «Зберегти» і «Видалити» впритул',
    'There is no gap between the buttons, so a small slip deletes the work.', 'Між кнопками немає відступу, тож через випадковий промах можна втратити роботу.',
    `<um-button-group>
  <um-button type="button" color="primary">Save</um-button>
  <um-button type="button" color="danger">Delete all</um-button>
</um-button-group>`,
  ),

  'copy-button': pair(
    'Say what will be copied', 'Напишіть, що саме буде скопійовано',
    'With several copy buttons on a page, “Copy invite link” is clear on its own.', 'Коли на сторінці кілька таких кнопок, «Копіювати посилання-запрошення» зрозуміле без контексту.',
    `<um-copy-button text="https://example.com/invite/42" label="Copy invite link" copied-label="Invite link copied"></um-copy-button>`,
    'Forget the text to copy', 'Забути текст для копіювання',
    'Without text the button is disabled, and the default label “Copy” does not explain why.', 'Без text кнопка вимкнена, а стандартний підпис «Copy» не пояснює чому.',
    `<um-copy-button></um-copy-button>`,
  ),

  'floating-action': pair(
    'Keep one for the main task of the screen', 'Одна кнопка для головної дії екрана',
    'It stays above the content all the time, so it must be worth that place.', 'Вона завжди лежить поверх вмісту, тож має бути справді потрібною.',
    `<um-floating-action label="Add course" extended color="primary">
  <span slot="icon">+</span>
</um-floating-action>`,
    'Place several in the same corner', 'Кілька кнопок в одному куті',
    'They cover each other and the end of the page. Put extra actions in Dropdown.', 'Вони перекривають одна одну й кінець сторінки. Додаткові дії сховайте в Dropdown.',
    `<um-floating-action label="Add course"><span slot="icon">+</span></um-floating-action>
<um-floating-action label="Help"><span slot="icon">?</span></um-floating-action>`,
  ),

  form: pair(
    'Give every field a name and leave Submit enabled', 'Дайте кожному полю name і не вимикайте кнопку надсилання',
    'The name becomes the key of the value. On submit, the browser points to the first field that needs attention.', 'name стає ключем значення. Під час надсилання браузер сам покаже перше поле, яке треба виправити.',
    `<um-form>
  <um-input name="email" type="email" label="Work email" required></um-input>
  <um-button type="submit" color="primary">Continue</um-button>
</um-form>`,
    'Keep Submit disabled until everything is right', 'Тримати кнопку вимкненою, доки все не заповнено',
    'A disabled button does not say which field is wrong, so people get stuck.', 'Вимкнена кнопка не підказує, яке поле неправильне, і людина не знає, що робити.',
    `<um-form>
  <um-input name="email" type="email" label="Work email" required></um-input>
  <um-button type="submit" disabled>Continue</um-button>
</um-form>`,
  ),

  input: pair(
    'Show a label and explain how to fix the value', 'Покажіть підпис і поясніть, як виправити значення',
    'The label stays visible while typing, and the message gives an example of a correct answer.', 'Підпис видно й під час введення, а повідомлення містить приклад правильної відповіді.',
    `<um-input name="email" type="email" label="Email" error-message="Add the part after @, for example ada@example.com"></um-input>`,
    'Use the placeholder instead of a label', 'Замінити підпис текстом-підказкою',
    'The hint disappears after the first letter, and “Invalid” does not help to correct the value.', 'Підказка зникає після першої літери, а «Invalid» не допомагає виправити значення.',
    `<um-input name="email" type="email" placeholder="Email" error-message="Invalid"></um-input>`,
  ),

  textarea: pair(
    'Say what to write and leave enough room', 'Підкажіть, що писати, і залиште достатньо місця',
    'The description answers “how much and about what” before a person starts.', 'Опис одразу відповідає на запитання «скільки і про що писати».',
    `<um-textarea name="summary" label="Course summary" description="Two or three sentences about what students will learn." rows="4"></um-textarea>`,
    'Ask for a long answer in a one-line field', 'Просити довгу відповідь у полі на один рядок',
    'Only a small part of the text is visible, so it is hard to read it again and correct it.', 'Видно лише невелику частину тексту, тож його важко перечитати й виправити.',
    `<um-input name="summary" label="Describe the course in a few sentences"></um-input>`,
  ),

  select: pair(
    'Offer a known list of about 5 to 25 options', 'Пропонуйте відомий список приблизно з 5–25 варіантів',
    'Select opens the system list, which is comfortable on a phone and works with the keyboard.', 'Select відкриває системний список: він зручний на телефоні й працює з клавіатури.',
    `<um-select name="department" label="Department" placeholder="Choose a department" required
  options='[{"value":"cs","label":"Computer Science"},{"value":"math","label":"Mathematics"},{"value":"law","label":"Law"}]'></um-select>`,
    'Hide a yes or no question in a list', 'Ховати запитання «так чи ні» у списку',
    'People must open the list to see two answers. Use Radio, or Checkbox for a single yes.', 'Щоб побачити дві відповіді, треба відкрити список. Краще Radio або Checkbox для одного «так».',
    `<um-select name="online" label="Is the course online?" options='[{"value":"yes","label":"Yes"},{"value":"no","label":"No"}]'></um-select>`,
  ),

  'range-slider': pair(
    'Show both values, and give the scale round limits', 'Показуйте обидва значення та задавайте круглі межі шкали',
    'People see what they chose without counting along the line.', 'Людина бачить, що вибрала, і не вгадує за довжиною лінії.',
    `<um-range-slider label="Tuition fee, EUR" max="5000" step="100" default-value="[1000,3000]" show-value></um-range-slider>`,
    'Ask for exact values', 'Питати точні значення',
    'Nobody hits minute 437 with a finger. Two number or time fields are faster.', 'Пальцем не влучити у 437-му хвилину. Два поля для чисел або часу швидші.',
    `<um-range-slider label="Minutes of the day" max="1440" default-value="[437,1012]"></um-range-slider>`,
  ),
  'editable-text': pair(
    'Change one value where people read it', 'Змінюйте одне значення там, де його читають',
    'A new name takes one press, and the page stays as it is.', 'Нова назва потребує одного натискання, а сторінка залишається такою самою.',
    `<um-editable-text label="Course name" default-value="Linear Algebra" required></um-editable-text>`,
    'Build a form from it', 'Складати з нього форму',
    'People cannot see what they may fill in, and every value is saved on its own. Use plain fields and one button.', 'Не видно, що можна заповнити, і кожне значення зберігається окремо. Візьміть звичайні поля та одну кнопку.',
    `<um-editable-text label="First name" placeholder="Empty"></um-editable-text>
<um-editable-text label="Last name" placeholder="Empty"></um-editable-text>
<um-editable-text label="City" placeholder="Empty"></um-editable-text>`,
  ),
  'rich-select': pair(
    'Help people tell similar options apart', 'Допоможіть розрізнити схожі варіанти',
    'Two teachers can have the same name. A second line and a picture show who is who.', 'Двоє викладачів можуть мати однакове ім’я. Другий рядок і фото показують, хто є хто.',
    `<um-rich-select name="teacher" label="Course teacher" searchable
  options='[{"value":"1","label":"Olena Kovalenko","description":"Professor, algorithms","badge":"👩‍🏫"},{"value":"2","label":"Olena Kovalenko","description":"Lecturer, geometry","badge":"👩‍💻"}]'></um-rich-select>`,
    'Decorate a short plain list', 'Прикрашати короткий простий список',
    'The pictures say nothing new. Select opens the system list, which is better on a phone.', 'Зображення не додають нічого нового. Select відкриває системний список, зручніший на телефоні.',
    `<um-rich-select name="answer" label="Semester" options='[{"value":"1","label":"Autumn","badge":"🍂"},{"value":"2","label":"Spring","badge":"🌱"}]'></um-rich-select>`,
  ),

  'checkbox-group': pair(
    'Ask one question above all the options', 'Поставте одне запитання над усіма варіантами',
    'The group label is read together with each option, so “Email” makes sense.', 'Назва групи озвучується разом із кожним варіантом, тому «Email» зрозуміле.',
    `<um-checkbox-group name="channels" label="How should we contact you?">
  <um-checkbox value="email">Email</um-checkbox>
  <um-checkbox value="sms">SMS</um-checkbox>
</um-checkbox-group>`,
    'Leave related checkboxes without a common name', 'Залишити пов’язані прапорці без спільної назви',
    '“Email” and “SMS” alone do not say what a person agrees to.', 'Самі по собі «Email» і «SMS» не пояснюють, на що людина погоджується.',
    `<um-checkbox name="email">Email</um-checkbox>
<um-checkbox name="sms">SMS</um-checkbox>`,
  ),

  checkbox: pair(
    'Write what a tick means', 'Пишіть, що означає позначка',
    'A positive sentence is clear in both states: ticked means yes, empty means no.', 'Ствердне речення зрозуміле в обох станах: є позначка — так, немає — ні.',
    `<um-checkbox name="digest" value="weekly">Send me a weekly summary</um-checkbox>`,
    'Use “do not” in the label', 'Писати підпис із запереченням',
    'With two negatives, people cannot tell whether a tick turns the emails on or off.', 'Через подвійне заперечення незрозуміло, вмикає позначка листи чи вимикає.',
    `<um-checkbox name="noDigest">Do not stop weekly emails</um-checkbox>`,
  ),

  radio: pair(
    'Show two to six options when only one can be chosen', 'Покажіть два–шість варіантів, коли обрати можна лише один',
    'All answers are visible at once, so they are easy to compare.', 'Усі відповіді видно одразу, тож їх легко порівняти.',
    `<um-radio-group name="grading" aria-label="Grading scale" value="ects">
  <um-radio value="ects">ECTS (A–F)</um-radio>
  <um-radio value="pass">Pass or fail</um-radio>
</um-radio-group>`,
    'Use one radio button on its own', 'Ставити одну радіокнопку',
    'After a click it cannot be cleared. Use Checkbox for a single yes.', 'Після натискання її не можна зняти. Для одного «так» є Checkbox.',
    `<um-radio name="subscribe" value="yes">Subscribe to updates</um-radio>`,
  ),

  switch: pair(
    'Turn a setting on or off at once', 'Вмикайте й вимикайте налаштування одразу',
    'People expect a switch to work immediately, without a Save button.', 'Від перемикача очікують негайної дії, без кнопки «Зберегти».',
    `<um-switch name="autoSave" checked>Save drafts automatically</um-switch>`,
    'Write the state inside the label', 'Писати стан у самому підписі',
    'When it is off, the label still says “on”, and the two contradict each other.', 'Коли перемикач вимкнено, підпис і далі каже «увімкнено» — вони суперечать одне одному.',
    `<um-switch name="alerts">Alerts are on</um-switch>`,
  ),

  slider: pair(
    'Use it when a rough value is enough', 'Використовуйте, коли досить приблизного значення',
    'A short range with a clear step is easy to set, and show-value displays the number.', 'Невеликий діапазон із чітким кроком легко налаштувати, а show-value показує число.',
    `<um-slider name="speed" label="Playback speed" min="0.5" max="2" step="0.25" value="1" show-value></um-slider>`,
    'Ask for an exact sum of money', 'Запитувати точну суму грошей',
    'Each millimetre changes the sum by hundreds. Use MoneyField.', 'Кожен міліметр змінює суму на сотні. Для грошей є MoneyField.',
    `<um-slider name="amount" label="Invoice amount, UAH" min="0" max="100000"></um-slider>`,
  ),

  'number-input': pair(
    'Set the limits and name the unit', 'Задайте межі й назвіть одиницю виміру',
    'min and max stop impossible answers, and “credits” says what is counted.', 'min і max не пропускають неможливих відповідей, а «кредити» пояснює, що рахуємо.',
    `<um-number-input name="credits" label="Course credits" min="1" max="12" step="1" value="4"></um-number-input>`,
    'Collect a postal code', 'Збирати поштовий індекс',
    'An index is not a quantity: adding one to it has no meaning. Use Input or MaskedInput.', 'Індекс — не кількість: додавати до нього одиницю немає сенсу. Краще Input або MaskedInput.',
    `<um-number-input name="zip" label="Postal code"></um-number-input>`,
  ),

  'toggle-button': pair(
    'Group independent on and off options', 'Групуйте незалежні параметри',
    'Bold and italic can be on together, and the group name says what they change.', 'Жирний і курсив можна ввімкнути разом, а назва групи пояснює, що вони змінюють.',
    `<um-toggle-button-group aria-label="Text style">
  <um-toggle-button selected>Bold</um-toggle-button>
  <um-toggle-button>Italic</um-toggle-button>
</um-toggle-button-group>`,
    'Start a one-time action with it', 'Запускати ним одноразову дію',
    'After a download the button stays pressed, as if the download were a setting. Use Button.', 'Після завантаження кнопка лишається натиснутою, ніби це налаштування. Використовуйте Button.',
    `<um-toggle-button onclick="downloadReport()">Download PDF</um-toggle-button>`,
  ),

  'input-otp': pair(
    'Match the length of the code you send', 'Вкажіть довжину коду, який надсилаєте',
    'A pasted code fills all the cells. Listen for um-complete to check it without an extra click.', 'Вставлений код заповнює всі клітинки. Подія um-complete дає змогу перевірити його без зайвого натискання.',
    `<um-input-otp length="6" aria-label="Code from the SMS"></um-input-otp>`,
    'Ask for a password', 'Запитувати пароль',
    'The cells accept digits only, and the value is visible. Use Input with type="password".', 'Клітинки приймають лише цифри, а значення видно. Використовуйте Input із type="password".',
    `<um-input-otp length="12" aria-label="Password"></um-input-otp>`,
  ),

  autocomplete: pair(
    'Let people type to find one item in a long list', 'Дайте знайти один пункт у довгому списку за текстом',
    'A few letters are faster than scrolling through a hundred names.', 'Ввести кілька літер швидше, ніж гортати сотню імен.',
    `<um-autocomplete name="teacher" label="Teacher" placeholder="Start typing a name"
  items='[{"value":"koval","label":"Olena Koval"},{"value":"bondar","label":"Taras Bondar"},{"value":"melnyk","label":"Iryna Melnyk"}]'></um-autocomplete>`,
    'Use it for three short options', 'Використовувати для трьох коротких варіантів',
    'Nobody needs to search among three words. Radio shows them at once.', 'Серед трьох слів шукати не потрібно. Radio покаже їх одразу.',
    `<um-autocomplete name="status" label="Status" items='[{"value":"open","label":"Open"},{"value":"draft","label":"Draft"},{"value":"closed","label":"Closed"}]'></um-autocomplete>`,
  ),

  'multi-autocomplete': pair(
    'Let people find and collect several items', 'Дайте знайти й зібрати кілька пунктів',
    'Selected items stay visible in the field and can be removed one by one.', 'Обране видно прямо в полі, і кожен пункт можна прибрати окремо.',
    `<um-multi-autocomplete name="reviewers" label="Reviewers" placeholder="Add a reviewer"
  items='[{"value":"koval","label":"Olena Koval"},{"value":"bondar","label":"Taras Bondar"},{"value":"melnyk","label":"Iryna Melnyk"}]'></um-multi-autocomplete>`,
    'Hide two options that could always be visible', 'Ховати два варіанти, які можна показати завжди',
    'People see the choices only after they open the list. Use CheckboxGroup.', 'Варіанти стають видимими лише після відкриття списку. Використовуйте CheckboxGroup.',
    `<um-multi-autocomplete name="meals" label="Meals" items='[{"value":"lunch","label":"Lunch"},{"value":"dinner","label":"Dinner"}]'></um-multi-autocomplete>`,
  ),

  calendar: pair(
    'Keep it open when choosing a day is the main task', 'Показуйте відкритим, коли вибір дня — головна справа',
    'min and max turn off the days that cannot be booked, so nobody chooses them by mistake.', 'min і max вимикають недоступні дні, тож їх не оберуть помилково.',
    `<um-calendar label="Exam date" locale="uk-UA" min="2026-09-01" max="2026-12-20"></um-calendar>`,
    'Fill a short form with a whole month', 'Займати коротку форму цілим місяцем',
    'The calendar takes more space than the other fields and sends no value with the form. Use DatePicker.', 'Календар займає більше місця, ніж решта полів, і не надсилає значення з формою. Краще DatePicker.',
    `<form>
  <um-input name="title" label="Title"></um-input>
  <um-calendar label="Start date"></um-calendar>
</form>`,
  ),

  'color-picker': pair(
    'Offer a few named colours first', 'Спершу запропонуйте кілька названих кольорів',
    'Most people pick a ready colour, and an exact value can still be typed.', 'Більшість обере готовий колір, а точне значення все одно можна ввести.',
    `<um-color-picker name="accent" label="Course colour" default-value="#006fee"
  swatches='[{"value":"#006fee","label":"Blue"},{"value":"#17c964","label":"Green"}]'></um-color-picker>`,
    'Let people choose any text colour without a warning', 'Дозволяти будь-який колір тексту без попередження',
    'It is easy to choose pale text that nobody can read. Offer tested colours instead.', 'Легко обрати блідий текст, який неможливо прочитати. Краще запропонувати перевірені кольори.',
    `<um-color-picker name="text" label="Text colour"></um-color-picker>`,
  ),

  'masked-input': pair(
    'Use it for values with one fixed format', 'Використовуйте для значень з одним сталим форматом',
    'Spaces appear while typing, and the form receives the value without them.', 'Пробіли з’являються під час введення, а форма отримує значення без них.',
    `<um-masked-input name="iban" mask="iban" label="IBAN" description="29 characters, starts with UA" incomplete-message="Enter all 29 characters"></um-masked-input>`,
    'Force names into a pattern', 'Заганяти імена в шаблон',
    'Real names have different lengths, hyphens and apostrophes, so correct names are refused.', 'Імена бувають різної довжини, з дефісами й апострофами, тож правильне ім’я не вдасться ввести.',
    `<um-masked-input name="fullName" mask="@@@@ @@@@@@" label="Full name"></um-masked-input>`,
  ),

  'signature-pad': pair(
    'Tell people that they can also type their name', 'Скажіть, що ім’я можна також надрукувати',
    'Not everyone can draw with a mouse or a finger. The typed name is accepted in the same way.', 'Не всі можуть малювати мишею чи пальцем. Надруковане ім’я приймається так само.',
    `<um-signature-pad name="signature" label="Student signature" description="Draw or type your name." required></um-signature-pad>`,
    'Build your own drawing area', 'Робити власне поле для малювання',
    'A bare canvas has no name, does not work with the keyboard and sends nothing with the form.', 'Звичайний canvas не має назви, не працює з клавіатури й нічого не надсилає з формою.',
    `<p>Sign here:</p>
<canvas width="300" height="120"></canvas>`,
  ),

  'image-cropper': pair(
    'Set the shape that the page needs', 'Задайте форму, яка потрібна сторінці',
    'People see at once which part of the photo will be in the round avatar.', 'Людина одразу бачить, яка частина фото потрапить у круглий аватар.',
    `<um-image-cropper name="avatar" label="Profile photo" aspect-ratio="1" max-dimension="512"></um-image-cropper>`,
    'Cut the picture later without asking', 'Обрізати зображення потім, не питаючи',
    'The server keeps the middle of the photo, and a face at the side disappears.', 'Сервер залишає середину фото, і обличчя збоку зникає.',
    `<um-upload name="avatar" label="Photo, we will crop it"></um-upload>`,
  ),

  'camera-capture': pair(
    'Say what must be visible, and make the photo smaller', 'Скажіть, що має бути видно, і зменште фото',
    'The description prevents a second try. With max-dimension the upload is quick, and the place where the photo was taken is not sent.', 'Опис рятує від повторної спроби. З max-dimension фото надсилається швидко й без даних про місце зйомки.',
    `<um-camera-capture name="idPhoto" label="Student card photo" description="All four corners must be visible." max-dimension="2000" required></um-camera-capture>`,
    'Send people to the camera only', 'Залишити людині тільки камеру',
    'The capture attribute hides the photo library on phones, so a photo that already exists cannot be used.', 'Атрибут capture ховає на телефоні галерею, тож готове фото додати не вдасться.',
    `<label>Card <input type="file" accept="image/*" capture="environment" name="idPhoto"></label>`,
  ),

  'voice-recorder': pair(
    'Say how long the note may be', 'Скажіть, якою довгою може бути нотатка',
    'People plan what to say, and the recording stops by itself at the limit.', 'Людина планує, що сказати, а запис сам зупиняється на межі.',
    `<um-voice-recorder name="feedback" label="Voice feedback" description="Up to 2 minutes." max-duration="120"></um-voice-recorder>`,
    'Accept only one sound format', 'Приймати лише один формат звуку',
    'Browsers record different formats. Many cannot record WAV, and a ready M4A file from a phone is refused.', 'Браузери записують у різних форматах. Багато з них не вміють WAV, а готовий файл M4A з телефона буде відхилено.',
    `<um-voice-recorder name="feedback" label="Voice feedback" accept="audio/wav" mime-type="audio/wav"></um-voice-recorder>`,
  ),

  'barcode-scanner': pair(
    'Tell people that they can type the code', 'Скажіть, що код можна ввести вручну',
    'Many browsers cannot scan, and a printed code may be damaged. Typing always works.', 'Багато браузерів не вміють сканувати, а надрукований код буває пошкоджений. Ввести вручну можна завжди.',
    `<um-barcode-scanner name="inventory" label="Inventory number" description="Scan the label or type the number under it." required></um-barcode-scanner>`,
    'Promise a scanner in every browser', 'Обіцяти сканер у кожному браузері',
    'Without your own decoder there is no scan button in Safari and Firefox, so the instruction leads nowhere.', 'Без власного декодера в Safari та Firefox немає кнопки сканування, тож інструкція нікуди не веде.',
    `<um-barcode-scanner name="inventory" label="Press Scan and point the camera at the label"></um-barcode-scanner>`,
  ),

  'image-annotator': pair(
    'Describe the picture and the task', 'Опишіть зображення й завдання',
    'The text alternative and the notes let people work without seeing the picture or using a mouse.', 'Текстовий опис і нотатки дають змогу працювати, не бачачи зображення й без миші.',
    `<um-image-annotator name="damage" label="Mark the damage" src="/photo-demo.svg" alt="Front door of room 204" description="Draw on the photo or add a note."></um-image-annotator>`,
    'Ask for the place in words only', 'Просити описати місце лише словами',
    '“The scratch on the left” is unclear when nobody can see which picture and which side is meant.', '«Подряпина зліва» нічого не пояснює, якщо не видно, про яке зображення і який бік ідеться.',
    `<img src="/photo-demo.svg" alt="">
<um-textarea name="damage" label="Where is the damage?"></um-textarea>`,
  ),

  'country-picker': pair(
    'Put the most common countries first', 'Поставте найпоширеніші країни першими',
    'Most people find their country at once, and the rest can still search the whole list.', 'Більшість одразу бачить свою країну, а решта може шукати в повному списку.',
    `<um-country-picker name="country" label="Country of citizenship" preferred="UA PL DE" required></um-country-picker>`,
    'Choose a country for people', 'Обирати країну за людину',
    'Nobody notices a ready answer, so foreign students are saved with the wrong citizenship.', 'Готову відповідь легко не помітити, тож іноземних студентів збережуть із хибним громадянством.',
    `<um-country-picker name="country" label="Country of citizenship" default-value="UA"></um-country-picker>`,
  ),

  'language-picker': pair(
    'Offer only languages that you support', 'Пропонуйте лише підтримувані мови',
    'Every choice works, and people do not search a list of languages that the site does not have.', 'Кожен вибір працює, і не треба шукати серед мов, яких на сайті немає.',
    `<um-language-picker name="language" label="Language of letters" languages="uk en pl" default-value="uk"></um-language-picker>`,
    'Show a flag instead of the language', 'Показувати прапор замість мови',
    'A flag stands for a country. English, Spanish and Arabic are spoken in many of them.', 'Прапор позначає країну. Англійською, іспанською чи арабською говорять у багатьох країнах.',
    `<um-select name="language" label="Language"
  options='[{"value":"en","label":"🇬🇧"},{"value":"es","label":"🇪🇸"}]'></um-select>`,
  ),

  'time-zone-picker': pair(
    'Store the name of the zone', 'Зберігайте назву поясу',
    'Europe/Kyiv stays correct when the clocks change in spring and autumn.', 'Europe/Kyiv лишається правильним, коли навесні й восени переводять годинники.',
    `<um-time-zone-picker name="timezone" label="Time zone of the event" preferred="Europe/Kyiv UTC" default-value="Europe/Kyiv" required></um-time-zone-picker>`,
    'Store only the difference from UTC', 'Зберігати лише різницю з UTC',
    'UTC+2 is right in winter and wrong in summer, so half of the meetings start an hour late.', 'UTC+2 правильно взимку й хибно влітку, тож половина зустрічей почнеться на годину пізніше.',
    `<um-select name="offset" label="Time zone" options='[{"value":"+2","label":"UTC+2"},{"value":"+3","label":"UTC+3"}]'></um-select>`,
  ),

  'currency-picker': pair(
    'Use it when the currency is a separate decision', 'Використовуйте, коли валюту обирають окремо',
    'An account has one currency for all its invoices, so people set it once.', 'Рахунок має одну валюту для всіх платежів, тож її задають один раз.',
    `<um-currency-picker name="account-currency" label="Account currency" preferred="UAH USD EUR" required></um-currency-picker>`,
    'Put it next to a field for the sum', 'Ставити поруч із полем для суми',
    'Two fields can disagree, and the sum is not rounded for its currency. Use MoneyField.', 'Два поля можуть не збігатися, а суму не округлено за правилами валюти. Краще MoneyField.',
    `<um-number-input name="sum" label="Sum"></um-number-input>
<um-currency-picker name="sum-currency" label="Currency"></um-currency-picker>`,
  ),

  'emoji-picker': pair(
    'Use it for reactions and small personal touches', 'Використовуйте для реакцій і дрібних прикрас',
    'People can leave it empty, and nothing important depends on the picture.', 'Поле можна лишити порожнім, і від картинки не залежить нічого важливого.',
    `<um-emoji-picker name="emoji" label="Emoji of the group (optional)" clearable></um-emoji-picker>`,
    'Ask for an important answer with emojis', 'Збирати важливі відповіді через емодзі',
    'People read the same face in different ways, and nobody can count the answers. Use Rating.', 'Те саме обличчя розуміють по-різному, і відповіді неможливо порахувати. Краще Rating.',
    `<um-emoji-picker name="feedback" label="How was the course?" required></um-emoji-picker>`,
  ),

  'mention-field': pair(
    'Say who gets a message', 'Скажіть, хто отримає сповіщення',
    'People know that a name after @ calls a colleague, and mentions are sent as a separate value.', 'Зрозуміло, що ім’я після @ кличе колегу, а згадки надсилаються окремим значенням.',
    `<um-mention-field name="comment" mentions-name="people" label="Comment" description="Type @ to notify a colleague."
  items='[{"value":"olena","label":"Olena Koval"},{"value":"taras","label":"Taras Bondar"}]'></um-mention-field>`,
    'Find the names in the text on the server', 'Шукати імена в тексті на сервері',
    'Two people can have the same name, and an email address in the text also contains @.', 'Двоє людей можуть мати однакове ім’я, а електронна адреса в тексті теж містить @.',
    `const people = comment.match(/@\\w+/g)`,
  ),

  'filter-builder': pair(
    'Use the words of your readers for the fields', 'Називайте поля словами ваших користувачів',
    'People recognise the columns of the table and combine conditions without help.', 'Люди впізнають колонки таблиці й самі поєднують умови.',
    `<um-filter-builder name="filters" label="Student filters"
  fields='[{"name":"surname","label":"Surname","type":"text"},{"name":"credits","label":"Credits earned","type":"number"}]'></um-filter-builder>`,
    'Use it for one simple filter', 'Використовувати для одного простого фільтра',
    'People need three steps to choose one status. Use Select or a group of checkboxes.', 'Щоб обрати один статус, потрібно три кроки. Краще Select або група прапорців.',
    `<um-filter-builder name="status" label="Status"
  fields='[{"name":"status","label":"Status","type":"select","options":[{"value":"paid","label":"Paid"},{"value":"due","label":"Due"}]}]'></um-filter-builder>`,
  ),

  'transfer-list': pair(
    'Use it when people compare chosen and remaining items', 'Використовуйте, коли важливо бачити й обране, і решту',
    'Both lists are visible, and buttons move items without dragging.', 'Видно обидва списки, а кнопки переміщують пункти без перетягування.',
    `<um-transfer-list name="students" label="Course students" default-value='["anna"]'
  items='[{"value":"anna","label":"Anna"},{"value":"bohdan","label":"Bohdan"},{"value":"clara","label":"Clara"}]'></um-transfer-list>`,
    'Choose a single item with two lists', 'Обирати один пункт у двох списках',
    'It takes a lot of space and allows several countries by mistake. Use Autocomplete.', 'Займає багато місця й дозволяє помилково обрати кілька країн. Краще Autocomplete.',
    `<um-transfer-list name="country" label="Your country" items='[{"value":"ua","label":"Ukraine"},{"value":"pl","label":"Poland"}]'></um-transfer-list>`,
  ),

  'tree-select': pair(
    'Use it when options have levels', 'Використовуйте, коли варіанти мають рівні',
    'People open a faculty and see only its departments.', 'Людина відкриває факультет і бачить лише його кафедри.',
    `<um-tree-select name="unit" label="Department" searchable
  items='[{"value":"science","label":"Science","children":[{"value":"math","label":"Mathematics"},{"value":"physics","label":"Physics"}]}]'></um-tree-select>`,
    'Use it for a plain list', 'Використовувати для звичайного списку',
    'There is nothing to expand, so the tree only makes a simple choice slower. Use Select.', 'Розгортати нічого, тож дерево лише сповільнює простий вибір. Краще Select.',
    `<um-tree-select name="priority" label="Priority" items='[{"value":"low","label":"Low"},{"value":"high","label":"High"}]'></um-tree-select>`,
  ),

  'phone-field': pair(
    'Start with the most common country', 'Почніть із найпоширенішої країни',
    'Most people type only the number, and others can change the country code.', 'Більшість вводить лише номер, а решта може змінити код країни.',
    `<um-phone-field name="phone" label="Phone number" default-country="UA" required></um-phone-field>`,
    'Accept the numbers of one country only', 'Приймати номери лише однієї країни',
    'A student with a foreign number cannot finish the form, although the number is correct.', 'Студент з іноземним номером не завершить форму, хоча номер правильний.',
    `<um-input name="phone" label="Phone number" pattern="0[0-9]{9}" required></um-input>`,
  ),

  'text-editor': pair(
    'Offer only the formats that the text needs', 'Залиште лише потрібне форматування',
    'A short announcement needs bold text and links. Fewer buttons are easier to find, and a removed format also loses its shortcut.', 'Короткому оголошенню вистачить жирного тексту й посилань. Менше кнопок — легше знайти потрібну, а прибраний формат зникає і з гарячих клавіш.',
    `<um-text-editor name="announcement" label="Announcement" features="bold link" required></um-text-editor>`,
    'Trust the HTML because the editor cleaned it', 'Довіряти HTML, бо його очистив редактор',
    'A request can be sent without the editor. HTML that nobody cleaned on the server can run a script for every reader.', 'Запит можна надіслати й без редактора. Якщо сервер не очистив HTML, скрипт з нього може виконатися в кожного читача.',
    `// On the server: the HTML is stored as it came
await save(request.body.announcement)

// On the page of every reader
article.innerHTML = announcement`,
  ),

  'markdown-editor': pair(
    'Tell people what the field expects', 'Поясніть, що вводити в поле',
    'The description says that Markdown works here, and the preview shows the result before it is sent.', 'Опис каже, що тут працює Markdown, а перегляд показує результат ще до надсилання.',
    `<um-markdown-editor name="guide" label="Course guide" description="You can use Markdown." default-mode="split"></um-markdown-editor>`,
    'Ask for Markdown from people who do not know it', 'Просити Markdown у людей, які його не знають',
    'Signs such as ** and # look like mistakes to them. Use Text Editor, which shows bold text as bold.', 'Знаки ** і # здаватимуться їм помилками. Краще взяти Text Editor, де жирний текст одразу жирний.',
    `<um-markdown-editor name="motivation" label="Why do you want to study here?"></um-markdown-editor>`,
  ),

  'code-field': pair(
    'Put the problem on its line and say how to fix it', 'Покажіть помилку на її рядку й підкажіть, як виправити',
    'The line gets a mark, and the message in the list takes people straight to it.', 'Рядок отримує позначку, а повідомлення у списку веде просто до нього.',
    `<um-code-field name="config" label="Course settings (JSON)" default-value='{ "seats": -5 }'
  diagnostics='[{"line":1,"column":12,"message":"Seats must be a number from 1 to 500."}]'></um-code-field>`,
    'Say only that something is wrong', 'Сказати лише, що щось не так',
    'In a long file, nobody can find the mistake from “Invalid JSON”.', 'У довгому файлі за словами «Неправильний JSON» помилку не знайти.',
    `<um-code-field name="config" label="Settings" error-message="Invalid JSON"></um-code-field>`,
  ),

  'form-wizard': pair(
    'Give each step one topic and a clear title', 'Дайте кожному кроку одну тему й чітку назву',
    'People see how much is left, errors stay on their step, and the draft survives a closed tab.', 'Видно, скільки лишилося, помилки стоять на своєму кроці, а чернетка переживе закриту вкладку.',
    `<um-form-wizard label="Enrolment" draft-key="enrolment" action="/enrolment"
  steps='[{"id":"contacts","title":"Contacts"},{"id":"course","title":"Course"}]'>
  <section data-wizard-step="contacts">
    <um-input name="email" type="email" label="Email" required></um-input>
  </section>
  <section data-wizard-step="course">
    <um-input name="group" label="Group" required></um-input>
  </section>
</um-form-wizard>`,
    'Split a short form into steps', 'Ділити коротку форму на кроки',
    'Two fields fit on one page. Steps only add clicks and hide what comes next.', 'Два поля вмістяться на одній сторінці. Кроки лише додають натискань і ховають, що буде далі.',
    `<um-form-wizard label="Newsletter" steps='[{"id":"name","title":"Name"},{"id":"email","title":"Email"}]'>
  <section data-wizard-step="name"><um-input name="name" label="Name"></um-input></section>
  <section data-wizard-step="email"><um-input name="email" label="Email"></um-input></section>
</um-form-wizard>`,
  ),

  'money-field': pair(
    'Always show the currency', 'Завжди показуйте валюту',
    'The sum is formatted for the reader’s language, and both a comma and a full stop work.', 'Сума має звичний для мови вигляд, а дробову частину можна відділити комою чи крапкою.',
    `<um-money-field name="fee" label="Tuition fee" currency="UAH" locale="uk-UA" min="0"></um-money-field>`,
    'Ask for a sum in a plain number field', 'Запитувати суму у звичайному числовому полі',
    'Nobody knows whether “100” means hryvnias, dollars or kopiykas.', 'Незрозуміло, «100» — це гривні, долари чи копійки.',
    `<um-input name="fee" type="number" label="Amount"></um-input>`,
  ),

  'tag-input': pair(
    'Let people paste a whole list', 'Дозвольте вставити весь список',
    'A list from a letter or a table is split into addresses, and each mistake is named.', 'Список із листа чи таблиці ділиться на адреси, а кожна помилка називається окремо.',
    `<um-tag-input name="emails" type="email" label="Invite by email" required></um-tag-input>`,
    'Ask for a list in one text field', 'Просити список в одному текстовому полі',
    'One wrong address spoils the whole list, and nobody sees which one it is.', 'Одна неправильна адреса псує весь список, і незрозуміло, яка саме.',
    `<um-input name="emails" label="Emails separated by commas"></um-input>`,
  ),

  'repeatable-rows': pair(
    'Set the largest number of rows', 'Задайте найбільшу кількість рядків',
    'People see the limit before they fill in a row that cannot be sent.', 'Люди бачать межу раніше, ніж заповнять рядок, який не можна надіслати.',
    `<um-repeatable-rows name="team" label="Team members" min-rows="1" max-rows="4" fields='[{"name":"name","label":"Name","required":true}]'></um-repeatable-rows>`,
    'Show a fixed set of numbered fields', 'Показувати сталий набір нумерованих полів',
    'A team of two sees empty fields, and a team of five has no room.', 'Команда з двох бачить порожні поля, а команді з п’яти бракує місця.',
    `<um-input name="member1" label="Member 1"></um-input>
<um-input name="member2" label="Member 2"></um-input>
<um-input name="member3" label="Member 3"></um-input>`,
  ),

  'cascading-select': pair(
    'Use it for levels that everyone knows', 'Використовуйте для рівнів, які всі знають',
    'Each list stays short, because it shows only what belongs to the choice above.', 'Кожен список короткий, бо показує лише те, що належить до вибору вище.',
    `<um-cascading-select name="unit" label="Academic unit" levels='[{"id":"faculty","label":"Faculty","options":[{"value":"science","label":"Science","children":[{"value":"physics","label":"Physics"}]}]},{"id":"department","label":"Department"}]' required></um-cascading-select>`,
    'Put every combination into one list', 'Скласти всі поєднання в один список',
    'People read the same faculty name again and again to find one department.', 'Щоб знайти кафедру, доводиться багато разів читати назву того самого факультету.',
    `<um-select name="unit" label="Academic unit" options='[{"value":"science-physics","label":"Science / Physics"},{"value":"science-biology","label":"Science / Biology"}]'></um-select>`,
  ),

  'password-field': pair(
    'Say the rules before people type', 'Назвіть вимоги до введення',
    'The rules are visible at once, and a password manager can suggest a new password.', 'Вимоги видно одразу, а менеджер паролів може запропонувати новий пароль.',
    `<um-password-field name="password" purpose="new-password" label="New password" description="At least 12 characters" minlength="12" required></um-password-field>`,
    'Ask for the password twice', 'Просити ввести пароль двічі',
    'Nobody can see what was typed, so the same mistake is easy to repeat.', 'Введеного не видно, тож ту саму помилку легко повторити.',
    `<um-input name="password" type="password" label="Password"></um-input>
<um-input name="repeat" type="password" label="Repeat the password"></um-input>`,
  ),

  'choice-cards': pair(
    'Explain what each option means', 'Поясніть, що означає кожен варіант',
    'People compare the options side by side and choose without opening a help page.', 'Варіанти можна порівняти поруч і обрати, не відкриваючи довідку.',
    `<um-choice-cards name="format" label="Course format" options='[{"value":"online","title":"Online","description":"Live lectures and recordings"},{"value":"campus","title":"On campus","description":"Seminars and labs in person"}]' required></um-choice-cards>`,
    'Make big cards for simple words', 'Робити великі картки для простих слів',
    'The cards take the whole screen and say nothing new. Use Radio.', 'Картки займають увесь екран і не кажуть нічого нового. Краще Radio.',
    `<um-choice-cards name="agree" label="Do you need a dormitory?" options='[{"value":"yes","title":"Yes"},{"value":"no","title":"No"}]'></um-choice-cards>`,
  ),

  'survey-grid': pair(
    'Ask a few questions with the same answers', 'Поставте кілька запитань з однаковими відповідями',
    'People learn the scale once and answer quickly, also on a phone.', 'Шкалу досить зрозуміти один раз, тож відповідати швидко навіть на телефоні.',
    `<um-survey-grid name="survey" label="Course feedback" questions='[{"id":"clarity","label":"The goals were clear"},{"id":"pace","label":"The pace was comfortable"}]' scale='[{"value":"1","label":"Disagree"},{"value":"2","label":"Neutral"},{"value":"3","label":"Agree"}]' required></um-survey-grid>`,
    'Name the answers with numbers only', 'Позначати відповіді лише числами',
    'Some people think that 1 is the best mark, and others think that it is the worst.', 'Одні вважають 1 найкращою оцінкою, а інші — найгіршою.',
    `<um-survey-grid name="survey" label="Rate the course" questions='[{"id":"all","label":"Everything"}]' scale='[{"value":"1","label":"1"},{"value":"2","label":"2"}]'></um-survey-grid>`,
  ),

  'rating': pair(
    'Let people take the mark back', 'Дозвольте скасувати оцінку',
    'An accidental tap on a phone does not become an opinion.', 'Випадковий дотик на телефоні не стає думкою людини.',
    `<um-rating name="score" label="Lecture rating" max="5" allow-clear></um-rating>`,
    'Choose five stars in advance', 'Обрати п’ять зірок заздалегідь',
    'Many people send the form without looking, so the average means nothing.', 'Багато хто надішле форму не дивлячись, і середня оцінка нічого не означатиме.',
    `<um-rating name="score" label="Your rating" max="5" default-value="5"></um-rating>`,
  ),

  'unit-field': pair(
    'Show the unit next to the number', 'Показуйте одиницю поруч із числом',
    'The unit is visible, a screen reader says it, and the form sends a plain number.', 'Одиницю видно, читач екрана її озвучує, а форма надсилає просте число.',
    `<um-unit-field name="area" label="Room area" unit="m2" unit-symbol="m²" unit-label="square metres" min="1" required></um-unit-field>`,
    'Let people type the unit', 'Просити вписати одиницю вручну',
    'The answers come as “12 kg”, “12kg” and “12 kilos”, and nobody can count them.', 'Надходять відповіді «12 кг», «12кг» і «12 кіло», які неможливо порахувати.',
    `<um-input name="weight" label="Weight with the unit"></um-input>`,
  ),

  'ukrainian-name-field': pair(
    'Leave the patronymic optional', 'Залиште по батькові необов’язковим',
    'Each part goes to its own place in a document, and a foreign student can finish the form.', 'Кожна частина потрапляє на своє місце в документі, а іноземний студент зможе завершити форму.',
    `<um-ukrainian-name-field name="student" label="Student full name" required></um-ukrainian-name-field>`,
    'Guess the parts of a name from one line', 'Вгадувати частини імені з одного рядка',
    'A double surname or another word order puts the wrong words on a diploma.', 'Через подвійне прізвище або інший порядок слів у дипломі буде помилка.',
    `<um-input name="fullName" label="Surname, first name, patronymic" required></um-input>`,
  ),

  'address-field': pair(
    'Let the browser fill in the address', 'Дозвольте браузеру заповнити адресу',
    'Every part has its standard name for autofill, so one tap is enough.', 'Кожна частина має стандартну назву для автозаповнення, тож досить одного дотику.',
    `<um-address-field name="address" label="Postal address" required></um-address-field>`,
    'Ask for the address in a comment', 'Просити адресу в коментарі',
    'People forget the postcode or the flat, and the parcel comes back.', 'Люди забувають індекс або квартиру, і посилка повертається.',
    `<um-textarea name="address" label="Where should we send it?"></um-textarea>`,
  ),

  'consent-field': pair(
    'Keep the version of the text', 'Зберігайте версію тексту',
    'You can show later which exact text the person agreed to.', 'Згодом можна показати, з яким саме текстом погодилася людина.',
    `<um-consent-field name="consent" version="2026-09-v1" text="I agree to the processing of my data for enrolment."></um-consent-field>`,
    'Tick the box for the person', 'Поставити позначку замість людини',
    'A box that was ticked in advance is not consent, so the answer has no legal force.', 'Позначка, поставлена заздалегідь, не є згодою, тож відповідь не має юридичної сили.',
    `<um-checkbox name="consent" value="yes" checked>I agree to everything</um-checkbox>`,
  ),

  'slug-field': pair(
    'Make the address from the title', 'Утворюйте адресу з назви',
    'A Ukrainian title becomes a readable Latin address, and a manual change stays.', 'Українська назва стає зрозумілою адресою латинкою, а ручна зміна зберігається.',
    `<um-slug-field name="slug" label="Course address" prefix="https://courses.edu.ua/" source="Вступ до алгебри" required></um-slug-field>`,
    'Ask for the whole link', 'Просити ввести все посилання',
    'People paste spaces, Ukrainian letters or a link to another site.', 'Люди вставляють пробіли, українські літери або посилання на інший сайт.',
    `<um-input name="link" type="url" label="Link to the course"></um-input>`,
  ),

  'date-input': pair(
    'Use it for a date that people already know', 'Використовуйте для дати, яку людина вже знає',
    'A birthday is faster to type than to find in a calendar.', 'День народження швидше надрукувати, ніж знайти в календарі.',
    `<um-date-input name="birthDate" label="Date of birth" locale="uk-UA" max="2026-12-31"></um-date-input>`,
    'Show a calendar for a date from many years ago', 'Показувати календар для дати багаторічної давнини',
    'A person born in 1980 must go back hundreds of months.', 'Людині 1980 року народження доведеться гортати сотні місяців назад.',
    `<um-calendar label="Date of birth"></um-calendar>`,
  ),

  'date-picker': pair(
    'Use it when the day of the week matters', 'Використовуйте, коли важливий день тижня',
    'People can type the date or open the calendar to see whether it is a working day.', 'Дату можна надрукувати або відкрити календар і побачити, чи це робочий день.',
    `<um-date-picker name="deadline" label="Submission deadline" locale="uk-UA" min="2026-09-01" required></um-date-picker>`,
    'Block typing in the date field', 'Забороняти вводити дату з клавіатури',
    'People who do not use a mouse cannot fill in this field at all.', 'Люди, які не користуються мишею, взагалі не зможуть заповнити поле.',
    `<um-input name="deadline" label="Submission deadline" readonly onclick="openCalendar()"></um-input>`,
  ),

  'file-upload': pair(
    'Say which files are accepted before the choice', 'Повідомте про дозволені файли до вибору',
    'The description and the limits match, so people do not upload a file that will be refused.', 'Опис збігається з обмеженнями, тож людина не вибере файл, який буде відхилено.',
    `<um-upload name="outline" label="Course outline" description="One PDF, up to 10 MB." accept="application/pdf" max-size="10485760"></um-upload>`,
    'Offer only an area for dragging', 'Залишити лише зону для перетягування',
    'Without a real file field, it does not work with a keyboard or on most phones.', 'Без справжнього поля для файлу вона не працює з клавіатури та на більшості телефонів.',
    `<div class="dropzone" ondrop="upload(event)">Drop files here</div>`,
  ),

  'search-input': pair(
    'Say what the search covers', 'Напишіть, де саме шукаємо',
    '“Search courses” is clear when a page has more than one search. Escape clears the field.', '«Пошук курсів» зрозумілий, коли на сторінці кілька пошуків. Escape очищує поле.',
    `<um-search-input name="q" label="Search courses" placeholder="Title or code" debounce-ms="250"></um-search-input>`,
    'Use a plain text field for search', 'Робити пошук зі звичайного текстового поля',
    'There is no button to clear it, and a request is sent after every letter.', 'Немає кнопки очищення, а запит надсилається після кожної літери.',
    `<um-input label="Search" oninput="loadCourses(event.target.value)"></um-input>`,
  ),

  stack: pair(
    'Set one gap for all items in a row or column', 'Задайте один відступ для всього ряду чи стовпця',
    'The space stays equal when items wrap, are added or are removed.', 'Відступи лишаються рівними, коли елементи переносяться, додаються чи зникають.',
    `<um-stack direction="horizontal" gap="12" align="center" wrap>
  <um-button color="primary">Save</um-button>
  <um-button variant="bordered">Cancel</um-button>
</um-stack>`,
    'Add a margin to each item', 'Додавати відступ кожному елементу окремо',
    'The last item gets extra space, and in right-to-left languages the margin is on the wrong side.', 'Останній елемент отримує зайвий відступ, а в мовах із письмом справа наліво він опиняється не з того боку.',
    `<um-button style="margin-right: 12px">Save</um-button>
<um-button style="margin-right: 12px">Cancel</um-button>`,
  ),

  grid: pair(
    'Say how narrow a card may be', 'Вкажіть, наскільки вузькою може бути картка',
    'The number of columns then fits the screen without separate rules for phones.', 'Тоді кількість колонок сама підлаштовується під екран, без окремих правил для телефонів.',
    `<um-grid min-item-width="240" gap="1rem">
  <um-card>Algorithms</um-card>
  <um-card>Databases</um-card>
  <um-card>Networks</um-card>
</um-grid>`,
    'Fix many columns for every screen', 'Задавати багато колонок для будь-якого екрана',
    'On a phone, six columns are too narrow to read.', 'На телефоні шість колонок надто вузькі, щоб їх прочитати.',
    `<um-grid columns="6">
  <um-card>Algorithms</um-card>
  <um-card>Databases</um-card>
  <um-card>Networks</um-card>
</um-grid>`,
  ),

  container: pair(
    'Limit the width of the page content', 'Обмежте ширину вмісту сторінки',
    'Lines stay short enough to read, and the content is centred on a wide screen.', 'Рядки лишаються зручними для читання, а вміст стоїть по центру широкого екрана.',
    `<um-container size="md">
  <h1>Course rules</h1>
  <p>Read these rules before you apply.</p>
</um-container>`,
    'Put a container inside another container', 'Вкладати один контейнер в інший',
    'The side space is added twice, so the inner text is no longer in line with the page title.', 'Бічні відступи подвоюються, і внутрішній текст уже не стоїть рівно із заголовком сторінки.',
    `<um-container size="md">
  <h1>Course rules</h1>
  <um-container size="md"><p>Read these rules before you apply.</p></um-container>
</um-container>`,
  ),

  divider: pair(
    'Separate two different topics', 'Відокремлюйте дві різні теми',
    'It is a real <hr>, so a screen reader also knows that a new part begins.', 'Це справжній <hr>, тому й програма зчитування з екрана розуміє, що почалася нова частина.',
    `<p>Your personal details</p>
<um-divider></um-divider>
<p>Payment history</p>`,
    'Draw a line after every row', 'Малювати лінію після кожного рядка',
    'When everything is separated, the important border is lost. Use the gap of Stack.', 'Коли відокремлено все, важливу межу вже не видно. Краще відступ у Stack.',
    `<p>Name</p>
<um-divider></um-divider>
<p>Email</p>
<um-divider></um-divider>
<p>Phone</p>`,
  ),

  spacer: pair(
    'Add one larger space at a single place', 'Додайте один більший відступ в одному місці',
    'Spacer has a fixed size, so it suits an exception that the gap of Stack does not cover.', 'Spacer має сталий розмір, тож підходить для винятку, якого не покриває gap у Stack.',
    `<p>Account settings</p>
<um-spacer y="2rem"></um-spacer>
<p>Delete the account</p>`,
    'Push a button to the other side', 'Відсувати ним кнопку до іншого краю',
    'Spacer does not grow, so the button never reaches the edge. Use Stack with justify="between".', 'Spacer не розтягується, тому кнопка не дійде до краю. Використовуйте Stack із justify="between".',
    `<um-stack direction="horizontal">
  <strong>Courses</strong>
  <um-spacer x="20rem"></um-spacer>
  <um-button>Export</um-button>
</um-stack>`,
  ),

  'aspect-ratio': pair(
    'Keep the place of a picture while it loads', 'Залиште місце для зображення, поки воно завантажується',
    'The text below does not jump when the picture appears.', 'Текст нижче не стрибає, коли зображення з’являється.',
    `<um-aspect-ratio ratio="16 / 9">
  <img src="/avatar-demo.svg" alt="Lecture preview" />
</um-aspect-ratio>`,
    'Put text in a box with a fixed shape', 'Класти текст у рамку зі сталими пропорціями',
    'When a person makes the text larger, the last lines do not fit.', 'Коли людина збільшує текст, останні рядки вже не вміщаються.',
    `<um-aspect-ratio ratio="16 / 9">
  <p>To join the course, send an application, wait for the answer and pay the fee before Friday.</p>
</um-aspect-ratio>`,
  ),

  'scroll-area': pair(
    'Name the area and limit its height', 'Дайте області назву й обмежте висоту',
    'The shadow at the edge shows that there is more, and the name explains what is scrolled.', 'Тінь біля краю показує, що є ще вміст, а назва пояснює, що саме прокручується.',
    `<um-scroll-shadow label="Course list" style="height: 8rem">
  <ul>
    <li><a href="#algebra">Linear Algebra</a></li>
    <li><a href="#physics">Physics</a></li>
    <li><a href="#writing">Academic Writing</a></li>
  </ul>
</um-scroll-shadow>`,
    'Put one scrolling area inside another', 'Вкладати одну область прокрутки в іншу',
    'The inner area catches the finger or the wheel, and the page seems stuck.', 'Внутрішня область перехоплює палець чи коліщатко, і здається, що сторінка застрягла.',
    `<um-scroll-shadow label="Page" style="height: 20rem">
  <um-scroll-shadow label="Course list" style="height: 8rem"><p>Linear Algebra</p></um-scroll-shadow>
</um-scroll-shadow>`,
  ),

  card: pair(
    'Put the link or button inside the card', 'Розміщуйте посилання чи кнопку всередині картки',
    'The card stays a plain container, and each action can be reached with the keyboard.', 'Картка лишається звичайним контейнером, а до кожної дії можна дійти з клавіатури.',
    `<um-card>
  <um-card-header><h2>Algorithms</h2></um-card-header>
  <um-card-body><p>Autumn semester, 4 credits.</p></um-card-body>
  <um-card-footer><a href="#syllabus">Open the syllabus</a></um-card-footer>
</um-card>`,
    'Wrap a card that has a link in a button', 'Обгортати картку з посиланням у кнопку',
    'A link inside a button is not valid HTML, and it is unclear which of them opens.', 'Посилання в кнопці — неправильний HTML, і незрозуміло, що саме відкриється.',
    `<button type="button">
  <um-card><a href="#syllabus">Open the syllabus</a></um-card>
</button>`,
  ),

  avatar: pair(
    'Always pass the name of the person', 'Завжди передавайте ім’я людини',
    'If the photo does not load, the initials appear instead.', 'Якщо фото не завантажиться, замість нього з’являться ініціали.',
    `<um-avatar src="/avatar-demo.svg" name="Olena Koval"></um-avatar>`,
    'Pass only a photo', 'Передавати лише фото',
    'If it fails, everyone gets the same icon, and a screen reader says only “Avatar”.', 'Якщо фото не завантажиться, усі матимуть однакову іконку, а програма зчитування з екрана скаже лише «Avatar».',
    `<um-avatar src="/photos/1842.jpg"></um-avatar>`,
  ),

  user: pair(
    'Add one short detail to the name', 'Додайте до імені одну коротку деталь',
    'A role or a group is enough to tell apart two people with the same name.', 'Ролі чи групи досить, щоб відрізнити двох людей з однаковим іменем.',
    `<um-user name="Taras Bondar" description="Course teacher"></um-user>`,
    'Write a biography in the description', 'Писати в описі біографію',
    'The row becomes tall, and the names in a list are hard to find.', 'Рядок стає високим, і в списку важко знайти імена.',
    `<um-user name="Taras Bondar" description="Has taught four courses since 2019, is responsible for grading rules and answers students on Mondays"></um-user>`,
  ),

  badge: pair(
    'Show a short number and explain it in the name', 'Показуйте коротке число й пояснюйте його в назві',
    'People see “4”, and a screen reader says “4 unread messages”.', 'Люди бачать «4», а програма зчитування з екрана каже «4 непрочитані повідомлення».',
    `<um-badge content="4" color="danger">
  <um-button variant="bordered" aria-label="Messages, 4 unread">Messages</um-button>
</um-badge>`,
    'Write a sentence in the badge', 'Писати в значку речення',
    'It covers the button below it. Put the text next to the button or in Chip.', 'Воно закриває кнопку під ним. Розмістіть текст поруч або в Chip.',
    `<um-badge content="Updated 5 minutes ago">
  <um-button variant="bordered">Messages</um-button>
</um-badge>`,
  ),

  chip: pair(
    'Show a status with a word and a colour', 'Показуйте стан і словом, і кольором',
    'The word is still clear to people who do not see the difference between colours.', 'Слово зрозуміле й тим, хто не розрізняє кольорів.',
    `<um-chip color="success" variant="flat">Published</um-chip>`,
    'Use it as a button', 'Використовувати замість кнопки',
    'Chip cannot be focused or pressed with the keyboard. Use Button for actions.', 'Chip не отримує фокус і не натискається з клавіатури. Для дій є Button.',
    `<um-chip color="primary" onclick="submitForm()">Submit</um-chip>`,
  ),

  code: pair(
    'Mark a short name inside a sentence', 'Позначайте коротку назву всередині речення',
    'It is clear which characters to type exactly as they are.', 'Одразу видно, які символи треба ввести точно так само.',
    `<p>Set <um-code>required</um-code> on the fields that cannot be empty.</p>`,
    'Show a command that people will copy', 'Показувати команду, яку копіюватимуть',
    'There is no copy button, and a long command wraps in the middle of the text. Use Snippet.', 'Тут немає кнопки копіювання, а довга команда переноситься посеред тексту. Краще Snippet.',
    `<p>Run <um-code>pnpm add @umstack/core @umstack/web && pnpm build</um-code>.</p>`,
  ),

  kbd: pair(
    'Show keys that really work in your app', 'Показуйте клавіші, які справді працюють у застосунку',
    'keys adds the usual symbol of a special key, and the text is the letter to press.', 'keys додає звичний символ службової клавіші, а текст — літера, яку треба натиснути.',
    `<p>Open the search with <um-kbd keys="command">K</um-kbd></p>`,
    'Use it as a decorative label', 'Використовувати як декоративну мітку',
    'It looks like a key, so people will try to press it. Use Chip for “Beta”.', 'Це схоже на клавішу, тож люди спробують її натиснути. Для «Beta» є Chip.',
    `<h2>Reports <um-kbd>Beta</um-kbd></h2>`,
  ),

  snippet: pair(
    'Show a command that is ready to run', 'Показуйте команду, готову до запуску',
    'The $ sign is only drawn. The copy button takes the command without it.', 'Знак $ лише намальований. Кнопка копіює команду без нього.',
    `<um-snippet symbol="$">pnpm add @umstack/core @umstack/web</um-snippet>`,
    'Type the $ sign into the command', 'Писати знак $ у самій команді',
    'It is copied too, and the terminal answers with an error.', 'Він теж копіюється, і термінал відповідає помилкою.',
    `<um-snippet symbol="">$ pnpm add @umstack/core @umstack/web</um-snippet>`,
  ),

  image: pair(
    'Describe what the picture tells', 'Опишіть, що показує зображення',
    'alt replaces the picture for people who cannot see it. The size keeps its place while it loads.', 'alt замінює зображення тим, хто його не бачить. Розміри зберігають місце під час завантаження.',
    `<um-image src="/avatar-demo.svg" alt="White profile silhouette on a blue background" width="80" height="80"></um-image>`,
    'Leave out alt for a picture with meaning', 'Не вказувати alt для важливого зображення',
    'Without alt the picture counts as decoration, and a screen reader skips the schedule.', 'Без alt зображення вважається декорацією, і програма зчитування з екрана пропускає розклад.',
    `<um-image src="/files/exam-schedule.png" width="640" height="480"></um-image>`,
  ),

  tag: pair(
    'Let people remove a filter where they see it', 'Дайте прибрати фільтр там, де його видно',
    'closeable adds a button. Remove the tag in your um-close handler.', 'closeable додає кнопку. Приберіть мітку в обробнику події um-close.',
    `<um-chip closeable variant="flat">Autumn semester</um-chip>
<um-chip closeable variant="flat">Online</um-chip>`,
    'Show every possible tag on a card', 'Показувати на картці всі можливі мітки',
    'The title is lost among them. Keep the two or three that help to choose.', 'Серед них губиться назва. Залиште дві-три, які допомагають обрати.',
    `<h3>Algorithms</h3>
<um-chip>Autumn</um-chip>
<um-chip>Online</um-chip>
<um-chip>4 credits</um-chip>
<um-chip>English</um-chip>
<um-chip>Exam</um-chip>
<um-chip>Second year</um-chip>`,
  ),

  counter: pair(
    'Start from a sensible number and set both limits', 'Почніть зі зручного числа й задайте обидві межі',
    'Most people change the value by one or two, so the buttons are enough.', 'Зазвичай число змінюють на один-два, тож вистачає кнопок.',
    `<um-number-input name="seats" label="Seats in the lab" min="1" max="30" value="12"></um-number-input>`,
    'Show plus and minus without a name', 'Показувати плюс і мінус без назви',
    'It is unclear what is counted, and the number can go below zero.', 'Незрозуміло, що рахуємо, а число може стати меншим за нуль.',
    `<button type="button">−</button> 1 <button type="button">+</button>`,
  ),

  list: pair(
    'Use Listbox when people choose from a visible list', 'Використовуйте Listbox, коли вибирають із видимого списку',
    'Arrow keys move through the items, and the name says what is being chosen.', 'Стрілки переміщують між пунктами, а назва пояснює, що саме обирають.',
    `<um-listbox aria-label="Lab groups" selection-mode="multiple">
  <um-listbox-item value="lab-a">Lab A, Monday</um-listbox-item>
  <um-listbox-item value="lab-b">Lab B, Wednesday</um-listbox-item>
</um-listbox>`,
    'Build site navigation from it', 'Будувати з нього навігацію сайту',
    'Options are not links: they cannot be opened in a new tab. Use SidebarNav.', 'Пункти списку — не посилання: їх не відкрити в новій вкладці. Краще SidebarNav.',
    `<um-listbox aria-label="Site pages">
  <um-listbox-item value="/home">Home</um-listbox-item>
  <um-listbox-item value="/courses">Courses</um-listbox-item>
</um-listbox>`,
  ),

  'tree-view': pair(
    'Show items that contain other items', 'Показуйте елементи, які містять інші елементи',
    'Open the first level at the start, so people understand that the rest can be opened too.', 'Одразу розгорніть перший рівень, щоб було зрозуміло, що решту теж можна відкрити.',
    `<um-tree-view label="Course files" selection-mode="single" default-expanded-keys='["lessons"]'
  items='[{"value":"lessons","label":"Lessons","children":[{"value":"intro","label":"Introduction"},{"value":"graphs","label":"Graphs"}]}]'></um-tree-view>`,
    'Show questions and answers in a tree', 'Показувати в дереві запитання й відповіді',
    'A tree is for short names, not for paragraphs. Use Accordion.', 'Дерево призначене для коротких назв, а не для абзаців. Використовуйте Accordion.',
    `<um-tree-view label="Questions"
  items='[{"value":"q1","label":"How do I apply?","children":[{"value":"a1","label":"Send the form and wait for a letter from the office."}]}]'></um-tree-view>`,
  ),

  kanban: pair(
    'Name the board and limit the columns that get stuck', 'Назвіть дошку й обмежте колонки, де все застрягає',
    'limit shows when there is too much work. Each card also has a menu to move it without dragging.', 'limit показує, що роботи забагато. Кожна картка має ще й меню для переміщення без перетягування.',
    `<um-kanban label="Course preparation"
  columns='[{"value":"todo","label":"To do","cards":[{"value":"outline","label":"Write the outline"}]},{"value":"review","label":"Review","limit":3,"cards":[]}]'></um-kanban>`,
    'Allow moving cards only by dragging', 'Дозволяти рухати картки лише перетягуванням',
    'It does not work with the keyboard and is hard for many people on a phone.', 'Це не працює з клавіатури й незручно багатьом людям на телефоні.',
    `<div class="column">
  <div class="card" draggable="true">Write the outline</div>
</div>`,
  ),

  table: pair(
    'Name the table and give every column a heading', 'Дайте назву таблиці й заголовок кожній колонці',
    'A screen reader repeats the heading with each value: “Grade, 95”.', 'Програма зчитування з екрана повторює заголовок із кожним значенням: «Оцінка, 95».',
    `<um-table aria-label="Semester grades">
  <um-table-header>
    <um-table-row><um-table-column>Course</um-table-column><um-table-column>Grade</um-table-column></um-table-row>
  </um-table-header>
  <um-table-body>
    <um-table-row><um-table-cell>Algorithms</um-table-cell><um-table-cell>95</um-table-cell></um-table-row>
  </um-table-body>
</um-table>`,
    'Build rows and columns from plain blocks', 'Складати рядки й колонки зі звичайних блоків',
    'It only looks like a table: “95” is no longer connected to “Grade”.', 'Це лише схоже на таблицю: «95» уже не пов’язане з «Оцінка».',
    `<div class="row"><div>Course</div><div>Grade</div></div>
<div class="row"><div>Algorithms</div><div>95</div></div>`,
  ),

  stat: pair(
    'Say what is counted and what it is compared with', 'Напишіть, що рахуємо і з чим порівнюємо',
    '“8% more than last term” is clear without the arrow and the colour.', '«На 8% більше, ніж минулого семестру» зрозуміле без стрілки й кольору.',
    `<um-stat label="Active students" value="1 240" trend="8% more than last term" direction="up" tone="success"></um-stat>`,
    'Show a number and a coloured percentage', 'Показувати число й кольоровий відсоток',
    'Nobody can tell what 1240 is, or whether 8% is growth or loss.', 'Незрозуміло, що таке 1240 і чи 8% — це зростання, чи спад.',
    `<um-stat value="1240" trend="8%" tone="danger"></um-stat>`,
  ),

  timeline: pair(
    'Show short events in order and mark the current one', 'Показуйте короткі події по порядку й позначайте поточну',
    'date-time gives the exact date to programs, while people read the usual text.', 'date-time передає точну дату програмам, а люди бачать звичний текст.',
    `<um-timeline label="Application history">
  <um-timeline-item title="Sent" time="1 September" date-time="2026-09-01">We received your form.</um-timeline-item>
  <um-timeline-item title="Review" color="primary" current>The office is checking it.</um-timeline-item>
</um-timeline>`,
    'Paste a whole document into one event', 'Вставляти в одну подію цілий документ',
    'The next event moves far down, and the order is no longer visible. Link to the document.', 'Наступна подія опиняється далеко внизу, і порядку вже не видно. Дайте посилання на документ.',
    `<um-timeline label="Application history">
  <um-timeline-item title="Review">Section 1. General rules. Section 2. Who may apply. Section 3. Required documents. Section 4. Dates and payment. Section 5. Appeals.</um-timeline-item>
</um-timeline>`,
  ),

  'key-value': pair(
    'Show the details of one record', 'Показуйте подробиці одного запису',
    'Each value has its name next to it, and both are read together.', 'Біля кожного значення є його назва, і вони озвучуються разом.',
    `<um-key-value divided>
  <um-key-value-item label="Course code">CS-301</um-key-value-item>
  <um-key-value-item label="Credits">4 ECTS</um-key-value-item>
</um-key-value>`,
    'Repeat it for records that people compare', 'Повторювати для записів, які треба порівняти',
    'The same names repeat, and the numbers are not in one column. Use Table.', 'Ті самі назви повторюються, а числа не стоять в одній колонці. Краще Table.',
    `<um-key-value><um-key-value-item label="CS-301 credits">4</um-key-value-item></um-key-value>
<um-key-value><um-key-value-item label="CS-302 credits">6</um-key-value-item></um-key-value>
<um-key-value><um-key-value-item label="CS-303 credits">5</um-key-value-item></um-key-value>`,
  ),

  carousel: pair(
    'Use it for extra content that is fine to miss', 'Використовуйте для додаткового вмісту, який можна пропустити',
    'Name the carousel and every slide, so it is clear what the buttons change.', 'Назвіть карусель і кожен слайд, щоб було зрозуміло, що змінюють кнопки.',
    `<um-carousel label="Campus news">
  <um-carousel-slide label="Open day">Meet the teachers on 12 September.</um-carousel-slide>
  <um-carousel-slide label="Library">The reading room is open until 22:00.</um-carousel-slide>
</um-carousel>`,
    'Hide an important message on a moving slide', 'Ховати важливе повідомлення на рухомому слайді',
    'Two seconds are not enough to read it, and most people never see the second slide. Use Banner.', 'За дві секунди його не прочитати, а другого слайда більшість не побачить. Використовуйте Banner.',
    `<um-carousel label="News" autoplay autoplay-interval="2000">
  <um-carousel-slide label="Library">New books have arrived.</um-carousel-slide>
  <um-carousel-slide label="Deadline">Pay the fee today.</um-carousel-slide>
</um-carousel>`,
  ),

  'diff-viewer': pair(
    'Pass both full texts and name the comparison', 'Передайте обидва тексти повністю й назвіть порівняння',
    'It finds the changed words itself and marks them with signs, not only with colour.', 'Компонент сам знаходить змінені слова й позначає їх знаками, а не лише кольором.',
    `<um-diff-viewer label="Changes in the course rules" old-text="Lectures start at 9:00 in room 214." new-text="Lectures start at 9:30 in room 214."></um-diff-viewer>`,
    'Show old text in red and new text in green', 'Показувати старе червоним, а нове зеленим',
    'Colour alone is not visible to everyone, and people must find the changed word themselves.', 'Сам колір бачать не всі, а змінене слово доводиться шукати самостійно.',
    `<p style="color: red">Lectures start at 9:00 in room 214.</p>
<p style="color: green">Lectures start at 9:30 in room 214.</p>`,
  ),

  'line-chart': pair(
    'Show how a few values change over time', 'Показуйте, як кілька показників змінюються з часом',
    'The description names the unit, and null leaves a gap where there is no data.', 'Опис називає одиницю виміру, а null лишає розрив там, де немає даних.',
    `<um-line-chart label="Course enrolment" description="Students per month"
  categories='["September","October","November"]'
  series='[{"name":"Day courses","values":[320,342,338]},{"name":"Online courses","values":[210,null,262]}]'></um-line-chart>`,
    'Connect things that have no order', 'З’єднувати лінією речі без порядку',
    'A line between two faculties suggests a change that does not exist. Use BarChart.', 'Лінія між двома факультетами натякає на зміну, якої немає. Використовуйте BarChart.',
    `<um-line-chart label="Students by faculty" categories='["Law","Medicine","History"]' series='[{"name":"Students","values":[420,610,180]}]'></um-line-chart>`,
  ),

  'bar-chart': pair(
    'Compare amounts between a few groups', 'Порівнюйте кількість у кількох групах',
    'The length of a bar shows the size, so the difference is visible at once.', 'Довжина стовпця показує величину, тож різницю видно одразу.',
    `<um-bar-chart label="Students by faculty" description="Number of students"
  categories='["Law","Medicine","History"]' series='[{"name":"Students","values":[420,610,180]}]'></um-bar-chart>`,
    'Mix different units in one chart', 'Змішувати різні одиниці в одному графіку',
    'Next to 24,000 hryvnias, a grade of 4 looks like zero. Draw two charts.', 'Поруч із 24 000 гривень оцінка 4 виглядає як нуль. Зробіть два графіки.',
    `<um-bar-chart label="Fee and average grade" categories='["Law","History"]'
  series='[{"name":"Fee, UAH","values":[24000,18000]},{"name":"Average grade","values":[4,5]}]'></um-bar-chart>`,
  ),

  'donut-chart': pair(
    'Show two to six parts of one whole', 'Показуйте від двох до шести частин одного цілого',
    'All parts together make the total, which stands in the middle.', 'Усі частини разом дають підсумок, який стоїть у центрі.',
    `<um-donut-chart label="Teaching load" description="Hours in the autumn semester"
  items='[{"label":"Lectures","value":64},{"label":"Seminars","value":48},{"label":"Labs","value":32}]'></um-donut-chart>`,
    'Show numbers that do not add up to a whole', 'Показувати числа, які не складаються в ціле',
    'The sum of average grades means nothing, but the chart shows it as the total. Use BarChart.', 'Сума середніх оцінок нічого не означає, але графік покаже її як підсумок. Краще BarChart.',
    `<um-donut-chart label="Average grade by course" items='[{"label":"Algorithms","value":4.2},{"label":"Physics","value":3.9}]'></um-donut-chart>`,
  ),

  histogram: pair(
    'Show how single values are spread', 'Показуйте, як розподілені окремі значення',
    'Pass the raw values. The chart groups them, and round borders keep the groups easy to read.', 'Передайте самі значення. Графік згрупує їх, а круглі межі легко читати.',
    `<um-histogram label="Exam scores" description="Points out of 100" min="40" max="100" bins="6"
  values="[48,55,61,66,71,74,77,81,85,89,93,97]"></um-histogram>`,
    'Pass counts that are already grouped', 'Передавати вже згруповані кількості',
    'The chart counts the counts, so the picture is wrong. Use BarChart for ready groups.', 'Графік порахує самі кількості, і картина буде хибною. Для готових груп є BarChart.',
    `<um-histogram label="Students per grade" values="[12,31,24,8]"></um-histogram>`,
  ),

  'scatter-chart': pair(
    'Look for a link between two numbers', 'Шукайте зв’язок між двома числами',
    'Both axes have a name with a unit, and each group gets its own marker shape.', 'Обидві осі мають назву з одиницею, а кожна група — власну форму маркера.',
    `<um-scatter-chart label="Study time and exam score" x-label="Hours a week" y-label="Points"
  series='[{"name":"Day course","points":[{"x":4,"y":64},{"x":9,"y":85}]},{"name":"Evening course","points":[{"x":5,"y":70},{"x":12,"y":93}]}]'></um-scatter-chart>`,
    'Leave the axes without names', 'Лишати осі без назв',
    'People see dots but cannot tell what a place to the right or higher up means.', 'Люди бачать точки, але не знають, що означає «правіше» чи «вище».',
    `<um-scatter-chart label="Students" series='[{"name":"All","points":[{"x":4,"y":64},{"x":9,"y":85}]}]'></um-scatter-chart>`,
  ),

  gauge: pair(
    'Show one value against its limits', 'Показуйте одне значення відносно його меж',
    'Named zones say what the number means, also to people who do not see the colours.', 'Названі зони пояснюють число й тим, хто не розрізняє кольорів.',
    `<um-gauge label="Server load" value="74" unit="%" target="80" target-label="Add a server"
  zones='[{"from":0,"to":60,"label":"Normal"},{"from":60,"to":85,"label":"High"},{"from":85,"to":100,"label":"Critical"}]'></um-gauge>`,
    'Fill a page with gauges to compare them', 'Заповнювати сторінку шкалами для порівняння',
    'Angles are hard to compare, and each gauge takes much space. Use BarChart.', 'Кути важко порівнювати, а кожна шкала займає багато місця. Краще BarChart.',
    `<um-gauge label="Law" value="74"></um-gauge>
<um-gauge label="Medicine" value="68"></um-gauge>
<um-gauge label="History" value="81"></um-gauge>`,
  ),

  'funnel-chart': pair(
    'Show how many people reach each step', 'Показуйте, скільки людей доходить до кожного кроку',
    'The steps follow each other, so each one holds a part of the step before.', 'Кроки йдуть один за одним, тож кожен містить частину попереднього.',
    `<um-funnel-chart label="Admission" description="People, autumn intake"
  stages='[{"label":"Opened the page","value":4200},{"label":"Applied","value":1680},{"label":"Enrolled","value":630}]'></um-funnel-chart>`,
    'Show groups that do not follow each other', 'Показувати групи, які не йдуть одна за одною',
    'Nobody moves from one faculty to the next, so “40% of the step before” is nonsense.', 'Ніхто не переходить з факультету на факультет, тож «40% від попереднього кроку» не має сенсу.',
    `<um-funnel-chart label="Students by faculty" stages='[{"label":"Medicine","value":610},{"label":"Law","value":420}]'></um-funnel-chart>`,
  ),

  treemap: pair(
    'Show many parts of a whole in groups', 'Показуйте багато частин цілого за групами',
    'The area of a tile is its share, and the groups stay together.', 'Площа плитки показує частку, а групи лишаються разом.',
    `<um-treemap label="Faculty budget" description="Thousands of hryvnias"
  items='[{"label":"Engineering","children":[{"label":"Computers","value":420},{"label":"Labs","value":210}]},{"label":"Research","children":[{"label":"Library","value":260}]}]'></um-treemap>`,
    'Compare parts of almost the same size', 'Порівнювати майже однакові частини',
    'Tiles of different shapes hide small differences. Bars show them.', 'Плитки різної форми приховують малу різницю. Стовпці її покажуть.',
    `<um-treemap label="Average grade" items='[{"label":"Algorithms","value":4.2},{"label":"Physics","value":4.1}]'></um-treemap>`,
  ),

  'radar-chart': pair(
    'Compare the shape of two or three profiles', 'Порівнюйте форму двох-трьох профілів',
    'All criteria use one scale, so a dent in the shape shows a weak side at once.', 'Усі критерії мають одну шкалу, тому западина одразу показує слабке місце.',
    `<um-radar-chart label="Supplier scores" description="Points from 0 to 100" max="100"
  categories='["Price","Quality","Delivery","Support","Warranty"]'
  series='[{"name":"Nova","values":[82,64,91,70,58]},{"name":"Orion","values":[61,88,73,79,84]}]'></um-radar-chart>`,
    'Put different units on the spokes', 'Ставити на промені різні одиниці',
    'Hryvnias, days, and points share one scale here, so the small numbers disappear in the center.', 'Гривні, дні й бали мають тут одну шкалу, тому малі числа зникають у центрі.',
    `<um-radar-chart label="Suppliers" categories='["Price, UAH","Delivery, days","Rating"]'
  series='[{"name":"Nova","values":[12400,3,4.6]}]'></um-radar-chart>`,
  ),

  'sankey-chart': pair(
    'Show where a whole goes, step by step', 'Показуйте, куди крок за кроком розходиться ціле',
    'What enters a node leaves it again, so the widths tell the story.', 'Те, що входить у вузол, з нього й виходить, тому ширина все пояснює.',
    `<um-sankey-chart label="Applicants" zoomable
  links='[{"source":"Website","target":"Applied","value":420},{"source":"School visits","target":"Applied","value":260},{"source":"Applied","target":"Enrolled","value":390},{"source":"Applied","target":"Rejected","value":290}]'></um-sankey-chart>`,
    'Draw a process that goes in circles', 'Малювати процес, який ходить колом',
    'A flow that leads back is only listed in the table. Use FlowDiagram for steps that repeat.', 'Потік, що веде назад, є лише в таблиці. Для кроків, які повторюються, візьміть FlowDiagram.',
    `<um-sankey-chart label="Review"
  links='[{"source":"Draft","target":"Review","value":9},{"source":"Review","target":"Draft","value":7}]'></um-sankey-chart>`,
  ),

  'candlestick-chart': pair(
    'Show how a price moved inside each period', 'Показуйте, як ціна рухалася в межах кожного періоду',
    'People who trade read the range and the direction of a day at a glance.', 'Ті, хто торгує, одразу бачать діапазон і напрямок дня.',
    `<um-candlestick-chart label="Share price" description="Hryvnias" zoomable
  items='[{"label":"2 Mar","open":142,"high":149,"low":140,"close":147},{"label":"3 Mar","open":147,"high":151,"low":143,"close":144}]'></um-candlestick-chart>`,
    'Use it when there is one value a day', 'Використовувати, коли на день є одне значення',
    'Four equal values give a row of dashes. Use LineChart.', 'Чотири однакові значення дають ряд рисок. Краще LineChart.',
    `<um-candlestick-chart label="Visitors" items='[{"label":"Mon","open":120,"high":120,"low":120,"close":120}]'></um-candlestick-chart>`,
  ),

  'sunburst-chart': pair(
    'Show parts and the parts inside them', 'Показуйте частини та їхні складові',
    'The inner ring answers first, and the outer rings say what it is made of.', 'Внутрішнє кільце дає головну відповідь, а зовнішні показують, з чого вона складається.',
    `<um-sunburst-chart label="University spending" description="Millions of hryvnias"
  items='[{"label":"Teaching","children":[{"label":"Salaries","value":60},{"label":"Materials","value":12}]},{"label":"Campus","children":[{"label":"Heating","value":14},{"label":"Repairs","value":9}]}]'></um-sunburst-chart>`,
    'Use it for one level of parts', 'Використовувати для одного рівня частин',
    'A single ring is a donut with more code. Use DonutChart, or BarChart to compare sizes.', 'Одне кільце — це звичайна кільцева діаграма. Краще DonutChart, а для порівняння величин BarChart.',
    `<um-sunburst-chart label="Students" items='[{"label":"Day","value":820},{"label":"Evening","value":310}]'></um-sunburst-chart>`,
  ),

  'live-chart': pair(
    'Keep a fixed number of samples and let people pause', 'Тримайте сталу кількість вимірів і дозвольте паузу',
    'New samples push old ones out, the axis stays calm, and the pause gives time to read.', 'Нові виміри витісняють старі, вісь не стрибає, а пауза дає час прочитати.',
    `<um-live-chart label="Response time" description="Milliseconds" window-size="30"></um-live-chart>
<script type="module">
  import { LiveChartBuffer } from '@umstack/core'

  const chart = document.querySelector('um-live-chart')
  const buffer = new LiveChartBuffer([{ name: 'Response time' }], { windowSize: 30 })
  chart.addEventListener('um-paused-change', event => event.detail.paused ? buffer.pause() : buffer.resume())
  source.onmessage = ({ data }) => {
    const { time, value, at } = JSON.parse(data)
    buffer.push(time, [value], at)
    const { categories, series } = buffer.snapshot()
    chart.categories = categories
    chart.series = series
  }
</script>`,
    'Add every sample to a growing list', 'Додавати кожен вимір до списку, який росте',
    'After an hour the points cannot be told apart, and the page gets slower.', 'За годину точки зіллються, а сторінка сповільниться.',
    `source.onmessage = ({ data }) => {
  const { time, value } = JSON.parse(data)
  chart.categories = [...chart.categories, time]
  values.push(value)
  chart.series = [{ name: 'Response time', values }]
}`,
  ),

  'interactive-chart': pair(
    'Use it when people look at details or need the data', 'Використовуйте, коли людям потрібні деталі або самі дані',
    'A long period can be zoomed, and the CSV saves the numbers behind the picture.', 'Довгий період можна збільшити, а CSV зберігає числа, з яких побудовано графік.',
    `<um-interactive-chart type="bar" label="Applications by month" locale="uk" zoomable exportable
  categories='["January","February","March","April","May","June","July","August"]'
  series='[{"name":"Applications","values":[120,135,160,210,280,420,610,540]}]'></um-interactive-chart>`,
    'Use it for a small picture without controls', 'Використовувати для малого графіка без керування',
    'The page loads the code for zoom and export, but nobody can use it. BarChart is enough.', 'Сторінка завантажить код масштабування й експорту, яким ніхто не скористається. Досить BarChart.',
    `<um-interactive-chart type="bar" label="Applications" categories='["June","July"]' series='[{"name":"Applications","values":[420,610]}]'></um-interactive-chart>`,
  ),

  'chart-zoom': pair(
    'Let the page keep the plain wheel', 'Лишайте звичайне коліщатко сторінці',
    'ChartZoomController zooms only with Ctrl or ⌘, two fingers, or keys, so people can scroll past the chart.', 'ChartZoomController масштабує лише з Ctrl чи ⌘, двома пальцями або клавішами, тож сторінку можна прокрутити далі.',
    `import { ChartZoomController } from '@umstack/core'

const controller = new ChartZoomController(plot, viewport => draw(viewport), { axis: 'x', maxScale: 8 })
// When the chart leaves the page:
controller.dispose()`,
    'Take every turn of the wheel', 'Перехоплювати кожен рух коліщатка',
    'The page stops as soon as the pointer is over the chart, and the keyboard cannot zoom at all.', 'Сторінка зупиняється, щойно вказівник потрапить на графік, а з клавіатури масштабувати не можна.',
    `plot.addEventListener('wheel', event => {
  event.preventDefault()
  scale *= event.deltaY < 0 ? 1.1 : 0.9
  draw(scale)
})`,
  ),

  'chart-export': pair(
    'Save raw numbers in the format of the reader', 'Зберігайте самі числа у форматі читача',
    'The locale sets the decimal and list separators, and text that looks like a formula is made safe.', 'Локаль задає роздільники дробу й списку, а текст, схожий на формулу, знешкоджується.',
    `import { downloadChartCsv } from '@umstack/core'

downloadChartCsv(
  { columns: ['Group', 'Average'], rows: [['CS-21', 86.5], ['CS-22', 79.25]] },
  'averages.csv',
  { locale: 'uk' },
)`,
    'Join the texts of the page with commas', 'З’єднувати комами тексти зі сторінки',
    '“1,680” becomes two cells, and a name that starts with “=” runs as a formula.', '«1,680» стане двома клітинками, а назва, що починається з «=», виконається як формула.',
    `const csv = rows.map(row => [row.name, row.valueText].join(',')).join('\\n')
link.href = 'data:text/csv,' + encodeURIComponent(csv)`,
  ),

  'chat-message': pair(
    'Keep messages in one list with an author and a time', 'Тримайте повідомлення в одному списку з автором і часом',
    'The list scrolls to new messages and announces a finished answer once.', 'Список прокручується до нових повідомлень і один раз повідомляє про готову відповідь.',
    `<um-chat-message-list label="Course assistant">
  <um-chat-message author="You" side="end" status="read" time="10:24">When is the exam?</um-chat-message>
  <um-chat-message author="Assistant" variant="plain" time="10:25">The exam is on Monday at 09:00.</um-chat-message>
</um-chat-message-list>`,
    'Announce every new word of an answer', 'Озвучувати кожне нове слово відповіді',
    'A screen reader interrupts itself again and again, so nobody understands the answer.', 'Програма зчитування з екрана раз у раз перебиває сама себе, і відповідь неможливо зрозуміти.',
    `<div aria-live="assertive" id="answer">The exam is on</div>`,
  ),

  sparkline: pair(
    'Put it next to the exact number', 'Ставте поруч із точним числом',
    'The number gives the value, and the small line shows where it is going.', 'Число дає значення, а маленька лінія показує, куди воно рухається.',
    `<um-stat label="Applications this week" value="31"></um-stat>
<um-sparkline label="Applications per week" values="[14,18,22,25,31]"></um-sparkline>`,
    'Make it the only source of the numbers', 'Робити його єдиним джерелом чисел',
    'There are no axes, so exact values cannot be read. Use LineChart.', 'Осей немає, тож точних значень не прочитати. Використовуйте LineChart.',
    `<h2>Monthly report</h2>
<um-sparkline label="Income by month" values="[120400,98200,143900]"></um-sparkline>`,
  ),

  heatmap: pair(
    'Find busy and free places in rows and columns', 'Шукайте завантажені й вільні місця в рядках і колонках',
    'Sort rows and columns naturally, such as days and hours. Use null when there is no data.', 'Розташуйте рядки й колонки природно, як-от дні й години. Де даних немає, передайте null.',
    `<um-heatmap label="Rooms in use" description="Number of rooms"
  rows='["Monday","Tuesday"]' columns='["08:30","10:20","12:10"]' values='[[21,38,0],[18,null,39]]'></um-heatmap>`,
    'Show a single row', 'Показувати один рядок',
    'Shades are harder to compare than lengths, and there is no second direction. Use BarChart.', 'Відтінки порівнювати важче, ніж довжину, а другого напрямку немає. Краще BarChart.',
    `<um-heatmap label="Rooms in use" rows='["Monday"]' columns='["08:30","10:20","12:10"]' values='[[21,38,30]]'></um-heatmap>`,
  ),

  'calendar-heatmap': pair(
    'Show a value for each day over several months', 'Показуйте значення за кожен день протягом кількох місяців',
    'Weekends, holidays and busy weeks become visible at once.', 'Одразу видно вихідні, свята й напружені тижні.',
    `<um-calendar-heatmap label="Library visits" year="2026" first-day-of-week="mon"
  items='[{"date":"2026-01-12","value":84},{"date":"2026-01-13","value":61},{"date":"2026-01-14","value":0}]'></um-calendar-heatmap>`,
    'Use it for totals by month', 'Використовувати для підсумків за місяць',
    'One coloured day per month leaves the calendar almost empty. Use BarChart.', 'Один кольоровий день на місяць лишає календар майже порожнім. Краще BarChart.',
    `<um-calendar-heatmap label="Visits by month" year="2026"
  items='[{"date":"2026-01-01","value":2400},{"date":"2026-02-01","value":2150}]'></um-calendar-heatmap>`,
  ),

  'file-viewer': pair(
    'Give the file a readable name', 'Дайте файлу зрозумілу назву',
    'The name is shown above the file and is used for the download.', 'Назву видно над файлом, і з нею файл завантажується.',
    `<um-file-viewer label="Attachments" src="/files/8f2c91.pdf" name="Course plan.pdf" type="application/pdf"></um-file-viewer>`,
    'Pass an address without a name or a type', 'Передавати адресу без назви й типу',
    'People see “8f2c91” instead of the name of the document.', 'Замість назви документа люди бачать «8f2c91».',
    `<um-file-viewer src="/files/8f2c91"></um-file-viewer>`,
  ),

  alert: pair(
    'Say what happened and what to do next', 'Напишіть, що сталося і що робити далі',
    'The person can solve the problem without asking for help.', 'Людина може розв’язати проблему сама, без звернення по допомогу.',
    `<um-alert color="danger" title="Grades were not saved">Check your connection and select Save again.</um-alert>`,
    'Show only a technical code', 'Показувати лише технічний код',
    '“Error 500” does not say what is lost or how to continue.', '«Error 500» не пояснює, що втрачено і як продовжити.',
    `<um-alert color="danger">Error 500</um-alert>`,
  ),

  toast: pair(
    'Confirm a finished action in a few words', 'Підтвердіть завершену дію кількома словами',
    'It does not interrupt the work, and nothing is lost if a person misses it.', 'Повідомлення не перериває роботу, і якщо його не помітити, нічого не втратиться.',
    `import { defaultToastQueue } from '@umstack/web'

// Place <um-toaster></um-toaster> on the page once.
defaultToastQueue.add({ title: 'Course saved', color: 'success' })`,
    'Report form errors for two seconds', 'Показувати помилки форми дві секунди',
    'The message disappears before the person finds the field. Use error-message on the field, and Alert.', 'Повідомлення зникає раніше, ніж людина знайде поле. Використовуйте error-message біля поля та Alert.',
    `import { defaultToastQueue } from '@umstack/web'

defaultToastQueue.add({ title: 'Five fields are wrong', color: 'danger', duration: 2000 })`,
  ),

  progress: pair(
    'Show how much of a known task is done', 'Показуйте, яку частину відомого завдання виконано',
    'show-value-label adds the percentage, so people can decide whether to wait.', 'show-value-label додає відсоток, і людина вирішує, чи варто чекати.',
    `<um-progress label="Uploading the report" value="65" show-value-label></um-progress>`,
    'Stop at 99% when the time is unknown', 'Зупинятися на 99%, коли час невідомий',
    'It looks as if the page has frozen. Use the indeterminate attribute instead.', 'Здається, що сторінка зависла. Краще додати атрибут indeterminate.',
    `<um-progress label="Preparing the report" value="99" show-value-label></um-progress>`,
  ),

  spinner: pair(
    'Name what is loading', 'Назвіть, що завантажується',
    'A screen reader says “Loading the schedule” instead of the general “Loading”.', 'Програма зчитування з екрана скаже «Завантаження розкладу» замість загального «Loading».',
    `<um-spinner label="Loading the schedule"></um-spinner>`,
    'Show one for every row', 'Показувати окремий для кожного рядка',
    'Many moving circles distract, and each of them is announced. Use one, or Skeleton.', 'Багато рухомих кіл відволікає, і кожне озвучується. Досить одного або Skeleton.',
    `<ul>
  <li><um-spinner></um-spinner></li>
  <li><um-spinner></um-spinner></li>
  <li><um-spinner></um-spinner></li>
</ul>`,
  ),

  'progress-circle': pair(
    'Use it in a small place and name the task', 'Використовуйте в тісному місці й назвіть завдання',
    'The label says what is being measured, also when the ring stands in a card.', 'Підпис пояснює, що вимірюється, навіть коли кільце стоїть у картці.',
    `<um-progress-circle label="Storage used" value="72"></um-progress-circle>`,
    'Show a ring without a label', 'Показувати кільце без підпису',
    'It could be an upload, a grade or a decoration.', 'Це може бути завантаження, оцінка або прикраса.',
    `<um-progress-circle value="72"></um-progress-circle>`,
  ),

  skeleton: pair(
    'Repeat the shape of the content', 'Повторіть форму вмісту',
    'Nothing moves when the data arrives. Add loaded to show the content.', 'Коли дані надійдуть, нічого не зрушиться. Щоб показати вміст, додайте loaded.',
    `<um-skeleton id="course" style="width: 20rem; height: 1.5rem">
  <p>Linear Algebra, 4 credits</p>
</um-skeleton>`,
    'Forget what happens after an error', 'Забути, що буде після помилки',
    'The request fails, but the grey blocks stay, and people wait for nothing. Show Alert instead.', 'Запит не вдався, а сірі блоки лишилися, і людина чекає даремно. Покажіть Alert.',
    `const skeleton = document.querySelector('um-skeleton')
const response = await fetch('/api/course')
if (response.ok) skeleton.toggleAttribute('loaded', true)`,
  ),

  banner: pair(
    'Tell everyone one important thing', 'Повідомте всім одну важливу річ',
    'It stays at the top until the person closes it, so give the date and the time.', 'Він лишається вгорі, доки його не закриють, тож вкажіть дату й час.',
    `<um-banner label="Maintenance" color="warning" dismissible close-label="Hide the notice">
  The site will not work on Sunday from 02:00 to 03:00.
</um-banner>`,
    'Show several at the same time', 'Показувати кілька одночасно',
    'On a phone they push the page itself off the screen. Show the most important one.', 'На телефоні вони витісняють саму сторінку за межі екрана. Покажіть найважливіший.',
    `<um-banner label="Maintenance">The site will not work on Sunday.</um-banner>
<um-banner label="News">We have a new design.</um-banner>
<um-banner label="Survey">Tell us what you think.</um-banner>`,
  ),

  'relative-time': pair(
    'Send a full date with its time zone', 'Передавайте повну дату з часовим поясом',
    'The browser can count the minutes, and focus shows the exact moment.', 'Браузер сам порахує хвилини, а при фокусі видно точний час.',
    `<p>Grade saved <um-relative-time value="2026-12-25T09:30:00Z" locale="en"></um-relative-time></p>`,
    'Write “5 minutes ago” as plain text', 'Писати «5 хвилин тому» звичайним текстом',
    'The words are wrong a minute later, and nobody can learn the real date.', 'За хвилину ці слова вже неправильні, а справжньої дати ніхто не дізнається.',
    `<p>Grade saved 5 minutes ago</p>`,
  ),

  countdown: pair(
    'Name what ends and say what happens then', 'Назвіть, що закінчується і що буде потім',
    'Screen readers hear the purpose first, and one message at the end.', 'Програма зчитування спершу каже, до чого відлік, а наприкінці дає одне повідомлення.',
    `<um-countdown target="2026-12-31T21:59:59Z" locale="en" aria-label="Time to submit the essay" completed-label="Submission is closed"></um-countdown>`,
    'Add a false hurry to an ordinary offer', 'Створювати штучний поспіх для звичайної пропозиції',
    'A clock without a real deadline puts pressure on people and lowers trust.', 'Годинник без справжнього терміну тисне на людей і зменшує довіру.',
    `<um-countdown target="2026-12-25T12:10:00Z" variant="cards" urgent-threshold-ms="600000"></um-countdown>`,
  ),

  'count-up': pair(
    'Animate one final result', 'Анімуйте один підсумок',
    'A single moving number draws the eye. It stands still when motion is turned off.', 'Одне рухоме число привертає погляд. Воно не рухається, якщо анімацію вимкнено.',
    `<p><um-count-up value="12840" locale="en-US" start-on-visible></um-count-up> students this year</p>`,
    'Animate an amount that people must check', 'Анімувати суму, яку треба перевірити',
    'During the animation the page shows wrong amounts, and people wait to read the price.', 'Поки триває анімація, на сторінці неправильні суми, і людина чекає, щоб прочитати ціну.',
    `<p>To pay: <um-count-up value="4250" duration="4000" suffix=" UAH"></um-count-up></p>`,
  ),

  meter: pair(
    'Give the limits and write the value in words', 'Задайте межі та напишіть значення словами',
    'The bar warns by itself when the disk is nearly full, and the text explains the color.', 'Шкала сама попереджає, що диск майже повний, а текст пояснює колір.',
    `<um-meter label="Course files" value="78" max="100" low="60" high="85" optimum="20" value-label="78 of 100 GB"></um-meter>`,
    'Show how much of an upload is done', 'Показувати, скільки файлу завантажено',
    'A meter is a measurement, not a task that ends. Progress tells people that work goes on.', 'Meter показує вимірювання, а не справу, яка завершиться. Для ходу роботи є Progress.',
    `<um-meter label="Uploading essay.pdf" value="40" max="100"></um-meter>`,
  ),

  'status-dot': pair(
    'Put the status into words', 'Назвіть стан словами',
    'People who do not see the color still learn that the teacher is busy.', 'Хто не розрізняє кольорів, усе одно дізнається, що викладач зайнятий.',
    `<um-status-dot status="busy" label="In a lecture until 14:00"></um-status-dot>`,
    'Make every status pulse', 'Змушувати пульсувати кожен стан',
    'A list of moving dots distracts from the names and hides the one that matters.', 'Список рухомих крапок відволікає від імен і ховає ту, що справді важлива.',
    `<div><um-status-dot status="online" pulse></um-status-dot><um-status-dot status="offline" pulse></um-status-dot></div>`,
  ),

  'reaction-bar': pair(
    'Name every emoji', 'Назвіть кожен емодзі',
    'The name is read aloud together with the number of people.', 'Назва звучить разом із кількістю людей.',
    `<um-reaction-bar default-reactions='[{"id":"clear","emoji":"💡","label":"Clear now","count":4}]'></um-reaction-bar>`,
    'Use reactions for a real decision', 'Використовувати реакції для справжнього рішення',
    'A press is easy to make by mistake, and nobody confirms the vote. Use a form with a button.', 'Натиснути легко випадково, і голос ніхто не підтверджує. Візьміть форму з кнопкою.',
    `<um-reaction-bar default-reactions='[{"id":"yes","emoji":"✅","label":"Approve the budget","count":3}]'></um-reaction-bar>`,
  ),

  'result-page': pair(
    'Tell the result and offer the next step', 'Повідомте результат і запропонуйте наступний крок',
    'People see that the task is over and where to go now.', 'Видно, що справу завершено і куди йти тепер.',
    `<um-result-page status="success" title="Application sent" description="We will answer by email within three days." focus-title>
  <um-link href="/applications">My applications</um-link>
</um-result-page>`,
    'Leave people without a way on', 'Залишити людину без дальшого шляху',
    '“Error” explains nothing, and the page has no button to try again.', '«Помилка» нічого не пояснює, а кнопки, щоб повторити, немає.',
    `<um-result-page status="error" title="Error"></um-result-page>`,
  ),

  'error-page': pair(
    'Explain in plain words and give a code for support', 'Поясніть просто і дайте код для підтримки',
    'People know that it is not their fault, and support can find the request.', 'Людина знає, що це не її вина, а підтримка знайде запит.',
    `<um-error-page code="500" reference-id="INC-8421">
  <um-link href="/">Go to the home page</um-link>
</um-error-page>`,
    'Show the text of the exception', 'Показувати текст винятку',
    'People cannot use it, and it tells strangers how your server is built.', 'Людині він не допоможе, а стороннім розкаже, як побудовано ваш сервер.',
    `<um-error-page code="500" details="NullReferenceException at Grades.cs line 42"></um-error-page>`,
  ),

  'settings-list': pair(
    'Show the current value next to the switch', 'Покажіть поточне значення поруч із перемикачем',
    'People learn when the letter comes without opening another page.', 'Людина бачить, коли прийде лист, і не відкриває іншу сторінку.',
    `<um-settings-list title="Letters" items='[{"id":"digest","label":"Course summary","checkedValue":"Every day at 9:00","uncheckedValue":"Off","checked":true}]'></um-settings-list>`,
    'Hide a dangerous action behind a switch', 'Ховати небезпечну дію за перемикачем',
    'A switch is easy to turn back, but deleted data is gone. Use a button and ask first.', 'Перемикач легко повернути, а видалені дані — ні. Візьміть кнопку й спершу запитайте.',
    `<um-settings-list items='[{"id":"wipe","label":"Delete all my courses"}]'></um-settings-list>`,
  ),

  watermark: pair(
    'Say whose copy it is', 'Напишіть, чия це копія',
    'People see that the document is personal, and the text below stays easy to read.', 'Видно, що документ особистий, а текст під знаком легко читати.',
    `<um-watermark text="Draft for the exam board" opacity="0.14"><p>Question 1. Describe the water cycle.</p></um-watermark>`,
    'Trust a watermark to protect a secret', 'Покладатися на водяний знак для захисту таємниці',
    'Anyone can remove it in the browser. Do not send the text to people who must not read it.', 'Його легко прибрати в браузері. Не надсилайте текст тим, хто не має його бачити.',
    `<um-watermark text="Secret" protect><p>Password for the server room: 0000</p></um-watermark>`,
  ),

  'empty-state': pair(
    'Explain why it is empty and offer the first step', 'Поясніть, чому тут порожньо, і запропонуйте перший крок',
    'People know that nothing is broken and what to do now.', 'Людина розуміє, що нічого не зламалося, і знає, що робити.',
    `<um-empty-state title="No courses yet" description="Create a course to start planning.">
  <um-button color="primary">Create a course</um-button>
</um-empty-state>`,
    'Use it for a failed request', 'Використовувати для невдалого запиту',
    '“Nothing here” is not true: the courses exist but did not load. Use Alert with a way to try again.', '«Тут нічого немає» — неправда: курси є, але не завантажилися. Використовуйте Alert із кнопкою повтору.',
    `<um-empty-state title="Nothing here" description="Request failed with status 503."></um-empty-state>`,
  ),

  tabs: pair(
    'Switch between parts of the same page', 'Перемикайте частини однієї сторінки',
    'All parts are about one course, and people can open them in any order.', 'Усі частини — про один курс, і відкривати їх можна в будь-якому порядку.',
    `<um-tabs default-selected-key="overview">
  <um-tab-list aria-label="Course sections">
    <um-tab tab-id="overview">Overview</um-tab>
    <um-tab tab-id="grades">Grades</um-tab>
  </um-tab-list>
  <um-tab-panel tab-id="overview">What you will learn</um-tab-panel>
  <um-tab-panel tab-id="grades">Your results</um-tab-panel>
</um-tabs>`,
    'Split steps that must be done in order', 'Розділяти кроки, які треба пройти по порядку',
    'Nothing stops a person from opening “Payment” before “Details”. Use Stepper.', 'Ніщо не заважає відкрити «Оплату» раніше за «Дані». Використовуйте Stepper.',
    `<um-tabs default-selected-key="details">
  <um-tab-list aria-label="Application">
    <um-tab tab-id="details">1. Details</um-tab>
    <um-tab tab-id="payment">2. Payment</um-tab>
  </um-tab-list>
  <um-tab-panel tab-id="details">Your name</um-tab-panel>
  <um-tab-panel tab-id="payment">Your card</um-tab-panel>
</um-tabs>`,
  ),

  accordion: pair(
    'Write titles that say what is inside', 'Пишіть заголовки, з яких зрозуміло, що всередині',
    'People open only the answer they need and skip the rest.', 'Людина відкриває лише потрібну відповідь і пропускає решту.',
    `<um-accordion>
  <um-accordion-item title="How are grades calculated?">The exam gives 60%, and practical work gives 40%.</um-accordion-item>
  <um-accordion-item title="Can I take the exam again?">Yes, once, within two weeks.</um-accordion-item>
</um-accordion>`,
    'Hide required fields in a closed section', 'Ховати обов’язкові поля в закритій секції',
    'The form is not sent, and the browser cannot show the hidden field that stops it.', 'Форма не надсилається, а браузер не може показати приховане поле, яке цьому заважає.',
    `<form>
  <um-accordion>
    <um-accordion-item title="More details"><um-input name="phone" label="Phone" required></um-input></um-accordion-item>
  </um-accordion>
  <um-button type="submit">Send</um-button>
</form>`,
  ),

  breadcrumb: pair(
    'Show where the page is in the site', 'Покажіть, де сторінка розташована на сайті',
    'Every level above is a link, and the last one is marked as the current page.', 'Кожен вищий рівень — посилання, а останній позначено як поточну сторінку.',
    `<um-breadcrumbs>
  <um-breadcrumb-item href="#courses">Courses</um-breadcrumb-item>
  <um-breadcrumb-item href="#science">Science</um-breadcrumb-item>
  <um-breadcrumb-item current>Algorithms</um-breadcrumb-item>
</um-breadcrumbs>`,
    'Show the pages a person visited before', 'Показувати сторінки, які людина відвідала раніше',
    'The same page then has a different path each time. The Back button already does this.', 'Тоді та сама сторінка щоразу має інший шлях. Для цього вже є кнопка «Назад» у браузері.',
    `<um-breadcrumbs>
  <um-breadcrumb-item href="#search">Search results</um-breadcrumb-item>
  <um-breadcrumb-item href="#profile">My profile</um-breadcrumb-item>
  <um-breadcrumb-item current>Algorithms</um-breadcrumb-item>
</um-breadcrumbs>`,
  ),

  navbar: pair(
    'Keep the main links and hide the rest in a menu', 'Залиште головні посилання, а решту сховайте в меню',
    'On a phone the menu button opens the same links, and the current page is marked.', 'На телефоні кнопка меню відкриває ті самі посилання, а поточну сторінку позначено.',
    `<um-navbar>
  <um-navbar-brand><a href="#home">Course portal</a></um-navbar-brand>
  <um-navbar-content justify="end">
    <um-navbar-item active><a href="#courses" aria-current="page">Courses</a></um-navbar-item>
    <um-navbar-menu-toggle></um-navbar-menu-toggle>
  </um-navbar-content>
  <um-navbar-menu><a href="#reports">Reports</a></um-navbar-menu>
</um-navbar>`,
    'Put every page in the top bar', 'Виносити у верхню панель усі сторінки',
    'The links do not fit on a laptop, and on a phone there is no menu to open.', 'Посилання не вміщаються на ноутбуці, а на телефоні немає меню, яке можна відкрити.',
    `<um-navbar>
  <um-navbar-content>
    <um-navbar-item><a href="#courses">Courses</a></um-navbar-item>
    <um-navbar-item><a href="#teachers">Teachers</a></um-navbar-item>
    <um-navbar-item><a href="#rooms">Rooms</a></um-navbar-item>
    <um-navbar-item><a href="#reports">Reports</a></um-navbar-item>
    <um-navbar-item><a href="#payments">Payments</a></um-navbar-item>
    <um-navbar-item><a href="#settings">Settings</a></um-navbar-item>
    <um-navbar-item><a href="#help">Help</a></um-navbar-item>
  </um-navbar-content>
</um-navbar>`,
  ),

  link: pair(
    'Write where the link goes', 'Пишіть, куди веде посилання',
    'Many people jump from link to link and hear only the link text.', 'Багато людей переходять від посилання до посилання й чують лише їхній текст.',
    `<p>Before you apply, <um-link href="#rules">read the course rules</um-link>.</p>`,
    'Write “click here”', 'Писати «натисніть тут»',
    'In a list of links, “here” says nothing.', 'У списку посилань слово «тут» нічого не означає.',
    `<p>To read the course rules, click <um-link href="#rules">here</um-link>.</p>`,
  ),

  menu: pair(
    'Start each action with a verb and separate dangerous ones', 'Починайте кожну дію з дієслова й відокремте небезпечні',
    'The line and the red colour make it harder to delete something by accident.', 'Лінія та червоний колір зменшують ризик випадкового видалення.',
    `<um-menu aria-label="Course actions">
  <um-menu-item value="edit">Edit the course</um-menu-item>
  <um-menu-item value="copy">Make a copy</um-menu-item>
  <um-menu-divider></um-menu-divider>
  <um-menu-item value="delete" danger>Delete the course</um-menu-item>
</um-menu>`,
    'Choose a value for a form', 'Обирати значення для форми',
    'A menu runs actions and sends nothing with the form. Use Select.', 'Меню виконує дії й нічого не надсилає з формою. Використовуйте Select.',
    `<form>
  <um-menu aria-label="Country">
    <um-menu-item value="ua">Ukraine</um-menu-item>
    <um-menu-item value="pl">Poland</um-menu-item>
  </um-menu>
</form>`,
  ),

  pagination: pair(
    'Pass the number of pages and say what they contain', 'Передайте кількість сторінок і напишіть, що на них',
    'total is the number of pages: 240 courses with 20 on a page make 12.', 'total — це кількість сторінок: 240 курсів по 20 на сторінці дають 12.',
    `<um-pagination label="Pages of the course list" total="12" page="3" show-controls></um-pagination>`,
    'Pass the number of records as total', 'Передавати в total кількість записів',
    'The control offers 240 pages, and most of them are empty.', 'Компонент пропонує 240 сторінок, і більшість із них порожні.',
    `<um-pagination label="Pages of the course list" total="240" page="3"></um-pagination>`,
  ),

  stepper: pair(
    'Show three to six named steps', 'Показуйте три–шість кроків із назвами',
    'People see how much is left and what comes next.', 'Видно, скільки лишилося і що буде далі.',
    `<um-stepper label="New course" default-active-step="details">
  <um-stepper-item value="details" title="Details"></um-stepper-item>
  <um-stepper-item value="students" title="Students"></um-stepper-item>
  <um-stepper-item value="review" title="Check and publish"></um-stepper-item>
</um-stepper>`,
    'Number the steps without naming them', 'Нумерувати кроки без назв',
    '“Step 2” does not tell what information to prepare.', '«Крок 2» не підказує, які дані підготувати.',
    `<um-stepper label="New course" default-active-step="1">
  <um-stepper-item value="1" title="Step 1"></um-stepper-item>
  <um-stepper-item value="2" title="Step 2"></um-stepper-item>
  <um-stepper-item value="3" title="Step 3"></um-stepper-item>
</um-stepper>`,
  ),

  'nav-link': pair(
    'Mark the page that is open now', 'Позначайте відкриту зараз сторінку',
    'active changes the look and also tells a screen reader which page is current.', 'active змінює вигляд і повідомляє програмі зчитування з екрана, яка сторінка поточна.',
    `<nav aria-label="Course">
  <um-nav-link href="#overview" active>Overview</um-nav-link>
  <um-nav-link href="#students">Students</um-nav-link>
</nav>`,
    'Mark several links as active', 'Позначати активними кілька посилань',
    'Only one page is open, so people no longer know where they are.', 'Відкрита лише одна сторінка, тож людина вже не розуміє, де вона.',
    `<nav aria-label="Course">
  <um-nav-link href="#overview" active>Overview</um-nav-link>
  <um-nav-link href="#students" active>Students</um-nav-link>
</nav>`,
  ),

  'sidebar-nav': pair(
    'Group links by topic and open the current group', 'Групуйте посилання за темами й відкрийте поточну групу',
    'People see the page they are on without searching for it.', 'Людина бачить сторінку, на якій перебуває, і не шукає її.',
    `<um-sidebar-nav label="Course sections">
  <um-nav-link href="#overview">Overview</um-nav-link>
  <um-sidebar-nav-group title="Settings" default-open>
    <um-nav-link href="#roles" active>Roles</um-nav-link>
    <um-nav-link href="#payments">Payments</um-nav-link>
  </um-sidebar-nav-group>
</um-sidebar-nav>`,
    'Hide a page behind several closed groups', 'Ховати сторінку за кількома закритими групами',
    'It takes three clicks only to see that the page exists.', 'Потрібно три натискання, щоб лише дізнатися, що така сторінка є.',
    `<um-sidebar-nav label="Course sections">
  <um-sidebar-nav-group title="Settings">
    <um-sidebar-nav-group title="People">
      <um-sidebar-nav-group title="Access"><um-nav-link href="#roles">Roles</um-nav-link></um-sidebar-nav-group>
    </um-sidebar-nav-group>
  </um-sidebar-nav-group>
</um-sidebar-nav>`,
  ),

  'app-frame': pair(
    'Put the header, the side menu and the content in their places', 'Розкладіть шапку, бічне меню та вміст по своїх місцях',
    'On a phone the side menu becomes a menu that opens and closes by itself.', 'На телефоні бічне меню саме перетворюється на меню, яке відкривають кнопкою.',
    `<um-app-frame label="University portal" collapsible>
  <strong slot="header">University portal</strong>
  <um-sidebar-nav slot="sidebar" label="Main sections">
    <um-nav-link href="#courses" active>Courses</um-nav-link>
    <um-nav-link href="#schedule">Schedule</um-nav-link>
  </um-sidebar-nav>
  <h1>Courses</h1>
</um-app-frame>`,
    'Build the page from columns that never change', 'Складати сторінку з колонок, які ніколи не змінюються',
    'On a phone the menu takes half of the screen, and nothing can close it.', 'На телефоні меню займає пів екрана, і закрити його нічим.',
    `<div style="display:grid;grid-template-columns:16rem 1fr">
  <um-sidebar-nav label="Main sections">
    <um-nav-link href="#courses" active>Courses</um-nav-link>
    <um-nav-link href="#schedule">Schedule</um-nav-link>
  </um-sidebar-nav>
  <h1>Courses</h1>
</div>`,
  ),

  'bottom-nav': pair(
    'Keep three to five main pages with short names', 'Залиште від трьох до п’яти головних сторінок із короткими назвами',
    'Each button is wide enough for a thumb, and its name fits on one line.', 'У кожну кнопку легко влучити пальцем, а назва вміщується в один рядок.',
    `<um-bottom-nav position="static" label="Phone menu" default-value="courses" items='[
  {"value":"courses","label":"Courses","href":"#courses"},
  {"value":"schedule","label":"Schedule","href":"#schedule"},
  {"value":"messages","label":"Messages","href":"#messages","badge":3,"badgeLabel":"3 unread messages"}
]'></um-bottom-nav>`,
    'Put every page of the site into the bar', 'Помістити в панель усі сторінки сайту',
    'The buttons become narrow, the names are cut, and people press the wrong one.', 'Кнопки стають вузькими, назви обрізаються, і людина натискає не ту.',
    `<um-bottom-nav position="static" label="Phone menu" default-value="courses" items='[
  {"value":"courses","label":"Courses and programs","href":"#courses"},
  {"value":"schedule","label":"Class schedule","href":"#schedule"},
  {"value":"messages","label":"Messages","href":"#messages"},
  {"value":"grades","label":"Grade reports","href":"#grades"},
  {"value":"library","label":"Library catalog","href":"#library"},
  {"value":"payments","label":"Payments and debts","href":"#payments"},
  {"value":"settings","label":"Account settings","href":"#settings"}
]'></um-bottom-nav>`,
  ),

  'tab-bar': pair(
    'Allow closing only the tabs that people opened', 'Дозволяйте закривати лише ті вкладки, які людина відкрила сама',
    'The first tab always stays, so there is a place to return to.', 'Перша вкладка завжди лишається, тож є куди повернутися.',
    `<um-tab-bar label="Open documents" default-value="syllabus" addable items='[
  {"value":"overview","label":"Overview","pinned":true},
  {"value":"syllabus","label":"Syllabus","closable":true},
  {"value":"exam","label":"Exam questions","closable":true}
]'></um-tab-bar>`,
    'Put a cross on the permanent sections of a page', 'Ставити хрестик на постійних розділах сторінки',
    'One wrong press removes the grades, and it is not clear how to get them back.', 'Один випадковий дотик прибирає оцінки, і незрозуміло, як їх повернути.',
    `<um-tab-bar label="Course sections" default-value="overview" closable items='[
  {"value":"overview","label":"Overview"},
  {"value":"grades","label":"Grades"},
  {"value":"students","label":"Students"}
]'></um-tab-bar>`,
  ),

  'table-of-contents': pair(
    'Repeat the headings of the page word for word', 'Повторюйте заголовки сторінки слово в слово',
    'After a jump people see the same words and know that they came to the right place.', 'Після переходу людина бачить ті самі слова й розуміє, що потрапила куди треба.',
    `<um-table-of-contents title="On this page" default-active-id="grading" items='[
  {"id":"dates","label":"Dates","level":2},
  {"id":"grading","label":"Grading","level":2},
  {"id":"exam","label":"Exam","level":3}
]'></um-table-of-contents>
<h2 id="dates">Dates</h2>
<h2 id="grading">Grading</h2>
<h3 id="exam">Exam</h3>`,
    'Give the links other names than the headings have', 'Називати посилання інакше, ніж заголовки',
    'People press “How you pass” and land on “Grading”, so they look for the text again.', 'Людина натискає «Як здати», потрапляє на «Оцінювання» й шукає потрібне ще раз.',
    `<um-table-of-contents title="Useful things" default-active-id="grading" items='[
  {"id":"dates","label":"Do not be late","level":2},
  {"id":"grading","label":"How you pass","level":2}
]'></um-table-of-contents>
<h2 id="dates">Dates</h2>
<h2 id="grading">Grading</h2>`,
  ),

  'page-header': pair(
    'Name the page and show its one main action', 'Назвіть сторінку й покажіть одну головну дію',
    'People see at once where they are and what they can do here.', 'Одразу видно, де ти є і що тут можна зробити.',
    `<um-page-header title="Algorithms" subtitle="Fall 2026, 24 students" breadcrumbs='[
  {"label":"Courses","href":"#courses"},
  {"label":"Algorithms"}
]'>
  <um-button slot="actions" color="primary">Add a student</um-button>
</um-page-header>`,
    'Fill the header with equal bright buttons', 'Заповнити верх сторінки однаково яскравими кнопками',
    'The title says nothing, and five buttons compete to be the main one.', 'Заголовок нічого не пояснює, а п’ять кнопок змагаються за увагу.',
    `<um-page-header title="Page">
  <div slot="actions">
    <um-button color="primary">Add</um-button>
    <um-button color="primary">Import</um-button>
    <um-button color="primary">Export</um-button>
    <um-button color="primary">Print</um-button>
    <um-button color="primary">Archive</um-button>
  </div>
</um-page-header>`,
  ),

  'account-switcher': pair(
    'Separate organizations from personal accounts', 'Відділіть організації від особистих акаунтів',
    'The groups and the short notes tell apart accounts with similar names.', 'Групи й короткі пояснення допомагають не сплутати схожі назви.',
    `<um-account-switcher default-value="science" items='[
  {"value":"science","name":"Faculty of Science","description":"Administrator","group":"Organizations"},
  {"value":"arts","name":"Faculty of Arts","description":"Teacher","group":"Organizations"},
  {"value":"personal","name":"Olena Koval","description":"Personal account","group":"Accounts"}
]'></um-account-switcher>`,
    'List accounts that look the same', 'Показати акаунти, які не відрізнити один від одного',
    'People open the wrong account and change the data of another faculty.', 'Людина відкриває не той акаунт і змінює дані іншого факультету.',
    `<um-account-switcher default-value="1" items='[
  {"value":"1","name":"University"},
  {"value":"2","name":"University"},
  {"value":"3","name":"University"}
]'></um-account-switcher>`,
  ),

  'navigation-progress': pair(
    'Show the line while the next page is loading', 'Показуйте лінію, поки завантажується наступна сторінка',
    'The page stays readable, and people see that their press worked.', 'Сторінку й далі можна читати, і видно, що натискання спрацювало.',
    `<um-navigation-progress position="fixed" color="primary" label="The page is loading"></um-navigation-progress>`,
    'Cover the page with a spinner at every press', 'Закривати сторінку індикатором після кожного натискання',
    'The screen flashes even when the next page opens in a moment.', 'Екран блимає, навіть коли наступна сторінка відкривається миттєво.',
    `<div style="position:fixed;inset:0;display:grid;place-items:center;background:white">
  <um-spinner label="The page is loading"></um-spinner>
</div>`,
  ),

  'mega-menu': pair(
    'Divide many links into columns with titles', 'Поділіть багато посилань на колонки із заголовками',
    'People read three titles first and not twenty links one after another.', 'Спершу людина читає кілька заголовків, а не двадцять посилань поспіль.',
    `<um-mega-menu label="University site" items='[
  {"value":"study","label":"Study","columns":[
    {"heading":"Programs","links":[{"label":"Bachelor","href":"#bachelor"},{"label":"Master","href":"#master"}]},
    {"heading":"Admission","links":[{"label":"Dates","href":"#dates"},{"label":"Tuition","href":"#tuition"}]}
  ]},
  {"value":"about","label":"About","href":"#about"}
]'></um-mega-menu>`,
    'Open a wide panel for a single link', 'Відкривати широку панель заради одного посилання',
    'People press twice to reach a page that one link could open.', 'Доводиться натискати двічі, хоча вистачило б звичайного посилання.',
    `<um-mega-menu label="University site" items='[
  {"value":"about","label":"About","columns":[{"links":[{"label":"About the university","href":"#about"}]}]},
  {"value":"contacts","label":"Contacts","columns":[{"links":[{"label":"Contacts","href":"#contacts"}]}]}
]'></um-mega-menu>`,
  ),

  'help-panel': pair(
    'Show help about the page that is open now', 'Показуйте довідку саме про відкриту сторінку',
    'The answer is next to the work, so people do not leave the page to find it.', 'Відповідь поруч із роботою, тож не треба йти зі сторінки й шукати її.',
    `<um-help-panel page-key="/courses/algorithms" default-open="true" contexts='[
  {"id":"courses","match":"/courses/*","title":"Help with courses","articles":[
    {"id":"invite","title":"Invite students","body":"Copy the course link and send it to the group."}
  ]},
  {"id":"reports","match":"/reports/*","title":"Help with reports","articles":[
    {"id":"export","title":"Export a report","body":"Choose the dates and press Export."}
  ]}
]'></um-help-panel>`,
    'Show the same general text on every page', 'Показувати на всіх сторінках той самий загальний текст',
    'People open help once, find nothing about their task and never open it again.', 'Людина раз відкриє довідку, не знайде нічого про своє завдання й більше її не відкриє.',
    `<um-help-panel page-key="/courses/algorithms" default-open="true" contexts='[
  {"id":"all","match":"*","title":"Help","articles":[
    {"id":"about","title":"About the system","body":"The system has many useful functions."}
  ]}
]'></um-help-panel>`,
  ),

  modal: pair(
    'Use it for one short task with a clear title', 'Використовуйте для одного короткого завдання з чітким заголовком',
    'The page behind is blocked. After closing, focus returns to the button that opened the window.', 'Сторінка позаду заблокована. Після закриття фокус повертається до кнопки, яка відкрила вікно.',
    `<um-modal id="rename">
  <um-modal-header>Rename the course</um-modal-header>
  <um-modal-body><um-input name="title" label="New name"></um-input></um-modal-body>
  <um-modal-footer>
    <um-button data-dialog-close="cancel" variant="light">Cancel</um-button>
    <um-button color="primary">Save</um-button>
  </um-modal-footer>
</um-modal>`,
    'Open one window from another', 'Відкривати одне вікно з іншого',
    'It is unclear which window will close and what happens to the first one. Use a page or Stepper.', 'Незрозуміло, яке вікно закриється і що буде з першим. Краще окрема сторінка або Stepper.',
    `<um-modal open>
  <um-modal-header>Edit the course</um-modal-header>
  <um-modal-body>
    <um-modal open><um-modal-header>Choose a teacher</um-modal-header></um-modal>
  </um-modal-body>
</um-modal>`,
  ),

  drawer: pair(
    'Show details or filters next to the page', 'Показуйте подробиці чи фільтри збоку від сторінки',
    'There is more room than in Popover, and people remember which list they came from.', 'Місця більше, ніж у Popover, і людина пам’ятає, з якого списку прийшла.',
    `<um-drawer id="filters">
  <um-drawer-header>Filter the courses</um-drawer-header>
  <um-drawer-body><um-checkbox name="online">Online only</um-checkbox></um-drawer-body>
  <um-drawer-footer><um-button data-dialog-close="apply" color="primary">Show the courses</um-button></um-drawer-footer>
</um-drawer>`,
    'Ask a short yes or no question', 'Ставити коротке запитання «так чи ні»',
    'A question about deleting needs full attention. Use AlertDialog.', 'Запитання про видалення потребує повної уваги. Використовуйте AlertDialog.',
    `<um-drawer id="remove">
  <um-drawer-header>Delete?</um-drawer-header>
  <um-drawer-footer><um-button color="danger">Yes</um-button></um-drawer-footer>
</um-drawer>`,
  ),

  'alert-dialog': pair(
    'Name the thing and repeat the action on the button', 'Назвіть об’єкт і повторіть дію на кнопці',
    'People can decide after reading only the title and the buttons. Focus starts on the safe one.', 'Щоб вирішити, досить прочитати заголовок і кнопки. Фокус спершу стоїть на безпечній.',
    `<um-alert-dialog id="remove" initial-focus="#keep">
  <um-alert-dialog-header><um-alert-dialog-heading>Delete the course “Algorithms”?</um-alert-dialog-heading></um-alert-dialog-header>
  <um-alert-dialog-body>All 12 lessons will be deleted. This cannot be undone.</um-alert-dialog-body>
  <um-alert-dialog-footer>
    <button id="keep" type="button" data-dialog-close="cancel">Keep the course</button>
    <button type="button" data-dialog-close="delete">Delete the course</button>
  </um-alert-dialog-footer>
</um-alert-dialog>`,
    'Ask “Are you sure?” with “Yes” and “No”', 'Запитувати «Ви впевнені?» з «Так» і «Ні»',
    'It does not say what will be lost, so people press “Yes” out of habit.', 'Не сказано, що буде втрачено, тож «Так» натискають за звичкою.',
    `<um-alert-dialog id="remove">
  <um-alert-dialog-header><um-alert-dialog-heading>Are you sure?</um-alert-dialog-heading></um-alert-dialog-header>
  <um-alert-dialog-footer>
    <button type="button" data-dialog-close="no">No</button>
    <button type="button" data-dialog-close="yes">Yes</button>
  </um-alert-dialog-footer>
</um-alert-dialog>`,
  ),

  'command-palette': pair(
    'Add a visible button next to the shortcut', 'Додайте видиму кнопку поруч зі сполученням клавіш',
    'On a phone there are no shortcuts, and new people do not know them.', 'На телефоні немає сполучень клавіш, а нові люди про них не знають.',
    `<um-button aria-haspopup="dialog" onclick="document.getElementById('commands').showModal()">Search commands</um-button>
<um-command-palette id="commands" hotkey="mod+k" label="Course commands"
  items='[{"value":"new","label":"New course"},{"value":"grades","label":"Open grades"}]'></um-command-palette>`,
    'Make it the only way to a page', 'Робити її єдиним шляхом до сторінки',
    'A person who does not know the shortcut will never find the page. Add a link too.', 'Хто не знає сполучення клавіш, ніколи не знайде сторінку. Додайте ще й посилання.',
    `<um-command-palette hotkey="mod+k" label="Pages" items='[{"value":"payments","label":"Payments"}]'></um-command-palette>`,
  ),

  'product-tour': pair(
    'Show a few steps when a person asks for them', 'Показуйте кілька кроків, коли людина про це просить',
    'Each step points to a real control. “Skip tour” is always there until the last step.', 'Кожен крок указує на справжній елемент. Кнопка пропуску доступна аж до останнього кроку.',
    `<input id="course-search" type="search" aria-label="Search courses" />
<um-button onclick="document.getElementById('tour').start()">Show me around</um-button>
<um-product-tour id="tour" version="2026-12"
  steps='[{"target":"#course-search","title":"Find a course","content":"Search by name or teacher."}]'></um-product-tour>`,
    'Start it on every visit', 'Запускати щоразу, коли відкривають сторінку',
    'People come to work and must close the same tour each day. Remember that it was shown.', 'Люди приходять працювати й щодня закривають той самий тур. Запам’ятовуйте, що його вже показано.',
    `window.addEventListener('load', () => {
  document.querySelector('um-product-tour').start()
})`,
  ),

  'feature-hint': pair(
    'Point to one new control', 'Вкажіть на один новий елемент',
    'version lets you remember that this hint was closed and not show it again.', 'version допомагає запам’ятати, що підказку закрили, і більше її не показувати.',
    `<um-button id="export">Export grades</um-button>
<um-feature-hint target="#export" heading="New: export to Excel" content="Download all grades in one file." version="export-1"></um-feature-hint>`,
    'Explain a control that people cannot do without', 'Пояснювати елемент, без якого не обійтися',
    'After the hint is closed, the explanation is gone. Write it in the label.', 'Після закриття підказки пояснення зникає. Напишіть його в підписі.',
    `<um-button id="go">Go</um-button>
<um-feature-hint target="#go" heading="This sends your application" content="You cannot change it later."></um-feature-hint>`,
  ),

  popover: pair(
    'Open a few related controls next to a button', 'Відкривайте кілька пов’язаних елементів біля кнопки',
    'The list stays visible, so the result of a filter can be seen at once.', 'Список лишається на виду, тож результат фільтра видно одразу.',
    `<um-popover>
  <button slot="trigger" type="button">Filter</button>
  <um-checkbox name="active">Active only</um-checkbox>
</um-popover>`,
    'Put a long form inside', 'Розміщувати всередині довгу форму',
    'A click outside closes it, and people lose what they were filling in. Use Modal or Drawer.', 'Натискання поза ним закриває його посеред заповнення. Використовуйте Modal або Drawer.',
    `<um-popover>
  <button slot="trigger" type="button">New student</button>
  <form>
    <um-input name="name" label="Name"></um-input>
    <um-input name="email" label="Email"></um-input>
    <um-input name="address" label="Address"></um-input>
    <um-textarea name="notes" label="Notes"></um-textarea>
  </form>
</um-popover>`,
  ),

  tooltip: pair(
    'Add a short detail to a button that is already clear', 'Додайте коротку деталь до вже зрозумілої кнопки',
    'It appears on hover and on keyboard focus. Nothing is lost for those who do not see it.', 'Підказка з’являється під курсором і під час фокусу з клавіатури. Хто її не побачить, нічого не втратить.',
    `<um-tooltip content="Downloads a CSV file">
  <button type="button">Export the list</button>
</um-tooltip>`,
    'Hide an important rule in it', 'Ховати в ній важливе правило',
    'Phones have no hover, so many people never read it. Write the rule on the page.', 'На телефоні немає наведення курсора, тож багато хто не прочитає. Напишіть правило на сторінці.',
    `<um-tooltip content="You can send the form only once">
  <button type="submit">Send</button>
</um-tooltip>`,
  ),

  'hover-card': pair(
    'Show a preview of the page behind the link', 'Показуйте короткий огляд сторінки за посиланням',
    'On a phone the link opens the same details, so nobody loses anything.', 'На телефоні посилання відкриває ті самі подробиці, тож ніхто нічого не втрачає.',
    `<um-hover-card label="About Olena Kovalenko">
  <a href="#teacher">Olena Kovalenko</a>
  <span slot="content">Professor, Computer Science. Room 214.</span>
</um-hover-card>`,
    'Hide something that people need', 'Ховати те, що потрібне людині',
    'A finger cannot open the card, so the deadline is lost on a phone.', 'Дотиком картку не відкрити, тож на телефоні про строк не дізнатися.',
    `<um-hover-card label="Deadline">
  <a href="#homework">Homework 3</a>
  <span slot="content">Send it before Friday, 18:00, or you get no points.</span>
</um-hover-card>`,
  ),
  'context-menu': pair(
    'Offer the same actions with a visible button', 'Дублюйте дії видимою кнопкою',
    'Many people never try a right click. The menu is a shortcut for those who do.', 'Багато хто ніколи не натискає праву кнопку. Меню — швидкий шлях для тих, хто це робить.',
    `<um-context-menu label="Actions with the file" items='[{"key":"open","label":"Open"},{"key":"delete","label":"Delete","danger":true,"separator":true}]'>
  <a href="#file">Syllabus.pdf</a> <button type="button">More actions</button>
</um-context-menu>`,
    'Take over the menu on ordinary text', 'Перехоплювати меню на звичайному тексті',
    'People lose copying, translation, and search of the browser and get one action of the site.', 'Людина втрачає копіювання, переклад і пошук браузера, а отримує одну дію сайту.',
    `<um-context-menu label="Actions with the article" items='[{"key":"share","label":"Share"}]'>
  <p>The course starts in September. Lectures are on Monday at 9:00 in the main building.</p>
</um-context-menu>`,
  ),
  menubar: pair(
    'Group the commands of an editor', 'Групуйте команди редактора',
    'People know these menus from desktop programs, and the whole bar is one Tab stop.', 'Такі меню знайомі з програм на комп’ютері, а весь рядок — одна зупинка Tab.',
    `<um-menubar label="Document" items='[{"key":"file","label":"File","items":[{"key":"new","label":"New"},{"key":"print","label":"Print"}]},{"key":"view","label":"View","items":[{"key":"outline","label":"Outline","checked":true}]}]'></um-menubar>`,
    'Build the navigation of a site from it', 'Робити з нього навігацію сайту',
    'Pages are links. Here nobody can open one in a new tab, and a screen reader does not list them.', 'Сторінки — це посилання. Тут їх не відкрити в новій вкладці, а програма екранного доступу не покаже їх у списку.',
    `<um-menubar label="Site" items='[{"key":"courses","label":"Courses","items":[{"key":"all","label":"All courses"}]},{"key":"about","label":"About us","items":[{"key":"team","label":"Team"}]}]'></um-menubar>`,
  ),
  dropdown: pair(
    'Collect less common actions behind one button', 'Зберіть рідші дії за однією кнопкою',
    'The button says what the actions are about, and arrow keys move between them.', 'Кнопка пояснює, чого стосуються дії, а стрілки переміщують між ними.',
    `<um-dropdown>
  <button slot="trigger" type="button">Course actions</button>
  <um-dropdown-item>Make a copy</um-dropdown-item>
  <um-dropdown-item>Move to the archive</um-dropdown-item>
</um-dropdown>`,
    'Hide the main action of the page', 'Ховати головну дію сторінки',
    'People look for “Save” and do not see it. Keep it visible as Button.', 'Люди шукають «Зберегти» й не бачать. Залиште цю дію видимою кнопкою Button.',
    `<um-dropdown>
  <button slot="trigger" type="button">More</button>
  <um-dropdown-item>Save</um-dropdown-item>
  <um-dropdown-item>Print</um-dropdown-item>
</um-dropdown>`,
  ),

  locale: pair(
    'Set the language once, around the whole application', 'Задайте мову один раз навколо всього застосунку',
    'Every component inside gets its texts, dates, numbers and reading direction from it, also the ones you add later.', 'Усі компоненти всередині беруть звідси тексти, дати, числа й напрямок письма, також ті, які ви додасте пізніше.',
    `<um-locale lang="uk">
  <um-pagination total="8" page="2"></um-pagination>
  <um-date-input label="Дата"></um-date-input>
</um-locale>`,
    'Translate the same button in every place', 'Перекладати ту саму кнопку в кожному місці',
    'One forgotten place stays in English, and dates and direction do not change at all.', 'Одне забуте місце лишиться англійською, а дати й напрямок письма взагалі не зміняться.',
    `<um-banner dismissible close-label="Закрити">Нові правила</um-banner>
<um-command-palette close-label="Закрити"></um-command-palette>
<um-date-input label="Дата"></um-date-input>`,
  ),

  hooks: pair(
    'Use the ready function and stop it when it is not needed', 'Візьміть готову функцію й зупиніть її, коли вона не потрібна',
    'It gives the current value at once. In framework packages, the hook stops by itself.', 'Вона одразу повертає поточне значення. У пакетах для фреймворків хук зупиняється сам.',
    `import { createMediaQuery } from '@umstack/core'

const wide = createMediaQuery('(min-width: 60rem)')
const stop = wide.subscribe(matches => showSidebar(matches))

// When the page is closed:
stop()`,
    'Listen to the browser and never stop', 'Слухати браузер і ніколи не зупинятися',
    'After the page is closed, the old code still runs and keeps using memory.', 'Після закриття сторінки старий код і далі працює та займає пам’ять.',
    `window.matchMedia('(min-width: 60rem)').addEventListener('change', event => {
  showSidebar(event.matches)
})`,
  ),

  'confirm-popover': pair(
    'Ask next to the button and name the loss', 'Запитайте біля кнопки й назвіть, що зникне',
    'The eyes stay in place, and the answer repeats the action, so nobody has to guess what “Yes” means.', 'Погляд лишається на місці, а відповідь повторює дію, тож не треба вгадувати, що означає «Так».',
    `<um-confirm-popover title="Delete the draft?" description="The text cannot be restored." confirm-label="Delete draft" color="danger">
  <button type="button">Delete</button>
</um-confirm-popover>`,
    'Ask about everything, with the same two words', 'Питати про все тими самими двома словами',
    'People learn to press “OK” without reading, so the bubble no longer protects the action that matters.', 'Люди звикають натискати «ОК» не читаючи, і бульбашка вже не захищає справді важливу дію.',
    `<um-confirm-popover title="Are you sure?" confirm-label="OK">
  <button type="button">Sort by name</button>
</um-confirm-popover>`,
  ),

  'selection-bar': pair(
    'Show the actions once rows are selected', 'Покажіть дії, щойно вибрано рядки',
    'The bar says how many rows will change and can clear the selection in one step.', 'Панель каже, скільки рядків зміниться, і дає скасувати вибір одним натисканням.',
    `<um-selection-bar id="letters-bar" count="3" total="24" label="Selected letters"></um-selection-bar>
<script>
  document.getElementById('letters-bar').actions = [{ id: 'archive', label: 'Archive' }]
</script>`,
    'Keep a row of disabled buttons above the table', 'Тримати над таблицею ряд вимкнених кнопок',
    'People see buttons that do nothing and are not told that they must select a row first.', 'Людина бачить кнопки, які не працюють, і не знає, що спершу треба вибрати рядок.',
    `<um-button-group aria-label="Letters">
  <um-button disabled>Archive</um-button>
  <um-button disabled>Delete</um-button>
</um-button-group>`,
  ),

  'unsaved-changes-bar': pair(
    'Remind people while they can still save', 'Нагадайте, поки ще можна зберегти',
    'In a long settings page the Save button stays in view, and the message disappears after saving.', 'На довгій сторінці налаштувань кнопка збереження лишається на виду, а після збереження нагадування зникає.',
    `<um-unsaved-changes-bar dirty message="Course settings are not saved" save-label="Save settings"></um-unsaved-changes-bar>`,
    'Clear the message and hope that saving worked', 'Прибрати повідомлення й сподіватися, що збереглося',
    'Without an error text people leave the page and lose their work. Return a promise from onSave or set error.', 'Без тексту помилки людина піде зі сторінки й втратить роботу. Поверніть promise з onSave або задайте error.',
    `<um-unsaved-changes-bar id="settings-bar" dirty></um-unsaved-changes-bar>
<script>
  document.getElementById('settings-bar').onSave = () => { void fetch('/settings', { method: 'POST' }) }
</script>`,
  ),

  'connection-bar': pair(
    'Ask your own server before you say “offline”', 'Запитайте свій сервер, перш ніж казати «немає зв’язку»',
    'A browser only knows about the network of the device. checkConnection finds out whether your site answers.', 'Браузер знає лише про мережу пристрою. checkConnection з’ясовує, чи відповідає ваш сайт.',
    `<um-connection-bar id="network" offline-message="No connection. We will send your answers later."></um-connection-bar>
<script>
  document.getElementById('network').checkConnection = async () => (await fetch('/health', { method: 'HEAD' })).ok
</script>`,
    'Block the whole page when the connection is lost', 'Блокувати всю сторінку, коли зв’язок зник',
    'People can still read and write without a connection, but a dialog takes that away from them.', 'Без зв’язку все ще можна читати й писати, а діалог забирає навіть це.',
    `<um-modal open no-dismiss>
  <um-modal-header>You are offline</um-modal-header>
</um-modal>`,
  ),

  'shortcut-sheet': pair(
    'Give the list a visible button as well as “?”', 'Дайте списку видиму кнопку, а не лише «?»',
    'Someone who does not know about shortcuts will not guess the key that explains them.', 'Хто не знає про сполучення клавіш, той не вгадає й клавішу, яка про них розповідає.',
    `<um-button onclick="document.getElementById('keys').open = true">Keyboard shortcuts</um-button>
<um-shortcut-sheet id="keys" label="Keyboard shortcuts"></um-shortcut-sheet>`,
    'Open the list with a letter that people type', 'Відкривати список літерою, яку люди набирають',
    'A single letter is easy to press by accident and gets in the way of voice control.', 'Одну літеру легко натиснути випадково, і вона заважає голосовому керуванню.',
    `<um-shortcut-sheet hotkey="k" label="Help"></um-shortcut-sheet>`,
  ),

  'session-warning': pair(
    'Warn early and let people stay with one press', 'Попередьте завчасно й дайте лишитися одним натисканням',
    'Two minutes are enough to notice the window, and unsaved answers are not lost.', 'Двох хвилин досить, щоб помітити вікно, і незбережені відповіді не зникнуть.',
    `<um-session-warning open remaining-seconds="120" description="Your answers are kept if you stay."></um-session-warning>`,
    'Give ten seconds and no reason', 'Дати десять секунд і нічого не пояснити',
    'People who read slowly or use a screen reader are signed out before they understand the question.', 'Хто читає повільно або слухає програму зчитування з екрана, того виведе раніше, ніж він зрозуміє запитання.',
    `<um-session-warning open remaining-seconds="10" title="Attention" description="Wait."></um-session-warning>`,
  ),

  'cookie-consent': pair(
    'Give “accept” and “reject” the same weight', 'Зробіть «прийняти» й «відхилити» рівноцінними',
    'Both answers take one press and look the same, and optional cookies stay off until someone agrees.', 'Обидві відповіді — це одне натискання й однаковий вигляд, а необов’язкові файли кукі вимкнено, доки людина не погодиться.',
    `<um-cookie-consent default-open storage-key="cookie-choice" policy-href="/privacy" policy-label="Cookie policy"></um-cookie-consent>`,
    'Hide the refusal behind a second screen', 'Сховати відмову за другим екраном',
    'A choice that is harder to refuse than to accept is not free, and many countries do not allow it.', 'Якщо відмовитися важче, ніж погодитися, це не вільний вибір, і в багатьох країнах так робити не можна.',
    `<um-banner>
  We use cookies.
  <um-button color="primary">Accept all</um-button>
  <um-link href="/cookies/settings">More options</um-link>
</um-banner>`,
  ),

  'notification-center': pair(
    'Keep messages in a list that people can return to', 'Зберігайте повідомлення у списку, до якого можна повернутися',
    'The button says how many are new, and people read and mark them when they have time.', 'Кнопка каже, скільки нових, а людина читає й позначає їх, коли має час.',
    `<um-notification-center id="news" trigger-label="Messages" dismissible></um-notification-center>
<script>
  document.getElementById('news').items = [{ id: 'grade', title: 'New grade: Algebra', timestamp: '10:30' }]
</script>`,
    'Show a number that never goes away', 'Показувати число, яке ніколи не зникає',
    'If messages cannot be marked as read, people stop looking at the number.', 'Якщо повідомлення не можна позначити прочитаними, на число перестають зважати.',
    `<um-badge content="99+">
  <um-button>Messages</um-button>
</um-badge>`,
  ),

  'swipe-actions': pair(
    'Name the menu after its row', 'Назвіть меню за його рядком',
    'Every swipe action is also in the menu, and its name tells a screen reader which letter it changes.', 'Кожна дія змаху є й у меню, а його назва каже програмі зчитування з екрана, якого листа вона стосується.',
    `<um-swipe-actions id="letter" menu-label="Actions for the letter from Olena">
  <p>Olena: homework for Friday</p>
</um-swipe-actions>
<script>
  document.getElementById('letter').trailingActions = [{ id: 'archive', label: 'Archive' }]
</script>`,
    'Let a swipe delete at once', 'Видаляти одразу після змаху',
    'A swipe is easy to make by accident while scrolling, and with a mouse or a keyboard it is not possible at all.', 'Змахнути легко випадково, коли гортаєш, а мишею чи клавіатурою цього взагалі не зробити.',
    `<li ontouchend="this.remove()">Olena: homework for Friday</li>`,
  ),

  'pull-to-refresh': pair(
    'Offer a refresh button next to the gesture', 'Додайте до жесту кнопку оновлення',
    'The button works with a keyboard, a mouse and a screen reader, and it says when the list is up to date.', 'Кнопка працює з клавіатурою, мишею та програмою зчитування з екрана й каже, коли список уже свіжий.',
    `<um-pull-to-refresh show-refresh-button refresh-button-label="Refresh the messages">
  <ul>
    <li>New grade: Algebra</li>
  </ul>
</um-pull-to-refresh>`,
    'Use the gesture on a page with a form', 'Вмикати жест на сторінці з формою',
    'A pull near the top is easy to make by accident, and a reload can wipe what a person has typed.', 'Потягнути вгорі сторінки легко випадково, а оновлення може стерти введене.',
    `<um-pull-to-refresh>
  <form>
    <um-textarea name="essay" label="Your essay"></um-textarea>
  </form>
</um-pull-to-refresh>`,
  ),

  'area-chart': pair(
    'Stack the parts of one total', 'Складайте частини одного цілого',
    'The top edge is the whole, and each band shows how much of it comes from one source.', 'Верхня межа — це загальна сума, а кожна смуга показує внесок одного джерела.',
    `<um-area-chart label="New students by source" stacked categories='["Sep","Oct","Nov"]'
  series='[{"name":"Open days","values":[320,360,390]},{"name":"Partners","values":[140,155,165]}]'></um-area-chart>`,
    'Stack values that cannot be added', 'Складати значення, які не можна додати',
    'Average grades of two groups have no meaningful sum, so the top edge misleads. Use a line chart.', 'Сума середніх оцінок двох груп нічого не означає, тож верхня межа вводить в оману. Візьміть лінійний графік.',
    `<um-area-chart label="Average grade by group" stacked categories='["Sep","Oct","Nov"]'
  series='[{"name":"Group A","values":[4.1,4.3,4.2]},{"name":"Group B","values":[3.8,3.9,4.4]}]'></um-area-chart>`,
  ),

  'combo-chart': pair(
    'Name both axes when their units differ', 'Підпишіть обидві осі, якщо одиниці різні',
    'People can tell that the bars count applications and the line shows a percentage.', 'Зрозуміло, що стовпці рахують заяви, а лінія показує відсоток.',
    `<um-combo-chart label="Applications and enrolment" primary-axis-label="Applications" secondary-axis-label="Enrolled, %"
  categories='["Aug","Sep"]' series='[{"name":"Applications","type":"bar","values":[420,510]},{"name":"Enrolled","type":"line","axis":"secondary","values":[14,17]}]'></um-combo-chart>`,
    'Leave the second axis without a title', 'Залишити другу вісь без назви',
    'Nobody can say which numbers belong to the line, and 17 looks like seventeen applications.', 'Незрозуміло, які числа стосуються лінії, а 17 виглядає як сімнадцять заяв.',
    `<um-combo-chart label="Applications and enrolment" categories='["Aug","Sep"]'
  series='[{"name":"Applications","type":"bar","values":[420,510]},{"name":"Enrolled","type":"line","axis":"secondary","values":[14,17]}]'></um-combo-chart>`,
  ),

  'small-multiples': pair(
    'Give every campus its own small chart', 'Дайте кожному кампусу власний невеликий графік',
    'All panels share one scale, so shapes and heights can be compared at a glance.', 'Усі панелі мають спільну шкалу, тож форму й висоту легко порівняти.',
    `<um-small-multiples label="Students by campus" categories='["2024","2025","2026"]'
  panels='[{"label":"Kyiv","series":[{"name":"Students","values":[1800,1950,2100]}]},{"label":"Lviv","series":[{"name":"Students","values":[900,1040,1100]}]}]'></um-small-multiples>`,
    'Put eight campuses into one line chart', 'Помістити вісім кампусів в один лінійний графік',
    'Eight crossing lines need eight colours, and the legend must be read again and again.', 'Вісім ліній перетинаються й потребують восьми кольорів, а до легенди доводиться постійно повертатися.',
    `<um-line-chart label="Students of all campuses" categories='["2025","2026"]'
  series='[{"name":"Kyiv","values":[1950,2100]},{"name":"Lviv","values":[1040,1100]},{"name":"Odesa","values":[1010,990]},{"name":"Dnipro","values":[870,940]},{"name":"Kharkiv","values":[1200,1150]},{"name":"Lutsk","values":[310,350]},{"name":"Rivne","values":[420,400]},{"name":"Sumy","values":[510,530]}]'></um-line-chart>`,
  ),

  'qr-code': pair(
    'Say what the code opens, and add a link', 'Напишіть, що відкриває код, і додайте посилання',
    'People decide whether to scan, and those who read this on their phone can simply press the link.', 'Людина вирішує, чи сканувати, а той, хто читає з телефона, просто натисне посилання.',
    `<um-qr-code value="https://example.edu/open-day" caption="Registration for the open day"></um-qr-code>
<um-link href="https://example.edu/open-day">Register for the open day</um-link>`,
    'Show a code without a word', 'Показати код без жодного слова',
    'It could lead anywhere, and it cannot be scanned with the same phone that shows it.', 'Він може вести куди завгодно, і його не відсканувати тим самим телефоном, на якому він відкритий.',
    `<um-qr-code value="https://example.edu/open-day" quiet-zone="0"></um-qr-code>`,
  ),

  'image-gallery': pair(
    'Describe what each photo shows', 'Опишіть, що видно на кожному фото',
    'The description replaces the picture for a blind person and names the thumbnail button.', 'Опис замінює зображення незрячій людині й дає назву кнопці з мініатюрою.',
    `<um-image-gallery label="Campus photos" items='[{"src":"/media/campus-hall.svg","alt":"Main hall with a glass roof"},{"src":"/media/library.svg","alt":"Reading room at night"}]'></um-image-gallery>`,
    'Use file names as descriptions', 'Підставити назви файлів замість описів',
    'A screen reader spells out “IMG 4821”, which says nothing about the place.', 'Програма зчитування з екрана вимовляє «IMG 4821», і це нічого не каже про місце.',
    `<um-image-gallery label="Photos" items='[{"src":"/media/campus-hall.svg","alt":"IMG_4821.jpg"},{"src":"/media/library.svg","alt":"IMG_4822.jpg"}]'></um-image-gallery>`,
  ),

  'month-picker': pair(
    'Ask for a month when the day does not matter', 'Питайте місяць, якщо день не важливий',
    'One click is enough for a billing period, and bounds hide the months without reports.', 'Для звітного періоду досить одного натискання, а межі відсікають місяці без звітів.',
    `<um-month-picker label="Report for" name="period" min="2026-01" max="2026-12" required></um-month-picker>`,
    'Ask for the first day of the month', 'Просити обрати перше число місяця',
    'Some people choose the 2nd or the 31st, and you have to guess what they meant.', 'Хтось обере друге або тридцять перше число, і доведеться вгадувати, що він мав на увазі.',
    `<um-date-picker label="Report for (choose the 1st)" name="period" required></um-date-picker>`,
  ),

  'week-picker': pair(
    'Let people choose the whole week', 'Дайте обрати одразу весь тиждень',
    'The row is highlighted from Monday to Sunday, so nobody has to know the number of the week.', 'Підсвічується рядок від понеділка до неділі, тож номер тижня знати не потрібно.',
    `<um-week-picker label="Week of the internship" name="week" required></um-week-picker>`,
    'Ask for the number of the week', 'Просити ввести номер тижня',
    'Few people know that today is in week 37, and the first week of January is easy to get wrong.', 'Мало хто знає, що зараз 37-й тиждень, а з першим тижнем січня легко помилитися.',
    `<um-number-input label="Week number" name="week" min="1" max="53"></um-number-input>`,
  ),

  'duration-field': pair(
    'Ask for hours and minutes apart', 'Питайте години й хвилини окремо',
    'An hour and a half is written the way people say it, and the form still gets one exact value.', 'Півтори години пишуть так, як вимовляють, а форма однаково отримує одне точне значення.',
    `<um-duration-field label="Length of the lecture" name="length" min="PT15M" max="PT4H" step="15" required></um-duration-field>`,
    'Ask for the time as one number', 'Просити ввести час одним числом',
    'Does 1.3 mean an hour and 30 minutes or 78 minutes? Everybody will read it differently.', 'Чи означає 1,3 годину тридцять, чи 78 хвилин? Кожен зрозуміє по-своєму.',
    `<um-number-input label="Length (hours)" name="length" step="0.1"></um-number-input>`,
  ),

  'working-hours': pair(
    'Set the week in one place, with breaks and days off', 'Задавайте тиждень в одному місці, з перервами й вихідними',
    'Monday can be copied to the other days, and overlapping shifts are reported before saving.', 'Понеділок можна скопіювати на інші дні, а про накладання змін стане відомо ще до збереження.',
    `<um-working-hours label="Opening hours of the library" name="hours" required></um-working-hours>`,
    'Ask for the hours as free text', 'Просити написати години довільним текстом',
    '“Mon-Fri 9-6, lunch at 1” cannot be checked, translated or used to say “Open now”.', 'Запис «Пн–Пт 9–18, обід о 13» неможливо перевірити, перекласти чи показати за ним «Зараз відчинено».',
    `<um-textarea label="Opening hours of the library" name="hours"></um-textarea>`,
  ),

  'repeat-rule': pair(
    'Show the dates that the rule gives', 'Показуйте дати, які дає правило',
    'The sentence and the next dates make a wrong day visible before the lectures are created.', 'Речення й найближчі дати одразу видають неправильний день, ще до створення лекцій.',
    `<um-repeat-rule label="When is the lecture?" name="repeat" start-date="2026-09-07"
  default-value="FREQ=WEEKLY;INTERVAL=2;BYDAY=MO"></um-repeat-rule>`,
    'Let people type the rule themselves', 'Змушувати писати правило вручну',
    'The format is made for calendars, not for people, and one wrong letter breaks every date.', 'Цей формат створено для календарів, а не для людей: одна неправильна літера зіпсує всі дати.',
    `<um-input label="Repeat (RRULE)" name="repeat" value="FREQ=WEEKLY;INTERVAL=2;BYDAY=MO"></um-input>`,
  ),

  'settings-showcase': pair(
    'Show that there are unsaved changes', 'Покажіть, що є незбережені зміни',
    'The note and the button appear next to each other, so nobody leaves thinking that all is saved.', 'Позначка й кнопка стоять поруч, тож ніхто не піде, думаючи, що все вже збережено.',
    `<form id="workspace">
  <um-input name="title" label="Workspace name" value="Faculty of Law"></um-input>
  <um-chip color="warning">Unsaved changes</um-chip>
  <um-button type="submit" color="primary">Save settings</um-button>
</form>`,
    'Mix settings that save at once with those that need a button', 'Змішувати налаштування, що діють одразу, з тими, що чекають кнопки',
    'The switch already works, but the name does not. People cannot tell what is still to be saved.', 'Перемикач уже діє, а назва ще ні. Незрозуміло, що саме залишилося зберегти.',
    `<um-switch onchange="saveNow(this)">Send weekly report</um-switch>
<um-input label="Workspace name" value="Faculty of Law"></um-input>
<um-button onclick="saveName()">Save</um-button>`,
  ),

  'dashboard-showcase': pair(
    'Start with the number and what it is compared to', 'Почніть із числа й того, з чим його порівнюють',
    'The question “is it better than last week?” is answered before anybody looks at a chart.', 'Відповідь на запитання «чи краще, ніж минулого тижня?» є ще до перегляду графіка.',
    `<um-stat label="Active students" value="1 390" trend="+4% to last week" direction="up"></um-stat>
<um-line-chart label="Active students by day" categories='["Mon","Tue","Wed"]' series='[{"name":"Students","values":[1210,1340,1390]}]'></um-line-chart>`,
    'Fill the page with charts of equal weight', 'Заповнити сторінку рівнозначними графіками',
    'Nothing stands out, so the person has to study each chart to find the one that matters.', 'Ніщо не виділяється, тож доводиться вивчати кожен графік, щоб знайти важливий.',
    `<um-donut-chart label="Devices" items='[{"label":"Phone","value":61},{"label":"Computer","value":39}]'></um-donut-chart>
<um-donut-chart label="Browsers" items='[{"label":"Chrome","value":70},{"label":"Safari","value":30}]'></um-donut-chart>
<um-donut-chart label="Languages" items='[{"label":"Ukrainian","value":88},{"label":"English","value":12}]'></um-donut-chart>`,
  ),

  'data-workbench': pair(
    'Say how many rows an action will change', 'Напишіть, скільки рядків змінить дія',
    'The person sees that rows chosen on another page are included before pressing the button.', 'Людина ще до натискання бачить, що враховано й рядки, обрані на іншій сторінці.',
    `<um-search-input label="Find a student"></um-search-input>
<p role="status">12 students selected on 2 pages</p>
<um-button color="danger" variant="flat">Archive 12 students</um-button>`,
    'Leave an empty table after a search', 'Залишити порожню таблицю після пошуку',
    'It looks as if the data is gone. Say that nothing matches and offer to clear the search.', 'Здається, що дані зникли. Напишіть, що збігів немає, і запропонуйте очистити пошук.',
    `<um-search-input label="Find a student" value="Kovalenkoo"></um-search-input>
<table>
  <thead><tr><th>Student</th><th>Group</th></tr></thead>
  <tbody></tbody>
</table>`,
  ),

  'activity-feed': pair(
    'Write who did what, and to which thing', 'Напишіть, хто, що й з чим зробив',
    'Each line makes sense on its own, and similar edits by one person are joined into a group.', 'Кожен рядок зрозумілий сам по собі, а схожі зміни однієї людини об’єднуються в групу.',
    `<um-activity-feed label="Changes of the syllabus" filterable
  items='[{"id":"1","type":"edit","actor":"Olena Kovalenko","target":"Syllabus","summary":"Moved the exam to 12 June","time":"10:00"}]'></um-activity-feed>`,
    'Copy lines from the server log', 'Скопіювати рядки із журналу сервера',
    'Codes and numbers help a developer, not a teacher who wants to know what has changed.', 'Коди й номери потрібні розробнику, а не викладачеві, який хоче знати, що змінилося.',
    `<um-activity-feed label="Events" items='[{"id":"1","type":"edit","actor":"user_4821","target":"doc/77","summary":"PATCH 200","time":"10:00"}]'></um-activity-feed>`,
  ),

  'agenda-list': pair(
    'List what comes next, day by day', 'Покажіть найближчі події за днями',
    'On a phone a list by day is easier to read than a grid with narrow columns.', 'На телефоні список за днями читати легше, ніж сітку з вузькими колонками.',
    `<um-agenda-list label="This week" today="2026-09-15"
  events='[{"id":"1","title":"Algebra lecture","start":"2026-09-15T09:00","end":"2026-09-15T10:30"}]'></um-agenda-list>`,
    'Hide empty days when people look for free time', 'Приховати дні без подій, коли шукають вільний час',
    'When people look for free time, a missing Wednesday reads like a mistake. Show the empty days.', 'Коли шукають вільний час, відсутня середа виглядає як помилка. Покажіть порожні дні.',
    `<um-agenda-list label="Find a free day" today="2026-09-14" start-date="2026-09-14" end-date="2026-09-18"
  events='[{"id":"1","title":"Seminar","start":"2026-09-14T09:00","end":"2026-09-14T10:30"}]'></um-agenda-list>`,
  ),

  'audio-player': pair(
    'Name the recording and mark its parts', 'Назвіть запис і позначте його частини',
    'A student can jump straight to the answers instead of searching the whole hour.', 'Студент одразу перейде до відповідей, а не шукатиме їх у годинному записі.',
    `<um-audio-player src="/media/lecture-1.mp3" title="Lecture 1. Limits"
  markers='[{"time":0,"label":"Introduction"},{"time":1860,"label":"Answers to questions"}]'></um-audio-player>`,
    'Give important information only as sound', 'Подавати важливе лише звуком',
    'Deaf people and those without headphones learn nothing. Put the same text on the page.', 'Нечуючі люди й ті, хто без навушників, нічого не дізнаються. Додайте той самий текст на сторінку.',
    `<h2>The exam room has changed</h2>
<um-audio-player src="/media/announcement.mp3"></um-audio-player>`,
  ),

  'auto-hide-header': pair(
    'Hide the header on long pages for reading', 'Ховайте шапку на довгих сторінках для читання',
    'The text gets more room, and one scroll up brings the menu back.', 'Тексту стає більше місця, а прокручування вгору одразу повертає меню.',
    `<um-auto-hide-header bordered>
  <um-link href="/course">Back to the course</um-link>
</um-auto-hide-header>
<main><h1>Lecture 1. Limits</h1><p>A long text for reading.</p></main>`,
    'Put a warning or the save button into it', 'Розмістити в ній попередження або кнопку збереження',
    'It disappears as soon as a person scrolls down, exactly when it is needed.', 'Вона зникне, щойно людина прокрутить донизу, тобто саме тоді, коли потрібна.',
    `<um-auto-hide-header>
  <p role="alert">You have unsaved changes</p>
  <um-button type="submit">Save</um-button>
</um-auto-hide-header>`,
  ),

  'code-block': pair(
    'Mark the lines that the text talks about', 'Позначте рядки, про які йдеться в тексті',
    'The eye finds the change at once, and the copy button takes the whole example.', 'Зміну видно одразу, а кнопка копіювання бере весь приклад.',
    `<um-code-block title="config.ts" language="ts" show-line-numbers marked-lines="2"
  code="export default {\\n  locale: 'uk-UA',\\n}"></um-code-block>`,
    'Show code as a screenshot', 'Показувати код знімком екрана',
    'It cannot be copied, searched or read aloud, and it blurs when it is enlarged.', 'Його не скопіювати, не знайти пошуком і не озвучити, а при збільшенні він розмивається.',
    `<um-image src="/media/config-screenshot.png" alt="Code"></um-image>`,
  ),

  'comment-thread': pair(
    'Keep the discussion next to the document', 'Тримайте обговорення поруч із документом',
    'Everyone sees who asked, what was answered and which question is settled.', 'Усі бачать, хто питав, що відповіли й яке питання вже вирішено.',
    `<um-comment-thread label="Comments on week 3" allow-new-comment allow-comment-resolve
  comments='[{"id":"c1","author":"Olena Kovalenko","body":"Is the date right?","time":"10:15"}]'></um-comment-thread>`,
    'Collect remarks in one text field', 'Збирати зауваження в одному текстовому полі',
    'People overwrite each other, and nobody knows who wrote a remark or whether it was answered.', 'Люди затирають записи одне одного, і незрозуміло, хто це написав і чи була відповідь.',
    `<um-textarea label="Remarks (add yours at the end)" name="remarks"></um-textarea>`,
  ),

  'comparison-table': pair(
    'Compare by things that matter to the reader', 'Порівнюйте за тим, що важливо для людини',
    'Each row answers a real question, such as “how many students fit?”.', 'Кожен рядок відповідає на справжнє запитання, наприклад «скільки студентів поміститься?».',
    `<um-comparison-table label="Plans" columns='[{"key":"basic","label":"Basic"},{"key":"pro","label":"Pro"}]'
  rows='[{"key":"students","label":"Students","values":{"basic":"Up to 100","pro":"No limit"}}]'></um-comparison-table>`,
    'List rows where all plans are the same', 'Додавати рядки, де всі тарифи однакові',
    'Ten equal rows hide the two that differ. Leave them out or show only the differences.', 'Десять однакових рядків ховають два відмінні. Приберіть їх або показуйте лише відмінності.',
    `<um-comparison-table label="Plans" columns='[{"key":"basic","label":"Basic"},{"key":"pro","label":"Pro"}]'
  rows='[{"key":"web","label":"Works in a browser","values":{"basic":true,"pro":true}},{"key":"login","label":"Sign-in","values":{"basic":true,"pro":true}}]'></um-comparison-table>`,
  ),

  'container-visibility': pair(
    'Swap a long text for a short one in a narrow place', 'Замінюйте довгий текст коротким у вузькому місці',
    'It depends on the width of the card and not of the window, so it also works in a sidebar.', 'Це залежить від ширини картки, а не вікна, тож працює й у бічній панелі.',
    `<um-container-visibility above="sm">Monday, 14 September 2026, 09:00</um-container-visibility>
<um-container-visibility below="sm">14 Sep, 09:00</um-container-visibility>`,
    'Remove something people need on a small screen', 'Прибирати потрібне на малому екрані',
    'Those who come from a phone cannot pay at all. Rearrange the page, but keep the action.', 'Ті, хто зайшов із телефона, взагалі не зможуть заплатити. Перебудуйте сторінку, але залиште дію.',
    `<um-container-visibility above="md">
  <um-button color="primary">Pay the fee</um-button>
</um-container-visibility>`,
  ),

  'event-calendar': pair(
    'Open the calendar on the week that people need', 'Відкривайте календар на потрібному тижні',
    'Today is marked, and free time between lessons is visible without a click.', 'Сьогоднішній день позначено, а вільний час між заняттями видно без жодного натискання.',
    `<um-event-calendar label="Timetable of the faculty" default-view="week" default-date="2026-09-15" today="2026-09-15" start-hour="8" end-hour="19"
  events='[{"id":"1","title":"Algebra","start":"2026-09-15T09:00","end":"2026-09-15T10:30"}]'></um-event-calendar>`,
    'Use a calendar to choose one date', 'Брати календар подій, щоб обрати одну дату',
    'It takes the whole screen and sends nothing with the form. A date field is enough.', 'Він займає весь екран і нічого не надсилає з формою. Досить поля дати.',
    `<form>
  <p>Choose your birthday</p>
  <um-event-calendar label="Birthday" default-view="month" default-date="2004-05-01"></um-event-calendar>
</form>`,
  ),

  'expandable-text': pair(
    'Shorten long descriptions in a list', 'Скорочуйте довгі описи у списку',
    'Every course takes the same room, and the full text is one click away.', 'Кожен курс займає однакове місце, а повний текст відкривається одним натисканням.',
    `<um-expandable-text lines="3" text="The course explains limits, derivatives and integrals. We solve problems from physics and economics, and every week ends with a short test."></um-expandable-text>`,
    'Hide a condition that people must know', 'Ховати умову, яку треба знати',
    'Few people press “Show more”, so most will learn about the payment too late.', 'Мало хто натискає «Показати більше», тож про оплату більшість дізнається запізно.',
    `<um-expandable-text lines="1" text="Free for the first month. Then 900 UAH are taken from your card every month until you cancel."></um-expandable-text>`,
  ),

  'flow-diagram': pair(
    'Show where the request is now', 'Покажіть, де зараз перебуває заява',
    'The finished, current and future steps differ in words and not only in colour.', 'Пройдені, поточні й майбутні кроки відрізняються словами, а не лише кольором.',
    `<um-flow-diagram label="Approval of the application"
  nodes='[{"id":"dean","label":"Dean","status":"approved"},{"id":"rector","label":"Rector","status":"active"}]'
  edges='[{"from":"dean","to":"rector"}]'></um-flow-diagram>`,
    'Draw a diagram for steps in one line', 'Малювати схему для кроків в один ряд',
    'Without branches the arrows add nothing. A stepper is shorter and fits a phone.', 'Без розгалужень стрілки нічого не додають. Кроки Stepper коротші й уміщаються на телефоні.',
    `<um-flow-diagram label="Registration" nodes='[{"id":"a","label":"Name"},{"id":"b","label":"Email"},{"id":"c","label":"Password"}]'
  edges='[{"from":"a","to":"b"},{"from":"b","to":"c"}]'></um-flow-diagram>`,
  ),

  'formula-viewer': pair(
    'Name the formula and let people copy it', 'Назвіть формулу й дайте її скопіювати',
    'A screen reader reads the parts of the fraction, and students can paste the source into their work.', 'Програма зчитування з екрана озвучує частини дробу, а студенти можуть вставити код формули у свою роботу.',
    `<um-formula-viewer label="Roots of a quadratic equation" display show-copy-button
  formula="x = \\\\frac{-b \\\\pm \\\\sqrt{b^2 - 4ac}}{2a}"></um-formula-viewer>`,
    'Type the formula with keyboard signs', 'Набирати формулу звичайними символами',
    'It is unclear what is under the root and what is divided, so people calculate it wrong.', 'Незрозуміло, що стоїть під коренем і що на що ділиться, тож порахують неправильно.',
    `<p>x = -b +- sqrt b^2 - 4ac / 2a</p>`,
  ),

  'gantt-chart': pair(
    'Link the tasks that wait for each other', 'Пов’яжіть завдання, що залежать одне від одного',
    'When one task is late, everybody sees which others must move.', 'Коли одне завдання затримується, усі бачать, які ще доведеться перенести.',
    `<um-gantt-chart label="Launch of the course" today="2026-09-08"
  tasks='[{"id":"text","title":"Write lectures","start":"2026-09-01","end":"2026-09-10"},{"id":"video","title":"Record videos","start":"2026-09-11","end":"2026-09-20"}]'
  links='[{"from":"text","to":"video"}]'></um-gantt-chart>`,
    'Draw a plan for three small tasks', 'Креслити план для трьох дрібних завдань',
    'A chart over one day has almost empty rows. A simple list with dates says the same.', 'На один день рядки діаграми майже порожні. Звичайний список із датами скаже те саме.',
    `<um-gantt-chart label="To do today" tasks='[{"id":"1","title":"Send the letter","start":"2026-09-08","end":"2026-09-08"},{"id":"2","title":"Book a room","start":"2026-09-08","end":"2026-09-08"}]'></um-gantt-chart>`,
  ),

  heading: pair(
    'Choose the level by structure and the size by look', 'Рівень обирайте за структурою, а розмір — за виглядом',
    'People who move by headings get a correct outline, and the page still looks as designed.', 'Хто переходить між заголовками, отримує правильну структуру, а сторінка виглядає так, як задумано.',
    `<um-heading level="1" size="xl">Course settings</um-heading>
<um-heading level="2" size="2xl">Schedule</um-heading>`,
    'Skip levels to get smaller letters', 'Перескакувати рівні заради меншого шрифту',
    'After level 1 comes level 4, so it seems that a part of the page is missing.', 'Після першого рівня одразу йде четвертий, і здається, що частини сторінки бракує.',
    `<um-heading level="1">Course settings</um-heading>
<um-heading level="4">Schedule</um-heading>`,
  ),

  'image-compare': pair(
    'Compare two pictures taken from the same place', 'Порівнюйте два знімки з того самого місця',
    'The walls line up, so moving the divider shows only what has really changed.', 'Стіни збігаються, тож розділювач показує лише те, що справді змінилося.',
    `<um-image-compare label="Repair of room 214" before-src="/media/room-before.svg" before-alt="Room with old desks" before-label="Before"
  after-src="/media/room-after.svg" after-alt="Room with new desks and a projector" after-label="After"></um-image-compare>`,
    'Compare pictures that do not match', 'Порівнювати зображення, які не збігаються',
    'Two different rooms make no sense behind one divider. Put them next to each other.', 'Дві різні кімнати за одним розділювачем нічого не пояснюють. Поставте їх поруч.',
    `<um-image-compare before-src="/media/library.svg" before-alt="Library" after-src="/media/gym.svg" after-alt="Gym"></um-image-compare>`,
  ),

  'json-viewer': pair(
    'Open only the first levels of a large answer', 'Розгортайте лише перші рівні великої відповіді',
    'A developer sees the structure first and finds the needed field by searching.', 'Розробник спершу бачить структуру, а потрібне поле знаходить пошуком.',
    `<um-json-viewer label="Answer of the server" default-expand-depth="1" searchable copyable
  source='{"student":{"id":77,"name":"Olena"},"courses":[]}'></um-json-viewer>`,
    'Show raw data to ordinary users', 'Показувати сирі дані звичайним користувачам',
    'A student does not know what “null” or “isActive” means. Give them labels and values in words.', 'Студент не знає, що таке null чи isActive. Дайте йому підписи й значення звичайними словами.',
    `<h2>My profile</h2>
<um-json-viewer source='{"isActive":true,"groupId":21,"middleName":null}'></um-json-viewer>`,
  ),

  'log-viewer': pair(
    'Follow new lines and keep the time visible', 'Стежте за новими рядками й показуйте час',
    'The newest line stays in view until somebody scrolls up to read an older one.', 'Найновіший рядок лишається на екрані, доки хтось не прокрутить угору, щоб прочитати старіший.',
    `<um-log-viewer label="Import of students" default-follow show-timestamps
  text="2026-09-08T10:00:00Z INFO Import started\\n2026-09-08T10:00:04Z WARN 3 rows have no email"></um-log-viewer>`,
    'Use a log to report the result to people', 'Повідомляти людям результат через журнал',
    'The answer “3 students were not added” is lost between technical lines. Use an alert.', 'Відповідь «3 студентів не додано» губиться серед технічних рядків. Візьміть сповіщення.',
    `<h2>Your import</h2>
<um-log-viewer text="INFO start\\nDEBUG batch=1\\nERROR rows=3 skipped\\nINFO done"></um-log-viewer>`,
  ),

  'markdown-viewer': pair(
    'Continue the heading levels of the page', 'Продовжуйте рівні заголовків сторінки',
    'With heading-offset the first heading of the text becomes level 3 under your level 2.', 'Завдяки heading-offset перший заголовок тексту стає третім рівнем під вашим другим.',
    `<h2>Description of the course</h2>
<um-markdown-viewer label="Description" heading-offset="2" content="# Who it is for\\n\\nFor **first-year** students."></um-markdown-viewer>`,
    'Insert text from users as HTML', 'Вставляти текст користувачів як HTML',
    'Somebody can put a script into the text and steal the session of every reader.', 'Хтось може додати до тексту скрипт і викрасти сеанс кожного читача.',
    `<div id="description"></div>
<button onclick="description.innerHTML = userText">Show the description</button>`,
  ),

  masonry: pair(
    'Use it for cards whose order is not important', 'Беріть для карток, порядок яких не важливий',
    'Notes of different height fill the page without holes, and Tab still follows the order in the code.', 'Нотатки різної висоти заповнюють сторінку без порожнин, а Tab іде за порядком у коді.',
    `<um-masonry min-item-width="220" gap="16">
  <article>Bring a calculator.</article>
  <article>The library is open until ten in the evening during the whole session.</article>
</um-masonry>`,
    'Lay out a ranking or steps this way', 'Розкладати так рейтинг або кроки',
    'Nobody knows whether to read down or across, so the third place looks like the second.', 'Незрозуміло, читати вниз чи впоперек, тож третє місце здається другим.',
    `<um-masonry columns="3">
  <article>1. Fill in the form</article>
  <article>2. Pay the fee</article>
  <article>3. Sign the contract</article>
</um-masonry>`,
  ),

  'natural-date-input': pair(
    'Show an example of what can be typed', 'Покажіть приклад того, що можна ввести',
    'The field repeats the date in full before it is accepted, so “Friday” is never a surprise.', 'Перед підтвердженням поле показує повну дату, тож «п’ятниця» не стане несподіванкою.',
    `<um-natural-date-input label="Deadline" name="deadline" description="For example: tomorrow, next Friday or 15 January"></um-natural-date-input>`,
    'Ask for a date of birth with it', 'Питати ним дату народження',
    'Nobody describes a birthday in words such as “tomorrow”. A field for day, month and year is quicker.', 'День народження не описують словами на кшталт «завтра». Поле для дня, місяця й року швидше.',
    `<um-natural-date-input label="Date of birth" name="birthday" placeholder="in 3 days"></um-natural-date-input>`,
  ),

  'org-chart': pair(
    'Write the position next to the name', 'Поруч з ім’ям пишіть посаду',
    'People look for “who decides about scholarships” more often than for a surname.', 'Частіше шукають «хто вирішує щодо стипендій», ніж прізвище.',
    `<um-org-chart label="Management of the faculty" searchable
  items='[{"value":"dean","label":"Olena Kovalenko","title":"Dean","children":[{"value":"vice","label":"Taras Bondar","title":"Vice-dean for studies"}]}]'></um-org-chart>`,
    'Use it for a list without levels', 'Брати її для списку без підпорядкування',
    'Members of one team do not report to each other. A simple list takes less room.', 'Учасники однієї команди не підпорядковані одне одному. Звичайний список займає менше місця.',
    `<um-org-chart label="Our team" items='[{"value":"1","label":"Olena"},{"value":"2","label":"Taras"},{"value":"3","label":"Iryna"}]'></um-org-chart>`,
  ),

  'overflow-list': pair(
    'Put the most important items first', 'Найважливіше ставте на початок',
    'What does not fit moves into the “+N” menu from the end, so the main topics stay visible.', 'Те, що не вміщається, переходить у меню «+N» з кінця, тож головні теми лишаються на виду.',
    `<um-overflow-list label="Topics" min-visible="2"
  items='[{"key":"algebra","label":"Algebra"},{"key":"geometry","label":"Geometry"},{"key":"history","label":"History of mathematics"}]'></um-overflow-list>`,
    'Hide errors or required steps behind “+N”', 'Ховати помилки чи обов’язкові кроки за «+N»',
    'A person sees one problem, corrects it and does not know that three more are waiting.', 'Людина бачить одну проблему, виправляє її й не знає, що є ще три.',
    `<um-overflow-list label="Problems in the form" max-visible="1"
  items='[{"key":"1","label":"No email"},{"key":"2","label":"No phone"},{"key":"3","label":"No signature"}]'></um-overflow-list>`,
  ),

  'pivot-table': pair(
    'Group by one or two things at a time', 'Групуйте за одним-двома показниками',
    'Faculties go down, semesters go across, and the totals answer the main question.', 'Факультети йдуть униз, семестри — вправо, а підсумки відповідають на головне запитання.',
    `<um-pivot-table label="Students by faculty and semester" rows='["faculty"]' columns='["semester"]' value-field="students" show-row-totals show-column-totals
  data='[{"faculty":"Law","semester":"Autumn","students":420},{"faculty":"Law","semester":"Spring","students":398}]'></um-pivot-table>`,
    'Add up values that have no sum', 'Додавати значення, що не мають суми',
    'The sum of grades grows with the number of students and says nothing. Choose the average.', 'Сума оцінок росте разом із кількістю студентів і нічого не означає. Оберіть середнє.',
    `<um-pivot-table label="Grades" rows='["group"]' columns='["subject"]' value-field="grade" aggregator="sum"
  data='[{"group":"CS-21","subject":"Algebra","grade":4},{"group":"CS-21","subject":"Algebra","grade":5}]'></um-pivot-table>`,
  ),

  'virtual-table': pair(
    'Use it for thousands of rows, and add sorting', 'Використовуйте для тисяч рядків і додайте сортування',
    'Nobody scrolls through ten thousand payments. Sorting and a filter above the table lead to the right one.', 'Ніхто не гортає десять тисяч оплат. Сортування й фільтр над таблицею ведуть до потрібної.',
    `<um-virtual-table label="Payments" selection-mode="multiple"
  columns='[{"key":"student","label":"Student","sortable":true},{"key":"amount","label":"Amount","align":"end","sortable":true}]'
  rows='[{"id":"1","student":"Kovalenko Olena","amount":12000},{"id":"2","student":"Melnyk Taras","amount":9500}]'></um-virtual-table>`,
    'Cut long text that people have to read', 'Обрізати довгий текст, який треба читати',
    'Every row holds one line, so a comment is cut. Use Table with Pagination, or open the text from the row.', 'У рядку лише один рядок тексту, тому коментар обрізано. Краще Table із Pagination або відкривайте текст із рядка.',
    `<um-virtual-table label="Reviews"
  columns='[{"key":"student","label":"Student","width":120},{"key":"review","label":"Review","width":120}]'
  rows='[{"id":"1","student":"Olena","review":"The practical part was useful, but the deadlines of two projects were in the same week."}]'></um-virtual-table>`,
  ),

  'resource-planner': pair(
    'Give each room its own row', 'Дайте кожній аудиторії окремий рядок',
    'Free time is visible as an empty place, and two lessons in one room are marked as a conflict.', 'Вільний час видно як порожнє місце, а два заняття в одній аудиторії позначено як накладку.',
    `<um-resource-planner label="Rooms of building 2" default-view="day" default-date="2026-09-15" start-hour="8" end-hour="18"
  resources='[{"id":"214","label":"Room 214"},{"id":"215","label":"Room 215"}]'
  allocations='[{"id":"a","resourceId":"214","title":"Algebra","start":"2026-09-15T09:00","end":"2026-09-15T10:30"}]'></um-resource-planner>`,
    'Show the plan of a single person this way', 'Показувати так план однієї людини',
    'One row under a wide time axis wastes the screen. An agenda or a calendar is easier to read.', 'Один рядок під широкою шкалою часу марнує екран. Список подій або календар читати легше.',
    `<um-resource-planner label="My day" resources='[{"id":"me","label":"Me"}]' default-date="2026-09-15"></um-resource-planner>`,
  ),

  'seat-map': pair(
    'Mark accessible seats and limit the choice', 'Позначте доступні місця й обмежте вибір',
    'People in a wheelchair find a place at once, and nobody books half of the hall.', 'Людина на кріслі колісному одразу знайде місце, і ніхто не забронює пів зали.',
    `<um-seat-map label="Hall A" stage-label="Stage" name="seats" max-selected="4" show-legend
  items='[{"id":"a1","label":"A1","row":"A","x":1,"y":1,"status":"available","accessible":true},{"id":"a2","label":"A2","row":"A","x":2,"y":1,"status":"occupied"}]'></um-seat-map>`,
    'Show a map when the seats are equal', 'Показувати схему, коли місця рівноцінні',
    'If anybody can sit anywhere, people only need to say how many places they want.', 'Якщо сидіти можна будь-де, людині досить указати, скільки місць їй потрібно.',
    `<p>Seats are not reserved. Choose any two.</p>
<um-seat-map label="Lecture hall" selection-mode="multiple" items='[{"id":"1","label":"1","x":1,"y":1,"status":"available"},{"id":"2","label":"2","x":2,"y":1,"status":"available"}]'></um-seat-map>`,
  ),

  'snap-row': pair(
    'Let a part of the next card show', 'Нехай буде видно частину наступної картки',
    'The cut edge tells that there is more, and buttons help those who cannot swipe.', 'Обрізаний край підказує, що є ще, а кнопки допомагають тим, хто не може гортати пальцем.',
    `<um-snap-row label="Recommended courses" item-width="260" gap="16">
  <article>Linear algebra</article>
  <article>Algorithms</article>
  <article>Probability</article>
</um-snap-row>`,
    'Hide the buttons and rely on swiping', 'Прибрати кнопки й сподіватися на гортання',
    'With a mouse it is hard to scroll sideways, so most visitors see only the first card.', 'Мишею важко прокрутити вбік, тож більшість відвідувачів побачить лише першу картку.',
    `<um-snap-row label="News" item-width="100%" hide-controls>
  <article>Open day on 12 October</article>
  <article>New library hours</article>
</um-snap-row>`,
  ),

  splitter: pair(
    'Name what the border resizes', 'Називайте, що змінює межа',
    'A screen reader says the name and the size, so people know what the arrow keys do.', 'Зчитувач екрана озвучує назву й розмір, тож зрозуміло, що роблять стрілки.',
    `<um-splitter label="Size of the course list" default-size="35" min-size="20" collapsible>
  <p>Algorithms, Databases, Geometry</p>
  <p slot="end">Lectures on Monday at 9:00.</p>
</um-splitter>`,
    'Split a page that has one main part', 'Ділити сторінку з однією головною частиною',
    'The text gets half of the width, and nobody needs the other half. Use a normal column.', 'Текст отримує половину ширини, а друга половина нікому не потрібна. Досить звичайної колонки.',
    `<um-splitter label="Panel size">
  <p>The course starts in September. Lectures are on Monday, and seminars are on Wednesday and Friday.</p>
  <p slot="end">Welcome!</p>
</um-splitter>`,
  ),
  'split-tabs': pair(
    'Pair two things that are used together', 'Поєднуйте те, чим користуються разом',
    'The task stays next to the answer, and on a phone the typed text is not lost between the tabs.', 'Завдання стоїть поруч із відповіддю, а на телефоні введений текст не зникає між вкладками.',
    `<um-split-tabs start-label="Task" end-label="My answer" label="Homework" breakpoint="md">
  <p>Prove that the sequence has a limit.</p>
  <um-textarea slot="end" label="Answer" name="answer"></um-textarea>
</um-split-tabs>`,
    'Split one form into two halves', 'Ділити одну форму на дві половини',
    'On a phone the second half is behind a tab, and people send the form without seeing it.', 'На телефоні друга половина ховається за вкладкою, і форму надсилають, не побачивши її.',
    `<um-split-tabs start-label="Part 1" end-label="Part 2" label="Application">
  <um-input label="Name" required></um-input>
  <um-input slot="end" label="Passport number" required></um-input>
</um-split-tabs>`,
  ),

  'sticky-section': pair(
    'Keep the total and the button in view', 'Тримайте підсумок і кнопку на виду',
    'While people go through a long list, they see the sum and can finish at any moment.', 'Гортаючи довгий список, людина бачить суму й може завершити будь-якої миті.',
    `<um-sticky-section label="Chosen courses" max-height="320" bordered>
  <strong slot="header">Chosen courses</strong>
  <ul><li>Algebra, 5 credits</li><li>History, 3 credits</li></ul>
  <span slot="footer">8 credits in total</span>
</um-sticky-section>`,
    'Fix tall bars above and below a small area', 'Закріпити високі панелі над і під малою областю',
    'On a phone the bars cover the text, and only one line is left for reading.', 'На телефоні панелі закривають текст, і для читання лишається один рядок.',
    `<um-sticky-section label="Rules" max-height="160">
  <div slot="header"><h2>Rules</h2><p>Read them all</p><um-button>Print</um-button></div>
  <p>The first rule of the dormitory.</p>
  <div slot="footer"><um-button>Agree</um-button><um-button>Leave</um-button></div>
</um-sticky-section>`,
  ),

  text: pair(
    'Mute only what is less important', 'Приглушуйте лише другорядне',
    'The name stands out, and the date is still dark enough to be read.', 'Назва виділяється, а дату все ще легко прочитати.',
    `<um-text weight="semibold">Linear algebra</um-text>
<um-text size="sm" tone="muted">Starts on 14 September</um-text>`,
    'Make a title from large bold text', 'Робити заголовок із великого жирного тексту',
    'It looks like a heading, but it is missing from the outline that screen readers use to move around.', 'Він схожий на заголовок, але його немає у структурі, за якою пересуваються програми зчитування з екрана.',
    `<um-text size="2xl" weight="bold">Course settings</um-text>
<um-text>Change the name and the schedule.</um-text>`,
  ),

  timetable: pair(
    'Give the numbers and times of lessons', 'Указуйте номери й час занять',
    'Students say “the second lesson”, and a guest needs to know that it starts at 10:20.', 'Студенти кажуть «друга пара», а гостю треба знати, що вона починається о 10:20.',
    `<um-timetable label="Timetable of CS-21" days='[{"id":"mon","label":"Monday"}]'
  periods='[{"id":"p1","number":1,"startTime":"08:30","endTime":"10:05"},{"id":"p2","number":2,"startTime":"10:20","endTime":"11:55"}]'
  entries='[{"id":"e1","day":"mon","period":"p2","title":"Algebra","room":"214"}]'></um-timetable>`,
    'Upload the timetable as a picture', 'Викладати розклад зображенням',
    'It cannot be filtered by room, enlarged on a phone or read by a screen reader.', 'Його не відфільтрувати за аудиторією, не прочитати з телефона й не озвучити програмою зчитування з екрана.',
    `<um-image src="/media/timetable-autumn.png" alt="Timetable"></um-image>`,
  ),

  'video-player': pair(
    'Add captions and a transcript', 'Додайте субтитри й текст запису',
    'The lecture can be followed without sound, and a phrase can be found in the text.', 'Лекцію можна дивитися без звуку, а потрібну фразу — знайти в тексті.',
    `<um-video-player title="Lecture 1. Limits" src="/media/lecture-1.mp4" poster="/media/lecture-1.jpg" show-transcript
  tracks='[{"src":"/media/lecture-1-uk.vtt","srcLang":"uk","label":"Ukrainian","default":true}]'></um-video-player>`,
    'Loop a silent video as decoration', 'Крутити відео без звуку як прикрасу',
    'Constant movement next to text distracts, uses mobile data and makes some people feel sick.', 'Постійний рух поруч із текстом відволікає, витрачає мобільний трафік, а декого від нього нудить.',
    `<h1>Admission 2026</h1>
<um-video-player src="/media/students-walking.mp4" muted loop preload="auto"></um-video-player>`,
  ),

  'visually-hidden': pair(
    'Add the words that sighted people see from the layout', 'Додавайте слова, які зрячим підказує розташування',
    'Everybody hears “Edit Linear algebra” and not five equal “Edit” buttons in a row.', 'Програма зчитування з екрана скаже «Редагувати Лінійну алгебру», а не п’ять разів «Редагувати».',
    `<h3>Linear algebra</h3>
<button type="button">Edit <um-visually-hidden>Linear algebra</um-visually-hidden></button>`,
    'Hide an instruction that everybody needs', 'Ховати пояснення, потрібне всім',
    'A person who sees the page never learns the format. Show the hint to everyone.', 'Людина, яка бачить сторінку, не дізнається про формат. Покажіть підказку всім.',
    `<label for="group">Group</label>
<um-visually-hidden>Write it with a dash, such as CS-21</um-visually-hidden>
<input id="group" name="group" />`,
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

const compact = (text: string) => text.replace(/\s+/g, ' ').trim()
const comparable = (text: string) => compact(text).toLocaleLowerCase()
const withoutComments = (code: string) => code
  .replace(/\/\*[\s\S]*?\*\//g, '')
  .replace(/^\s*\/\/.*$/gm, '')

const cyrillic = /\p{Script=Cyrillic}/u
/** Shorter texts are placeholders such as "Good" or "Because". */
const minimumLength = { title: 8, reason: 25 } as const

function sideIssues(side: 'good' | 'bad', part: ExampleSide): string[] {
  const issues: string[] = []
  for (const field of ['title', 'reason'] as const) {
    for (const locale of ['en', 'uk'] as const) {
      const text = compact(part[field][locale])
      const name = `${side}.${field}.${locale}`
      if (!text) issues.push(`${name} is empty`)
      else if (text.length < minimumLength[field]) issues.push(`${name} is too short to explain anything`)
      if (text && (locale === 'uk') !== cyrillic.test(text)) {
        issues.push(`${name} is not ${locale === 'uk' ? 'Ukrainian' : 'English'}`)
      }
    }
  }
  if (!compact(part.code)) issues.push(`${side}.code is empty`)
  else if (part.code.includes('<!--')) issues.push(`${side}.code has a comment in place of markup`)
  else if (!compact(withoutComments(part.code))) issues.push(`${side}.code is only a comment`)
  return issues
}

/** Pages about a tool, a framework or a whole screen. Their own text says what to do, and there is no component to misuse. */
const guideCategories: ReadonlySet<string> = new Set(['Frameworks', 'Screens'])
const topicPages: ReadonlySet<string> = new Set([
  'density', 'motion-tokens', 'native-tokens', 'icons', 'email-styles', 'languages', 'browser-features', 'chart-colorblind',
  'testing-helpers', 'list-benchmark',
])

/**
 * Names every component whose examples are absent, empty, in the wrong language, or filler.
 * A text or a code sample used for two components explains neither, so repeats count as filler.
 */
export function findMissingGoodBadExamples(
  entries: readonly (Pick<ComponentEntry, 'slug' | 'name'> & Partial<Pick<ComponentEntry, 'category'>>)[],
  examples: Readonly<Record<string, GoodBadExample>> = goodBadExamples,
): GoodBadCoverageIssue[] {
  const usedIn = new Map<string, Set<string>>()
  const parts = (item: GoodBadExample) => (['good', 'bad'] as const).flatMap(side => [
    [`${side}.title.en`, item[side].title.en],
    [`${side}.title.uk`, item[side].title.uk],
    [`${side}.reason.en`, item[side].reason.en],
    [`${side}.reason.uk`, item[side].reason.uk],
    [`${side}.code`, item[side].code],
  ] as const)
  for (const [slug, item] of Object.entries(examples)) {
    for (const [, text] of parts(item)) {
      const key = comparable(text)
      if (key) usedIn.set(key, (usedIn.get(key) ?? new Set()).add(slug))
    }
  }

  const failures: GoodBadCoverageIssue[] = []
  for (const entry of entries) {
    const item = examples[entry.slug]
    if (!item) {
      if (guideCategories.has(entry.category ?? '') || topicPages.has(entry.slug)) continue
      failures.push({ slug: entry.slug, name: entry.name, issues: ['missing good and bad example'] })
      continue
    }
    const issues = [...sideIssues('good', item.good), ...sideIssues('bad', item.bad)]
    if (compact(item.good.code) && compact(item.good.code) === compact(item.bad.code)) {
      issues.push('good.code and bad.code must differ')
    }
    for (const [name, text] of parts(item)) {
      const others = [...usedIn.get(comparable(text)) ?? []].filter(slug => slug !== entry.slug)
      if (others.length > 0) issues.push(`${name} is repeated in ${others.join(', ')}`)
    }
    if (issues.length > 0) failures.push({ slug: entry.slug, name: entry.name, issues })
  }
  return failures
}
