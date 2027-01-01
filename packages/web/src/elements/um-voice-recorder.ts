import '@umstack/core/css/voice-recorder'
import {
  accessibilityAttributes,
  connectVoiceRecorder,
  syncVoiceRecorder,
  VoiceRecorderState,
} from '@umstack/core'
import type {
  MediaDeviceProvider,
  ValidationBehavior,
  VoiceRecorderFactory,
  VoiceRecorderLabels,
  VoiceRecorderOptions,
} from '@umstack/core'
import { setAttr, setData } from './dom.js'
import { getElementI18n, observeElementI18n } from './um-locale.js'

export { formatRecordingDuration } from '@umstack/core'
export type {
  VoiceRecorderEngine,
  VoiceRecorderFactory,
  VoiceRecorderLabels,
  VoiceRecorderPhase,
  VoiceRecorderVariant,
} from '@umstack/core'

function el<Name extends keyof HTMLElementTagNameMap>(name: Name, className: string) {
  const node = document.createElement(name)
  node.className = className
  return node
}

function actionBtn(action: string) {
  const button = el('button', 'voice-recorder-button')
  button.type = 'button'
  button.dataset.action = action
  return button
}

/** Form field for recording a voice note or uploading an audio file. Emits `um-value-change` with `{ value }`. */
export class UmVoiceRecorder extends HTMLElement {
  static observedAttributes = [
    ...accessibilityAttributes, 'src', 'max-duration', 'max-size', 'mime-type', 'accept',
    'name', 'label', 'description', 'error-message', 'required', 'disabled', 'readonly',
    'variant', 'radius', 'validation-behavior',
  ]
  private static _counter = 0
  private readonly _baseId = `um-voice-recorder-${++UmVoiceRecorder._counter}`
  private _state: VoiceRecorderState | undefined
  /** Set before the element was connected. */
  private _earlyValue: File | null | undefined
  private _defaultValue: File | null | undefined
  private _disconnect: (() => void) | undefined
  private _labelOverrides: Partial<VoiceRecorderLabels> | undefined
  private _mediaProvider: MediaDeviceProvider | undefined
  private _recorderFactory: VoiceRecorderFactory | undefined
  private _stopI18n: (() => void) | undefined

  private readonly _root = el('div', 'voice-recorder')
  private readonly _label = el('label', 'voice-recorder-label')
  private readonly _panel = el('div', 'voice-recorder-panel')
  private readonly _meter = el('div', 'voice-recorder-meter')
  private readonly _indicator = el('span', 'voice-recorder-indicator')
  private readonly _duration = el('span', 'voice-recorder-duration')
  private readonly _limit = el('span', 'voice-recorder-limit')
  private readonly _empty = el('p', 'voice-recorder-empty')
  private readonly _audio = el('audio', 'voice-recorder-audio')
  private readonly _record = actionBtn('record')
  private readonly _pause = actionBtn('pause')
  private readonly _resume = actionBtn('resume')
  private readonly _stop = actionBtn('stop')
  private readonly _rerecord = actionBtn('rerecord')
  private readonly _upload = actionBtn('upload')
  private readonly _remove = actionBtn('remove')
  private readonly _file = el('input', 'voice-recorder-file')
  private readonly _deviceError = el('p', 'voice-recorder-device-error')
  private readonly _help = el('p', 'voice-recorder-description')
  private readonly _error = el('p', 'voice-recorder-error')
  private readonly _status = el('p', 'voice-recorder-status')

  connectedCallback() {
    if (!this._state) {
      this._state = new VoiceRecorderState(this._baseId, this._options())
      if (this._earlyValue !== undefined) this._state.setValue(this._earlyValue)
      this._build()
    }
    this._disconnect?.()
    this._render()
    this._disconnect = connectVoiceRecorder(this._root, this._state, {
      onValueChange: value => {
        this.dispatchEvent(new CustomEvent('um-value-change', { detail: { value }, bubbles: true, composed: true }))
      },
      render: () => this._render(),
    })
    this._stopI18n?.()
    this._stopI18n = observeElementI18n(this, () => this._render())
  }

  disconnectedCallback() {
    this._stopI18n?.()
    this._stopI18n = undefined
    this._disconnect?.()
    this._disconnect = undefined
  }

  attributeChangedCallback(_name: string, previous: string | null, next: string | null) {
    if (!this._state || previous === next) return
    this._render()
  }

  get value(): File | null { return this._state ? this._state.value : this._earlyValue ?? this._defaultValue ?? null }
  set value(value: File | null) {
    if (this._state) this._state.setValue(value)
    else this._earlyValue = value
    this._render()
  }

  /** Value of an untouched field and after a form reset. Set it before the element is connected. */
  get defaultValue(): File | null { return this._defaultValue ?? null }
  set defaultValue(value: File | null) {
    this._defaultValue = value
    this._render()
  }

  get labels(): Partial<VoiceRecorderLabels> { return this._labelOverrides ?? {} }
  set labels(labels: Partial<VoiceRecorderLabels> | undefined) {
    this._labelOverrides = labels
    this._render()
  }

  get mediaProvider(): MediaDeviceProvider | undefined { return this._mediaProvider }
  set mediaProvider(provider: MediaDeviceProvider | undefined) {
    this._mediaProvider = provider
    this._render()
  }

  get recorderFactory(): VoiceRecorderFactory | undefined { return this._recorderFactory }
  set recorderFactory(factory: VoiceRecorderFactory | undefined) {
    this._recorderFactory = factory
    this._render()
  }

  checkValidity() { return this._file.checkValidity() }
  reportValidity() { return this._file.reportValidity() }
  override focus(options?: FocusOptions) {
    this._root.querySelector<HTMLElement>('.voice-recorder-button:not([hidden], :disabled)')?.focus(options)
  }

  private _num(name: string): number | undefined {
    const raw = this.getAttribute(name)
    if (raw === null || raw === '') return undefined
    const parsed = Number(raw)
    return Number.isFinite(parsed) ? parsed : undefined
  }

  private _options(): VoiceRecorderOptions {
    const text = (name: string) => this.getAttribute(name) ?? undefined
    return {
      defaultValue: this._defaultValue,
      src: text('src'),
      maxDuration: this._num('max-duration'),
      maxSize: this._num('max-size'),
      mimeType: text('mime-type'),
      accept: text('accept'),
      mediaProvider: this._mediaProvider,
      recorderFactory: this._recorderFactory,
      labels: this._labelOverrides,
      i18n: getElementI18n(this),
      required: this.hasAttribute('required'),
      disabled: this.hasAttribute('disabled'),
      readOnly: this.hasAttribute('readonly'),
      label: text('label'),
      ariaLabel: text('aria-label'),
      ariaLabelledby: text('aria-labelledby'),
      ariaDescribedby: text('aria-describedby'),
      description: text('description'),
      errorMessage: text('error-message'),
      validationBehavior: text('validation-behavior') as ValidationBehavior | undefined,
    }
  }

  private _build() {
    const { _baseId: id, _root: root, _label: label, _file: file } = this
    root.setAttribute('role', 'group')
    label.id = `${id}-label`
    label.htmlFor = file.id = `${id}-file`
    file.type = 'file'

    this._indicator.setAttribute('aria-hidden', 'true')
    this._meter.append(this._indicator, this._duration, this._limit)
    this._audio.controls = true

    const actions = el('div', 'voice-recorder-actions')
    actions.append(this._record, this._pause, this._resume, this._stop, this._rerecord, this._upload, this._remove)
    this._panel.append(this._meter, this._empty, this._audio, actions)

    this._deviceError.id = `${id}-device-error`
    this._deviceError.setAttribute('role', 'alert')
    this._help.id = `${id}-description`
    this._error.id = `${id}-error`
    this._error.setAttribute('aria-live', 'polite')
    this._status.setAttribute('role', 'status')

    root.append(label, this._panel, file, this._deviceError, this._help, this._error, this._status)
    this.replaceChildren(root)
  }

  private _render() {
    if (!this._state) return
    const options = this._options()
    this._state.sync(options)
    const view = this._state.view
    const { _root: root, _file: file } = this

    setData(root, 'variant', this.getAttribute('variant') || 'flat')
    setData(root, 'radius', this.getAttribute('radius'))
    setData(root, 'phase', view.phase)
    setData(root, 'disabled', options.disabled ? 'true' : null)
    setData(root, 'readonly', options.readOnly ? 'true' : null)
    setData(root, 'required', options.required ? 'true' : null)
    setData(root, 'invalid', view.error ? 'true' : null)
    setAttr(root, 'aria-label', view.groupLabel ?? null)
    setAttr(root, 'aria-labelledby', view.groupLabelledby ?? null)

    this._fill(this._label, options.label)
    this._duration.textContent = view.formattedDuration
    this._limit.textContent = view.formattedMaxDuration ? `/ ${view.formattedMaxDuration}` : ''
    this._limit.hidden = !view.formattedMaxDuration

    const { active } = view
    this._empty.hidden = active || view.hasAudio
    this._empty.textContent = view.labels.empty
    this._audio.hidden = active || !view.hasAudio
    this._audio.setAttribute('aria-label', view.labels.playbackLabel)
    setAttr(this._audio, 'src', view.src || null)

    this._record.textContent = view.labels.record
    this._record.hidden = active || view.hasAudio
    this._record.disabled = view.locked
    this._pause.textContent = view.labels.pause
    this._pause.hidden = !view.recording || !view.canPause
    this._pause.disabled = view.locked
    this._resume.textContent = view.labels.resume
    this._resume.hidden = !view.paused || !view.canPause
    this._resume.disabled = view.locked
    this._stop.textContent = view.labels.stop
    this._stop.hidden = !active
    this._stop.disabled = view.locked
    this._rerecord.textContent = view.labels.rerecord
    this._rerecord.hidden = active || !view.hasAudio
    this._rerecord.disabled = view.locked
    this._upload.textContent = view.labels.uploadAudio
    this._upload.disabled = view.locked || active
    this._remove.textContent = view.labels.remove
    this._remove.hidden = active || !view.hasAudio
    this._remove.disabled = view.locked

    setData(file, 'name', this.getAttribute('name'))
    setAttr(file, 'aria-label', view.groupLabel ?? null)
    setAttr(file, 'aria-labelledby', view.groupLabelledby ?? null)
    file.accept = view.accept
    file.disabled = !!options.disabled
    file.required = view.behavior === 'native' && view.inputRequired
    setAttr(file, 'aria-required', view.behavior === 'aria' && view.inputRequired ? 'true' : null)
    setAttr(file, 'aria-describedby', view.describedBy ?? null)
    setAttr(file, 'aria-invalid', view.error ? 'true' : null)

    this._fill(this._deviceError, view.deviceError)
    this._fill(this._help, options.description)
    this._fill(this._error, view.error)
    if (this._status.textContent !== view.status) this._status.textContent = view.status
    syncVoiceRecorder(root, view)
  }

  private _fill(node: HTMLElement, text = '') {
    if (node.textContent !== text) node.textContent = text
    node.hidden = !text
  }
}
