import '@umstack/core/css/agenda-list'
import { AgendaListController } from '@umstack/core'
import { getElementI18n, observeElementI18n } from './um-locale.js'
import type {
  AgendaListLabels,
  AgendaListMoveEvent,
  AgendaListOptions,
  ScheduleEvent,
} from '@umstack/core'

export type {
  AgendaListLabels,
  AgendaListMoveEvent,
  AgendaListOptions,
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

export class UmAgendaList extends HTMLElement {
  static observedAttributes = [
    'events', 'start-date', 'end-date', 'show-empty-days', 'today',
    'locale', 'time-zone', 'heading-level', 'label', 'aria-label', 'read-only',
    'allow-move',
  ]

  private _events: readonly ScheduleEvent[] = []
  private _labels: Partial<AgendaListLabels> | undefined
  private _stopI18n: (() => void) | undefined
  private _onEventMove: ((move: AgendaListMoveEvent) => unknown) | undefined
  private _root: HTMLElement | undefined
  private _controller: AgendaListController | undefined

  get events(): readonly ScheduleEvent[] { return this._events }
  set events(value: readonly ScheduleEvent[]) { this._events = [...(value ?? [])]; this._controller?.sync() }

  get labels(): Partial<AgendaListLabels> | undefined { return this._labels }
  set labels(value: Partial<AgendaListLabels> | undefined) { this._labels = value; this._controller?.sync() }

  get onEventMove(): ((move: AgendaListMoveEvent) => unknown) | undefined { return this._onEventMove }
  set onEventMove(value: ((move: AgendaListMoveEvent) => unknown) | undefined) { this._onEventMove = value; this._controller?.sync() }

  get readOnly(): boolean { return this.hasAttribute('read-only') }
  set readOnly(value: boolean) { this.toggleAttribute('read-only', Boolean(value)) }

  get showEmptyDays(): boolean { return this.hasAttribute('show-empty-days') }
  set showEmptyDays(value: boolean) { this.toggleAttribute('show-empty-days', Boolean(value)) }

  get allowMove(): boolean { return this.hasAttribute('allow-move') }
  set allowMove(value: boolean) { this.toggleAttribute('allow-move', Boolean(value)) }

  connectedCallback() {
    if (!this._root) {
      for (const prop of ['events', 'labels', 'onEventMove', 'readOnly', 'showEmptyDays', 'allowMove'] as const) {
        const own = Object.getOwnPropertyDescriptor(this, prop)
        if (!own) continue
        delete (this as Record<string, unknown>)[prop]
        Object.assign(this, { [prop]: own.value })
      }
      this._root = document.createElement('section')
      this._root.className = 'agenda-list'
      this.replaceChildren(this._root)
      this._controller = new AgendaListController(this._root, () => this.options())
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

  private emit<T>(name: string, detail: T) {
    this.dispatchEvent(new CustomEvent(name, { detail, bubbles: true, composed: true }))
  }

  private options(): AgendaListOptions {
    const levelRaw = this.getAttribute('heading-level')
    const headingLevel = levelRaw ? Number(levelRaw) : undefined
    const moveEnabled = this.allowMove || Boolean(this._onEventMove)
    return {
      events: this._events,
      startDate: this.getAttribute('start-date') ?? undefined,
      endDate: this.getAttribute('end-date') ?? undefined,
      showEmptyDays: this.showEmptyDays,
      today: this.getAttribute('today') ?? undefined,
      locale: this.getAttribute('locale') ?? undefined,
      timeZone: this.getAttribute('time-zone') ?? undefined,
      headingLevel: Number.isNaN(headingLevel) ? undefined : headingLevel,
      label: this.getAttribute('aria-label') ?? this.getAttribute('label') ?? undefined,
      readOnly: this.readOnly,
      labels: this._labels,
      i18n: getElementI18n(this),
      onSelectEvent: event => this.emit('um-select-event', { event }),
      onEventMove: moveEnabled
        ? move => {
            const answer = this._onEventMove?.(move)
            this.emit('um-event-move', move)
            return answer
          }
        : undefined,
    }
  }
}
