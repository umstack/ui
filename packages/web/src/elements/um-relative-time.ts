import '@umstack/core/css/relative-time'
import {
  RelativeTimeController,
  type RelativeTimeNumeric,
  type RelativeTimeOptions,
  type RelativeTimeSnapshot,
  type RelativeTimeStyle,
  type TimestampInput,
} from '@umstack/core'

let relativeTimeId = 0

export class UmRelativeTime extends HTMLElement {
  static observedAttributes = [
    'value', 'now', 'locale', 'style-format', 'numeric',
    'date-style', 'time-style', 'time-zone', 'invalid-label', 'live', 'disable-tooltip',
  ]

  private _value: TimestampInput | undefined
  private _now: TimestampInput | undefined
  private _exactFormat: Intl.DateTimeFormatOptions | undefined
  private wrapper: HTMLSpanElement | undefined
  private timeEl: HTMLTimeElement | undefined
  private tooltipEl: HTMLSpanElement | undefined
  private controller: RelativeTimeController | undefined
  private tipId = ''

  get value(): TimestampInput { return this._value ?? this.getAttribute('value') ?? '' }
  set value(next: TimestampInput) { this._value = next; this.controller?.sync() }

  get now(): TimestampInput | undefined { return this._now ?? (this.getAttribute('now') ?? undefined) }
  set now(next: TimestampInput | undefined) { this._now = next; this.controller?.sync() }

  get exactFormat(): Intl.DateTimeFormatOptions | undefined { return this._exactFormat }
  set exactFormat(next: Intl.DateTimeFormatOptions | undefined) { this._exactFormat = next; this.controller?.sync() }

  private readonly onKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'Escape' && this.wrapper) {
      this.wrapper.dataset.dismissed = ''
    }
  }

  private readonly clearDismissed = () => {
    if (this.wrapper) delete this.wrapper.dataset.dismissed
  }

  connectedCallback() {
    if (!this.wrapper) {
      this.tipId = `um-relative-time-tip-${++relativeTimeId}`
      this.wrapper = document.createElement('span')
      this.wrapper.className = 'relative-time-wrapper'
      this.timeEl = document.createElement('time')
      this.timeEl.className = 'relative-time'
      this.timeEl.tabIndex = 0
      this.tooltipEl = document.createElement('span')
      this.tooltipEl.className = 'relative-time-tooltip'
      this.tooltipEl.id = this.tipId
      this.tooltipEl.setAttribute('role', 'tooltip')
      this.wrapper.append(this.timeEl, this.tooltipEl)
      this.append(this.wrapper)
    }
    this.timeEl!.addEventListener('keydown', this.onKeyDown)
    this.timeEl!.addEventListener('blur', this.clearDismissed)
    this.wrapper.addEventListener('mouseleave', this.clearDismissed)
    this.controller ??= new RelativeTimeController({
      getOptions: () => this.readOptions(),
      onUpdate: snapshot => this.applySnapshot(snapshot),
    })
    this.controller.connect()
  }

  disconnectedCallback() {
    this.controller?.disconnect()
    this.timeEl?.removeEventListener('keydown', this.onKeyDown)
    this.timeEl?.removeEventListener('blur', this.clearDismissed)
    this.wrapper?.removeEventListener('mouseleave', this.clearDismissed)
  }

  attributeChangedCallback() {
    if (this.isConnected) this.controller?.sync()
  }

  private readOptions(): RelativeTimeOptions {
    const style = this.getAttribute('style-format') as RelativeTimeStyle | null
    const numeric = this.getAttribute('numeric') as RelativeTimeNumeric | null
    const liveAttr = this.getAttribute('live')
    return {
      value: this.value,
      now: this.now,
      locale: this.getAttribute('locale') ?? undefined,
      style: style === 'short' || style === 'narrow' ? style : 'long',
      numeric: numeric === 'always' ? 'always' : 'auto',
      dateStyle: (this.getAttribute('date-style') as Intl.DateTimeFormatOptions['dateStyle']) ?? undefined,
      timeStyle: (this.getAttribute('time-style') as Intl.DateTimeFormatOptions['timeStyle']) ?? undefined,
      timeZone: this.getAttribute('time-zone') ?? undefined,
      exactFormat: this._exactFormat,
      invalidLabel: this.getAttribute('invalid-label') ?? undefined,
      live: liveAttr === 'false' ? false : true,
      disableTooltip: this.hasAttribute('disable-tooltip'),
    }
  }

  private applySnapshot(snapshot: RelativeTimeSnapshot) {
    const time = this.timeEl!
    const tip = this.tooltipEl!
    const disableTooltip = this.hasAttribute('disable-tooltip') || !snapshot.valid

    time.textContent = snapshot.relative
    if (snapshot.iso) time.setAttribute('datetime', snapshot.iso)
    else time.removeAttribute('datetime')

    if (snapshot.valid) {
      delete time.dataset.invalid
      time.title = snapshot.exact
    } else {
      time.dataset.invalid = ''
      time.removeAttribute('title')
    }

    tip.textContent = snapshot.exact
    tip.hidden = disableTooltip
    if (!disableTooltip) {
      time.setAttribute('aria-describedby', this.tipId)
    } else {
      time.removeAttribute('aria-describedby')
    }
  }
}
