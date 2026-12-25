import type {
  ActivityFeedLabels,
  CommentThreadLabels,
  ComparisonTableLabels,
  FlowDiagramLabels,
  OrgChartLabels,
  PivotTableLabels,
  SeatMapLabels,
} from '@umstack/core'

const rules = new Intl.PluralRules('uk-UA')
/** `count` with the right form: 1 подія, 2 події, 5 подій. */
function plural(count: number, one: string, few: string, many: string): string {
  const rule = rules.select(count)
  return `${count} ${rule === 'one' ? one : rule === 'few' ? few : many}`
}
const reports = (count: number) => plural(count, 'підлеглий', 'підлеглі', 'підлеглих')
const events = (count: number) => plural(count, 'подія', 'події', 'подій')
const replies = (count: number) => plural(count, 'відповідь', 'відповіді', 'відповідей')
const criteria = (count: number) => plural(count, 'критерій', 'критерії', 'критеріїв')
const chosen = (count: number, max?: number) => (max === undefined ? `Вибрано: ${count}` : `Вибрано: ${count} з ${max}`)

/** Complete Ukrainian texts. The types name every label, so a new one cannot stay in English unnoticed. */
export const orgChartUk: OrgChartLabels = {
  chart: 'Організаційна структура',
  empty: 'У структурі ще нікого немає',
  expand: (label, count) => `Розгорнути: ${label} (${reports(count)})`,
  collapse: (label, count) => `Згорнути: ${label} (${reports(count)})`,
  expandAll: 'Розгорнути все',
  collapseAll: 'Згорнути все',
  searchLabel: 'Пошук у структурі',
  searchPlaceholder: 'Імʼя або посада…',
  clearSearch: 'Очистити пошук',
  directReports: reports,
  searchResults: count => (count === 0 ? 'Нічого не знайдено' : `Знайдено ${plural(count, 'збіг', 'збіги', 'збігів')}`),
  expanded: label => `${label}: розгорнуто`,
  collapsed: label => `${label}: згорнуто`,
  selected: label => `${label}: вибрано`,
  deselected: label => `${label}: вибір знято`,
}

export const flowDiagramUk: FlowDiagramLabels = {
  diagram: 'Маршрут погодження',
  empty: 'Кроків ще немає',
  stage: index => `Етап ${index}`,
  statuses: { pending: 'Очікує', active: 'У роботі', approved: 'Погоджено', rejected: 'Відхилено', skipped: 'Пропущено' },
  incoming: 'Після',
  outgoing: 'Далі',
  returnsTo: 'Повертається до',
  details: 'Деталі кроку',
  cycleWarning: 'Маршрут може повернутися до попереднього кроку.',
  summary: counts => `Погоджено ${counts.approved} з ${counts.total}, у роботі ${counts.active}`,
  selected: (label, status) => `${label}, ${status}`,
}

export const comparisonTableUk: ComparisonTableLabels = {
  table: 'Порівняльна таблиця',
  featureColumn: 'Критерій',
  differencesOnly: 'Лише відмінності',
  included: 'Є',
  notIncluded: 'Немає',
  partial: 'Частково',
  notSpecified: 'Не вказано',
  empty: 'Немає що порівнювати',
  noDifferences: 'В усіх варіантах значення однакові.',
  summary: (visible, total) => `Показано ${visible} з ${total}`,
  toggleGroup: (group, expanded) => `${expanded ? 'Згорнути' : 'Розгорнути'}: ${group}`,
  differencesAnnouncement: (only, visible) => (only ? `Лише відмінності: ${criteria(visible)}` : `Показано все: ${criteria(visible)}`),
}

export const pivotTableUk: PivotTableLabels = {
  table: 'Зведена таблиця',
  rowsHeader: 'Група',
  valueHeader: 'Значення',
  total: 'Разом',
  grandTotal: 'Загалом',
  empty: 'Немає даних для підсумку',
  aggregatorLabel: 'Обчислення',
  aggregators: { sum: 'Сума', count: 'Кількість', avg: 'Середнє', min: 'Найменше', max: 'Найбільше' },
  expandRow: label => `Розгорнути: ${label}`,
  collapseRow: label => `Згорнути: ${label}`,
  sortedAnnouncement: (column, direction) => `Упорядковано за «${column}», ${direction === 'asc' ? 'за зростанням' : 'за спаданням'}`,
  aggregatorAnnouncement: aggregator => `Обчислення: ${aggregator}`,
  noValue: 'Немає значення',
  cell: (row, column, value) => `${row}, ${column}: ${value}`,
  summary: (rows, records) => `${plural(rows, 'група', 'групи', 'груп')}, ${plural(records, 'запис', 'записи', 'записів')}`,
}

export const commentThreadUk: CommentThreadLabels = {
  thread: 'Обговорення',
  empty: 'Коментарів ще немає',
  resolvedBadge: 'Вирішено',
  resolveThread: 'Позначити вирішеним',
  reopenThread: 'Відкрити знову',
  resolveComment: 'Позначити вирішеним',
  reopenComment: 'Відкрити знову',
  showResolved: 'Показати вирішене',
  hideResolved: 'Сховати вирішене',
  reply: 'Відповісти',
  deleteComment: 'Видалити',
  cancel: 'Скасувати',
  submitReply: 'Надіслати відповідь',
  submitComment: 'Додати коментар',
  replyPlaceholder: 'Напишіть відповідь…',
  commentPlaceholder: 'Додайте коментар…',
  replyInputLabel: author => `Відповідь для: ${author}`,
  newCommentLabel: 'Новий коментар',
  emptyError: 'Спочатку введіть текст.',
  posting: 'Надсилання…',
  postError: 'Коментар не надіслано. Спробуйте ще раз.',
  edited: 'Змінено',
  repliesCount: replies,
  hideReplies: count => `Сховати ${replies(count)}`,
  threadCount: count => plural(count, 'коментар', 'коментарі', 'коментарів'),
  resolvedAnnouncement: 'Обговорення позначено вирішеним.',
  reopenedAnnouncement: 'Обговорення знову відкрито.',
  commentResolvedAnnouncement: 'Коментар позначено вирішеним.',
  commentReopenedAnnouncement: 'Коментар знову відкрито.',
  replyPostedAnnouncement: 'Коментар надіслано.',
  deletedAnnouncement: 'Коментар видалено.',
}

export const activityFeedUk: ActivityFeedLabels = {
  feed: 'Стрічка подій',
  empty: 'Подій ще немає',
  allTypes: 'Усі',
  filterLabel: 'Фільтр за типом події',
  showDetails: count => `Показати ${events(count)}`,
  hideDetails: count => `Сховати ${events(count)}`,
  groupedSummary: (group, type) => {
    const others = group.actors.length - 1
    const who = others > 0 ? `${group.actors[0]} та ще ${others}` : group.actors[0]
    return [who, `${type ? `${type}: ` : ''}${events(group.events.length)}`, group.target].filter(Boolean).join(' · ')
  },
  showMore: remaining => (remaining > 0 ? `Показати ще (залишилося ${remaining})` : 'Завантажити ще'),
  loadingMore: 'Завантаження…',
  groupExpanded: count => `Розгорнуто групу: ${events(count)}`,
  groupCollapsed: 'Групу згорнуто',
  filteredAnnouncement: (type, count) => `${type}: ${plural(count, 'запис', 'записи', 'записів')}`,
}

export const seatMapUk: SeatMapLabels = {
  map: 'Схема місць',
  empty: 'Місць ще немає',
  stage: 'Сцена',
  zoomIn: 'Збільшити',
  zoomOut: 'Зменшити',
  zoomReset: 'Скинути масштаб',
  clearSelection: 'Скасувати вибір',
  available: 'Вільне',
  selected: 'Вибране',
  occupied: 'Зайняте',
  reserved: 'Заброньоване',
  disabled: 'Недоступне',
  accessible: 'Для крісла колісного',
  selectionCount: chosen,
  itemAriaLabel: (item, statusText, accessibleText) => [
    item.section, item.row ? `Ряд ${item.row}` : undefined, item.label, item.category, item.price, accessibleText, item.description, statusText,
  ].filter(Boolean).join(', '),
  selectedAnnouncement: (label, count, max) => `${label}: вибрано. ${chosen(count, max)}.`,
  deselectedAnnouncement: (label, count) => `${label}: вибір знято. ${chosen(count)}.`,
  limitReachedAnnouncement: max => `Можна вибрати щонайбільше ${max}.`,
  zoomAnnouncement: percent => `Масштаб ${percent}%`,
  removedAnnouncement: (label, count) => `${label} уже недоступне, його прибрано з вибору. ${chosen(count)}.`,
  required: 'Виберіть принаймні одне місце.',
}
