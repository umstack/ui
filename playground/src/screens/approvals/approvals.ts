import { countText, type LoadScreen, type ScreenLocale } from '../screen'

export type Decision = 'approved' | 'changes' | 'rejected'
export type ApprovalFilter = 'pending' | 'decided' | 'all'

export interface ApprovalRequest {
  id: string
  title: string
  author: string
  date: string
  text: string
  status: 'pending' | Decision
  note: string
}

export interface ApprovalsState {
  requests: ApprovalRequest[]
  filter: ApprovalFilter
  selected?: string
  note: string
  error: string
  message: string
}

export const approvalsTexts = {
  en: {
    title: 'Approvals',
    subtitle: 'Requests that wait for your decision.',
    emptyTitle: 'There are no requests',
    emptyText: 'New requests will appear here.',
    filter: 'Show',
    filters: [{ value: 'pending', label: 'Waiting for me' }, { value: 'decided', label: 'Decided' }, { value: 'all', label: 'All requests' }],
    list: 'Requests',
    statuses: { pending: 'Waiting', approved: 'Approved', changes: 'Changes requested', rejected: 'Rejected' },
    from: 'From',
    sent: 'Sent',
    note: 'Note for the author',
    noteHint: 'Needed when you ask for changes or reject.',
    noteError: 'Explain what to change, so the author knows what to do.',
    approve: 'Approve',
    changes: 'Ask for changes',
    reject: 'Reject',
    noneTitle: 'Nothing to show',
    noneText: 'No request matches this choice.',
    clearTitle: 'You are done',
    clearText: 'No requests are waiting for your decision.',
    showAll: 'Show all requests',
    decided: (title: string, status: string) => `${title}: ${status.toLowerCase()}.`,
  },
  uk: {
    title: 'Погодження',
    subtitle: 'Запити, які чекають на ваше рішення.',
    emptyTitle: 'Запитів немає',
    emptyText: 'Нові запити з’являтимуться тут.',
    filter: 'Показати',
    filters: [{ value: 'pending', label: 'Чекають на мене' }, { value: 'decided', label: 'З рішенням' }, { value: 'all', label: 'Усі запити' }],
    list: 'Запити',
    statuses: { pending: 'Очікує', approved: 'Погоджено', changes: 'Потрібні зміни', rejected: 'Відхилено' },
    from: 'Автор',
    sent: 'Надіслано',
    note: 'Коментар для автора',
    noteHint: 'Обов’язковий, якщо потрібні зміни або запит відхилено.',
    noteError: 'Поясніть, що змінити, щоб автор знав, що робити далі.',
    approve: 'Погодити',
    changes: 'Попросити змінити',
    reject: 'Відхилити',
    noneTitle: 'Немає що показати',
    noneText: 'Для цього вибору немає запитів.',
    clearTitle: 'Усе розглянуто',
    clearText: 'Жоден запит не чекає на ваше рішення.',
    showAll: 'Показати всі запити',
    decided: (title: string, status: string) => `${title}: ${status.toLowerCase()}.`,
  },
} satisfies Record<ScreenLocale, object>

export const approvalColors = { pending: 'default', approved: 'success', changes: 'warning', rejected: 'danger' } as const

export const loadApprovals: LoadScreen<ApprovalRequest[]> = async locale => {
  const uk = locale === 'uk'
  const request = (id: string, title: string, author: string, date: string, text: string): ApprovalRequest =>
    ({ id, title, author, date, text, status: 'pending', note: '' })
  return {
    status: 'ready',
    data: uk ? [
      request('r1', 'Новий модуль зі статистики', 'Марко Левченко', '2026-12-23T08:20:00Z', 'Додати модуль про перевірку гіпотез: чотири лекції та одна практична робота.'),
      request('r2', 'Перенесення іспиту', 'Ірина Бондар', '2026-12-22T14:05:00Z', 'Перенести іспит із 12 на 14 січня, бо аудиторія 214 зайнята.'),
      request('r3', 'Гостьова лекція', 'Тарас Мельник', '2026-12-21T11:30:00Z', 'Запросити редакторку міської газети на лекцію про роботу з джерелами.'),
    ] : [
      request('r1', 'New statistics module', 'Marko Levchenko', '2026-12-23T08:20:00Z', 'Add a module about testing ideas with data: four lectures and one practical task.'),
      request('r2', 'Move the exam', 'Iryna Bondar', '2026-12-22T14:05:00Z', 'Move the exam from 12 to 14 January, because room 214 is taken.'),
      request('r3', 'Guest lecture', 'Taras Melnyk', '2026-12-21T11:30:00Z', 'Invite an editor of the city newspaper to talk about work with sources.'),
    ],
  }
}

export function startApprovals(requests: ApprovalRequest[] = []): ApprovalsState {
  return { requests, filter: 'pending', selected: requests[0]?.id, note: '', error: '', message: '' }
}

export function visibleApprovals({ requests, filter }: Pick<ApprovalsState, 'requests' | 'filter'>): ApprovalRequest[] {
  return requests.filter(request => filter === 'all' || (request.status === 'pending') === (filter === 'pending'))
}

export function selectedApproval(state: ApprovalsState): ApprovalRequest | undefined {
  return visibleApprovals(state).find(request => request.id === state.selected)
}

export function approvalsCount(state: ApprovalsState, locale: ScreenLocale): string {
  const count = state.requests.filter(request => request.status === 'pending').length
  return locale === 'uk'
    ? `Очікують на рішення: ${countText('uk', count, { one: 'запит', few: 'запити', many: 'запитів', other: 'запиту' })}`
    : `${countText('en', count, { one: 'request is', other: 'requests are' })} waiting`
}

export function filterApprovals(state: ApprovalsState, filter: string): ApprovalsState {
  const next = { ...state, filter: filter as ApprovalFilter }
  return { ...next, selected: visibleApprovals(next)[0]?.id, note: '', error: '', message: '' }
}

export function selectApproval(state: ApprovalsState, id: string): ApprovalsState {
  return { ...state, selected: id, note: '', error: '', message: '' }
}

export function writeApprovalNote(state: ApprovalsState, note: string): ApprovalsState {
  return { ...state, note, error: '' }
}

/** Saves the decision and opens the next request that is still waiting. */
export function decideApproval(state: ApprovalsState, status: Decision, locale: ScreenLocale): ApprovalsState {
  const texts = approvalsTexts[locale]
  const request = selectedApproval(state)
  if (!request || request.status !== 'pending') return state
  const note = state.note.trim()
  if (status !== 'approved' && !note) return { ...state, error: texts.noteError, message: '' }
  const requests = state.requests.map(item => item.id === request.id ? { ...item, status, note } : item)
  const next = requests.find(item => item.status === 'pending')
  return {
    ...state,
    requests,
    selected: state.filter === 'pending' || next ? next?.id : request.id,
    note: '',
    error: '',
    message: texts.decided(request.title, texts.statuses[status]),
  }
}
