import '@umstack/core/css/dropdown'
import '@umstack/core/css/event-calendar'
import { EventCalendarController } from '@umstack/core'
import { getElementI18n, observeElementI18n } from './um-locale.js'
import type {
  DayOfWeek,
  EventCalendarLabels,
  EventCalendarMoveEvent,
  EventCalendarOptions,
  EventCalendarView,
  ScheduleEvent,
} from '@umstack/core'

export { moveScheduleEvent } from '@umstack/core'
export type {
  EventCalendarLabels,
  EventCalendarMoveEvent,
  EventCalendarOptions,
  EventCalendarView,
  ScheduleEvent,
}

function parseJsonArray<T>(raw: string | null): T[] {
  if (!raw) return []
  try {
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed as T[] : []
  } catch {
    return []
  }
}

export class UmEventCalendar extends HTMLElement {
  static observedAttributes = [
    'events', 'view', 'default-view', 'date', 'default-date', 'today',
    'locale', 'time-zone', 'first-day-of-week', 'show-week-numbers', 'start-hour', 'end-hour',
    'step-minutes', 'label', 'aria-label', 'read-only',
  ]

  private _events: readonly ScheduleEvent[] = []
  private _view: EventCalendarView | undefined
  private _date: string | undefined
  private _labels: Partial<EventCalendarLabels> | undefined
  private _stopI18n: (() => void) | undefined
  private _root: HTMLElement | undefined
  private _controller: EventCalendarController | undefined

  get events(): readonly ScheduleEvent[] { return this._events }
  set events(value: readonly ScheduleEvent[]) { this._events = [...(value ?? [])]; this._controller?.sync() }

  get view(): EventCalendarView | undefined { return this._view ?? this.readViewAttr('view') }
  set view(value: EventCalendarView | undefined) { this._view = value; this._controller?.sync() }

  get date(): string | undefined { return this._date ?? this.getAttribute('date') ?? undefined }
  set date(value: string | undefined) { this._date = value; this._controller?.sync() }

  get labels(): Partial<EventCalendarLabels> | undefined { return this._labels }
  set labels(value: Partial<EventCalendarLabels> | undefined) { this._labels = value; this._controller?.sync() }

  get readOnly(): boolean { return this.hasAttribute('read-only') }
  set readOnly(value: boolean) { this.toggleAttribute('read-only', Boolean(value)) }

  get showWeekNumbers(): boolean { return this.hasAttribute('show-week-numbers') }
  set showWeekNumbers(value: boolean) { this.toggleAttribute('show-week-numbers', Boolean(value)) }

  connectedCallback() {
    if (!this._root) {
      for (const prop of ['events', 'view', 'date', 'labels', 'readOnly', 'showWeekNumbers'] as const) {
        const own = Object.getOwnPropertyDescriptor(this, prop)
        if (!own) continue
        delete (this as Record<string, unknown>)[prop]
        Object.assign(this, { [prop]: own.value })
      }
      this._root = document.createElement('section')
      this._root.className = 'event-calendar'
      this.replaceChildren(this._root)
      this._controller = new EventCalendarController(this._root, () => this.options())
    }
    this.syncHostAttrs()
    this._controller!.connect()
    this._stopI18n?.()
    this._stopI18n = observeElementI18n(this, () => this._controller?.sync())
  }

  disconnectedCallback() {
    this._stopI18n?.()
    this._stopI18n = undefined
    this._controller?.disconnect()
  }

  attributeChangedCallback(name: string, oldValue: string | null, newValue: string | null) {
    if (oldValue === newValue) return
    if (name === 'events') this._events = parseJsonArray<ScheduleEvent>(newValue)
    this.syncHostAttrs()
    this._controller?.sync()
  }

  private syncHostAttrs() {
    if (!this._root) return
    const label = this.getAttribute('aria-label') ?? this.getAttribute('label')
    if (label) this._root.setAttribute('aria-label', label)
    else this._root.removeAttribute('aria-label')
  }

  private readViewAttr(name: string): EventCalendarView | undefined {
    const val = this.getAttribute(name)
    return val === 'month' || val === 'week' || val === 'day' ? val : undefined
  }

  private readNumAttr(name: string): number | undefined {
    const val = this.getAttribute(name)
    if (val === null || val.trim() === '') return undefined
    const n = Number(val)
    return Number.isNaN(n) ? undefined : n
  }

  private emit<T>(name: string, detail: T) {
    this.dispatchEvent(new CustomEvent(name, { detail, bubbles: true, composed: true }))
  }

  private options(): EventCalendarOptions {
    return {
      events: this._events,
      view: this.view,
      defaultView: this.readViewAttr('default-view'),
      date: this.date,
      defaultDate: this.getAttribute('default-date') ?? undefined,
      today: this.getAttribute('today') ?? undefined,
      locale: this.getAttribute('locale') ?? undefined,
      timeZone: this.getAttribute('time-zone') ?? undefined,
      firstDayOfWeek: (this.getAttribute('first-day-of-week') as DayOfWeek | null) ?? undefined,
      showWeekNumbers: this.showWeekNumbers,
      startHour: this.readNumAttr('start-hour'),
      endHour: this.readNumAttr('end-hour'),
      stepMinutes: this.readNumAttr('step-minutes'),
      label: this.getAttribute('aria-label') ?? this.getAttribute('label') ?? undefined,
      readOnly: this.readOnly,
      labels: this._labels,
      i18n: getElementI18n(this),
      onViewChange: view => this.emit('um-view-change', { view }),
      onDateChange: date => this.emit('um-date-change', { date }),
      onSelectEvent: event => this.emit('um-select-event', { event }),
      onEventMove: move => this.emit('um-event-move', move),
    }
  }
}
