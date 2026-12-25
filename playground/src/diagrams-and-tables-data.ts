import type {
  ActivityEvent,
  ActivityFeedLabels,
  CommentItem,
  CommentThreadLabels,
  ComparisonColumn,
  ComparisonRow,
  ComparisonTableLabels,
  FlowDiagramLabels,
  FlowEdge,
  FlowNode,
  OrgChartLabels,
  OrgChartNode,
  PivotTableLabels,
  SeatMapItem,
  SeatMapLabels,
  SeatMapZone,
} from '@umstack/core'
import {
  activityFeedUk,
  commentThreadUk,
  comparisonTableUk,
  flowDiagramUk,
  orgChartUk,
  pivotTableUk,
  seatMapUk,
} from './diagrams-and-tables-labels'

export type DemoLocale = 'en' | 'uk'

export const orgChartData: Record<DemoLocale, { label: string; labels?: OrgChartLabels; items: OrgChartNode[] }> = {
  en: {
    label: 'University leadership',
    items: [
      {
        value: 'rector',
        label: 'Olena Kovalenko',
        title: 'Rector',
        department: 'Administration',
        badge: 'Executive',
        children: [
          {
            value: 'dean-cs',
            label: 'Taras Melnyk',
            title: 'Dean of Computer Science',
            department: 'Faculty of CS',
            children: [
              { value: 'ai', label: 'Iryna Bondar', title: 'Chair of AI Systems', department: 'AI Dept.' },
              { value: 'se', label: 'Maksym Savchenko', title: 'Chair of Software Engineering', department: 'SE Dept.' },
            ],
          },
          {
            value: 'dean-math',
            label: 'Nataliia Tkachenko',
            title: 'Dean of Mathematics',
            department: 'Faculty of Math',
            children: [
              { value: 'algebra', label: 'Andrii Moroz', title: 'Chair of Algebra', department: 'Math Dept.' },
            ],
          },
          {
            value: 'ops',
            label: 'Bohdan Shevchenko',
            title: 'Director of Operations',
            department: 'Campus Services',
          },
        ],
      },
    ],
  },
  uk: {
    label: 'Структура університету',
    labels: orgChartUk,
    items: [
      {
        value: 'rector',
        label: 'Олена Коваленко',
        title: 'Ректор',
        department: 'Ректорат',
        badge: 'Керівництво',
        children: [
          {
            value: 'dean-cs',
            label: 'Тарас Мельник',
            title: 'Декан факультету інформатики',
            department: 'ФІ',
            children: [
              { value: 'ai', label: 'Ірина Бондар', title: 'Завідувач кафедри ШІ', department: 'Кафедра ШІ' },
              { value: 'se', label: 'Максим Савченко', title: 'Завідувач кафедри ПЗ', department: 'Кафедра ПЗ' },
            ],
          },
          {
            value: 'dean-math',
            label: 'Наталія Ткаченко',
            title: 'Декан математичного факультету',
            department: 'ФМ',
            children: [
              { value: 'algebra', label: 'Андрій Мороз', title: 'Завідувач кафедри алгебри', department: 'Кафедра алгебри' },
            ],
          },
          {
            value: 'ops',
            label: 'Богдан Шевченко',
            title: 'Директор операцій',
            department: 'Кампус',
          },
        ],
      },
    ],
  },
}

export const flowDiagramData: Record<DemoLocale, { label: string; labels?: FlowDiagramLabels; nodes: FlowNode[]; edges: FlowEdge[] }> = {
  en: {
    label: 'Equipment purchase approval',
    nodes: [
      { id: 'request', label: 'Purchase request', kind: 'start', status: 'approved', assignee: 'Olena Kovalenko', timestamp: '09:15', description: 'Lab server upgrade (78,000 UAH).' },
      { id: 'head', label: 'Department chair', kind: 'step', status: 'approved', assignee: 'Taras Melnyk', timestamp: '10:02', description: 'Verified academic need.' },
      { id: 'legal', label: 'Legal review', kind: 'parallel', status: 'active', assignee: 'Iryna Bondar', description: 'Checking vendor SLA and warranty terms.' },
      { id: 'finance', label: 'Budget control', kind: 'parallel', status: 'approved', assignee: 'Maksym Savchenko', timestamp: '11:20', description: 'Confirmed Q4 lab grant availability.' },
      { id: 'cfo', label: 'CFO signature', kind: 'end', status: 'pending', assignee: 'Nataliia Tkachenko', description: 'Final sign-off required above 50,000 UAH.' },
    ],
    edges: [
      { from: 'request', to: 'head', label: 'Submitted' },
      { from: 'head', to: 'legal', condition: 'Amount > 50,000' },
      { from: 'head', to: 'finance' },
      { from: 'legal', to: 'cfo', label: 'Contract OK' },
      { from: 'finance', to: 'cfo', label: 'Budget OK' },
    ],
  },
  uk: {
    label: 'Погодження закупівлі обладнання',
    labels: flowDiagramUk,
    nodes: [
      { id: 'request', label: 'Заявка на закупівлю', kind: 'start', status: 'approved', assignee: 'Олена Коваленко', timestamp: '09:15', description: 'Оновлення лабораторного сервера (78 000 ₴).' },
      { id: 'head', label: 'Завідувач кафедри', kind: 'step', status: 'approved', assignee: 'Тарас Мельник', timestamp: '10:02', description: 'Підтверджено навчальну потребу.' },
      { id: 'legal', label: 'Юридична перевірка', kind: 'parallel', status: 'active', assignee: 'Ірина Бондар', description: 'Перевірка умов договору та гарантії.' },
      { id: 'finance', label: 'Фінансовий контроль', kind: 'parallel', status: 'approved', assignee: 'Максим Савченко', timestamp: '11:20', description: 'Наявність грантового бюджету підтверджено.' },
      { id: 'cfo', label: 'Підпис CFO', kind: 'end', status: 'pending', assignee: 'Наталія Ткаченко', description: 'Фінальний підпис для сум понад 50 000 ₴.' },
    ],
    edges: [
      { from: 'request', to: 'head', label: 'Надіслано' },
      { from: 'head', to: 'legal', condition: 'Сума > 50 000 ₴' },
      { from: 'head', to: 'finance' },
      { from: 'legal', to: 'cfo', label: 'Договір ОК' },
      { from: 'finance', to: 'cfo', label: 'Бюджет ОК' },
    ],
  },
}

export const comparisonTableData: Record<DemoLocale, { label: string; labels?: ComparisonTableLabels; columns: ComparisonColumn[]; rows: ComparisonRow[] }> = {
  en: {
    label: 'Campus plan comparison',
    columns: [
      { key: 'basic', label: 'Department', price: '$0', subtitle: 'For small teams', actionLabel: 'Start free' },
      { key: 'pro', label: 'Faculty', price: '$49/mo', badge: 'Popular', highlighted: true, actionLabel: 'Choose Faculty' },
      { key: 'campus', label: 'University', price: 'Custom', subtitle: 'Unlimited seats', actionLabel: 'Contact sales' },
    ],
    rows: [
      { key: 'tls', label: 'TLS encryption', group: 'Security', values: { basic: true, pro: true, campus: true } },
      { key: 'sso', label: 'SAML / OIDC SSO', group: 'Security', values: { basic: false, pro: true, campus: true } },
      { key: 'audit', label: 'Audit log retention', group: 'Security', values: { basic: false, pro: { status: 'partial', label: '90 days' }, campus: '5 years' } },
      { key: 'seats', label: 'Active instructors', group: 'Capacity', values: { basic: 'Up to 10', pro: 'Up to 100', campus: 'Unlimited' } },
      { key: 'storage', label: 'Course storage', group: 'Capacity', values: { basic: '10 GB', pro: '500 GB', campus: '10 TB' } },
    ],
  },
  uk: {
    label: 'Порівняння тарифних планів',
    labels: comparisonTableUk,
    columns: [
      { key: 'basic', label: 'Кафедра', price: '0 ₴', subtitle: 'Для невеликих груп', actionLabel: 'Почати безкоштовно' },
      { key: 'pro', label: 'Факультет', price: '1 890 ₴/міс', badge: 'Популярний', highlighted: true, actionLabel: 'Обрати Факультет' },
      { key: 'campus', label: 'Університет', price: 'Договірна', subtitle: 'Без обмежень', actionLabel: 'Звʼязатися' },
    ],
    rows: [
      { key: 'tls', label: 'Шифрування TLS', group: 'Безпека', values: { basic: true, pro: true, campus: true } },
      { key: 'sso', label: 'Єдиний вхід (SSO)', group: 'Безпека', values: { basic: false, pro: true, campus: true } },
      { key: 'audit', label: 'Зберігання журналу аудиту', group: 'Безпека', values: { basic: false, pro: { status: 'partial', label: '90 днів' }, campus: '5 років' } },
      { key: 'seats', label: 'Активні викладачі', group: 'Ресурси', values: { basic: 'До 10', pro: 'До 100', campus: 'Без обмежень' } },
      { key: 'storage', label: 'Сховище матеріалів', group: 'Ресурси', values: { basic: '10 ГБ', pro: '500 ГБ', campus: '10 ТБ' } },
    ],
  },
}

export const pivotTableData: Record<DemoLocale, { label: string; labels?: PivotTableLabels; locale: string; rows: string[]; columns: string[]; valueField: string; data: Record<string, unknown>[] }> = {
  en: {
    label: 'Course enrollment pivot',
    locale: 'en-US',
    rows: ['faculty', 'department'],
    columns: ['semester'],
    valueField: 'students',
    data: [
      { faculty: 'Computer Science', department: 'AI Systems', semester: 'Autumn', students: 145 },
      { faculty: 'Computer Science', department: 'Software Eng.', semester: 'Autumn', students: 210 },
      { faculty: 'Computer Science', department: 'AI Systems', semester: 'Spring', students: 130 },
      { faculty: 'Computer Science', department: 'Software Eng.', semester: 'Spring', students: 195 },
      { faculty: 'Mathematics', department: 'Algebra', semester: 'Autumn', students: 92 },
      { faculty: 'Mathematics', department: 'Geometry', semester: 'Autumn', students: 68 },
      { faculty: 'Mathematics', department: 'Algebra', semester: 'Spring', students: 88 },
      { faculty: 'Physics', department: 'Optics', semester: 'Autumn', students: 54 },
      { faculty: 'Physics', department: 'Optics', semester: 'Spring', students: 61 },
    ],
  },
  uk: {
    label: 'Зведена таблиця запису на курси',
    labels: pivotTableUk,
    locale: 'uk-UA',
    rows: ['faculty', 'department'],
    columns: ['semester'],
    valueField: 'students',
    data: [
      { faculty: 'Інформатика', department: 'Системи ШІ', semester: 'Осінь', students: 145 },
      { faculty: 'Інформатика', department: 'Інженерія ПЗ', semester: 'Осінь', students: 210 },
      { faculty: 'Інформатика', department: 'Системи ШІ', semester: 'Весна', students: 130 },
      { faculty: 'Інформатика', department: 'Інженерія ПЗ', semester: 'Весна', students: 195 },
      { faculty: 'Математика', department: 'Алгебра', semester: 'Осінь', students: 92 },
      { faculty: 'Математика', department: 'Геометрія', semester: 'Осінь', students: 68 },
      { faculty: 'Математика', department: 'Алгебра', semester: 'Весна', students: 88 },
      { faculty: 'Фізика', department: 'Оптика', semester: 'Осінь', students: 54 },
      { faculty: 'Фізика', department: 'Оптика', semester: 'Весна', students: 61 },
    ],
  },
}

export const commentThreadData: Record<DemoLocale, { label: string; labels?: CommentThreadLabels; comments: CommentItem[] }> = {
  en: {
    label: 'Syllabus review comments',
    comments: [
      {
        id: 'c1',
        author: 'Olena Kovalenko',
        authorRole: 'Reviewer',
        body: 'Can we move the accessibility lab to Week 3 so students apply it before the group project?',
        time: '10:12',
        replies: [
          {
            id: 'c2',
            author: 'Taras Melnyk',
            authorRole: 'Author',
            body: 'Good idea — updated Week 3 and moved the database workshop to Week 4.',
            time: '10:28',
            edited: true,
          },
          {
            id: 'c3',
            author: 'Iryna Bondar',
            body: 'Confirmed, lab room 204 is available for both dates.',
            time: '10:35',
          },
        ],
      },
    ],
  },
  uk: {
    label: 'Коментарі до силабусу',
    labels: commentThreadUk,
    comments: [
      {
        id: 'c1',
        author: 'Олена Коваленко',
        authorRole: 'Рецензент',
        body: 'Чи можемо перенести лабораторну з доступності на 3-й тиждень, щоб студенти застосували її перед проєктом?',
        time: '10:12',
        replies: [
          {
            id: 'c2',
            author: 'Тарас Мельник',
            authorRole: 'Автор',
            body: 'Слушна думка — оновив 3-й тиждень і переніс практикум із баз даних на 4-й.',
            time: '10:28',
            edited: true,
          },
          {
            id: 'c3',
            author: 'Ірина Бондар',
            body: 'Підтверджую, аудиторія 204 вільна на обидві дати.',
            time: '10:35',
          },
        ],
      },
    ],
  },
}

let posted = 0
/** What an application does when a comment is sent: it adds the comment to its own data. */
export function addComment(list: readonly CommentItem[], parentId: string | null, body: string, locale: DemoLocale): CommentItem[] {
  const created: CommentItem = locale === 'uk'
    ? { id: `new-${++posted}`, author: 'Ви', body, time: 'Щойно' }
    : { id: `new-${++posted}`, author: 'You', body, time: 'Just now' }
  const add = (items: readonly CommentItem[]): CommentItem[] => items.map(item => (
    item.id === parentId ? { ...item, replies: [...item.replies ?? [], created] } : item.replies ? { ...item, replies: add(item.replies) } : item
  ))
  return parentId === null ? [...list, created] : add(list)
}
export function removeComment(list: readonly CommentItem[], id: string): CommentItem[] {
  return list.filter(item => item.id !== id).map(item => (item.replies ? { ...item, replies: removeComment(item.replies, id) } : item))
}

export const activityFeedData: Record<DemoLocale, { label: string; labels?: ActivityFeedLabels; items: ActivityEvent[]; typeLabels: Record<string, string> }> = {
  en: {
    label: 'Course workspace activity',
    typeLabels: { edit: 'Edits', comment: 'Comments', publish: 'Published' },
    items: [
      { id: 'a1', type: 'edit', actor: 'Olena Kovalenko', target: 'Syllabus', summary: 'Olena updated Week 3 reading list', time: '11:20', color: 'primary' },
      { id: 'a2', type: 'edit', actor: 'Taras Melnyk', target: 'Syllabus', summary: 'Taras updated grading rubric', time: '11:18', color: 'primary' },
      { id: 'a3', type: 'edit', actor: 'Iryna Bondar', target: 'Syllabus', summary: 'Iryna added exam room numbers', time: '11:15', color: 'primary' },
      { id: 'a4', type: 'comment', actor: 'Maksym Savchenko', target: 'Lab 2', summary: 'Maksym resolved the review thread on Lab 2', time: '10:50', color: 'secondary' },
      { id: 'a5', type: 'publish', actor: 'Nataliia Tkachenko', target: 'Autumn 2026', summary: 'Nataliia published the Autumn 2026 timetable', time: '09:30', color: 'success' },
    ],
  },
  uk: {
    label: 'Стрічка активності курсу',
    labels: activityFeedUk,
    typeLabels: { edit: 'Зміни', comment: 'Коментарі', publish: 'Публікації' },
    items: [
      { id: 'a1', type: 'edit', actor: 'Олена Коваленко', target: 'Силабус', summary: 'Олена оновила список літератури 3-го тижня', time: '11:20', color: 'primary' },
      { id: 'a2', type: 'edit', actor: 'Тарас Мельник', target: 'Силабус', summary: 'Тарас оновив критерії оцінювання', time: '11:18', color: 'primary' },
      { id: 'a3', type: 'edit', actor: 'Ірина Бондар', target: 'Силабус', summary: 'Ірина додала номери аудиторій для іспиту', time: '11:15', color: 'primary' },
      { id: 'a4', type: 'comment', actor: 'Максим Савченко', target: 'Лабораторна 2', summary: 'Максим позначив обговорення Лабораторної 2 як вирішене', time: '10:50', color: 'secondary' },
      { id: 'a5', type: 'publish', actor: 'Наталія Ткаченко', target: 'Осінь 2026', summary: 'Наталія опублікувала розклад на Осінь 2026', time: '09:30', color: 'success' },
    ],
  },
}

export const seatMapData: Record<DemoLocale, {
  label: string
  labels?: SeatMapLabels
  stageLabel: string
  items: SeatMapItem[]
  floorLabel: string
  floorItems: SeatMapItem[]
  floorZones: SeatMapZone[]
}> = {
  en: {
    label: 'Lecture Hall A seats',
    stageLabel: 'Projection Screen & Stage',
    items: [
      { id: 'a1', label: 'A1', row: 'A', x: 1, y: 1, status: 'available', price: '$20' },
      { id: 'a2', label: 'A2', row: 'A', x: 2, y: 1, status: 'occupied', price: '$20' },
      { id: 'a3', label: 'A3', row: 'A', x: 3, y: 1, status: 'available', price: '$20' },
      { id: 'a4', label: 'A4', row: 'A', x: 5, y: 1, status: 'available', accessible: true, price: '$20' },
      { id: 'a5', label: 'A5', row: 'A', x: 6, y: 1, status: 'reserved', price: '$20' },
      { id: 'b1', label: 'B1', row: 'B', x: 1, y: 2, status: 'available', price: '$15' },
      { id: 'b2', label: 'B2', row: 'B', x: 2, y: 2, status: 'available', price: '$15' },
      { id: 'b3', label: 'B3', row: 'B', x: 3, y: 2, status: 'occupied', price: '$15' },
      { id: 'b4', label: 'B4', row: 'B', x: 5, y: 2, status: 'available', price: '$15' },
      { id: 'b5', label: 'B5', row: 'B', x: 6, y: 2, status: 'available', price: '$15' },
    ],
    floorLabel: 'Library Floor 2 coworking plan',
    floorZones: [
      { id: 'quiet', label: 'Quiet Study Zone', x: 1, y: 1, width: 4, height: 3, kind: 'zone' },
      { id: 'meet', label: 'Meeting Rooms', x: 6, y: 1, width: 3, height: 3, kind: 'room' },
    ],
    floorItems: [
      { id: 'd1', label: 'Desk 1', x: 1.5, y: 2, status: 'available' },
      { id: 'd2', label: 'Desk 2', x: 3, y: 2, status: 'occupied' },
      { id: 'r1', label: 'Room A', x: 6.5, y: 1.8, width: 2, height: 1.5, status: 'available', description: '6 seats, whiteboard' },
    ],
  },
  uk: {
    label: 'Схема місць аудиторії А',
    labels: seatMapUk,
    stageLabel: 'Екран та кафедра',
    items: [
      { id: 'a1', label: 'A1', row: 'A', x: 1, y: 1, status: 'available', price: '450 ₴' },
      { id: 'a2', label: 'A2', row: 'A', x: 2, y: 1, status: 'occupied', price: '450 ₴' },
      { id: 'a3', label: 'A3', row: 'A', x: 3, y: 1, status: 'available', price: '450 ₴' },
      { id: 'a4', label: 'A4', row: 'A', x: 5, y: 1, status: 'available', accessible: true, price: '450 ₴' },
      { id: 'a5', label: 'A5', row: 'A', x: 6, y: 1, status: 'reserved', price: '450 ₴' },
      { id: 'b1', label: 'B1', row: 'B', x: 1, y: 2, status: 'available', price: '350 ₴' },
      { id: 'b2', label: 'B2', row: 'B', x: 2, y: 2, status: 'available', price: '350 ₴' },
      { id: 'b3', label: 'B3', row: 'B', x: 3, y: 2, status: 'occupied', price: '350 ₴' },
      { id: 'b4', label: 'B4', row: 'B', x: 5, y: 2, status: 'available', price: '350 ₴' },
      { id: 'b5', label: 'B5', row: 'B', x: 6, y: 2, status: 'available', price: '350 ₴' },
    ],
    floorLabel: 'План 2-го поверху бібліотеки',
    floorZones: [
      { id: 'quiet', label: 'Тиха зона', x: 1, y: 1, width: 4, height: 3, kind: 'zone' },
      { id: 'meet', label: 'Переговорні', x: 6, y: 1, width: 3, height: 3, kind: 'room' },
    ],
    floorItems: [
      { id: 'd1', label: 'Стіл 1', x: 1.5, y: 2, status: 'available' },
      { id: 'd2', label: 'Стіл 2', x: 3, y: 2, status: 'occupied' },
      { id: 'r1', label: 'Зала А', x: 6.5, y: 1.8, width: 2, height: 1.5, status: 'available', description: '6 місць, дошка' },
    ],
  },
}
