import { pseudolocalize } from '@umstack/core/pseudo-locale'
import { catalogUk, categoryNamesUk } from './catalog-uk'

export type Locale = 'en' | 'uk' | 'pseudo'

const en = {
  'app.title': 'umstack — Component playground',
  'nav.components': 'Components',
  'nav.search': 'Search components',
  'nav.searchPlaceholder': 'Search name, description, category…',
  'nav.noResults': 'No components found. Try another search.',
  'nav.searchHint': 'Press / to search',
  'nav.skipToContent': 'Skip to content',
  'settings.language': 'Language',
  'settings.theme': 'Theme',
  'theme.system': 'System',
  'theme.light': 'Light',
  'theme.dark': 'Dark',
  'status.stable': 'Stable',
  'status.beta': 'Beta',
  'status.planned': 'Planned',
  'home.eyebrow': 'UMSTACK / COMPONENT LAB',
  'home.title': 'Explore. Compose. Verify.',
  'home.intro': 'A hands-on workspace for the umstack component system. Try real controls, inspect their API, and check how they fit your interface.',
  'home.openWorkflow': 'Try the course workflow',
  'home.browseComponents': 'Browse components',
  'home.catalog': 'Catalog entries',
  'home.liveDemos': 'Live demos',
  'home.quickstart': 'Start with a real interaction',
  'home.tryTitle': '01 / Try a component',
  'home.tryDescription': 'Open a live demo and use its keyboard, form, and pointer interactions. Reset it to try again.',
  'home.resizeTitle': '02 / Check the fit',
  'home.resizeDescription': 'Change the preview width and switch between light, dark, or system theme. Also resize your browser to check viewport behavior.',
  'home.inspectTitle': '03 / Inspect the contract',
  'home.inspectDescription': 'Read the props and examples for the selected component. Live demos are available where shown; a catalog entry alone does not establish adapter parity.',
  'home.liveDemo': 'Live demo',
  'home.referenceOnly': 'Reference only',
  'catalog.components.one': '{count} component',
  'catalog.components.few': '{count} components',
  'catalog.components.many': '{count} components',
  'catalog.components.other': '{count} components',
  'preview.title': 'Preview',
  'preview.reset': 'Reset demo',
  'preview.resetDone': 'Demo reset to its initial state.',
  'preview.width': 'Preview width',
  'preview.full': 'Full width',
  'preview.mobile': 'Mobile · 375px',
  'preview.tablet': 'Tablet · 768px',
  'preview.widthHint': 'Sets the maximum demo width. This does not emulate a device or change the browser viewport.',
  'page.example': 'Example',
  'page.props': 'Props',
  'page.prop': 'Prop',
  'page.type': 'Type',
  'page.default': 'Default',
  'page.description': 'Description',
  'page.planned': 'This component is on the roadmap.',
  'page.previewUnavailable': 'A live preview is not available for this component yet.',
  'page.codeExample': '{name} code example',
  'page.properties': '{name} properties',
  'preview.narrow': 'Narrow · 320px',
  'preview.direction': 'Direction',
  'preview.rtl': 'RTL',
  'preview.rtlLabel': 'Right-to-left preview (RTL)',
  'preview.dirRtlDone': 'Preview direction set to right-to-left (RTL).',
  'preview.dirLtrDone': 'Preview direction set to left-to-right (LTR).',
  'preview.loadingAdapter': 'Loading {framework} demo…',
  'preview.loadAdapterError': 'Could not load {framework} demo. Check your connection and try again.',
  'preview.retry': 'Retry',
  'page.onThisPage': 'On this page',
  'page.copyLink': 'Copy link to {section}',
  'page.linkCopied': 'Section link copied.',
  'page.linkCopyFailed': 'Could not copy the section link. Copy the address from the browser bar.',
  'page.frameworks': 'Code frameworks',
  'page.install': 'Install',
  'page.import': 'Import',
  'page.subpathHint': 'Subpath export: {specifier}',
  'page.copy': 'Copy',
  'page.copyCode': 'Copy {framework} example',
  'page.copyInstall': 'Copy install command',
  'page.copyImport': 'Copy import statement',
  'page.copied': 'Copied',
  'page.copyFailed': 'Not copied. Try again',
  'page.copiedAnnouncement': '{label} copied to clipboard.',
  'page.copyFailedAnnouncement': 'Could not copy {label}. Select the text and copy it yourself.',
  'page.loadingExample': 'Loading {framework} example…',
  'page.exampleLoadError': 'Could not load the {framework} example. Check your connection and try again.',
  'page.exampleWebFallbackNote': 'Uses the Web Component inside {framework}; register @umstack/web on the client.',
  'page.exampleRegisterWebNote': 'Register @umstack/web in the browser entry when using server rendering.',
  'page.exampleVueCustomElementNote': 'Configure Vue’s compiler isCustomElement option for um-* tags.',
  'page.exampleWorkflowNote': 'This composed demo uses Web Components directly; individual controls are exported by {pkg}.',
  'page.required': 'Required',
  'page.noDefault': 'No default',
  'page.filterProps': 'Filter props',
  'page.filterPropsPlaceholder': 'Filter by name, type, or description…',
  'page.propsFilterCount': '{shown} of {total} props',
  'page.propsEmpty': 'No props match “{query}”.',
  'page.pagination': 'Component navigation',
  'page.previous': 'Previous',
  'page.next': 'Next',
  'page.keyboard': 'Keyboard',
  'page.keyboardKeys': 'Key',
  'page.keyboardAction': 'Action',
  'page.keyboardRegion': '{name} keyboard shortcuts',
  'page.keyboardRtlNote': 'The left and right arrow keys follow the reading direction, so they reverse in right-to-left layouts.',
  'page.keyboardNative': '(browser)',
  'page.keyboardNativeNote': 'Keys marked “(browser)” are handled by the browser and can differ a little between browsers.',
  'page.accessibility': 'Accessibility status',
  'page.accessibilityIntro': 'Only checks that have actually been run or recorded by a person are marked as passed. “Not checked” means the check has not been run yet.',
  'page.accessibilityCheck': 'Check',
  'page.accessibilityState': 'Status',
  'page.accessibilityEvidence': 'Evidence / notes',
  'page.accessibilityRegion': '{name} accessibility status',
  'a11y.state.passed': 'Passed',
  'a11y.state.not-checked': 'Not checked',
  'a11y.state.not-applicable': 'Not applicable',
  'a11y.state.issue': 'Issues found',
  'search.trigger': 'Search',
  'search.dialogTitle': 'Search components',
  'search.placeholder': 'Search by name, slug, or category…',
  'search.close': 'Close search',
  'search.count': '{count} matching',
  'search.emptyTitle': 'No components match “{query}”',
  'search.emptyHint': 'Try a component name, slug, or category in English or Ukrainian.',
  'nav.routeChanged': 'Loaded {title}',
  'home.categories': 'Categories',
  'home.allCategories': 'All',
  'home.categoryFilter': 'Filter catalog by category',
  'home.searchComponents': 'Search components',
  'notFound.eyebrow': '404 / UNKNOWN ROUTE',
  'notFound.title': 'Component not found',
  'notFound.description': 'No playground page matches the hash below.',
  'notFound.suggestions': 'Closest matches',
  'notFound.backHome': 'Back to catalog',
  'notFound.openSearch': 'Search components',
} as const

export type MessageKey = keyof typeof en

const uk: Record<MessageKey, string> = {
  'app.title': 'umstack — Майданчик компонентів',
  'nav.components': 'Компоненти',
  'nav.search': 'Пошук компонентів',
  'nav.searchPlaceholder': 'Пошук за назвою, описом, категорією…',
  'nav.noResults': 'Компонентів не знайдено. Спробуйте інший запит.',
  'nav.searchHint': 'Натисніть / для пошуку',
  'nav.skipToContent': 'Перейти до вмісту',
  'settings.language': 'Мова',
  'settings.theme': 'Тема',
  'theme.system': 'Системна',
  'theme.light': 'Світла',
  'theme.dark': 'Темна',
  'status.stable': 'Стабільний',
  'status.beta': 'Бета',
  'status.planned': 'Запланований',
  'home.eyebrow': 'UMSTACK / ЛАБОРАТОРІЯ КОМПОНЕНТІВ',
  'home.title': 'Досліджуйте. Поєднуйте. Перевіряйте.',
  'home.intro': 'Практичний майданчик системи компонентів umstack. Випробовуйте справжні елементи керування, вивчайте API та перевіряйте, як вони працюють у вашому інтерфейсі.',
  'home.openWorkflow': 'Спробувати форму курсу',
  'home.browseComponents': 'Переглянути компоненти',
  'home.catalog': 'Записи каталогу',
  'home.liveDemos': 'Інтерактивні демо',
  'home.quickstart': 'Почніть зі справжньої взаємодії',
  'home.tryTitle': '01 / Випробуйте компонент',
  'home.tryDescription': 'Відкрийте інтерактивне демо та перевірте клавіатуру, форму й вказівник. Скиньте стан, щоб спробувати знову.',
  'home.resizeTitle': '02 / Перевірте відображення',
  'home.resizeDescription': 'Змінюйте ширину демо й перемикайте світлу, темну або системну тему. Також змінюйте розмір браузера для перевірки поведінки області перегляду.',
  'home.inspectTitle': '03 / Вивчіть контракт',
  'home.inspectDescription': 'Читайте властивості та приклади обраного компонента. Інтерактивні демо доступні там, де позначено; запис каталогу сам по собі не підтверджує однакові можливості адаптерів.',
  'home.liveDemo': 'Інтерактивне демо',
  'home.referenceOnly': 'Лише довідка',
  'catalog.components.one': '{count} компонент',
  'catalog.components.few': '{count} компоненти',
  'catalog.components.many': '{count} компонентів',
  'catalog.components.other': '{count} компонента',
  'preview.title': 'Демо',
  'preview.reset': 'Скинути демо',
  'preview.resetDone': 'Демо повернуто до початкового стану.',
  'preview.width': 'Ширина демо',
  'preview.full': 'Повна ширина',
  'preview.mobile': 'Телефон · 375px',
  'preview.tablet': 'Планшет · 768px',
  'preview.widthHint': 'Задає максимальну ширину демо. Не емулює пристрій і не змінює область перегляду браузера.',
  'page.example': 'Приклад',
  'page.props': 'Властивості',
  'page.prop': 'Властивість',
  'page.type': 'Тип',
  'page.default': 'Типове значення',
  'page.description': 'Опис',
  'page.planned': 'Цей компонент заплановано до реалізації.',
  'page.previewUnavailable': 'Інтерактивне демо цього компонента ще недоступне.',
  'page.codeExample': 'Приклад коду {name}',
  'page.properties': 'Властивості {name}',
  'preview.narrow': 'Вузький · 320px',
  'preview.direction': 'Напрямок',
  'preview.rtl': 'RTL',
  'preview.rtlLabel': 'Демо справа наліво (RTL)',
  'preview.dirRtlDone': 'Напрямок демо змінено на справа наліво (RTL).',
  'preview.dirLtrDone': 'Напрямок демо змінено на зліва направо (LTR).',
  'preview.loadingAdapter': 'Завантаження демо {framework}…',
  'preview.loadAdapterError': 'Не вдалося завантажити демо {framework}. Перевірте з’єднання та спробуйте ще раз.',
  'preview.retry': 'Спробувати ще раз',
  'page.onThisPage': 'На цій сторінці',
  'page.copyLink': 'Копіювати посилання на «{section}»',
  'page.linkCopied': 'Посилання на розділ скопійовано.',
  'page.linkCopyFailed': 'Не вдалося скопіювати посилання на розділ. Скопіюйте адресу з рядка браузера.',
  'page.frameworks': 'Фреймворки коду',
  'page.install': 'Встановлення',
  'page.import': 'Імпорт',
  'page.subpathHint': 'Підшлях експорту: {specifier}',
  'page.copy': 'Копіювати',
  'page.copyCode': 'Копіювати приклад {framework}',
  'page.copyInstall': 'Копіювати команду встановлення',
  'page.copyImport': 'Копіювати імпорт',
  'page.copied': 'Скопійовано',
  'page.copyFailed': 'Не скопійовано. Спробуйте ще раз',
  'page.copiedAnnouncement': '{label} скопійовано в буфер обміну.',
  'page.copyFailedAnnouncement': 'Не вдалося скопіювати: {label}. Виділіть текст і скопіюйте його самостійно.',
  'page.loadingExample': 'Завантаження прикладу {framework}…',
  'page.exampleLoadError': 'Не вдалося завантажити приклад {framework}. Перевірте з’єднання та спробуйте ще раз.',
  'page.exampleWebFallbackNote': 'Використовує вебкомпонент усередині {framework}; зареєструйте @umstack/web на клієнті.',
  'page.exampleRegisterWebNote': 'Зареєструйте @umstack/web у клієнтському файлі входу під час серверного рендерингу.',
  'page.exampleVueCustomElementNote': 'Налаштуйте опцію isCustomElement компілятора Vue для тегів um-*.',
  'page.exampleWorkflowNote': 'Це складене демо використовує вебкомпоненти напряму; окремі елементи експортуються з {pkg}.',
  'page.required': 'Обов’язкова',
  'page.noDefault': 'Без типового значення',
  'page.filterProps': 'Фільтр властивостей',
  'page.filterPropsPlaceholder': 'Фільтр за назвою, типом або описом…',
  'page.propsFilterCount': '{shown} з {total} властивостей',
  'page.propsEmpty': 'Жодна властивість не відповідає запиту «{query}».',
  'page.pagination': 'Навігація між компонентами',
  'page.previous': 'Попередній',
  'page.next': 'Наступний',
  'page.keyboard': 'Клавіатура',
  'page.keyboardKeys': 'Клавіша',
  'page.keyboardAction': 'Дія',
  'page.keyboardRegion': 'Клавіатурні скорочення {name}',
  'page.keyboardRtlNote': 'Стрілки вліво та вправо відповідають напрямку читання, тому в макетах справа наліво міняються місцями.',
  'page.keyboardNative': '(браузер)',
  'page.keyboardNativeNote': 'Клавіші з позначкою «(браузер)» обробляє браузер, тож вони можуть трохи відрізнятися в різних браузерах.',
  'page.accessibility': 'Стан доступності',
  'page.accessibilityIntro': 'Позначку «Перевірено» мають лише перевірки, які реально запускалися або зафіксовані людиною. «Не перевірено» означає, що перевірку ще не виконували.',
  'page.accessibilityCheck': 'Перевірка',
  'page.accessibilityState': 'Стан',
  'page.accessibilityEvidence': 'Підтвердження / примітки',
  'page.accessibilityRegion': 'Стан доступності {name}',
  'a11y.state.passed': 'Перевірено',
  'a11y.state.not-checked': 'Не перевірено',
  'a11y.state.not-applicable': 'Не застосовується',
  'a11y.state.issue': 'Є зауваження',
  'search.trigger': 'Пошук',
  'search.dialogTitle': 'Пошук компонентів',
  'search.placeholder': 'Пошук за назвою, слагом або категорією…',
  'search.close': 'Закрити пошук',
  'search.count': 'Збігів: {count}',
  'search.emptyTitle': 'За запитом «{query}» нічого не знайдено',
  'search.emptyHint': 'Спробуйте назву компонента, слаг або категорію англійською чи українською.',
  'nav.routeChanged': 'Відкрито: {title}',
  'home.categories': 'Категорії',
  'home.allCategories': 'Усі',
  'home.categoryFilter': 'Фільтр каталогу за категорією',
  'home.searchComponents': 'Пошук компонентів',
  'notFound.eyebrow': '404 / НЕВІДОМИЙ МАРШРУТ',
  'notFound.title': 'Компонент не знайдено',
  'notFound.description': 'У майданчику немає сторінки для цього хешу.',
  'notFound.suggestions': 'Найближчі збіги',
  'notFound.backHome': 'Повернутися до каталогу',
  'notFound.openSearch': 'Пошук компонентів',
}

const storageKey = 'umstack-playground-locale'
const listeners = new Set<() => void>()
let locale = initialLocale()

function initialLocale(): Locale {
  try {
    const saved = localStorage.getItem(storageKey)
    if (saved === 'en' || saved === 'uk' || saved === 'pseudo') return saved
  } catch {
    // Storage can be disabled; language selection still works for this page.
  }
  const languages = typeof navigator === 'undefined' ? [] : navigator.languages
  return languages[0]?.toLowerCase().startsWith('uk') ? 'uk' : 'en'
}

export function getLocale(): Locale {
  return locale
}

/** Returns `'uk'` or `'en'` for bilingual demo fixtures and `Intl` APIs when the test pseudo-locale is active. */
export function getContentLocale(): 'en' | 'uk' {
  return locale === 'uk' ? 'uk' : 'en'
}

export function setLocale(next: Locale): void {
  if (next !== 'en' && next !== 'uk' && next !== 'pseudo') return
  if (typeof document !== 'undefined') {
    document.documentElement.lang = next === 'pseudo' ? 'qps-ploc' : next
  }
  if (locale === next) return
  locale = next
  try {
    localStorage.setItem(storageKey, locale)
  } catch {
    // Do not let storage failures prevent rendering or changing the language.
  }
  for (const listener of listeners) listener()
}

export function subscribeLocale(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function t(key: MessageKey, params: Record<string, string | number> = {}): string {
  const template = locale === 'uk' ? uk[key] : locale === 'pseudo' ? pseudolocalize(en[key]) : en[key]
  return template.replace(/\{(\w+)\}/g, (token, name: string) =>
    params[name] === undefined ? token : String(params[name]),
  )
}

export function componentCount(count: number): string {
  const intlLocale = locale === 'pseudo' ? 'en' : locale
  const form = new Intl.PluralRules(intlLocale).select(count)
  const key = form === 'one' || form === 'few' || form === 'many' ? form : 'other'
  return t(`catalog.components.${key}`, { count: new Intl.NumberFormat(intlLocale).format(count) })
}

export function categoryLabel(category: string): string {
  if (locale === 'pseudo') return pseudolocalize(category)
  return locale === 'uk' ? categoryNamesUk[category] ?? category : category
}

/** Catalog prose is localized; API identifiers and executable examples remain literal. */
export function translateDescription(description: string): string {
  if (locale === 'pseudo') return pseudolocalize(description)
  return locale === 'uk' ? catalogUk[description] ?? description : description
}
