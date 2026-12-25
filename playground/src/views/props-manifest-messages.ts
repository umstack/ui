import { getLocale } from '../i18n'

const en = {
  title: 'Props manifest',
  eyebrow: 'UMSTACK / MACHINE-READABLE API',
  back: 'Back to catalog',
  openTools: 'Open agent tools',
  intro: 'Machine-readable list of all component props, allowed union values, defaults, events, slots, and element selectors extracted directly from TypeScript sources across all seven frameworks. Verified in CI with pnpm props:manifest --check.',
  statComponents: 'Components',
  statFrameworks: 'Frameworks',
  statProps: 'Extracted props',
  statTypes: 'Shared union types',
  copyAll: 'Copy full JSON',
  downloadAll: 'Download JSON',
  copied: 'Copied',
  searchLabel: 'Filter components or props',
  searchPlaceholder: 'Search component, prop name, type, or value…',
  frameworkLabel: 'Framework',
  categoryLabel: 'Category',
  allCategories: 'All categories',
  onlyUnionsLabel: 'Only props with union values',
  showingCount: 'Showing {shown} of {total} components',
  noMatches: 'No components match the current filter.',
  openComponentPage: 'Open component page',
  importPath: 'Import',
  sourceFile: 'Source',
  selector: 'Selector',
  events: 'Events',
  slots: 'Slots',
  colProp: 'Prop',
  colType: 'Type',
  colValues: 'Allowed values',
  colDefault: 'Default',
  colFlags: 'Flags',
  noProps: 'This component takes no explicit props in {framework} (content/slots only).',
  rawJsonSummary: 'Inspect raw JSON for {name} ({framework})',
  copySlice: 'Copy component JSON',
  sharedTypesTitle: 'Shared @umstack/core union types',
  sharedTypesLead: 'Resolved string-literal unions reused across adapters and checked by the MCP code checker.',
  colTypeName: 'Type name',
  colTypeValues: 'Values',
} as const

type Key = keyof typeof en

const uk: Record<Key, string> = {
  title: 'Список властивостей',
  eyebrow: 'UMSTACK / МАШИНОЧИТНИЙ API',
  back: 'Повернутися до каталогу',
  openTools: 'Відкрити інструменти для агентів',
  intro: 'Машиночитний список усіх властивостей компонентів, допустимих значень, типових значень, подій, слотів і селекторів, витягнутий із типів TypeScript для всіх семи фреймворків. Перевіряється командою pnpm props:manifest --check.',
  statComponents: 'Компоненти',
  statFrameworks: 'Фреймворки',
  statProps: 'Властивості',
  statTypes: 'Спільні типи-об’єднання',
  copyAll: 'Копіювати весь JSON',
  downloadAll: 'Завантажити JSON',
  copied: 'Скопійовано',
  searchLabel: 'Фільтр компонентів або властивостей',
  searchPlaceholder: 'Пошук за компонентом, властивістю, типом або значенням…',
  frameworkLabel: 'Фреймворк',
  categoryLabel: 'Категорія',
  allCategories: 'Усі категорії',
  onlyUnionsLabel: 'Лише властивості зі списком значень',
  showingCount: 'Показано {shown} з {total} компонентів',
  noMatches: 'За поточним фільтром компонентів не знайдено.',
  openComponentPage: 'Відкрити сторінку компонента',
  importPath: 'Імпорт',
  sourceFile: 'Джерело',
  selector: 'Селектор',
  events: 'Події',
  slots: 'Слоти',
  colProp: 'Властивість',
  colType: 'Тип',
  colValues: 'Допустимі значення',
  colDefault: 'Типово',
  colFlags: 'Позначки',
  noProps: 'Цей компонент не має окремих властивостей у {framework} (лише вміст/слоти).',
  rawJsonSummary: 'Переглянути JSON для {name} ({framework})',
  copySlice: 'Копіювати JSON компонента',
  sharedTypesTitle: 'Спільні типи-об’єднання @umstack/core',
  sharedTypesLead: 'Рядкові типи-об’єднання, що використовуються адаптерами та перевіряються інструментом check_code.',
  colTypeName: 'Назва типу',
  colTypeValues: 'Значення',
}

export function propsManifestLabel(): string {
  return getLocale() === 'uk' ? uk.title : en.title
}

export function propsManifestText(key: Key, params: Record<string, string | number> = {}): string {
  const raw = (getLocale() === 'uk' ? uk : en)[key]
  return raw.replace(/\{(\w+)\}/g, (token, name: string) =>
    params[name] === undefined ? token : String(params[name]),
  )
}
