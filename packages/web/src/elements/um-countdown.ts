import '@umstack/core/css/countdown'
import {
  CountdownController,
  type CountdownLabels,
  type CountdownOptions,
  type CountdownVariant,
  type CountdownView,
  type SemanticColor,
  type Size,
  type TimestampInput,
} from '@umstack/core'

export class UmCountdown extends HTMLElement {
  static observedAttributes = [
    'target', 'now', 'locale', 'variant', 'size', 'color',
    'show-days', 'show-seconds', 'pad-zero', 'paused', 'urgent-threshold-ms',
    'completed-label', 'completed-announcement', 'invalid-label', 'aria-label',
  ]

  private _target: TimestampInput | undefined
  private _now: TimestampInput | undefined
  private _labels: CountdownLabels | undefined
  private _onTick: CountdownOptions['onTick']
  private _onComplete: CountdownOptions['onComplete']
  private root: HTMLDivElement | undefined
  private timeEl: HTMLTimeElement | undefined
  private liveEl: HTMLSpanElement | undefined
  private controller: CountdownController | undefined

  get target(): TimestampInput { return this._target ?? this.getAttribute('target') ?? '' }
  set target(next: TimestampInput) { this._target = next; this.controller?.sync() }

  get now(): TimestampInput | undefined { return this._now ?? (this.getAttribute('now') ?? undefined) }
  set now(next: TimestampInput | undefined) { this._now = next; this.controller?.sync() }

  get labels(): CountdownLabels | undefined { return this._labels }
  set labels(next: CountdownLabels | undefined) { this._labels = next; this.controller?.sync() }

  get onTick(): CountdownOptions['onTick'] { return this._onTick }
  set onTick(fn: CountdownOptions['onTick']) { this._onTick = fn }

  get onComplete(): CountdownOptions['onComplete'] { return this._onComplete }
  set onComplete(fn: CountdownOptions['onComplete']) { this._onComplete = fn }

  connectedCallback() {
    if (!this.root) {
      this.root = document.createElement('div')
      this.root.className = 'countdown'
      this.timeEl = document.createElement('time')
      this.timeEl.className = 'countdown-time'
      this.timeEl.setAttribute('role', 'timer')
      this.liveEl = document.createElement('span')
      this.liveEl.className = 'countdown-live'
      this.liveEl.setAttribute('aria-live', 'polite')
      this.liveEl.setAttribute('aria-atomic', 'true')
      this.root.append(this.timeEl, this.liveEl)
      this.append(this.root)
    }
    this.controller ??= new CountdownController({
      getOptions: () => this.readOptions(),
      onUpdate: (view, announced) => this.applyView(view, announced),
    })
    this.controller.connect()
  }

  disconnectedCallback() {
    this.controller?.disconnect()
  }

  attributeChangedCallback() {
    if (this.isConnected) this.controller?.sync()
  }

  private readOptions(): CountdownOptions {
    const showDaysAttr = this.getAttribute('show-days')
    const showDays: boolean | 'auto' = showDaysAttr === 'true' ? true : showDaysAttr === 'false' ? false : 'auto'
    const urgentRaw = this.getAttribute('urgent-threshold-ms')
    const urgentThresholdMs = urgentRaw !== null && urgentRaw !== '' ? Number(urgentRaw) : undefined
    const variant = (this.getAttribute('variant') as CountdownVariant | null) ?? 'default'
    const labels: CountdownLabels = {
      ...(this.getAttribute('completed-label') ? { completed: this.getAttribute('completed-label')! } : {}),
      ...(this.getAttribute('completed-announcement') ? { completedAnnouncement: this.getAttribute('completed-announcement')! } : {}),
      ...(this.getAttribute('invalid-label') ? { invalid: this.getAttribute('invalid-label')! } : {}),
      ...(this.getAttribute('aria-label') ? { ariaLabel: this.getAttribute('aria-label')! } : {}),
      ...this._labels,
    }
    return {
      target: this.target,
      now: this.now,
      locale: this.getAttribute('locale') ?? undefined,
      variant,
      size: (this.getAttribute('size') as Size | null) ?? undefined,
      color: (this.getAttribute('color') as SemanticColor | null) ?? undefined,
      showDays,
      showSeconds: this.getAttribute('show-seconds') !== 'false',
      padZero: this.getAttribute('pad-zero') !== 'false',
      paused: this.hasAttribute('paused') && this.getAttribute('paused') !== 'false',
      urgentThresholdMs: Number.isFinite(urgentThresholdMs) ? urgentThresholdMs : undefined,
      labels,
      onTick: parts => {
        this._onTick?.(parts)
        this.dispatchEvent(new CustomEvent('um-tick', { detail: parts, bubbles: true, composed: true }))
      },
      onComplete: () => {
        this._onComplete?.()
        this.dispatchEvent(new CustomEvent('um-complete', { bubbles: true, composed: true }))
      },
    }
  }

  private applyView(view: CountdownView, announcedCompletion: boolean) {
    const root = this.root!
    const time = this.timeEl!
    const live = this.liveEl!
    const variant = this.getAttribute('variant') ?? 'default'
    const size = this.getAttribute('size')
    const color = this.getAttribute('color')

    root.dataset.variant = variant
    if (size) root.dataset.size = size
    else delete root.dataset.size
    if (color) root.dataset.color = color
    else delete root.dataset.color
    if (view.urgent) root.dataset.urgent = ''
    else delete root.dataset.urgent
    if (view.parts.completed) root.dataset.completed = ''
    else delete root.dataset.completed
    if (view.parts.invalid) root.dataset.invalid = ''
    else delete root.dataset.invalid

    if (view.isoDuration) time.setAttribute('datetime', view.isoDuration)
    else time.removeAttribute('datetime')
    time.setAttribute('aria-label', view.ariaLabel)

    if (view.parts.invalid || view.parts.completed) {
      const span = document.createElement('span')
      span.className = 'countdown-status-text'
      span.textContent = view.text
      time.replaceChildren(span)
    } else {
      const nodes: Node[] = []
      view.segments.forEach((segment, idx) => {
        if (idx > 0 && variant === 'default') {
          const sep = document.createElement('span')
          sep.className = 'countdown-separator'
          sep.setAttribute('aria-hidden', 'true')
          sep.textContent = ':'
          nodes.push(sep)
        }
        const segEl = document.createElement('span')
        segEl.className = 'countdown-segment'
        segEl.dataset.unit = segment.unit
        const val = document.createElement('span')
        val.className = 'countdown-value'
        val.textContent = segment.formatted
        segEl.append(val)
        if (variant !== 'default') {
          const unit = document.createElement('span')
          unit.className = 'countdown-unit'
          unit.textContent = segment.label
          segEl.append(unit)
        }
        nodes.push(segEl)
      })
      time.replaceChildren(...nodes)
    }

    if (announcedCompletion) {
      const labels = this._labels
      const message = labels?.completedAnnouncement
        ?? this.getAttribute('completed-announcement')
        ?? labels?.completed
        ?? this.getAttribute('completed-label')
        ?? 'Countdown finished'
      live.textContent = ''
      live.textContent = message
    }
  }
}
