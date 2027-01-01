import {
  createFilter,
  definePartialLocale,
  getCollator,
  getDateFormatter,
  getListFormatter,
  getNumberFormatter,
  getRelativeTimeFormatter,
  type LocaleDictionary,
  type MessageKey,
  type PluralMessage,
} from '@umstack/core'
import { en } from '@umstack/core/locales/en'
import { uk } from '@umstack/core/locales/uk'
import { pl } from '@umstack/core/locales/pl'
import { de } from '@umstack/core/locales/de'
import type { UmLocale } from '@umstack/web'
import { fr } from '../locales/fr'
import { es } from '../locales/es'
import { ar } from '../locales/ar'
import { getActiveDemoI18n, getContentLocale, getLocaleDirection, subscribeLocale } from '../i18n'
import { createIconElement, iconChevronLeft } from '@umstack/icons'
import { clear, el } from '../ui'
import { docsPageTitle } from '../docs-pages'
import { normalizeSearchText } from '../shell-search'
import './localization.css'

const SAMPLE_DATE = new Date(Date.UTC(2026, 2, 15, 14, 30))
const SAMPLE_NUMBER = 12345.67
const SAMPLE_LIST = ['Kyiv', 'Lviv', 'Odesa']
const SAMPLE_SORT = ['zebra', 'apple', 'Їжак', 'Єнот', 'Äpfel', 'Apfel', 'Ґалаґан']

const SEARCH_WORDS = ['Apfel', 'Äpfel', 'Café', 'Єнот', 'Ґалаґан', 'Їжак', 'Łódź', 'Mañana', 'Straße', 'Übung', 'Zebra', 'أرنب', 'تفاح', 'قهوة']

/** A language that neither the library nor the playground has. */
const italian = definePartialLocale('it', {
  'pagination.label': 'Paginazione',
  'pagination.previous': 'Pagina precedente',
  'pagination.next': 'Pagina successiva',
  'pagination.page': 'Pagina {page}',
  'numberInput.increase': 'Aumenta valore',
  'numberInput.decrease': 'Riduci valore',
})

const SLAVIC_CODES = new Set(['uk', 'pl'])
const ARABIC_CODES = new Set(['ar'])
const ARABIC_FORMS: readonly (keyof PluralMessage)[] = ['zero', 'one', 'two', 'few', 'many', 'other']
const SLAVIC_FORMS: readonly (keyof PluralMessage)[] = ['one', 'few', 'many', 'other']
const BASE_FORMS: readonly (keyof PluralMessage)[] = ['one', 'other']

const CATALOG_LOCALES: readonly {
  readonly code: string
  readonly name: string
  readonly pack: LocaleDictionary
  readonly source: 'built-in' | 'app'
  readonly nativeChecked: boolean
}[] = [
  { code: 'en', name: 'English', pack: en, source: 'built-in', nativeChecked: true },
  { code: 'uk', name: 'Українська', pack: uk, source: 'built-in', nativeChecked: true },
  { code: 'pl', name: 'Polski', pack: pl, source: 'built-in', nativeChecked: false },
  { code: 'de', name: 'Deutsch', pack: de, source: 'built-in', nativeChecked: false },
  { code: 'fr', name: 'Français', pack: fr, source: 'app', nativeChecked: false },
  { code: 'es', name: 'Español', pack: es, source: 'app', nativeChecked: false },
  { code: 'ar', name: 'العربية', pack: ar, source: 'app', nativeChecked: false },
]

const copyEn = {
  back: 'Back to components',
  intro: 'Built-in localization catalog, live format & direction preview, and setup guides for every umstack adapter. Built-in packs (@umstack/core/locales/{en,uk,pl,de}) ship with the library; French, Spanish, and Arabic are added by the playground through the public defineLocale() API.',
  demoTitle: 'Live language & format preview',
  demoIntro: 'Change the playground language menu in the top bar to switch built-in texts, dates, numbers, sorting, first day of the week, and RTL direction live across all components and framework demos.',
  activeLanguage: 'Active playground language',
  sourceBuiltIn: 'Built-in library pack',
  sourceApp: 'App-supplied via defineLocale()',
  direction: 'Direction',
  date: 'Date (medium)',
  number: 'Number',
  list: 'List',
  relativeTime: 'Relative time',
  collator: 'Sorted words',
  filter: 'Search filter (Cafe / Café)',
  plurals: 'Plural forms (0 / 1 / 2 / 5 / 11 / 21)',
  widgetsHeading: 'Connected components',
  openModal: 'Open modal',
  modalTitle: 'Localized dialog',
  modalBody: 'Inspect the close button aria-label and RTL direction in top-layer overlays.',
  catalogTitle: 'Component text catalog (from source)',
  catalogIntro: 'Every typed key in LocalizedMessages across the 4 built-in packs (en, uk, pl, de) and the 3 playground app-supplied packs (fr, es, ar). Polish, German, French, Spanish, and Arabic translations are marked as not checked by a native speaker.',
  totalKeys: 'Total keys',
  searchPlaceholder: 'Filter by key or text…',
  allComponents: 'All components',
  gapsOnly: 'Show gaps only',
  keyColumn: 'Key',
  missing: 'Missing',
  incompletePlurals: 'Missing plural forms',
  showing: (shown: number, total: number) => `Showing ${shown} of ${total} keys`,
  complete: 'Complete',
  gapsCount: (n: number) => `${n} gaps`,
  unreviewedNote: 'Not checked by a native speaker',
  guidesTitle: 'Guides',
  guide1Title: '01 / Set the language',
  guide1Body: 'Wrap your app (or any subtree) in the adapter provider and pass the language packs you use. Providers can be nested and changed live at runtime. Without a provider, components follow the nearest lang attribute on the page and then navigator.language without SSR hydration mismatches.',
  guide2Title: '02 / Add a language',
  guide2Body: 'Use defineLocale() for a complete, compile-checked language pack (missing keys are TypeScript errors) or definePartialLocale() for partial translations where omitted keys fall back to English. Ukrainian, Polish, and Arabic support all their Intl.PluralRules forms. The playground registers fr, es, and ar this way.',
  guide3Title: '03 / Replace a text',
  guide3Body: 'Priority order is always: component text prop → app messages override on the provider → built-in / loaded language pack → English fallback. Pass messages on any provider to replace individual keys across its subtree.',
  guide4Title: '04 / Server rendering (SSR)',
  guide4Body: 'Localization state never uses a mutable module global. Concurrent server requests render in complete isolation by passing each request’s locale and dictionaries to the provider. Pass wrapper={false} when rendering around <html>, and omit providers safely: no-provider mode matches "en"/"ltr" on the server and hydrates cleanly before syncing browser language.',
  guide5Title: '05 / Bundle size',
  guide5Body: 'Each built-in language lives at its own subpath export (@umstack/core/locales/en, /uk, /pl, /de). Importing a component never loads any language pack; your app ships only the locales you explicitly import — no bundler plugin required.',
  guide6Title: '06 / Change the language',
  guide6Body: 'Keep the language in your own state and pass it to the provider. Every component below changes its texts, formats and direction at once, and keeps what the user typed, selected or opened. Save the choice yourself: the library does not write to storage or to the address.',
  guide7Title: '07 / Numbers, dates and plurals',
  guide7Body: 'The formatter hooks use the language of the nearest provider and keep one Intl formatter per language and options. Use plural forms for every text with a count: Ukrainian and Polish need one, few, many and other, and Arabic needs all six forms.',
  guide8Title: '08 / Search and sort',
  guide8Body: 'useCollator sorts by the alphabet of the language. useFilter compares without case and accents, so “cafe” finds “Café” and “strasse” finds “Straße”. Do not use toLowerCase() and includes() for words that people read.',
  guide9Title: '09 / Right to left',
  guide9Body: 'Arabic, Hebrew, Persian and Urdu turn the subtree right to left, with windows, menus and arrow keys. In your own CSS write margin-inline-start and inset-inline-end instead of left and right. Set direction on the provider only when it must differ from the language, and dir="ltr" on code, phone numbers and formulas.',
  guide10Title: '10 / For AI agents',
  guide10Body: 'Give these rules to a coding agent. The same rules are in the umstack-components skill, and the MCP server returns this component as “locale”.',
  searchHeading: 'Search and sort by language',
  searchLabel: 'Search words',
  searchHint: 'Try “cafe”, “lodz” or “strasse”. The order follows the alphabet of the active language.',
  searchEmpty: 'No words found.',
  ownHeading: 'Your own language: Italian',
  ownBody: 'This block has a small Italian pack from definePartialLocale() in a nested provider. Hover the arrows to read the names. Texts that the pack does not have stay in English.',
  dateLabel: 'Date',
  amountLabel: 'Amount',
} as const

const copyUk = {
  back: 'До компонентів',
  intro: 'Каталог усіх вбудованих текстів бібліотеки, інтерактивне демо форматів і напрямку письма та посібники для кожного адаптера umstack. Бібліотека постачає словники @umstack/core/locales/{en,uk,pl,de}, а французьку, іспанську й арабську додає сам майданчик через публічний API defineLocale().',
  demoTitle: 'Інтерактивна перевірка мови та форматів',
  demoIntro: 'Змінюйте мову в меню у верхній панелі майданчика — тексти, дати, числа, сортування, перший день тижня та напрямок RTL оновлюються наживо в усіх компонентах і фреймворках.',
  activeLanguage: 'Активна мова майданчика',
  sourceBuiltIn: 'Вбудований словник бібліотеки',
  sourceApp: 'Додано застосунком через defineLocale()',
  direction: 'Напрямок',
  date: 'Дата (середній формат)',
  number: 'Число',
  list: 'Список',
  relativeTime: 'Відносний час',
  collator: 'Сортування слів',
  filter: 'Фільтр пошуку (Cafe / Café)',
  plurals: 'Форми множини (0 / 1 / 2 / 5 / 11 / 21)',
  widgetsHeading: 'Підключені компоненти',
  openModal: 'Відкрити модальне вікно',
  modalTitle: 'Локалізований діалог',
  modalBody: 'Перевірте aria-label кнопки закриття та напрямок RTL в оверлеях верхнього шару.',
  catalogTitle: 'Каталог текстів компонентів (із вихідного коду)',
  catalogIntro: 'Усі типізовані ключі LocalizedMessages у 4 вбудованих словниках (en, uk, pl, de) та 3 словниках застосунку (fr, es, ar). Польський, німецький, французький, іспанський і арабський переклади ще не перевірені носієм мови.',
  totalKeys: 'Усього ключів',
  searchPlaceholder: 'Фільтр за ключем або текстом…',
  allComponents: 'Усі компоненти',
  gapsOnly: 'Лише пропуски',
  keyColumn: 'Ключ',
  missing: 'Відсутнє',
  incompletePlurals: 'Неповна множина',
  showing: (shown: number, total: number) => `Показано ${shown} із ${total} ключів`,
  complete: 'Повний',
  gapsCount: (n: number) => `Пропусків: ${n}`,
  unreviewedNote: 'Не перевірено носієм мови',
  guidesTitle: 'Посібники',
  guide1Title: '01 / Як задати мову',
  guide1Body: 'Обгорніть застосунок або його частину провайдером вашого адаптера та передайте потрібні словники. Провайдери можна вкладати й змінювати наживо. Без провайдера компоненти беруть найближчий атрибут lang на сторінці, а далі navigator.language — без розбіжностей гідратації під час SSR.',
  guide2Title: '02 / Як додати нову мову',
  guide2Body: 'Використовуйте defineLocale() для повного словника з перевіркою ключів на етапі компіляції або definePartialLocale() для часткового перекладу з відкатом до англійської. Українська, польська й арабська підтримують усі свої форми Intl.PluralRules. Саме так майданчик підключає fr, es і ar.',
  guide3Title: '03 / Як замінити окремий текст',
  guide3Body: 'Пріоритет завжди такий: проп компонента → messages на провайдері застосунку → вбудований/завантажений словник → англійська. Передайте messages у провайдер, щоб змінити окремі ключі для всього піддерева.',
  guide4Title: '04 / Серверний рендеринг (SSR)',
  guide4Body: 'Локалізація не зберігає спільного глобального стану. Одночасні запити на сервері ізольовані, бо кожен запит передає власні locale і locales у провайдер. Використовуйте wrapper={false} навколо <html>; без провайдера сервер рендерить "en"/"ltr", а клієнт синхронізує мову браузера після гідратації.',
  guide5Title: '05 / Розмір бандлу',
  guide5Body: 'Кожна мова — це окремий підшлях експорту (@umstack/core/locales/en, /uk, /pl, /de). Імпорт компонента не тягне жодного словника; у бандл потрапляють лише явно імпортовані мови — без окремих плагінів для збирача.',
  guide6Title: '06 / Як змінити мову',
  guide6Body: 'Тримайте мову у власному стані й передавайте її провайдеру. Усі компоненти всередині одразу змінюють тексти, формати й напрямок і зберігають усе, що людина ввела, вибрала чи відкрила. Збережіть вибір самостійно: бібліотека не пише ні в сховище, ні в адресу.',
  guide7Title: '07 / Числа, дати й множина',
  guide7Body: 'Хуки форматування беруть мову найближчого провайдера й тримають один форматер Intl на кожну мову та набір параметрів. Для кожного тексту з кількістю давайте форми множини: українській і польській потрібні one, few, many та other, арабській — усі шість.',
  guide8Title: '08 / Пошук і сортування',
  guide8Body: 'useCollator сортує за абеткою мови. useFilter порівнює без урахування регістру й діакритики: «cafe» знаходить «Café», а «strasse» — «Straße». Не застосовуйте toLowerCase() та includes() до слів, які читають люди.',
  guide9Title: '09 / Письмо справа наліво',
  guide9Body: 'Арабська, іврит, перська й урду розвертають усю частину сторінки справа наліво разом із вікнами, меню та стрілками клавіатури. У власному CSS пишіть margin-inline-start та inset-inline-end замість left і right. Задавайте direction на провайдері лише тоді, коли він відрізняється від мови, а dir="ltr" — для коду, номерів телефонів і формул.',
  guide10Title: '10 / Для ШІ-агентів',
  guide10Body: 'Дайте ці правила агенту, який пише код. Вони ж є у навичці umstack-components, а сервер MCP повертає цей компонент за назвою «locale».',
  searchHeading: 'Пошук і сортування за мовою',
  searchLabel: 'Пошук слів',
  searchHint: 'Спробуйте «cafe», «lodz» або «strasse». Порядок відповідає абетці активної мови.',
  searchEmpty: 'Слів не знайдено.',
  ownHeading: 'Власна мова: італійська',
  ownBody: 'Цей блок має невеликий італійський словник із definePartialLocale() у вкладеному провайдері. Наведіть курсор на стрілки, щоб прочитати назви. Тексти, яких у словнику немає, лишаються англійськими.',
  dateLabel: 'Дата',
  amountLabel: 'Сума',
} as const

function copy() {
  return getContentLocale() === 'uk' ? copyUk : copyEn
}

export interface CatalogRow {
  readonly key: MessageKey
  readonly component: string
  readonly isPlural: boolean
  readonly cells: Record<string, { value: string | PluralMessage | undefined; gap: boolean; missingForms: string[] }>
  readonly hasGap: boolean
}

const AGENT_RULES = `# umstack localization rules
- Put one provider at the root: I18nProvider (React, Vue, Svelte, Solid, Remix), provideUmI18n (Angular), <um-locale> (Web Components).
- Built-in languages: en, uk, pl, de, each at @umstack/core/locales/<code>. Import only the languages the app ships.
- For another language use defineLocale (complete, checked by TypeScript) or definePartialLocale (missing texts stay English).
- Do not translate built-in texts with props. Use provider messages for one text everywhere, and a prop for one place.
- Format with useDateFormatter, useNumberFormatter, useListFormatter and useRelativeTimeFormatter, never with string concatenation.
- Give texts with a count every plural form of the language.
- Sort with useCollator and search with useFilter.
- Use logical CSS properties and test one page in Arabic.
- On a server pass the same locale and locales as in the browser. Do not read navigator.language while rendering.`

/** Build the complete localization matrix directly from the source dictionaries. */
export function buildLocalizationCatalog(): {
  rows: CatalogRow[]
  components: string[]
  stats: {
    code: string
    name: string
    source: 'built-in' | 'app'
    covered: number
    total: number
    gaps: number
    nativeChecked: boolean
  }[]
} {
  const keySet = new Set<MessageKey>()
  for (const loc of CATALOG_LOCALES) {
    for (const key of Object.keys(loc.pack.messages) as MessageKey[]) keySet.add(key)
  }
  const allKeys = [...keySet].sort()
  const components = [...new Set(allKeys.map(key => key.split('.')[0] ?? key))].sort()

  const rows: CatalogRow[] = allKeys.map(key => {
    const enValue = en.messages[key]
    const isPlural = typeof enValue === 'object' && enValue !== null
    const cells: CatalogRow['cells'] = {}
    let hasGap = false

    for (const loc of CATALOG_LOCALES) {
      const value = loc.pack.messages[key] as string | PluralMessage | undefined
      if (value === undefined || (typeof value === 'string' && !value.trim())) {
        cells[loc.code] = { value, gap: true, missingForms: [] }
        hasGap = true
      } else if (isPlural && typeof value === 'object') {
        const required = ARABIC_CODES.has(loc.code)
          ? ARABIC_FORMS
          : SLAVIC_CODES.has(loc.code)
            ? SLAVIC_FORMS
            : BASE_FORMS
        const missingForms = required.filter(form => !value[form]?.trim())
        const gap = missingForms.length > 0
        if (gap) hasGap = true
        cells[loc.code] = { value, gap, missingForms }
      } else {
        cells[loc.code] = { value, gap: false, missingForms: [] }
      }
    }

    return {
      key,
      component: key.split('.')[0] ?? key,
      isPlural,
      cells,
      hasGap,
    }
  })

  const stats = CATALOG_LOCALES.map(loc => {
    const gaps = rows.filter(row => row.cells[loc.code]?.gap).length
    return {
      code: loc.code,
      name: loc.name,
      source: loc.source,
      covered: rows.length - gaps,
      total: rows.length,
      gaps,
      nativeChecked: loc.nativeChecked,
    }
  })

  return { rows, components, stats }
}

function renderCellContent(
  cell: CatalogRow['cells'][string],
  langCode: string,
  c: ReturnType<typeof copy>,
): HTMLElement {
  const td = document.createElement('td')
  td.lang = langCode
  td.dir = langCode === 'ar' ? 'rtl' : 'ltr'
  if (cell.value === undefined || (typeof cell.value === 'string' && !cell.value.trim())) {
    td.append(el('span', { className: 'localization-badge localization-badge--gap' }, c.missing))
    return td
  }
  if (typeof cell.value === 'string') {
    td.textContent = cell.value
    return td
  }
  const list = el('ul', { className: 'localization-catalog__plural-list' })
  for (const [form, text] of Object.entries(cell.value)) {
    if (!text) continue
    list.append(el('li', null, el('span', { className: 'localization-catalog__plural-form' }, `${form}:`), text))
  }
  td.append(list)
  if (cell.missingForms.length) {
    td.append(
      el('span', { className: 'localization-badge localization-badge--gap' }, `${c.incompletePlurals}: ${cell.missingForms.join(', ')}`),
    )
  }
  return td
}

export function renderLocalizationPage(container: HTMLElement): () => void {
  clear(container)
  const c = copy()
  const { rows, components, stats } = buildLocalizationCatalog()

  const header = el(
    'header',
    { className: 'localization-page__header' },
    el(
      'a',
      { className: 'localization-page__back', href: '#' },
      createIconElement(iconChevronLeft, { size: 15, strokeWidth: 1.75 }),
      el('span', null, c.back),
    ),
    el('h1', null, docsPageTitle('localization')),
    el('p', { className: 'localization-page__intro' }, c.intro),
  )

  const statsGrid = el(
    'div',
    { className: 'localization-page__stats' },
    el('div', { className: 'localization-stat' },
      el('span', { className: 'localization-stat__label' }, c.totalKeys),
      el('span', { className: 'localization-stat__value' }, String(rows.length)),
      el('span', { className: 'localization-stat__sub' }, 'LocalizedMessages'),
    ),
    ...stats.map(item =>
      el('div', { className: 'localization-stat' },
        el('span', { className: 'localization-stat__label' }, `${item.code} · ${item.name}`),
        el('span', { className: 'localization-stat__value' }, `${Math.round((item.covered / Math.max(1, item.total)) * 100)}%`),
        el('span', { className: 'localization-stat__sub' },
          `${item.source === 'built-in' ? c.sourceBuiltIn : c.sourceApp} · ${
            item.gaps === 0
              ? (item.nativeChecked ? c.complete : `${c.complete} · ${c.unreviewedNote}`)
              : c.gapsCount(item.gaps)
          }`,
        ),
      ),
    ),
  )

  const localeScope = document.createElement('um-locale') as UmLocale
  const activeBadge = el('p', { className: 'localization-demo__note', role: 'status' })

  const dirOut = el('span', { className: 'localization-demo__card-value' })
  const dateOut = el('span', { className: 'localization-demo__card-value' })
  const numOut = el('span', { className: 'localization-demo__card-value' })
  const listOut = el('span', { className: 'localization-demo__card-value' })
  const relOut = el('span', { className: 'localization-demo__card-value' })
  const sortOut = el('span', { className: 'localization-demo__card-value' })
  const filterOut = el('span', { className: 'localization-demo__card-value' })
  const pluralOut = el('span', { className: 'localization-demo__card-value' })

  const formatGrid = el(
    'div',
    { className: 'localization-demo__grid' },
    el('div', { className: 'localization-demo__card' }, el('span', { className: 'localization-demo__card-label' }, c.direction), dirOut),
    el('div', { className: 'localization-demo__card' }, el('span', { className: 'localization-demo__card-label' }, c.date), dateOut),
    el('div', { className: 'localization-demo__card' }, el('span', { className: 'localization-demo__card-label' }, c.number), numOut),
    el('div', { className: 'localization-demo__card' }, el('span', { className: 'localization-demo__card-label' }, c.list), listOut),
    el('div', { className: 'localization-demo__card' }, el('span', { className: 'localization-demo__card-label' }, c.relativeTime), relOut),
    el('div', { className: 'localization-demo__card' }, el('span', { className: 'localization-demo__card-label' }, c.collator), sortOut),
    el('div', { className: 'localization-demo__card' }, el('span', { className: 'localization-demo__card-label' }, c.filter), filterOut),
    el('div', { className: 'localization-demo__card' }, el('span', { className: 'localization-demo__card-label' }, c.plurals), pluralOut),
  )

  const dateInput = document.createElement('um-date-input')
  dateInput.setAttribute('label', c.dateLabel)
  dateInput.setAttribute('value', '2026-03-15')
  dateInput.setAttribute('clearable', '')

  const numberInput = document.createElement('um-number-input')
  numberInput.setAttribute('label', c.amountLabel)
  numberInput.setAttribute('value', '12.5')
  numberInput.setAttribute('step', '0.5')

  const pagination = document.createElement('um-pagination')
  pagination.setAttribute('total', '8')
  pagination.setAttribute('page', '2')
  pagination.setAttribute('show-controls', '')

  const modal = document.createElement('um-modal') as HTMLElement & { showModal?: () => void }
  modal.append(
    el('div', { className: 'modal-header' }, c.modalTitle),
    el('div', { className: 'modal-body' }, c.modalBody),
  )
  const openModalBtn = el('button', {
    type: 'button',
    className: 'btn',
    'data-variant': 'bordered',
    'data-size': 'sm',
    onClick: () => modal.showModal?.(),
  }, c.openModal)

  const widgets = el('div', { className: 'localization-demo__widgets' }, dateInput, numberInput, pagination, openModalBtn, modal)

  const wordSearch = el('input', {
    type: 'search',
    className: 'localization-catalog__search',
    'aria-label': c.searchLabel,
    placeholder: c.searchLabel,
  }) as HTMLInputElement
  const wordList = el('p', { className: 'localization-demo__card-value', role: 'status' })
  const syncWords = () => {
    const { locale } = localeScope.context
    const filter = createFilter(locale)
    const found = SEARCH_WORDS.filter(word => filter.contains(word, wordSearch.value.trim())).sort(getCollator(locale).compare)
    wordList.textContent = found.length ? getListFormatter(locale, { type: 'unit' }).format(found) : c.searchEmpty
  }
  wordSearch.addEventListener('input', syncWords)

  const ownScope = document.createElement('um-locale') as UmLocale
  ownScope.locales = [italian]
  ownScope.lang = 'it'
  const ownPagination = pagination.cloneNode() as HTMLElement
  const ownNumber = numberInput.cloneNode() as HTMLElement
  ownNumber.setAttribute('label', 'Importo')
  ownScope.append(el('div', { className: 'localization-demo__widgets' }, ownPagination, ownNumber))

  const stage = el(
    'div',
    { className: 'localization-demo__stage' },
    formatGrid,
    el('h3', null, c.widgetsHeading), widgets,
    el('h3', null, c.searchHeading), el('p', null, c.searchHint), wordSearch, wordList,
    el('h3', null, c.ownHeading), el('p', null, c.ownBody), ownScope,
  )
  localeScope.append(stage)

  const syncDemo = () => {
    const demo = getActiveDemoI18n()
    localeScope.locales = demo.locales
    localeScope.setAttribute('lang', demo.locale)
    localeScope.setAttribute('dir', getLocaleDirection())
    const ctx = localeScope.context
    activeBadge.textContent = `${c.activeLanguage}: ${demo.locale} (${ctx.direction.toUpperCase()})`
    dirOut.textContent = `${ctx.locale} (${ctx.direction.toUpperCase()})`
    dateOut.textContent = getDateFormatter(ctx.locale, { dateStyle: 'medium', timeZone: 'UTC' }).format(SAMPLE_DATE)
    numOut.textContent = getNumberFormatter(ctx.locale, { maximumFractionDigits: 2 }).format(SAMPLE_NUMBER)
    listOut.textContent = getListFormatter(ctx.locale, { type: 'conjunction' }).format(SAMPLE_LIST)
    relOut.textContent = getRelativeTimeFormatter(ctx.locale, { numeric: 'auto' }).format(-1, 'day')
    sortOut.textContent = [...SAMPLE_SORT].sort(getCollator(ctx.locale).compare).join(', ')
    filterOut.textContent = String(createFilter(ctx.locale).contains('Café', 'cafe'))
    pluralOut.textContent = [0, 1, 2, 5, 11, 21]
      .map(count => ctx.t('autocomplete.results', { one: '{count} suggestion available.', other: '{count} suggestions available.' }, { count }))
      .join(' · ')
    syncWords()
  }

  const demoSection = el(
    'section',
    { className: 'localization-page__section' },
    el('h2', null, c.demoTitle),
    el('p', null, c.demoIntro),
    activeBadge,
    localeScope,
  )

  const searchInput = el('input', {
    type: 'search',
    className: 'localization-catalog__search',
    placeholder: c.searchPlaceholder,
    'aria-label': c.searchPlaceholder,
  }) as HTMLInputElement

  const componentSelect = el(
    'select',
    { className: 'localization-catalog__select', 'aria-label': c.allComponents },
    el('option', { value: '' }, c.allComponents),
    ...components.map(name => el('option', { value: name }, name)),
  ) as HTMLSelectElement

  const gapsCheckbox = el('input', { type: 'checkbox' }) as HTMLInputElement
  const countLine = el('p', { className: 'localization-catalog__count', role: 'status' })
  const tbody = document.createElement('tbody')

  const renderRows = () => {
    const query = normalizeSearchText(searchInput.value)
    const comp = componentSelect.value
    const onlyGaps = gapsCheckbox.checked
    const filtered = rows.filter(row => {
      if (comp && row.component !== comp) return false
      if (onlyGaps && !row.hasGap) return false
      if (!query) return true
      if (normalizeSearchText(row.key).includes(query)) return true
      return Object.values(row.cells).some(cell => {
        if (typeof cell.value === 'string') return normalizeSearchText(cell.value).includes(query)
        if (cell.value && typeof cell.value === 'object') {
          return Object.values(cell.value).some(v => v && normalizeSearchText(v).includes(query))
        }
        return false
      })
    })
    tbody.replaceChildren(
      ...filtered.map(row =>
        el(
          'tr',
          null,
          el('td', { className: 'localization-catalog__key', dir: 'ltr' }, row.key),
          ...CATALOG_LOCALES.map(loc => renderCellContent(row.cells[loc.code]!, loc.code, c)),
        ),
      ),
    )
    countLine.textContent = c.showing(filtered.length, rows.length)
  }

  searchInput.addEventListener('input', renderRows)
  componentSelect.addEventListener('change', renderRows)
  gapsCheckbox.addEventListener('change', renderRows)

  const table = el(
    'table',
    { className: 'localization-catalog__table' },
    el('thead', null, el(
      'tr',
      null,
      el('th', { scope: 'col' }, c.keyColumn),
      ...CATALOG_LOCALES.map(loc => el('th', { scope: 'col' }, `${loc.name} (${loc.code})`)),
    )),
    tbody,
  )

  const catalogSection = el(
    'section',
    { className: 'localization-page__section' },
    el('h2', null, c.catalogTitle),
    el('p', null, c.catalogIntro),
    el('div', { className: 'localization-catalog__filters' },
      searchInput,
      componentSelect,
      el('label', { className: 'localization-catalog__checkbox' }, gapsCheckbox, c.gapsOnly),
    ),
    countLine,
    el('div', { className: 'localization-catalog__table-wrap' }, table),
  )

  const guideCode = (snippet: string) =>
    el('pre', { className: 'localization-guide__code', dir: 'ltr', tabindex: '0' }, el('code', null, snippet))

  const guidesSection = el(
    'section',
    { className: 'localization-page__section' },
    el('h2', null, c.guidesTitle),

    el('h3', null, c.guide1Title),
    el('p', null, c.guide1Body),
    guideCode(`// React / Solid / Remix
import { I18nProvider, useDateFormatter } from '@umstack/react/i18n'
import { uk } from '@umstack/core/locales/uk'

<I18nProvider locale="uk" locales={[uk]}>
  <App />
</I18nProvider>

// Vue
import { I18nProvider } from '@umstack/vue/i18n'
// Svelte
import { I18nProvider } from '@umstack/svelte/i18n'
// Angular
import { provideUmI18n } from '@umstack/angular/i18n'
providers: [provideUmI18n({ locale: 'uk', locales: [uk] })]
// Web Components
<um-locale lang="uk"><um-pagination total="10" page="2"></um-pagination></um-locale>`),

    el('h3', null, c.guide2Title),
    el('p', null, c.guide2Body),
    guideCode(`import { defineLocale, definePartialLocale } from '@umstack/core/i18n'

// Partial pack: unspecified keys fall back to English
export const frPartial = definePartialLocale('fr', {
  'dialog.close': 'Fermer',
  'alert.dismiss': 'Ignorer',
})

// Full pack: missing keys fail TypeScript compilation
// (see playground/src/locales/{fr,es,ar}.ts for complete examples)
// export const ar = defineLocale('ar', { ...allKeys })`),

    el('h3', null, c.guide3Title),
    el('p', null, c.guide3Body),
    guideCode(`// Priority: component prop > provider messages > loaded locale pack > English
<I18nProvider
  locale="uk"
  locales={[uk]}
  messages={{ 'dialog.close': 'Закрити вікно' }}
>
  <Modal closeLabel="Готово">...</Modal>
</I18nProvider>`),

    el('h3', null, c.guide4Title),
    el('p', null, c.guide4Body),
    guideCode(`// Per-request isolation on the server (no shared mutable global)
export function renderRequest(reqLocale: string) {
  const locales = reqLocale.startsWith('uk') ? [uk] : []
  return renderToString(
    <I18nProvider locale={reqLocale} locales={locales} wrapper={false}>
      <App />
    </I18nProvider>
  )
}`),

    el('h3', null, c.guide5Title),
    el('p', null, c.guide5Body),
    guideCode(`// Import only the languages your app ships:
import { uk } from '@umstack/core/locales/uk'
// @umstack/core/locales/de, /pl, /en are never bundled unless imported.`),

    el('h3', null, c.guide6Title),
    el('p', null, c.guide6Body),
    guideCode(`const packs = { uk: () => import('@umstack/core/locales/uk'), pl: () => import('@umstack/core/locales/pl') }

const [language, setLanguage] = useState({ locale: 'en', locales: [] })

async function choose(locale) {
  // Load the texts first, so the page never shows English in between.
  const pack = (await packs[locale]())[locale]
  setLanguage({ locale, locales: [pack] })
  document.documentElement.lang = locale
}

<I18nProvider {...language}><App /></I18nProvider>`),

    el('h3', null, c.guide7Title),
    el('p', null, c.guide7Body),
    guideCode(`const date = useDateFormatter({ dateStyle: 'medium' })
const number = useNumberFormatter({ maximumFractionDigits: 2 })
const i18n = useI18n()

date.format(new Date())          // 25 груд. 2026 р.
number.format(12345.67)          // 12 345,67
parseLocalizedNumber('12 345,67', 'uk')  // 12345.67

formatPlural(5, { one: 'файл', few: 'файли', many: 'файлів', other: 'файла' }, { locale: i18n.locale })  // 5 файлів`),

    el('h3', null, c.guide8Title),
    el('p', null, c.guide8Body),
    guideCode(`const collator = useCollator()
const filter = useFilter()

const shown = names
  .filter(name => filter.contains(name, query))
  .sort(collator.compare)`),

    el('h3', null, c.guide9Title),
    el('p', null, c.guide9Body),
    guideCode(`<I18nProvider locale="ar" locales={[ar]}>  {/* dir="rtl" comes with the language */}
  <App />
  <code dir="ltr">pnpm add @umstack/react</code>
</I18nProvider>

.card { margin-inline-start: 1rem; text-align: start; }`),

    el('h3', null, c.guide10Title),
    el('p', null, c.guide10Body),
    guideCode(AGENT_RULES),
  )

  container.append(el('article', { className: 'localization-page' }, header, statsGrid, demoSection, catalogSection, guidesSection))
  syncDemo()
  renderRows()

  const unsub = subscribeLocale(syncDemo)
  return () => {
    unsub()
  }
}
