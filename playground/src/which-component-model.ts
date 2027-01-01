import type { Locale } from './i18n'
import type { ComponentEntry } from './registry'

export interface BilingualText {
  readonly en: string
  readonly uk: string
}

/** A component and the situation in which it is the right one. */
export interface ComponentChoice {
  readonly slug: string
  readonly when: BilingualText
}

export interface DecisionRecommendation {
  /** The first one is the answer. The others fit a special case that `when` describes. */
  readonly choices: readonly [ComponentChoice, ...ComponentChoice[]]
  readonly tip?: BilingualText
}

export interface DecisionOption {
  readonly id: string
  readonly label: BilingualText
  readonly hint: BilingualText
  readonly next: string | DecisionRecommendation
}

export interface DecisionQuestion {
  readonly prompt: BilingualText
  readonly options: readonly DecisionOption[]
}

export interface ResolvedChoice {
  readonly entry: ComponentEntry
  readonly when: BilingualText
}

const text = (en: string, uk: string): BilingualText => ({ en, uk })
const choice = (slug: string, en: string, uk: string): ComponentChoice => ({ slug, when: { en, uk } })

export const ROOT_QUESTION_ID = 'goal'

/** Questions are plain data, so other tools can turn them into text. Labels avoid component names on purpose. */
export const DECISION_QUESTIONS: Readonly<Record<string, DecisionQuestion>> = {
  goal: {
    prompt: text('What should people be able to do?', 'Що має зробити людина?'),
    options: [
      {
        id: 'action',
        label: text('Do something or open a page', 'Виконати дію або відкрити сторінку'),
        hint: text('Save, copy, delete, follow a link', 'Зберегти, скопіювати, видалити, перейти за посиланням'),
        next: 'action',
      },
      {
        id: 'enter',
        label: text('Enter information', 'Ввести дані'),
        hint: text('Text, a number, a date, a file', 'Текст, число, дату, файл'),
        next: 'enter',
      },
      {
        id: 'choose',
        label: text('Choose from ready options', 'Обрати з готових варіантів'),
        hint: text('Yes or no, one of several, many at once', 'Так чи ні, один із кількох, багато одразу'),
        next: 'choose',
      },
      {
        id: 'data',
        label: text('Look at records or numbers', 'Переглянути записи чи числа'),
        hint: text('Tables, details, charts, history', 'Таблиці, подробиці, графіки, історія'),
        next: 'data',
      },
      {
        id: 'content',
        label: text('See people, statuses, pictures or documents', 'Побачити людей, стани, зображення чи документи'),
        hint: text('Profiles, labels, code, files, messages', 'Профілі, мітки, код, файли, повідомлення'),
        next: 'content',
      },
      {
        id: 'feedback',
        label: text('Learn what is happening', 'Дізнатися, що відбувається'),
        hint: text('Success, an error, loading, nothing found', 'Успіх, помилка, завантаження, нічого не знайдено'),
        next: 'feedback',
      },
      {
        id: 'overlay',
        label: text('See something on top of the page', 'Побачити щось поверх сторінки'),
        hint: text('A question, a short form, a hint', 'Запитання, коротка форма, підказка'),
        next: 'overlay',
      },
      {
        id: 'navigation',
        label: text('Move around the site or a long page', 'Пересуватися сайтом або довгою сторінкою'),
        hint: text('Menus, tabs, steps, pages of results', 'Меню, вкладки, кроки, сторінки результатів'),
        next: 'navigation',
      },
      {
        id: 'layout',
        label: text('Nothing: I am arranging the page', 'Нічого: я розташовую елементи сторінки'),
        hint: text('Rows, columns, width, spacing', 'Ряди, колонки, ширина, відступи'),
        next: 'layout',
      },
    ],
  },

  action: {
    prompt: text('What happens after a click?', 'Що станеться після натискання?'),
    options: [
      {
        id: 'run',
        label: text('Something is saved, sent or changed', 'Щось збережеться, надішлеться або зміниться'),
        hint: text('Save, Send, Delete', 'Зберегти, Надіслати, Видалити'),
        next: {
          choices: [
            choice('button', 'The action can be named in one or two words.', 'Дію можна назвати одним-двома словами.'),
            choice('icon-button', 'There is room only for an icon that people know well.', 'Місця вистачає лише для добре знайомої іконки.'),
            choice('button-group', 'Two or three actions on the same thing stand side by side.', 'Дві-три дії над одним об’єктом стоять поруч.'),
            choice('floating-action', 'One main action must stay visible while the page scrolls.', 'Одна головна дія має лишатися на виду під час прокручування.'),
          ],
          tip: text('Start the label with a verb: “Publish course” is clearer than “OK”.', 'Починайте підпис із дієслова: «Опублікувати курс» зрозуміліше, ніж «ОК».'),
        },
      },
      {
        id: 'open-page',
        label: text('Another page opens', 'Відкриється інша сторінка'),
        hint: text('A course, a profile, another site', 'Курс, профіль, інший сайт'),
        next: {
          choices: [
            choice('link', 'The link stands in text or next to other content.', 'Посилання стоїть у тексті або поруч з іншим вмістом.'),
            choice('nav-link', 'The link is part of a menu that marks the current page.', 'Посилання входить до меню, де позначено поточну сторінку.'),
          ],
          tip: text('Do not use a button for this: only a link can be opened in a new tab or copied.', 'Не використовуйте для цього кнопку: лише посилання можна відкрити в новій вкладці чи скопіювати.'),
        },
      },
      {
        id: 'more-actions',
        label: text('A list of actions appears', 'З’явиться список дій'),
        hint: text('“More” in a table row, an account menu', '«Ще» в рядку таблиці, меню облікового запису'),
        next: {
          choices: [
            choice('dropdown', 'The list opens from a button.', 'Список відкривається з кнопки.'),
            choice('context-menu', 'People expect a right click, for example on files. It repeats actions that are also visible.', 'Люди очікують праву кнопку миші, наприклад на файлах. Меню повторює видимі дії.'),
            choice('menu', 'The list is always visible or stands inside your own panel.', 'Список видно завжди або він стоїть у вашій власній панелі.'),
            choice('swipe-actions', 'People use a list on a phone and expect to swipe a row.', 'Списком користуються на телефоні, де рядок звично змахують.'),
          ],
          tip: text('Keep the most common action outside the list as a normal button.', 'Найчастішу дію залиште поза списком звичайною кнопкою.'),
        },
      },
      {
        id: 'commands',
        label: text('One of many commands of a tool runs', 'Виконається одна з багатьох команд інструмента'),
        hint: text('Undo, export and view settings above an editor', 'Скасування, експорт і вигляд над редактором'),
        next: {
          choices: [
            choice('menubar', 'The commands fall into groups, such as File, Edit and View.', 'Команди діляться на групи, як-от «Файл», «Правка» й «Вигляд».'),
            choice('command-palette', 'People know the name of the command and prefer to type it.', 'Людина знає назву команди й воліє її ввести.'),
          ],
          tip: text('Do not use a menubar for the pages of a site: those are links.', 'Не робіть із рядка меню навігацію сайту: сторінки — це посилання.'),
        },
      },
      {
        id: 'copy',
        label: text('Text or a link goes somewhere else', 'Текст або посилання потрапить деінде'),
        hint: text('To the clipboard or to a phone', 'У буфер обміну або на телефон'),
        next: {
          choices: [
            choice('copy-button', 'The text itself does not need to be visible.', 'Сам текст показувати не обов’язково.'),
            choice('snippet', 'People should read the command before they copy it.', 'Команду варто прочитати, перш ніж копіювати.'),
            choice('qr-code', 'People should open a link from a screen or paper on their phone.', 'Посилання з екрана чи паперу треба відкрити на телефоні.'),
          ],
        },
      },
      {
        id: 'rows',
        label: text('The same thing happens to several rows', 'Те саме станеться з кількома рядками'),
        hint: text('Archive five selected letters', 'Архівувати п’ять вибраних листів'),
        next: {
          choices: [
            choice('selection-bar', 'People first select rows and then need the actions close at hand.', 'Спершу вибирають рядки, а тоді дії мають бути під рукою.'),
          ],
        },
      },
      {
        id: 'find',
        label: text('Find records', 'Знайти записи'),
        hint: text('Students of one group, unpaid invoices', 'Студенти однієї групи, несплачені рахунки'),
        next: {
          choices: [
            choice('search-input', 'One or two words are enough to find a record.', 'Щоб знайти запис, вистачає одного-двох слів.'),
            choice('filter-builder', 'People combine several conditions with “and” and “or”.', 'Людина поєднує кілька умов через «і» та «або».'),
          ],
          tip: text('Show how many records were found after every change.', 'Після кожної зміни показуйте, скільки записів знайдено.'),
        },
      },
      {
        id: 'refresh',
        label: text('The newest data loads', 'Завантажаться найновіші дані'),
        hint: text('New messages, fresh results', 'Нові повідомлення, свіжі результати'),
        next: {
          choices: [
            choice('pull-to-refresh', 'It is a list that people read on a phone. A button does the same for everyone else.', 'Це список, який читають на телефоні. Для решти є кнопка, що робить те саме.'),
          ],
          tip: text('Load new data on your own when you can, and tell people that there is more.', 'Якщо можна, завантажуйте нове самі й кажіть, що воно з’явилося.'),
        },
      },
      {
        id: 'press',
        label: text('A button stays pressed', 'Кнопка лишиться натиснутою'),
        hint: text('Bold text, “Show archived”', 'Жирний текст, «Показати архівні»'),
        next: {
          choices: [
            choice('toggle-button', 'It changes the current view or tool.', 'Вона змінює поточний вигляд чи інструмент.'),
            choice('switch', 'It is a setting that is kept for later.', 'Це налаштування, яке зберігається надалі.'),
          ],
        },
      },
    ],
  },

  enter: {
    prompt: text('What do people enter?', 'Що вводить людина?'),
    options: [
      {
        id: 'text',
        label: text('Words', 'Текст'),
        hint: text('A name, an email, a comment, an address', 'Ім’я, електронна адреса, коментар, поштова адреса'),
        next: 'words',
      },
      {
        id: 'number',
        label: text('An amount or a sum of money', 'Кількість або суму грошей'),
        hint: text('Seats, credits, a price', 'Місця, кредити, ціна'),
        next: {
          choices: [
            choice('number-input', 'It is an exact quantity.', 'Це точна кількість.'),
            choice('money-field', 'It is a sum in a currency.', 'Це сума у валюті.'),
            choice('slider', 'A rough value is enough, and the range is short.', 'Досить приблизного значення, а діапазон невеликий.'),
            choice('unit-field', 'It is a measurement, such as kilograms or square metres.', 'Це вимірювання, наприклад кілограми або квадратні метри.'),
          ],
          tip: text('Phone numbers and postal codes are not amounts, even though they contain digits.', 'Номери телефонів та індекси — не кількість, хоча й складаються з цифр.'),
        },
      },
      {
        id: 'phone',
        label: text('A phone number', 'Номер телефону'),
        hint: text('With a country code', 'З кодом країни'),
        next: {
          choices: [
            choice('phone-field', 'People may have numbers from different countries.', 'Номери можуть бути з різних країн.'),
          ],
        },
      },
      {
        id: 'code',
        label: text('A number or code with a fixed format', 'Номер або код сталого формату'),
        hint: text('IBAN, passport, a code from an SMS', 'IBAN, паспорт, код з SMS'),
        next: {
          choices: [
            choice('masked-input', 'The value is always written in the same way, such as an IBAN.', 'Значення завжди пишеться однаково, наприклад IBAN.'),
            choice('input-otp', 'It is a short one-time code from a message.', 'Це короткий одноразовий код із повідомлення.'),
            choice('editable-text', 'The value is already on the page, and people change it in place, such as a title.', 'Значення вже є на сторінці, і його змінюють на місці, наприклад назву.'),
            choice('slug-field', 'It is the web address of a page, made from its title.', 'Це вебадреса сторінки, утворена з її назви.'),
          ],
        },
      },
      {
        id: 'many',
        label: text('Many values of one kind', 'Багато значень одного виду'),
        hint: text('Emails to invite, members of a team', 'Адреси для запрошень, учасники команди'),
        next: {
          choices: [
            choice('tag-input', 'Each item is one short value, such as an email.', 'Кожен пункт — одне коротке значення, наприклад електронна адреса.'),
            choice('repeatable-rows', 'Each item has several fields, such as a name and a role.', 'Кожен пункт має кілька полів, наприклад ім’я та роль.'),
            choice('barcode-scanner', 'The code is printed as a barcode or a QR code.', 'Код надруковано як штрихкод або QR-код.'),
          ],
        },
      },
      {
        id: 'date',
        label: text('A date or a period', 'Дату або період'),
        hint: text('A deadline, a month, opening hours', 'Термін, місяць, години роботи'),
        next: 'dates',
      },
      {
        id: 'file',
        label: text('A file, a photo or a recording', 'Файл, фото або запис'),
        hint: text('A PDF, a signature, a picture of damage', 'PDF, підпис, знімок пошкодження'),
        next: 'files',
      },
      {
        id: 'form',
        label: text('Several of these at once', 'Кілька з цього одразу'),
        hint: text('An application, a profile', 'Заява, профіль'),
        next: {
          choices: [
            choice('form', 'All fields are sent together with one button.', 'Усі поля надсилаються разом однією кнопкою.'),
            choice('form-wizard', 'The form is long, so people fill it in step by step and may finish it later.', 'Форма довга, тож її заповнюють крок за кроком і можуть завершити пізніше.'),
          ],
          tip: text('Give each field a name, or its value will not be sent.', 'Дайте кожному полю name, інакше його значення не надішлеться.'),
        },
      },
    ],
  },

  words: {
    prompt: text('Which words are they?', 'Який це текст?'),
    options: [
      {
        id: 'line',
        label: text('One line', 'Один рядок'),
        hint: text('A title, an email, a search, a password', 'Назва, електронна адреса, пошук, пароль'),
        next: {
          choices: [
            choice('input', 'The answer fits on one line.', 'Відповідь уміщається в один рядок.'),
            choice('search-input', 'The words are used to find something.', 'Слова потрібні, щоб щось знайти.'),
            choice('password-field', 'It is a password, new or existing.', 'Це пароль, новий або наявний.'),
          ],
          tip: text('Always show a label. A hint inside the field disappears as soon as a person starts typing.', 'Завжди показуйте підпис. Підказка всередині поля зникає, щойно людина почне писати.'),
        },
      },
      {
        id: 'paragraphs',
        label: text('Several sentences', 'Кілька речень'),
        hint: text('A comment, a reason, a short biography', 'Коментар, причина, коротка біографія'),
        next: {
          choices: [
            choice('textarea', 'It is plain text without bold words or links.', 'Це простий текст без жирного шрифту й посилань.'),
            choice('mention-field', 'People name colleagues with @.', 'У тексті згадують колег через @.'),
          ],
          tip: text('If the text has a limit, show how much is left while people type.', 'Якщо довжина обмежена, показуйте, скільки ще лишилося, поки людина пише.'),
        },
      },
      {
        id: 'formatted',
        label: text('Formatted text or code', 'Текст із форматуванням або код'),
        hint: text('An announcement, a guide, a settings file', 'Оголошення, інструкція, файл налаштувань'),
        next: {
          choices: [
            choice('text-editor', 'People need bold text, lists and links, and should see the result at once.', 'Потрібні жирний текст, списки й посилання, а результат має бути видно одразу.'),
            choice('markdown-editor', 'People know Markdown, and the text is stored as Markdown.', 'Людина знає Markdown, і текст зберігається саме так.'),
            choice('code-field', 'It is code or data, and problems belong to a line.', 'Це код або дані, а помилки стосуються конкретного рядка.'),
          ],
          tip: text('Clean the submitted HTML again on the server, because a request can skip the editor.', 'Очищуйте надісланий HTML ще раз на сервері, бо запит можна надіслати й без редактора.'),
        },
      },
      {
        id: 'person',
        label: text('A full name or a postal address', 'Повне ім’я або поштову адресу'),
        hint: text('Surname and first name, street and postcode', 'Прізвище та ім’я, вулиця та індекс'),
        next: {
          choices: [
            choice('ukrainian-name-field', 'Documents need the surname, first name and patronymic apart.', 'Для документів потрібні окремо прізвище, ім’я та по батькові.'),
            choice('address-field', 'A letter or a parcel must reach the person.', 'Лист або посилка має дійти до людини.'),
          ],
          tip: text('Never require a patronymic: some people have none.', 'Ніколи не вимагайте по батькові: воно є не в усіх.'),
        },
      },
    ],
  },

  dates: {
    prompt: text('Which part of time is it?', 'Про який час ідеться?'),
    options: [
      {
        id: 'day',
        label: text('One day', 'Один день'),
        hint: text('A birthday, a deadline, a booking', 'День народження, термін, бронювання'),
        next: {
          choices: [
            choice('date-picker', 'People look for a suitable day, such as a deadline.', 'Людина шукає зручний день, наприклад термін здачі.'),
            choice('date-input', 'People already know the date, such as a birthday.', 'Людина вже знає дату, наприклад день народження.'),
            choice('calendar', 'The whole month should always be visible.', 'Увесь місяць має бути видно постійно.'),
            choice('natural-date-input', 'People like to type “tomorrow” or “next Friday”.', 'Людині зручно написати «завтра» або «наступна п’ятниця».'),
          ],
          tip: text('Set the first and the last allowed day, so that a wrong date cannot be chosen.', 'Задайте перший і останній дозволений день, щоб не можна було обрати неправильну дату.'),
        },
      },
      {
        id: 'period',
        label: text('A whole month or week', 'Цілий місяць або тиждень'),
        hint: text('A report for March, a week of practice', 'Звіт за березень, тиждень практики'),
        next: {
          choices: [
            choice('month-picker', 'Only the month and the year matter.', 'Важливі лише місяць і рік.'),
            choice('week-picker', 'People plan from Monday to Sunday.', 'Планують від понеділка до неділі.'),
          ],
        },
      },
      {
        id: 'length',
        label: text('How long something takes', 'Скільки щось триває'),
        hint: text('An exam of an hour and a half', 'Іспит на півтори години'),
        next: {
          choices: [
            choice('duration-field', 'The answer is hours and minutes, not a time of day.', 'Відповідь — години й хвилини, а не час доби.'),
          ],
        },
      },
      {
        id: 'schedule',
        label: text('A schedule that repeats', 'Розклад, що повторюється'),
        hint: text('Opening hours, a lecture every second Monday', 'Години роботи, лекція щодругого понеділка'),
        next: {
          choices: [
            choice('working-hours', 'Each day of the week has its own hours and breaks.', 'Кожен день тижня має власні години й перерви.'),
            choice('repeat-rule', 'One event happens again and again.', 'Одна подія відбувається знову й знову.'),
          ],
        },
      },
    ],
  },

  files: {
    prompt: text('What do people add?', 'Що додає людина?'),
    options: [
      {
        id: 'document',
        label: text('A ready file', 'Готовий файл'),
        hint: text('A PDF, a table, a picture', 'PDF, таблиця, зображення'),
        next: {
          choices: [
            choice('file-upload', 'People add a file from their device.', 'Людина додає файл зі свого пристрою.'),
          ],
          tip: text('Say which types and sizes are accepted before people choose a file.', 'Напишіть, які типи й розміри підходять, ще до вибору файлу.'),
        },
      },
      {
        id: 'signature',
        label: text('A signature', 'Підпис'),
        hint: text('A contract, an application', 'Договір, заява'),
        next: {
          choices: [
            choice('signature-pad', 'People sign with a finger, a mouse or a typed name.', 'Людина підписує пальцем, мишею або друкує ім’я.'),
          ],
        },
      },
      {
        id: 'media',
        label: text('A photo or a voice recording', 'Фото або голосовий запис'),
        hint: text('A profile photo, a picture of damage, a spoken note', 'Фото профілю, знімок пошкодження, голосова нотатка'),
        next: {
          choices: [
            choice('camera-capture', 'People take the photo right now.', 'Людина робить фото просто зараз.'),
            choice('image-cropper', 'Only a part of the picture is needed, such as a face.', 'Потрібна лише частина зображення, наприклад обличчя.'),
            choice('image-annotator', 'People point at something in the picture.', 'Людина показує щось на зображенні.'),
            choice('voice-recorder', 'Speaking is easier than typing.', 'Сказати легше, ніж написати.'),
          ],
          tip: text('Each of them also accepts a ready file, so people without a camera or a microphone can continue.', 'Кожен із них приймає і готовий файл, тож можна продовжити й без камери чи мікрофона.'),
        },
      },
    ],
  },

  choose: {
    prompt: text('What are the options like?', 'Які це варіанти?'),
    options: [
      {
        id: 'yes-no',
        label: text('Yes or no', 'Так або ні'),
        hint: text('Agree to the rules, turn on emails', 'Погодитися з правилами, увімкнути листи'),
        next: {
          choices: [
            choice('checkbox', 'The answer is sent with a form.', 'Відповідь надсилається разом із формою.'),
            choice('switch', 'The change works at once, without a Save button.', 'Зміна діє одразу, без кнопки «Зберегти».'),
            choice('settings-list', 'There are several settings, each with its current value.', 'Налаштувань кілька, і кожне має поточне значення.'),
            choice('consent-field', 'You must prove later which text the person agreed to.', 'Згодом треба довести, з яким текстом людина погодилася.'),
          ],
        },
      },
      {
        id: 'one',
        label: text('One of up to about 25', 'Один приблизно з 25 або менше'),
        hint: text('A format, a department', 'Формат навчання, кафедра'),
        next: {
          choices: [
            choice('radio', 'There are two to six options, and there is room to show them.', 'Варіантів два–шість, і є місце їх показати.'),
            choice('select', 'There are more options, or little room.', 'Варіантів більше або мало місця.'),
            choice('choice-cards', 'Each option needs a picture or an explanation.', 'Кожен варіант потребує зображення або пояснення.'),
            choice('seat-map', 'It is a place in a hall or a room.', 'Це місце в залі чи кімнаті.'),
          ],
        },
      },
      {
        id: 'several',
        label: text('Several from a short list', 'Кілька з короткого списку'),
        hint: text('Days of the week, ways to contact', 'Дні тижня, способи зв’язку'),
        next: {
          choices: [
            choice('checkbox-group', 'The answer is sent with a form.', 'Відповідь надсилається разом із формою.'),
            choice('list', 'People choose rows in a visible list to do something with them.', 'Людина обирає рядки у видимому списку, щоб щось із ними зробити.'),
            choice('transfer-list', 'People move items to a second list and should see both, such as students of a course.', 'Пункти переносять у другий список, і треба бачити обидва, наприклад студентів курсу.'),
          ],
        },
      },
      {
        id: 'long',
        label: text('From a list that is too long to scroll', 'Зі списку, який задовго гортати'),
        hint: text('Countries, students, cities', 'Країни, студенти, міста'),
        next: {
          choices: [
            choice('autocomplete', 'People need one item.', 'Потрібен один пункт.'),
            choice('multi-autocomplete', 'People need several items.', 'Потрібно кілька пунктів.'),
            choice('rich-select', 'A picture or a second line tells the items apart, such as people with the same name.', 'Пункти розрізняють за фото чи другим рядком, наприклад людей з однаковим ім’ям.'),
          ],
        },
      },
      {
        id: 'ready-list',
        label: text('From a well-known list', 'З відомого всім списку'),
        hint: text('A country, a language, a time zone, a currency', 'Країна, мова, часовий пояс, валюта'),
        next: {
          choices: [
            choice('country-picker', 'It is a country.', 'Це країна.'),
            choice('language-picker', 'It is a language.', 'Це мова.'),
            choice('time-zone-picker', 'It is a time zone.', 'Це часовий пояс.'),
            choice('currency-picker', 'It is a currency without a sum.', 'Це валюта без суми.'),
          ],
          tip: text('Put the answers most people need at the top with preferred.', 'Поставте найчастіші відповіді першими за допомогою preferred.'),
        },
      },
      {
        id: 'levels',
        label: text('Options with levels', 'Варіанти з рівнями'),
        hint: text('Faculty, then department, then group', 'Факультет, потім кафедра, потім група'),
        next: {
          choices: [
            choice('tree-select', 'It is a field in a form.', 'Це поле у формі.'),
            choice('tree-view', 'The levels are the main content of the page.', 'Рівні — головний вміст сторінки.'),
            choice('cascading-select', 'There are always the same levels, and each one loads after the choice above it.', 'Рівні завжди однакові, і кожен завантажується після вибору вище.'),
          ],
        },
      },
      {
        id: 'scale',
        label: text('A point on a scale', 'Точку на шкалі'),
        hint: text('Volume, speed, hours per week', 'Гучність, швидкість, години на тиждень'),
        next: {
          choices: [
            choice('slider', 'A rough value is enough.', 'Досить приблизного значення.'),
            choice('range-slider', 'People set a lower and an upper value, such as a price from and to.', 'Задають найменше й найбільше значення, наприклад ціну від і до.'),
            choice('number-input', 'The value must be exact.', 'Значення має бути точним.'),
          ],
        },
      },
      {
        id: 'opinion',
        label: text('An opinion', 'Свою думку'),
        hint: text('Stars for a lecture, a course survey', 'Зірки за лекцію, опитування про курс'),
        next: {
          choices: [
            choice('rating', 'There is one thing to rate.', 'Оцінити треба щось одне.'),
            choice('survey-grid', 'Several questions have the same answers.', 'Кілька запитань мають однакові відповіді.'),
            choice('emoji-picker', 'People react with any emoji.', 'Людина реагує будь-яким емодзі.'),
          ],
        },
      },
      {
        id: 'colour',
        label: text('A colour', 'Колір'),
        hint: text('A brand colour, a label of a group', 'Колір бренду, мітка групи'),
        next: {
          choices: [
            choice('color-picker', 'People choose from ready colours or enter their own.', 'Людина обирає готовий колір або вводить власний.'),
          ],
        },
      },
    ],
  },

  data: {
    prompt: text('What do you want to show?', 'Що треба показати?'),
    options: [
      {
        id: 'compare',
        label: text('Many similar records', 'Багато схожих записів'),
        hint: text('Grades, payments, students', 'Оцінки, оплати, студенти'),
        next: {
          choices: [
            choice('table', 'People compare values in columns.', 'Люди порівнюють значення в колонках.'),
            choice('virtual-table', 'There are thousands of records, and one line each is enough.', 'Записів тисячі, і кожному досить одного рядка.'),
            choice('comparison-table', 'A few plans or products stand side by side.', 'Кілька тарифів чи товарів стоять поруч.'),
            choice('pivot-table', 'People need totals by group, such as faculty and semester.', 'Потрібні підсумки за групами, наприклад за факультетом і семестром.'),
          ],
        },
      },
      {
        id: 'details',
        label: text('Details of one record', 'Подробиці одного запису'),
        hint: text('Course code, credits, teacher', 'Код курсу, кредити, викладач'),
        next: {
          choices: [
            choice('key-value', 'It is a list of names and values.', 'Це перелік назв і значень.'),
            choice('card', 'The details stand together with text and actions.', 'Подробиці стоять разом із текстом і діями.'),
            choice('json-viewer', 'It is raw data for a developer.', 'Це сирі дані для розробника.'),
          ],
        },
      },
      {
        id: 'structure',
        label: text('What belongs to what', 'Що до чого належить'),
        hint: text('Folders, departments, people and their managers', 'Теки, кафедри, люди та їхні керівники'),
        next: {
          choices: [
            choice('tree-view', 'Items contain other items.', 'Елементи містять інші елементи.'),
            choice('org-chart', 'People should see who reports to whom.', 'Має бути видно, хто кому підпорядкований.'),
          ],
        },
      },
      {
        id: 'process',
        label: text('Work that moves on', 'Роботу, що рухається вперед'),
        hint: text('Tasks, approvals, a project plan', 'Завдання, погодження, план проєкту'),
        next: {
          choices: [
            choice('kanban', 'Tasks move from one stage to the next.', 'Завдання переходять від етапу до етапу.'),
            choice('flow-diagram', 'The way splits or depends on a decision.', 'Шлях розгалужується або залежить від рішення.'),
            choice('gantt-chart', 'Tasks have dates and wait for each other.', 'Завдання мають дати й залежать одне від одного.'),
          ],
        },
      },
      {
        id: 'history',
        label: text('What happened before', 'Що було раніше'),
        hint: text('Changes, events, a server log', 'Зміни, події, журнал сервера'),
        next: {
          choices: [
            choice('timeline', 'A few events follow each other in time.', 'Кілька подій ідуть одна за одною в часі.'),
            choice('activity-feed', 'People should see who changed what.', 'Має бути видно, хто що змінив.'),
            choice('log-viewer', 'It is a long technical log that grows.', 'Це довгий технічний журнал, який доповнюється.'),
          ],
        },
      },
      {
        id: 'number',
        label: text('One important number', 'Одне важливе число'),
        hint: text('Active students, income this month', 'Активні студенти, дохід за місяць'),
        next: {
          choices: [
            choice('stat', 'People need the value and what changed.', 'Потрібне значення і те, як воно змінилося.'),
            choice('sparkline', 'A small line should show the direction next to the number.', 'Маленька лінія поруч із числом має показати напрямок.'),
            choice('progress-circle', 'It is a part of a limit, such as used storage.', 'Це частина від межі, наприклад зайняте місце.'),
            choice('meter', 'The value can be good, risky or bad, such as a nearly full disk.', 'Значення буває добрим, ризикованим або поганим, наприклад майже повний диск.'),
          ],
        },
      },
      {
        id: 'time',
        label: text('A time or a number that moves', 'Час або число, що рухається'),
        hint: text('5 minutes ago, 2 days left, 12,840 students', '5 хвилин тому, лишилося 2 дні, 12 840 студентів'),
        next: {
          choices: [
            choice('relative-time', 'People ask how long ago or how soon.', 'Людина питає, як давно або як скоро.'),
            choice('countdown', 'There is a deadline, and every minute matters.', 'Є кінцевий термін, і важлива кожна хвилина.'),
            choice('count-up', 'One result should catch the eye, for example on a home page.', 'Один підсумок має привернути увагу, наприклад на головній сторінці.'),
            choice('gauge', 'The number has good and bad zones, such as server load.', 'Число має добрі й погані зони, наприклад навантаження сервера.'),
          ],
        },
      },
      {
        id: 'schedule',
        label: text('Lessons, meetings or rooms', 'Заняття, зустрічі або аудиторії'),
        hint: text('A timetable, a calendar, who is where', 'Розклад, календар, хто де'),
        next: {
          choices: [
            choice('event-calendar', 'Events have a date and a time.', 'Події мають дату й час.'),
            choice('timetable', 'The same lessons repeat every week.', 'Ті самі заняття повторюються щотижня.'),
            choice('agenda-list', 'People only need to know what is next, also on a phone.', 'Треба знати лише, що далі, зокрема з телефона.'),
            choice('resource-planner', 'You look for a free room or person.', 'Ви шукаєте вільну аудиторію або людину.'),
          ],
        },
      },
      {
        id: 'charts',
        label: text('Numbers as a picture', 'Числа у вигляді графіка'),
        hint: text('Growth, parts of a whole, patterns', 'Зростання, частини цілого, закономірності'),
        next: 'charts',
      },
    ],
  },

  charts: {
    prompt: text('What should the picture show?', 'Що має показати графік?'),
    options: [
      {
        id: 'trend',
        label: text('How a value changes over time', 'Як показник змінюється з часом'),
        hint: text('Students per month, visits per day', 'Студенти за місяцями, відвідування за днями'),
        next: {
          choices: [
            choice('line-chart', 'People follow growth or decline.', 'Люди стежать за зростанням чи спадом.'),
            choice('live-chart', 'New values arrive while people watch.', 'Нові значення надходять, поки люди дивляться.'),
            choice('area-chart', 'The total matters as much as its parts.', 'Загальна сума важлива так само, як її частини.'),
            choice('combo-chart', 'Two different measures belong together, such as visits and a percentage.', 'Два різні показники пов’язані, наприклад відвідування й відсоток.'),
          ],
        },
      },
      {
        id: 'groups',
        label: text('How groups compare', 'Як співвідносяться групи'),
        hint: text('Students by faculty, results by campus', 'Студенти за факультетами, результати за кампусами'),
        next: {
          choices: [
            choice('bar-chart', 'People compare sizes.', 'Люди порівнюють величини.'),
            choice('radar-chart', 'Two or three profiles are compared in several criteria with one scale.', 'Два-три профілі порівнюють за кількома критеріями з однією шкалою.'),
            choice('small-multiples', 'Each group needs its own small chart on the same scale.', 'Кожній групі потрібен власний малий графік на спільній шкалі.'),
          ],
        },
      },
      {
        id: 'parts',
        label: text('Parts of one whole', 'Частини одного цілого'),
        hint: text('A budget by area, students by level', 'Бюджет за напрямами, студенти за рівнями'),
        next: {
          choices: [
            choice('donut-chart', 'Two to six parts make one whole.', 'Від двох до шести частин складають ціле.'),
            choice('treemap', 'Many parts in groups make one whole.', 'Багато частин у групах складають ціле.'),
            choice('sunburst-chart', 'The parts have parts of their own, in two or more levels.', 'Частини мають власні складові, на двох або більше рівнях.'),
          ],
        },
      },
      {
        id: 'steps',
        label: text('The way from step to step', 'Шлях від кроку до кроку'),
        hint: text('Steps of an admission, money from source to purpose', 'Кроки вступу, гроші від джерела до мети'),
        next: {
          choices: [
            choice('funnel-chart', 'Fewer people reach each next step.', 'До кожного наступного кроку доходить менше людей.'),
            choice('sankey-chart', 'The whole splits and joins on its way from one place to another.', 'Ціле розділяється і сходиться на шляху від одного місця до іншого.'),
          ],
        },
      },
      {
        id: 'range',
        label: text('A price with its range', 'Ціна та її діапазон'),
        hint: text('A share or a currency for each day', 'Акція або валюта за кожен день'),
        next: {
          choices: [
            choice('candlestick-chart', 'Each period has an opening, highest, lowest, and closing value, such as a price.', 'Кожен період має значення відкриття, максимум, мінімум і закриття, наприклад ціна.'),
          ],
        },
      },
      {
        id: 'pattern',
        label: text('A pattern in many values', 'Закономірність у багатьох значеннях'),
        hint: text('Exam scores, study time and grades, busy hours', 'Бали за іспит, час навчання й оцінки, завантажені години'),
        next: {
          choices: [
            choice('histogram', 'You want to see how single values are spread.', 'Треба побачити, як розподілені окремі значення.'),
            choice('scatter-chart', 'You look for a link between two numbers.', 'Ви шукаєте зв’язок між двома числами.'),
            choice('heatmap', 'There are two directions, such as days and hours.', 'Є два напрямки, наприклад дні й години.'),
            choice('calendar-heatmap', 'There is a value for every day of several months.', 'Є значення за кожен день протягом кількох місяців.'),
          ],
        },
      },
      {
        id: 'explore',
        label: text('A part of a long period', 'Частина довгого періоду'),
        hint: text('One week out of three years', 'Один тиждень із трьох років'),
        next: {
          choices: [
            choice('interactive-chart', 'People zoom in or save the data.', 'Люди наближають потрібне або зберігають дані.'),
          ],
        },
      },
    ],
  },

  content: {
    prompt: text('What kind of content is it?', 'Який це вміст?'),
    options: [
      {
        id: 'people',
        label: text('A person', 'Людина'),
        hint: text('A teacher, the author of a message', 'Викладач, автор повідомлення'),
        next: {
          choices: [
            choice('user', 'The name should be visible.', 'Ім’я має бути видно.'),
            choice('avatar', 'There is room only for a photo or initials.', 'Місця вистачає лише для фото чи ініціалів.'),
          ],
        },
      },
      {
        id: 'status',
        label: text('A short label or a count', 'Коротка мітка або кількість'),
        hint: text('Published, New, 4 unread', 'Опубліковано, Нове, 4 непрочитані'),
        next: {
          choices: [
            choice('chip', 'It is a status or a property in one or two words.', 'Це стан або властивість одним-двома словами.'),
            choice('tag', 'People can remove the label, for example a filter.', 'Мітку можна прибрати, наприклад фільтр.'),
            choice('badge', 'It is a number on the corner of a button or a photo.', 'Це число в куті кнопки чи фото.'),
            choice('status-dot', 'A person or a service is online, busy or away.', 'Людина або сервіс у мережі, зайняті чи недоступні.'),
          ],
        },
      },
      {
        id: 'picture',
        label: text('Pictures', 'Зображення'),
        hint: text('A cover, a gallery, news', 'Обкладинка, галерея, новини'),
        next: {
          choices: [
            choice('image', 'It is one picture.', 'Це одне зображення.'),
            choice('carousel', 'People look through several slides, and may miss some of them.', 'Людина гортає кілька слайдів і може щось пропустити.'),
            choice('image-gallery', 'People open small pictures to see them large.', 'Людина відкриває малі зображення, щоб роздивитися їх.'),
            choice('image-compare', 'The same place is shown before and after.', 'Те саме місце показано до і після.'),
          ],
        },
      },
      {
        id: 'media',
        label: text('Video or sound', 'Відео або звук'),
        hint: text('A recorded lecture, a podcast', 'Запис лекції, подкаст'),
        next: {
          choices: [
            choice('video-player', 'There is something to watch.', 'Є що дивитися.'),
            choice('audio-player', 'It is enough to listen.', 'Досить слухати.'),
          ],
          tip: text('Add captions or a transcript, so that everybody can follow.', 'Додайте субтитри або текст запису, щоб зрозуміли всі.'),
        },
      },
      {
        id: 'text',
        label: text('Text on the page', 'Текст на сторінці'),
        hint: text('A heading, a paragraph, a long description', 'Заголовок, абзац, довгий опис'),
        next: {
          choices: [
            choice('text', 'It is an ordinary paragraph.', 'Це звичайний абзац.'),
            choice('heading', 'It names a part of the page.', 'Це назва частини сторінки.'),
            choice('expandable-text', 'It is long, and most people need only the beginning.', 'Він довгий, і більшості досить початку.'),
            choice('watermark', 'People should see whose copy it is. It does not stop copying.', 'Має бути видно, чия це копія. Копіювання це не зупинить.'),
          ],
        },
      },
      {
        id: 'document',
        label: text('A document or changes in a text', 'Документ або зміни в тексті'),
        hint: text('A PDF, two versions of the rules', 'PDF, дві редакції правил'),
        next: {
          choices: [
            choice('file-viewer', 'People read a file without leaving the page.', 'Людина читає файл, не залишаючи сторінку.'),
            choice('diff-viewer', 'People look for differences between two texts.', 'Людина шукає відмінності між двома текстами.'),
            choice('markdown-viewer', 'The text was written in Markdown, also by users.', 'Текст написано в Markdown, зокрема користувачами.'),
            choice('formula-viewer', 'It is a mathematical formula.', 'Це математична формула.'),
          ],
        },
      },
      {
        id: 'code',
        label: text('Code or keys', 'Код або клавіші'),
        hint: text('A command, a name of a setting, Ctrl+K', 'Команда, назва параметра, Ctrl+K'),
        next: {
          choices: [
            choice('snippet', 'People will copy it.', 'Його копіюватимуть.'),
            choice('code', 'It is a short name inside a sentence.', 'Це коротка назва всередині речення.'),
            choice('kbd', 'It is a key that people press.', 'Це клавіша, яку натискають.'),
            choice('code-block', 'It is a longer example with several lines.', 'Це довший приклад на кілька рядків.'),
          ],
        },
      },
      {
        id: 'chat',
        label: text('A conversation', 'Розмова'),
        hint: text('A chat with a teacher or an assistant', 'Чат із викладачем чи помічником'),
        next: {
          choices: [
            choice('chat-message', 'Messages follow each other and have authors.', 'Повідомлення йдуть одне за одним і мають авторів.'),
            choice('reaction-bar', 'People answer a message with one emoji.', 'Людина відповідає на повідомлення одним емодзі.'),
            choice('comment-thread', 'People discuss a document and settle questions.', 'Люди обговорюють документ і закривають питання.'),
          ],
        },
      },
    ],
  },

  feedback: {
    prompt: text('What do you need to tell people?', 'Що треба повідомити?'),
    options: [
      {
        id: 'done',
        label: text('It worked', 'Усе вдалося'),
        hint: text('Saved, sent, deleted', 'Збережено, надіслано, видалено'),
        next: {
          choices: [
            choice('toast', 'It is a short message that people may miss.', 'Це коротке повідомлення, яке можна й пропустити.'),
            choice('alert', 'People need the message later, such as an application number.', 'Повідомлення знадобиться пізніше, наприклад номер заяви.'),
            choice('result-page', 'A long task ended, and the whole page tells what is next.', 'Довга справа завершилася, і вся сторінка каже, що далі.'),
            choice('unsaved-changes-bar', 'A long form has changes that are not saved yet.', 'У довгій формі є ще не збережені зміни.'),
          ],
        },
      },
      {
        id: 'problem',
        label: text('Something is wrong or needs attention', 'Щось не так або потрібна увага'),
        hint: text('Not saved, a deadline, planned work on the site', 'Не збережено, термін, планові роботи на сайті'),
        next: {
          choices: [
            choice('alert', 'It is about this part of the page.', 'Це стосується цієї частини сторінки.'),
            choice('banner', 'It is important for everyone on the site.', 'Це важливо для всіх на сайті.'),
            choice('error-page', 'The whole page cannot open.', 'Не відкривається вся сторінка.'),
            choice('connection-bar', 'The device or your server lost the connection.', 'Пристрій або ваш сервер втратив зв’язок.'),
          ],
          tip: text('Say what happened and what to do next. Show errors of a field next to that field.', 'Напишіть, що сталося і що робити далі. Помилку поля показуйте біля самого поля.'),
        },
      },
      {
        id: 'wait',
        label: text('Please wait', 'Треба зачекати'),
        hint: text('Loading, uploading, preparing', 'Завантаження, надсилання, підготовка'),
        next: {
          choices: [
            choice('spinner', 'The wait is short, and its length is unknown.', 'Чекати недовго, а скільки саме — невідомо.'),
            choice('progress', 'You know how much is done.', 'Відомо, скільки вже виконано.'),
            choice('skeleton', 'You know what the content will look like.', 'Відомо, який вигляд матиме вміст.'),
            choice('navigation-progress', 'The next page is opening.', 'Відкривається наступна сторінка.'),
          ],
        },
      },
      {
        id: 'news',
        label: text('Something new happened to this person', 'У цієї людини сталося щось нове'),
        hint: text('A comment, a grade, an invitation', 'Коментар, оцінка, запрошення'),
        next: {
          choices: [
            choice('notification-center', 'People come back to the list later and mark messages as read.', 'Людина повертається до списку пізніше й позначає прочитане.'),
          ],
        },
      },
      {
        id: 'empty',
        label: text('There is nothing here', 'Тут нічого немає'),
        hint: text('No courses yet, no results', 'Ще немає курсів, немає результатів'),
        next: {
          choices: [
            choice('empty-state', 'People should learn why it is empty and what to do.', 'Треба пояснити, чому тут порожньо і що робити.'),
          ],
        },
      },
    ],
  },

  overlay: {
    prompt: text('What appears on top of the page?', 'Що з’явиться поверх сторінки?'),
    options: [
      {
        id: 'confirm',
        label: text('A question before something dangerous', 'Запитання перед небезпечною дією'),
        hint: text('Delete a course, leave without saving', 'Видалити курс, вийти без збереження'),
        next: {
          choices: [
            choice('alert-dialog', 'People must answer before they continue.', 'Людина має відповісти, перш ніж продовжити.'),
            choice('confirm-popover', 'The loss is small, and the question fits next to the button.', 'Втрата невелика, а запитання вміщується біля кнопки.'),
          ],
          tip: text('Repeat the action on the button: “Delete the course”, not “Yes”.', 'Повторіть дію на кнопці: «Видалити курс», а не «Так».'),
        },
      },
      {
        id: 'task',
        label: text('A short task or details', 'Коротке завдання чи подробиці'),
        hint: text('Rename, filter, look at a record', 'Перейменувати, відфільтрувати, переглянути запис'),
        next: {
          choices: [
            choice('modal', 'People finish one task and return to the page.', 'Людина виконує одне завдання й повертається на сторінку.'),
            choice('drawer', 'There is more content, such as filters or a long record.', 'Вмісту більше, наприклад фільтри чи довгий запис.'),
          ],
        },
      },
      {
        id: 'panel',
        label: text('A small panel next to a button', 'Невелика панель біля кнопки'),
        hint: text('Two filters, a short explanation with a link', 'Два фільтри, коротке пояснення з посиланням'),
        next: {
          choices: [
            choice('popover', 'The panel has fields, links or buttons.', 'У панелі є поля, посилання чи кнопки.'),
            choice('dropdown', 'The panel is only a list of actions.', 'Панель — це лише список дій.'),
          ],
        },
      },
      {
        id: 'hint',
        label: text('A few words about a button', 'Кілька слів про кнопку'),
        hint: text('What an icon means', 'Що означає іконка'),
        next: {
          choices: [
            choice('tooltip', 'The text is short, and people can work without it.', 'Текст короткий, і без нього можна обійтися.'),
            choice('popover', 'The text is important or has a link.', 'Текст важливий або містить посилання.'),
            choice('hover-card', 'It is a link to a person or a page, and a short preview saves a visit.', 'Це посилання на людину чи сторінку, і короткий огляд заощадить перехід.'),
          ],
        },
      },
      {
        id: 'learn',
        label: text('An introduction to something new', 'Знайомство з чимось новим'),
        hint: text('A new button, the first visit', 'Нова кнопка, перше відвідування'),
        next: {
          choices: [
            choice('feature-hint', 'You explain one new control.', 'Ви пояснюєте один новий елемент.'),
            choice('product-tour', 'You explain several controls, one after another.', 'Ви по черзі пояснюєте кілька елементів.'),
            choice('help-panel', 'People look for an answer while they work on the page.', 'Людина шукає відповідь, не залишаючи сторінку.'),
          ],
        },
      },
      {
        id: 'site',
        label: text('A message from the site itself', 'Повідомлення від самого сайту'),
        hint: text('Cookies, a session that ends soon', 'Файли кукі, сеанс, що скоро закінчиться'),
        next: {
          choices: [
            choice('cookie-consent', 'You ask before you store optional cookies.', 'Ви питаєте, перш ніж зберегти необов’язкові файли кукі.'),
            choice('session-warning', 'People will be signed out soon and may lose their work.', 'Людину скоро виведе з системи, і вона може втратити роботу.'),
          ],
        },
      },
      {
        id: 'command',
        label: text('A search over all commands and pages', 'Пошук серед усіх команд і сторінок'),
        hint: text('Opened with Ctrl+K', 'Відкривається через Ctrl+K'),
        next: {
          choices: [
            choice('command-palette', 'People use the app often and prefer the keyboard.', 'Люди часто працюють у застосунку й люблять клавіатуру.'),
            choice('shortcut-sheet', 'People only want to look up which keys exist.', 'Людині треба лише подивитися, які є сполучення клавіш.'),
          ],
          tip: text('Add a visible button too: there are no shortcuts on a phone.', 'Додайте ще й видиму кнопку: на телефоні немає сполучень клавіш.'),
        },
      },
    ],
  },

  navigation: {
    prompt: text('Where do people move?', 'Куди переходить людина?'),
    options: [
      {
        id: 'site',
        label: text('Between the main pages', 'Між головними сторінками'),
        hint: text('Courses, reports, settings', 'Курси, звіти, налаштування'),
        next: {
          choices: [
            choice('navbar', 'There are up to about six main links.', 'Головних посилань приблизно до шести.'),
            choice('sidebar-nav', 'There are many links, and they form groups.', 'Посилань багато, і вони об’єднані в групи.'),
            choice('mega-menu', 'A large public site has many links under each main one.', 'На великому сайті під кожним головним посиланням є багато інших.'),
            choice('bottom-nav', 'People use a phone and move between three to five pages.', 'Людина користується телефоном і переходить між трьома–п’ятьма сторінками.'),
          ],
        },
      },
      {
        id: 'parts',
        label: text('Between parts of one page', 'Між частинами однієї сторінки'),
        hint: text('Overview and grades, main and extra settings', 'Огляд і оцінки, основні й додаткові налаштування'),
        next: {
          choices: [
            choice('tabs', 'People need one part at a time.', 'За раз потрібна лише одна частина.'),
            choice('accordion', 'People look through titles and open what they need.', 'Людина переглядає заголовки й відкриває потрібне.'),
            choice('table-of-contents', 'The whole text is on one long page.', 'Увесь текст розміщений на одній довгій сторінці.'),
            choice('tab-bar', 'People open, close and move the parts themselves.', 'Людина сама відкриває, закриває й переставляє частини.'),
          ],
        },
      },
      {
        id: 'questions',
        label: text('Through questions and answers', 'Між запитаннями й відповідями'),
        hint: text('Frequently asked questions', 'Поширені запитання'),
        next: {
          choices: [
            choice('accordion', 'Answers are longer than a line or two.', 'Відповіді довші за один-два рядки.'),
          ],
        },
      },
      {
        id: 'steps',
        label: text('Through steps in a fixed order', 'Кроками в чіткому порядку'),
        hint: text('Details, payment, confirmation', 'Дані, оплата, підтвердження'),
        next: {
          choices: [
            choice('stepper', 'There are three to six steps.', 'Кроків від трьох до шести.'),
          ],
        },
      },
      {
        id: 'results',
        label: text('Through a long list of results', 'Довгим списком результатів'),
        hint: text('Page 3 of 12', 'Сторінка 3 із 12'),
        next: {
          choices: [
            choice('pagination', 'The list is split into pages.', 'Список поділено на сторінки.'),
            choice('scroll-area', 'The list is not long and scrolls inside its own area.', 'Список невеликий і прокручується у власній області.'),
          ],
        },
      },
      {
        id: 'up',
        label: text('Back to a higher level', 'Назад, на вищий рівень'),
        hint: text('Courses, Science, Algorithms', 'Курси, Природничі науки, Алгоритми'),
        next: {
          choices: [
            choice('breadcrumb', 'The site has three or more levels.', 'На сайті три рівні або більше.'),
          ],
        },
      },
      {
        id: 'accounts',
        label: text('Between organizations or accounts', 'Між організаціями чи акаунтами'),
        hint: text('Two faculties, a work and a personal account', 'Два факультети, робочий і особистий акаунти'),
        next: {
          choices: [
            choice('account-switcher', 'One person works in several places.', 'Одна людина працює в кількох місцях.'),
          ],
        },
      },
    ],
  },

  layout: {
    prompt: text('What do you want to arrange?', 'Що треба розташувати?'),
    options: [
      {
        id: 'page',
        label: text('The main parts of a page', 'Головні частини сторінки'),
        hint: text('Header, side menu, title and buttons', 'Шапка, бічне меню, заголовок і кнопки'),
        next: {
          choices: [
            choice('app-frame', 'You need a header, a side menu and the content together.', 'Потрібні разом шапка, бічне меню та вміст.'),
            choice('page-header', 'You need only the title of the page with its buttons.', 'Потрібен лише заголовок сторінки з кнопками.'),
            choice('auto-hide-header', 'On a long page the header should give its room to the text.', 'На довгій сторінці шапка має поступатися місцем тексту.'),
          ],
        },
      },
      {
        id: 'items',
        label: text('Several items next to each other', 'Кілька елементів поруч'),
        hint: text('Buttons in a row, cards in columns', 'Кнопки в ряд, картки в колонках'),
        next: {
          choices: [
            choice('stack', 'The items stand in one row or one column.', 'Елементи стоять в один ряд або в один стовпець.'),
            choice('grid', 'The items fill both rows and columns.', 'Елементи заповнюють і рядки, і колонки.'),
            choice('masonry', 'Cards of different height should leave no holes.', 'Картки різної висоти не мають лишати порожнин.'),
            choice('overflow-list', 'What does not fit should move into a menu.', 'Те, що не вміщається, має перейти в меню.'),
          ],
        },
      },
      {
        id: 'width',
        label: text('Width and proportions', 'Ширину та пропорції'),
        hint: text('Text should not stretch on a wide screen', 'Текст не має розтягуватися на широкому екрані'),
        next: {
          choices: [
            choice('container', 'The content should stay in the centre.', 'Вміст має стояти по центру.'),
            choice('aspect-ratio', 'A picture or a video must keep its shape while it loads.', 'Зображення чи відео має зберігати пропорції під час завантаження.'),
          ],
        },
      },
      {
        id: 'separate',
        label: text('Space between two parts', 'Відстань між двома частинами'),
        hint: text('Different topics on one page', 'Різні теми на одній сторінці'),
        next: {
          choices: [
            choice('divider', 'The parts are about different topics.', 'Частини присвячені різним темам.'),
            choice('spacer', 'One place needs more space than the others.', 'В одному місці потрібен більший відступ.'),
          ],
        },
      },
      {
        id: 'group',
        label: text('Things that belong together', 'Пов’язані речі разом'),
        hint: text('A title, text and a button', 'Заголовок, текст і кнопка'),
        next: {
          choices: [
            choice('card', 'The group should look like one object.', 'Група має виглядати як один об’єкт.'),
            choice('split-tabs', 'Two parts are used together, but a phone has room for only one.', 'Двома частинами користуються разом, але на телефоні вміщається лише одна.'),
            choice('splitter', 'People decide themselves how wide each of two parts is.', 'Людина сама вирішує, яка ширина у двох частин.'),
          ],
        },
      },
      {
        id: 'scroll',
        label: text('A lot of content in a small area', 'Багато вмісту в невеликій області'),
        hint: text('A list of courses beside a form', 'Список курсів поруч із формою'),
        next: {
          choices: [
            choice('scroll-area', 'The area scrolls and shows that there is more.', 'Область прокручується й показує, що є ще вміст.'),
            choice('sticky-section', 'A title or a total must stay visible while people scroll.', 'Заголовок або підсумок має лишатися на виду під час прокручування.'),
            choice('snap-row', 'Cards stand in one row, and people move from one to the next.', 'Картки стоять в один ряд, і людина переходить від однієї до іншої.'),
          ],
        },
      },
      {
        id: 'hide',
        label: text('Something only for some people', 'Щось лише для декого'),
        hint: text('A short text in a narrow place, words for a screen reader', 'Короткий текст у вузькому місці, слова для програми зчитування з екрана'),
        next: {
          choices: [
            choice('container-visibility', 'It depends on how much room there is.', 'Це залежить від того, скільки є місця.'),
            choice('visually-hidden', 'Only people who listen to the page need it.', 'Це потрібно лише тим, хто слухає сторінку.'),
          ],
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

/** Follows the answers from the first question. An answer that does not fit ends the walk at its question. */
export function evaluateWizard(answers: readonly WizardStepRecord[]): WizardState {
  let questionId = ROOT_QUESTION_ID
  const history: WizardStepRecord[] = []
  for (const answer of answers) {
    const option = answer.questionId === questionId
      ? DECISION_QUESTIONS[questionId]!.options.find(item => item.id === answer.optionId)
      : undefined
    if (!option) break
    history.push({ questionId, optionId: option.id })
    if (typeof option.next !== 'string') return { history, currentQuestionId: null, recommendation: option.next }
    questionId = option.next
  }
  return { history, currentQuestionId: questionId, recommendation: null }
}

/** Joins the choices with the catalog. */
export function resolveChoices(recommendation: DecisionRecommendation, entries: readonly ComponentEntry[]): ResolvedChoice[] {
  return recommendation.choices.flatMap(({ slug, when }) => {
    const entry = entries.find(item => item.slug === slug)
    return entry ? [{ entry, when }] : []
  })
}

export function pickText(value: BilingualText, locale: Locale): string {
  return locale === 'uk' ? value.uk : value.en
}
