import type { ChatMessageLabels, ChatMessageListLabels } from '@umstack/core'
import type { LoadScreen, ScreenLocale } from '../screen'

export interface ChatSource {
  title: string
  url: string
}

export interface ChatAnswer {
  text: string
  /** Empty when the answer does not come from a document. */
  sources: ChatSource[]
}

export interface ChatData {
  welcome: string
  prompts: string[]
  /** Your request. A rejected promise shows a failed answer that can be asked again. */
  ask: (question: string, signal: AbortSignal) => Promise<ChatAnswer>
}

export interface ChatEntry extends ChatAnswer {
  id: number
  from: 'user' | 'assistant'
  status: 'sent' | 'streaming' | 'failed'
  date: string
}

export interface ChatState {
  entries: ChatEntry[]
  prompts: string[]
  draft: string
  error: string
  busy: boolean
}

export const chatTexts = {
  en: {
    title: 'Course assistant',
    subtitle: 'Answers come from the course handbook, with links to the pages used.',
    emptyTitle: 'The assistant is not set up',
    emptyText: 'Add a handbook to the course to start asking questions.',
    you: 'You',
    assistant: 'Assistant',
    messages: 'Conversation',
    prompts: 'Example questions',
    question: 'Your question',
    send: 'Send',
    newChat: 'New chat',
    retry: 'Ask again',
    noQuestion: 'Write a question first.',
    waiting: 'Looking in the handbook…',
    failed: 'The answer did not arrive.',
    unknown: 'The handbook does not answer this. Ask your teacher.',
  },
  uk: {
    title: 'Помічник курсу',
    subtitle: 'Відповідає за довідником курсу та показує використані сторінки.',
    emptyTitle: 'Помічника ще не налаштовано',
    emptyText: 'Додайте до курсу довідник, щоб ставити запитання.',
    you: 'Ви',
    assistant: 'Помічник',
    messages: 'Розмова',
    prompts: 'Приклади запитань',
    question: 'Ваше запитання',
    send: 'Надіслати',
    newChat: 'Нова розмова',
    retry: 'Запитати ще раз',
    noQuestion: 'Спочатку напишіть запитання.',
    waiting: 'Шукаю в довіднику…',
    failed: 'Відповідь не надійшла.',
    unknown: 'У довіднику немає відповіді на це. Запитайте викладача.',
  },
} satisfies Record<ScreenLocale, object>

/** Words that the message parts add for people who cannot see them. */
export const chatLabels: Record<ScreenLocale, { message: Partial<ChatMessageLabels>; list: Partial<ChatMessageListLabels> }> = {
  en: { message: {}, list: {} },
  uk: {
    message: {
      message: (author, time) => time ? `${author}, ${time}` : author,
      sent: 'Надіслано',
      streaming: 'Пише',
      failed: 'Помилка',
      sources: 'Джерела',
      actions: 'Дії з повідомленням',
      newTab: 'відкриється в новій вкладці',
    },
    list: {
      latest: 'До останнього повідомлення',
      newMessages: () => 'Є нові повідомлення',
      writing: author => `${author} пише`,
      announcement: (author, text) => `${author}: ${text}`,
    },
  },
}

/** Waits like a server, and stops at once when the request is cancelled. */
function pause(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(resolve, ms)
    signal.addEventListener('abort', () => {
      clearTimeout(timer)
      reject(signal.reason)
    }, { once: true })
  })
}

export const loadChat: LoadScreen<ChatData> = async locale => {
  const uk = locale === 'uk'
  const answers: [question: string, answer: ChatAnswer][] = uk ? [
    ['Коли здавати курсову роботу?', { text: 'Курсову роботу потрібно здати до 20 травня. Після цієї дати знімають 5 балів за кожен день.', sources: [{ title: 'Довідник курсу, розділ «Строки»', url: 'https://example.com/handbook/deadlines' }] }],
    ['Як оформити список джерел?', { text: 'Джерела подають за абеткою. Для кожного вкажіть автора, назву та рік.', sources: [{ title: 'Довідник курсу, розділ «Джерела»', url: 'https://example.com/handbook/sources' }, { title: 'Приклади оформлення', url: 'https://example.com/handbook/examples' }] }],
  ] : [
    ['When is the course paper due?', { text: 'Hand in the course paper by 20 May. After that date it loses 5 points for each day.', sources: [{ title: 'Course handbook, “Deadlines”', url: 'https://example.com/handbook/deadlines' }] }],
    ['How do I list my sources?', { text: 'List the sources in alphabetical order. Give the author, the title and the year of each one.', sources: [{ title: 'Course handbook, “Sources”', url: 'https://example.com/handbook/sources' }, { title: 'Examples', url: 'https://example.com/handbook/examples' }] }],
  ]
  const offline = uk ? 'Що буде, якщо зв’язок зникне?' : 'What if the connection is lost?'
  let lost = false
  return {
    status: 'ready',
    data: {
      welcome: uk ? 'Вітаю! Запитайте про строки, оцінювання або джерела.' : 'Hello! Ask me about deadlines, grades or sources.',
      prompts: [...answers.map(([question]) => question), offline],
      ask: async (question, signal) => {
        await pause(700, signal)
        if (question === offline && !lost) {
          lost = true
          throw new Error('The sample connection was lost')
        }
        if (question === offline) return { text: uk ? 'Зв’язок відновлено. Ваше запитання не загубилося.' : 'The connection is back. Your question was not lost.', sources: [] }
        return answers.find(([known]) => known.toLowerCase() === question.toLowerCase())?.[1]
          ?? { text: chatTexts[locale].unknown, sources: [] }
      },
    },
  }
}

export interface ChatControls {
  open: (data: ChatData) => void
  write: (draft: string) => void
  /** Sends the text, or the draft when it is left out. Returns `false` when there is nothing to send. */
  send: (text?: string) => boolean
  retry: (id: number) => void
  reset: () => void
  /** Cancels the open question. Call it when the screen closes. */
  stop: () => void
}

export function startChat(): ChatState {
  return { entries: [], prompts: [], draft: '', error: '', busy: false }
}

/** Keeps the messages and the open question. `onChange` gets a new state object after every change. */
export function createChat(locale: ScreenLocale, onChange: (state: ChatState) => void): ChatControls {
  const texts = chatTexts[locale]
  let state = startChat()
  let data: ChatData | undefined
  let request: AbortController | undefined
  let lastId = 0
  const set = (change: Partial<ChatState>) => {
    state = { ...state, ...change }
    onChange(state)
  }
  const entry = (from: ChatEntry['from'], text: string, status: ChatEntry['status'] = 'sent'): ChatEntry =>
    ({ id: ++lastId, from, text, status, sources: [], date: new Date().toISOString() })
  const update = (id: number, change: Partial<ChatEntry>) =>
    set({ busy: change.status === 'streaming', entries: state.entries.map(item => item.id === id ? { ...item, ...change, date: new Date().toISOString() } : item) })
  const stop = () => request?.abort()

  const answer = (id: number, question: string) => {
    const { signal } = request = new AbortController()
    data!.ask(question, signal).then(
      result => { if (!signal.aborted) update(id, { ...result, status: 'sent' }) },
      () => { if (!signal.aborted) update(id, { text: texts.failed, status: 'failed' }) },
    )
  }
  const reset = () => {
    stop()
    set({ entries: data ? [entry('assistant', data.welcome)] : [], prompts: data?.prompts ?? [], draft: '', error: '', busy: false })
  }

  return {
    open: loaded => {
      data = loaded
      reset()
    },
    write: draft => set({ draft, error: '' }),
    send: (text = state.draft) => {
      const question = text.trim()
      if (state.busy || !data) return false
      if (!question) {
        set({ error: texts.noQuestion })
        return false
      }
      const reply = entry('assistant', texts.waiting, 'streaming')
      set({ entries: [...state.entries, entry('user', question), reply], draft: '', error: '', busy: true })
      answer(reply.id, question)
      return true
    },
    retry: id => {
      const index = state.entries.findIndex(item => item.id === id)
      const question = state.entries[index - 1]
      if (state.busy || !question || state.entries[index]?.status !== 'failed') return
      update(id, { text: texts.waiting, status: 'streaming' })
      answer(id, question.text)
    },
    reset,
    stop,
  }
}

export function formatTime(locale: ScreenLocale, iso: string): string {
  return new Intl.DateTimeFormat(locale === 'uk' ? 'uk-UA' : 'en-GB', { hour: '2-digit', minute: '2-digit' }).format(new Date(iso))
}
