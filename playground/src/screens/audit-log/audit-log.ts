import { countText, formatDate, type LoadScreen, type ScreenLocale } from '../screen'

export type Severity = 'info' | 'warning' | 'critical'

export interface AuditEvent {
  id: string
  date: string
  person: string
  action: string
  target: string
  severity: Severity
  address: string
}

export interface AuditState {
  events: AuditEvent[]
  query: string
  severity: Severity | 'all'
  message: string
}

export const auditLogTexts = {
  en: {
    title: 'Audit log',
    subtitle: 'Who changed what, and when. The newest events come first.',
    emptyTitle: 'There are no events yet',
    emptyText: 'Changes made by your team will appear here.',
    search: 'Search by person, action or object',
    clearSearch: 'Clear the search',
    severity: 'Importance',
    severities: { all: 'Any importance', info: 'Usual', warning: 'Attention', critical: 'Critical' },
    columns: { date: 'Time', person: 'Person', action: 'Action', target: 'Object', severity: 'Importance', address: 'IP address' },
    csv: 'Download a table (CSV)',
    json: 'Download data (JSON)',
    noMatchTitle: 'Nothing matches',
    noMatchText: 'Try another word or remove the filters.',
    clear: 'Clear filters',
    file: 'audit-log',
  },
  uk: {
    title: 'Журнал подій',
    subtitle: 'Хто, що й коли змінив. Спочатку найновіші події.',
    emptyTitle: 'Подій ще немає',
    emptyText: 'Тут з’являтимуться зміни, які зробила ваша команда.',
    search: 'Пошук за людиною, дією або об’єктом',
    clearSearch: 'Очистити пошук',
    severity: 'Важливість',
    severities: { all: 'Будь-яка важливість', info: 'Звичайна', warning: 'Увага', critical: 'Критична' },
    columns: { date: 'Час', person: 'Людина', action: 'Дія', target: 'Об’єкт', severity: 'Важливість', address: 'IP-адреса' },
    csv: 'Завантажити таблицю (CSV)',
    json: 'Завантажити дані (JSON)',
    noMatchTitle: 'Нічого не знайдено',
    noMatchText: 'Спробуйте інше слово або приберіть фільтри.',
    clear: 'Очистити фільтри',
    file: 'zhurnal-podii',
  },
} satisfies Record<ScreenLocale, object>

export const severityColors = { info: 'default', warning: 'warning', critical: 'danger' } as const

export const auditColumns = ['date', 'person', 'action', 'target', 'severity', 'address'] as const

export const loadAuditLog: LoadScreen<AuditEvent[]> = async locale => {
  const uk = locale === 'uk'
  const [olena, marko, iryna] = uk ? ['Олена Коваль', 'Марко Левченко', 'Ірина Бондар'] : ['Olena Koval', 'Marko Levchenko', 'Iryna Bondar']
  return {
    status: 'ready',
    data: [
      { id: 'a7', date: '2026-12-24T07:42:00Z', person: marko, action: uk ? 'Змінено оцінку' : 'Changed a grade', target: uk ? 'Основи статистики' : 'Basic statistics', severity: 'warning', address: '192.0.2.14' },
      { id: 'a6', date: '2026-12-23T16:05:00Z', person: olena, action: uk ? 'Вилучено учасника' : 'Removed a member', target: uk ? 'Бази даних' : 'Databases', severity: 'critical', address: '192.0.2.31' },
      { id: 'a5', date: '2026-12-23T09:18:00Z', person: iryna, action: uk ? 'Завантажено файл' : 'Added a file', target: uk ? 'Лекція 2.pptx' : 'Lecture 2.pptx', severity: 'info', address: '198.51.100.7' },
      // Names come from people, so an export must treat them as text and never as a formula.
      { id: 'a4', date: '2026-12-22T13:30:00Z', person: iryna, action: uk ? 'Перейменовано файл' : 'Renamed a file', target: '=SUM(A1:A9).xlsx', severity: 'info', address: '198.51.100.7' },
      { id: 'a3', date: '2026-12-21T08:00:00Z', person: marko, action: uk ? 'Кілька невдалих входів' : 'Several failed sign-ins', target: 'marko@example.com', severity: 'critical', address: '203.0.113.90' },
      { id: 'a2', date: '2026-12-18T12:40:00Z', person: marko, action: uk ? 'Змінено аудиторію' : 'Changed the room', target: uk ? 'Основи статистики' : 'Basic statistics', severity: 'info', address: '192.0.2.14' },
      { id: 'a1', date: '2026-12-10T09:15:00Z', person: olena, action: uk ? 'Створено курс' : 'Created a course', target: uk ? 'Основи статистики' : 'Basic statistics', severity: 'info', address: '192.0.2.31' },
    ],
  }
}

export function startAuditLog(events: AuditEvent[] = []): AuditState {
  return { events, query: '', severity: 'all', message: '' }
}

export function filterAuditLog(state: AuditState, change: { query?: string; severity?: string }): AuditState {
  return { ...state, ...change as Partial<AuditState>, message: '' }
}

export function visibleEvents({ events, query, severity }: AuditState): AuditEvent[] {
  const words = query.toLocaleLowerCase().split(/\s+/).filter(Boolean)
  return events.filter(event => {
    const text = `${event.person} ${event.action} ${event.target}`.toLocaleLowerCase()
    return (severity === 'all' || event.severity === severity) && words.every(word => text.includes(word))
  })
}

const eventForms = {
  en: { one: 'event', other: 'events' },
  uk: { one: 'подія', few: 'події', many: 'подій', other: 'події' },
}

export function auditStatus(state: AuditState, locale: ScreenLocale): string {
  if (state.message) return state.message
  const count = countText(locale, visibleEvents(state).length, eventForms[locale])
  return locale === 'uk' ? `Знайдено: ${count}` : `${count} found`
}

/** The cells of one event as people read them. */
export function auditCells(event: AuditEvent, locale: ScreenLocale): Record<(typeof auditColumns)[number], string> {
  return { ...event, date: formatDate(locale, event.date, true), severity: auditLogTexts[locale].severities[event.severity] }
}

/**
 * Excel and Google Sheets run a cell that starts with one of these characters as a formula.
 * An apostrophe in front makes it plain text.
 */
function csvCell(value: string): string {
  const text = /^[=+\-@\t\r\n]/.test(value) ? `'${value}` : value
  return `"${text.replaceAll('"', '""')}"`
}

/**
 * The shown events as a file.
 * The CSV starts with a byte order mark: without it Excel breaks Ukrainian letters. Excel with Ukrainian settings also
 * expects semicolons between the cells.
 */
export function exportAuditLog(state: AuditState, format: 'csv' | 'json', locale: ScreenLocale): { name: string; type: string; text: string } {
  const texts = auditLogTexts[locale]
  const events = visibleEvents(state)
  if (format === 'json') return { name: `${texts.file}.json`, type: 'application/json', text: JSON.stringify(events, null, 2) }
  const rows = [auditColumns.map(column => texts.columns[column]), ...events.map(event => {
    const cells = auditCells(event, locale)
    return auditColumns.map(column => cells[column])
  })]
  const separator = locale === 'uk' ? ';' : ','
  return {
    name: `${texts.file}.csv`,
    type: 'text/csv;charset=utf-8',
    text: `\uFEFF${rows.map(row => `${row.map(csvCell).join(separator)}\r\n`).join('')}`,
  }
}

export function noteExport(state: AuditState, locale: ScreenLocale): AuditState {
  const count = visibleEvents(state).length
  return {
    ...state,
    message: locale === 'uk'
      ? `Файл завантажено. У ньому ${countText('uk', count, eventForms.uk)}.`
      : `The file was downloaded. It has ${countText('en', count, eventForms.en)}.`,
  }
}
