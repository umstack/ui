import '@umstack/core/css/dropdown'
import '@umstack/core/css/timetable'
import { TimetableController } from '@umstack/core'
import { getElementI18n, observeElementI18n } from './um-locale.js'
import type {
  TimetableDay,
  TimetableEntry,
  TimetableLabels,
  TimetableMoveEvent,
  TimetableOptions,
  TimetablePeriod,
  TimetableWeek,
} from '@umstack/core'

export { moveTimetableEntry } from '@umstack/core'
export type {
  TimetableDay,
  TimetableEntry,
  TimetableLabels,
  TimetableMoveEvent,
  TimetableOptions,
  TimetablePeriod,
  TimetableWeek,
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

export class UmTimetable extends HTMLElement {
  static observedAttributes = [
    'days', 'periods', 'entries', 'room', 'default-room',
    'hide-room-filter', 'week', 'default-week', 'hide-week-filter', 'layout', 'today', 'heading-level', 'label', 'aria-label', 'read-only',
  ]

  private _days: readonly TimetableDay[] = []
  private _periods: readonly TimetablePeriod[] = []
  private _entries: readonly TimetableEntry[] = []
  private _room: string | undefined
  private _week: TimetableWeek | '' | undefined
  private _labels: Partial<TimetableLabels> | undefined
  private _stopI18n: (() => void) | undefined
  private _root: HTMLElement | undefined
  private _controller: TimetableController | undefined

  get days(): readonly TimetableDay[] { return this._days }
  set days(value: readonly TimetableDay[]) { this._days = [...(value ?? [])]; this._controller?.sync() }

  get periods(): readonly TimetablePeriod[] { return this._periods }
  set periods(value: readonly TimetablePeriod[]) { this._periods = [...(value ?? [])]; this._controller?.sync() }

  get entries(): readonly TimetableEntry[] { return this._entries }
  set entries(value: readonly TimetableEntry[]) { this._entries = [...(value ?? [])]; this._controller?.sync() }

  get room(): string | undefined { return this._room ?? this.getAttribute('room') ?? undefined }
  set room(value: string | undefined) { this._room = value; this._controller?.sync() }

  get week(): TimetableWeek | '' | undefined { return this._week ?? this.readWeek('week') }
  set week(value: TimetableWeek | '' | undefined) { this._week = value; this._controller?.sync() }

  get labels(): Partial<TimetableLabels> | undefined { return this._labels }
  set labels(value: Partial<TimetableLabels> | undefined) { this._labels = value; this._controller?.sync() }

  get readOnly(): boolean { return this.hasAttribute('read-only') }
  set readOnly(value: boolean) { this.toggleAttribute('read-only', Boolean(value)) }

  get hideRoomFilter(): boolean { return this.hasAttribute('hide-room-filter') }
  set hideRoomFilter(value: boolean) { this.toggleAttribute('hide-room-filter', Boolean(value)) }

  get hideWeekFilter(): boolean { return this.hasAttribute('hide-week-filter') }
  set hideWeekFilter(value: boolean) { this.toggleAttribute('hide-week-filter', Boolean(value)) }

  connectedCallback() {
    if (!this._root) {
      for (const prop of ['days', 'periods', 'entries', 'room', 'week', 'labels', 'readOnly', 'hideRoomFilter', 'hideWeekFilter'] as const) {
        const own = Object.getOwnPropertyDescriptor(this, prop)
        if (!own) continue
        delete (this as Record<string, unknown>)[prop]
        Object.assign(this, { [prop]: own.value })
      }
      this._root = document.createElement('section')
      this._root.className = 'timetable'
      this.replaceChildren(this._root)
      this._controller = new TimetableController(this._root, () => this.options())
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
    if (name === 'days') this._days = parseJsonArray<TimetableDay>(newValue)
    else if (name === 'periods') this._periods = parseJsonArray<TimetablePeriod>(newValue)
    else if (name === 'entries') this._entries = parseJsonArray<TimetableEntry>(newValue)
    this.syncHostAttrs()
    this._controller?.sync()
  }

  private syncHostAttrs() {
    if (!this._root) return
    const label = this.getAttribute('aria-label') ?? this.getAttribute('label')
    if (label) this._root.setAttribute('aria-label', label)
    else this._root.removeAttribute('aria-label')
  }

  private readWeek(name: string): TimetableWeek | '' | undefined {
    const value = this.getAttribute(name)
    return value === 'odd' || value === 'even' || value === '' ? value : undefined
  }

  private emit<T>(name: string, detail: T) {
    this.dispatchEvent(new CustomEvent(name, { detail, bubbles: true, composed: true }))
  }

  private options(): TimetableOptions {
    const layout = this.getAttribute('layout')
    const level = Number(this.getAttribute('heading-level'))
    return {
      days: this._days,
      periods: this._periods,
      entries: this._entries,
      room: this.room,
      defaultRoom: this.getAttribute('default-room') ?? undefined,
      hideRoomFilter: this.hideRoomFilter,
      week: this.week,
      defaultWeek: this.readWeek('default-week'),
      hideWeekFilter: this.hideWeekFilter,
      layout: layout === 'table' || layout === 'list' ? layout : undefined,
      today: this.getAttribute('today') ?? undefined,
      headingLevel: level || undefined,
      label: this.getAttribute('aria-label') ?? this.getAttribute('label') ?? undefined,
      readOnly: this.readOnly,
      labels: this._labels,
      i18n: getElementI18n(this),
      onRoomChange: room => this.emit('um-room-change', { room }),
      onWeekChange: week => this.emit('um-week-change', { week }),
      onSelectEntry: entry => this.emit('um-select-entry', { entry }),
      onEntryMove: move => this.emit('um-entry-move', move),
    }
  }
}
