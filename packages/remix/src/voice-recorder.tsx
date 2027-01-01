import { ref } from '@remix-run/component'
import type { Handle, MixValue } from '@remix-run/component'
import { cls, connectVoiceRecorder, syncVoiceRecorder, VoiceRecorderState } from '@umstack/core'
import type { AccessibilityProps, I18nContextValue, Radius, VoiceRecorderOptions, VoiceRecorderVariant } from '@umstack/core'
import { useI18n } from './i18n.js'
import '@umstack/core/css/voice-recorder'

export { formatRecordingDuration } from '@umstack/core'
export type { VoiceRecorderEngine, VoiceRecorderFactory, VoiceRecorderLabels, VoiceRecorderPhase, VoiceRecorderVariant } from '@umstack/core'

export interface VoiceRecorderProps
  extends AccessibilityProps, Omit<VoiceRecorderOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'> {
  variant?: VoiceRecorderVariant
  radius?: Radius
  name?: string
  onValueChange?: (value: File | null) => void
  class?: string
  mix?: MixValue<HTMLDivElement>
}

const fieldOptions = (props: VoiceRecorderProps, contextI18n: I18nContextValue): VoiceRecorderOptions => ({
  ...props,
  i18n: props.i18n ?? contextI18n,
  ariaLabel: props['aria-label'],
  ariaLabelledby: props['aria-labelledby'],
  ariaDescribedby: props['aria-describedby'],
})

export function VoiceRecorder(handle: Handle<VoiceRecorderProps>) {
  const contextI18n = useI18n(handle)
  const id = `${handle.id}-voice-recorder`
  const state = new VoiceRecorderState(id, fieldOptions(handle.props, contextI18n()))
  let root: HTMLDivElement | undefined
  const bind = ref((node: HTMLDivElement, signal) => {
    root = node
    const disconnect = connectVoiceRecorder(node, state, {
      onValueChange: value => handle.props.onValueChange?.(value),
      render: () => { void handle.update() },
    })
    signal.addEventListener('abort', () => {
      disconnect()
      root = undefined
    }, { once: true })
  })

  return () => {
    const props = handle.props
    const { variant = 'flat', radius } = props
    state.sync(fieldOptions(props, contextI18n()))
    const view = state.view
    handle.queueTask(() => { if (root) syncVoiceRecorder(root, view) })
    return (
      <div
        mix={[bind, ...(Array.isArray(props.mix) ? props.mix : props.mix ? [props.mix] : [])]}
        class={cls('voice-recorder', props.class)}
        role="group"
        aria-label={view.groupLabel}
        aria-labelledby={view.groupLabelledby}
        data-variant={variant}
        data-radius={radius}
        data-phase={view.phase}
        data-disabled={props.disabled ? 'true' : undefined}
        data-readonly={props.readOnly ? 'true' : undefined}
        data-required={props.required ? 'true' : undefined}
        data-invalid={view.error ? 'true' : undefined}
      >
        {props.label && (
          <label id={`${id}-label`} for={`${id}-file`} class="voice-recorder-label">{props.label}</label>
        )}
        <div class="voice-recorder-panel">
          <div class="voice-recorder-meter">
            <span class="voice-recorder-indicator" aria-hidden="true" />
            <span class="voice-recorder-duration">{view.formattedDuration}</span>
            <span class="voice-recorder-limit" hidden={!view.formattedMaxDuration}>
              {view.formattedMaxDuration ? `/ ${view.formattedMaxDuration}` : ''}
            </span>
          </div>
          <p class="voice-recorder-empty" hidden={view.active || view.hasAudio}>{view.labels.empty}</p>
          {/* oxlint-disable-next-line jsx-a11y/media-has-caption -- User-recorded voice notes do not have a pre-authored caption track. */}
          <audio
            class="voice-recorder-audio"
            controls
            src={view.src || undefined}
            aria-label={view.labels.playbackLabel}
            hidden={view.active || !view.hasAudio}
          />
          <div class="voice-recorder-actions">
            <button type="button" class="voice-recorder-button" data-action="record" hidden={view.active || view.hasAudio} disabled={view.locked}>
              {view.labels.record}
            </button>
            <button type="button" class="voice-recorder-button" data-action="pause" hidden={!view.recording || !view.canPause} disabled={view.locked}>
              {view.labels.pause}
            </button>
            <button type="button" class="voice-recorder-button" data-action="resume" hidden={!view.paused || !view.canPause} disabled={view.locked}>
              {view.labels.resume}
            </button>
            <button type="button" class="voice-recorder-button" data-action="stop" hidden={!view.active} disabled={view.locked}>
              {view.labels.stop}
            </button>
            <button type="button" class="voice-recorder-button" data-action="rerecord" hidden={view.active || !view.hasAudio} disabled={view.locked}>
              {view.labels.rerecord}
            </button>
            <button type="button" class="voice-recorder-button" data-action="upload" disabled={view.locked || view.active}>
              {view.labels.uploadAudio}
            </button>
            <button type="button" class="voice-recorder-button" data-action="remove" hidden={view.active || !view.hasAudio} disabled={view.locked}>
              {view.labels.remove}
            </button>
          </div>
        </div>
        <input
          id={`${id}-file`}
          type="file"
          class="voice-recorder-file"
          data-name={props.name}
          accept={view.accept}
          aria-label={view.groupLabel}
          aria-labelledby={view.groupLabelledby}
          disabled={props.disabled}
          required={view.behavior === 'native' && view.inputRequired}
          aria-required={view.behavior === 'aria' && view.inputRequired ? 'true' : undefined}
          aria-describedby={view.describedBy}
          aria-invalid={view.error ? 'true' : undefined}
        />
        <p id={`${id}-device-error`} class="voice-recorder-device-error" role="alert" hidden={!view.deviceError}>{view.deviceError}</p>
        {props.description && <p id={`${id}-description`} class="voice-recorder-description">{props.description}</p>}
        <p id={`${id}-error`} class="voice-recorder-error" aria-live="polite" hidden={!view.error}>{view.error}</p>
        <p class="voice-recorder-status" role="status">{view.status}</p>
      </div>
    )
  }
}
