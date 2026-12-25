import type { ChatMessageLabels, ChatMessageListLabels, ChatMessageOptions } from '@umstack/core'
import { getContentLocale } from './i18n'
import './chat-example.css'

export interface ChatExampleMessage extends ChatMessageOptions {
  id: string
  text: string
}

export interface ChatExampleState {
  messages: ChatExampleMessage[]
  hasOlder: boolean
  loadingOlder: boolean
  /** An answer is still being written. */
  busy: boolean
}

const texts = {
  en: {
    me: 'You', assistant: 'Course assistant', classmate: 'Olena Kovalenko',
    conversation: 'Course assistant', input: 'Message', placeholder: 'Ask about the course', send: 'Send', stop: 'Stop answer', retry: 'Retry',
    copy: 'Copy answer', copied: 'Copied', receive: 'Receive a message', noConnection: 'Not sent. No connection',
    question: 'When is the algebra exam?',
    first: 'The algebra exam is on 18 January at 09:00 in room 204. Bring your student card.',
    followUp: 'Can I use a calculator?',
    second: 'Yes, but only a simple one. Phones and graphing calculators stay outside the room.',
    answer: [
      'You can retake the exam once, two weeks after the results are published. Register in your account at least three days before the date.',
      'If you were ill, send the certificate to the dean’s office within five working days. The retake then counts as your first attempt, and your scholarship does not change.',
    ],
    incoming: ['Has anyone finished problem 7?', 'I think the answer is 42.', 'The library is open until 22:00 today.'],
    older: (index: number) => `Earlier note ${index}: the slides for this lecture are in the course files.`,
    sources: [{ title: 'Exam rules', url: 'https://example.com/exam-rules' }, { title: 'Algebra course', url: '#chat-message' }],
    message: {} as Partial<ChatMessageLabels>,
    list: {} as Partial<ChatMessageListLabels>,
  },
  uk: {
    me: 'Ви', assistant: 'Помічник курсу', classmate: 'Олена Коваленко',
    conversation: 'Помічник курсу', input: 'Повідомлення', placeholder: 'Запитайте про курс', send: 'Надіслати', stop: 'Зупинити відповідь', retry: 'Повторити',
    copy: 'Копіювати відповідь', copied: 'Скопійовано', receive: 'Отримати повідомлення', noConnection: 'Не надіслано. Немає з’єднання',
    question: 'Коли іспит з алгебри?',
    first: 'Іспит з алгебри 18 січня о 09:00 в аудиторії 204. Візьміть студентський квиток.',
    followUp: 'Чи можна користуватися калькулятором?',
    second: 'Так, але лише простим. Телефони та графічні калькулятори залишають за межами аудиторії.',
    answer: [
      'Іспит можна перескласти один раз, через два тижні після оголошення результатів. Зареєструйтеся у своєму кабінеті щонайменше за три дні.',
      'Якщо ви хворіли, надішліть довідку до деканату протягом п’яти робочих днів. Тоді перескладання зарахують як першу спробу, а стипендія не зміниться.',
    ],
    incoming: ['Хтось уже розв’язав задачу 7?', 'Здається, відповідь 42.', 'Бібліотека сьогодні працює до 22:00.'],
    older: (index: number) => `Попередня нотатка ${index}: слайди цієї лекції є у файлах курсу.`,
    sources: [{ title: 'Правила іспитів', url: 'https://example.com/exam-rules' }, { title: 'Курс алгебри', url: '#chat-message' }],
    message: {
      sending: 'Надсилається', sent: 'Надіслано', delivered: 'Доставлено', read: 'Прочитано', streaming: 'Пише', failed: 'Помилка',
      sources: 'Джерела', actions: 'Дії з повідомленням', newTab: 'відкриється в новій вкладці',
    } as Partial<ChatMessageLabels>,
    list: {
      messages: 'Повідомлення', latest: 'До останнього', loadOlder: 'Завантажити старіші', loadingOlder: 'Завантаження старіших',
      newMessages: count => `Нових повідомлень: ${count}`,
      olderLoaded: count => `Завантажено старіших повідомлень: ${count}`,
      writing: author => `${author} пише`,
    } as Partial<ChatMessageListLabels>,
  },
}

export type ChatExampleText = (typeof texts)['en']
export function chatExampleText(): ChatExampleText { return texts[getContentLocale()] }

/** Letters for the avatar, without the photo that a real application would show. */
export function chatExampleInitials(author: string): string {
  return author.split(' ').slice(0, 2).map(word => word[0]).join('').toUpperCase()
}

/** One simulated conversation, so every framework demo behaves the same. Nothing leaves the page. */
export class ChatExample {
  readonly text = chatExampleText()
  state: ChatExampleState
  private nextId = 0
  private answers = 0
  private received = 0
  private olderPages = 2
  private stream: ReturnType<typeof setInterval> | undefined
  private readonly timers = new Set<ReturnType<typeof setTimeout>>()

  private readonly onChange: (state: ChatExampleState) => void

  constructor(onChange: (state: ChatExampleState) => void) {
    this.onChange = onChange
    const { text } = this
    this.state = {
      hasOlder: true,
      loadingOlder: false,
      busy: false,
      messages: [
        this.create(text.me, text.question, { side: 'end', status: 'read', time: '10:24' }),
        this.create(text.assistant, text.first, { variant: 'plain', time: '10:24', sources: text.sources }),
        this.create(text.me, text.followUp, { side: 'end', status: 'read', time: '10:26' }),
        this.create(text.assistant, text.second, { variant: 'plain', time: '10:26' }),
      ],
    }
  }

  /** The third message fails on purpose, so that the retry action can be tried. */
  send(value: string): void {
    const text = value.trim()
    if (!text || this.state.busy) return
    const message = this.create(this.text.me, text, { side: 'end', status: 'sending', time: this.time() })
    this.update({ busy: true, messages: [...this.state.messages, message] })
    this.deliver(message.id, ++this.answers === 3)
  }

  retry(id: string): void {
    if (this.state.busy) return
    this.patch(id, { status: 'sending', statusText: undefined }, { busy: true })
    this.deliver(id, false)
  }

  stop(): void {
    clearInterval(this.stream)
    this.stream = undefined
    const writing = this.state.messages.find(message => message.status === 'streaming')
    if (writing) this.patch(writing.id, { status: undefined }, { busy: false })
  }

  receive(): void {
    const { classmate, incoming } = this.text
    const previous = this.state.messages.at(-1)
    const message = this.create(classmate, incoming[this.received++ % incoming.length]!, { time: this.time(), continued: previous?.author === classmate })
    this.update({ messages: [...this.state.messages, message] })
  }

  loadOlder(): void {
    if (this.state.loadingOlder || !this.state.hasOlder) return
    this.update({ loadingOlder: true })
    this.later(900, () => {
      this.olderPages--
      const older = Array.from({ length: 5 }, (_, index) =>
        this.create(this.text.classmate, this.text.older(this.olderPages * 5 + index + 1), { time: '09:15', continued: index > 0 }))
      this.update({ loadingOlder: false, hasOlder: this.olderPages > 0, messages: [...older, ...this.state.messages] })
    })
  }

  dispose(): void {
    clearInterval(this.stream)
    this.timers.forEach(clearTimeout)
    this.timers.clear()
  }

  private deliver(id: string, fails: boolean): void {
    this.later(500, () => {
      if (fails) {
        this.patch(id, { status: 'failed', statusText: this.text.noConnection }, { busy: false })
        return
      }
      this.patch(id, { status: 'read' })
      this.answer()
    })
  }

  private answer(): void {
    const { assistant, answer, sources } = this.text
    const message = this.create(assistant, '', { variant: 'plain', status: 'streaming', time: this.time() })
    this.update({ messages: [...this.state.messages, message] })
    const words = answer.join('\n').split(' ')
    let count = 0
    this.stream = setInterval(() => {
      const text = words.slice(0, ++count).join(' ')
      if (count < words.length) { this.patch(message.id, { text }); return }
      clearInterval(this.stream)
      this.stream = undefined
      this.patch(message.id, { text, status: undefined, sources }, { busy: false })
    }, 70)
  }

  private create(author: string, text: string, options: Partial<ChatExampleMessage>): ChatExampleMessage {
    return { id: `message-${++this.nextId}`, author, text, labels: this.text.message, ...options }
  }

  private time(): string { return new Date().toLocaleTimeString(getContentLocale(), { hour: '2-digit', minute: '2-digit' }) }

  private later(delay: number, run: () => void): void {
    const timer = setTimeout(() => { this.timers.delete(timer); run() }, delay)
    this.timers.add(timer)
  }

  private patch(id: string, next: Partial<ChatExampleMessage>, state: Partial<ChatExampleState> = {}): void {
    this.update({ ...state, messages: this.state.messages.map(message => message.id === id ? { ...message, ...next } : message) })
  }

  private update(next: Partial<ChatExampleState>): void {
    this.state = { ...this.state, ...next }
    this.onChange(this.state)
  }
}

/** Read and clear the composer. Enter submits, because the field is a native text input. */
export function takeChatInput(event: Event, form = event.currentTarget as HTMLFormElement): string {
  event.preventDefault()
  const input = form.elements.namedItem('message') as HTMLInputElement
  const { value } = input
  form.reset()
  return value
}
