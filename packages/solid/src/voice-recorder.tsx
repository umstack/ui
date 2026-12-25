import { createEffect, createMemo, createSignal, createUniqueId, flush, omit, onSettled, Show, untrack } from 'solid-js'
import type { JSX } from '@solidjs/web'
import { connectVoiceRecorder, syncVoiceRecorder, VoiceRecorderState } from '@umstack/core'
import type { Radius, VoiceRecorderOptions, VoiceRecorderVariant } from '@umstack/core'
import '@umstack/core/css/voice-recorder'

export { formatRecordingDuration } from '@umstack/core'
export type { VoiceRecorderEngine, VoiceRecorderFactory, VoiceRecorderLabels, VoiceRecorderPhase, VoiceRecorderVariant } from '@umstack/core'

type FieldOptions = Omit<VoiceRecorderOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'>

export interface VoiceRecorderProps
  extends FieldOptions, Omit<JSX.HTMLAttributes<HTMLDivElement>, 'children' | 'role' | keyof FieldOptions> {
  variant?: VoiceRecorderVariant
  radius?: Radius
  name?: string
  onValueChange?: (value: string) => void
}

const text = (value: unknown) => typeof value === 'string' ? value : undefined

const fieldOptions = (props: VoiceRecorderProps): VoiceRecorderOptions => ({
  value: props.value,
  defaultValue: props.defaultValue,
  maxDuration: props.maxDuration,
  mimeType: props.mimeType,
  accept: props.accept,
  mediaProvider: props.mediaProvider,
  recorderFactory: props.recorderFactory,
  labels: props.labels,
  required: props.required,
  disabled: props.disabled,
  readOnly: props.readOnly,
  label: props.label,
  description: props.description,
  errorMessage: props.errorMessage,
  validationBehavior: props.validationBehavior,
  ariaLabel: text(props['aria-label']),
  ariaLabelledby: text(props['aria-labelledby']),
  ariaDescribedby: text(props['aria-describedby']),
})

export function VoiceRecorder(props: VoiceRecorderProps) {
  const rest = omit(
    props,
    'value', 'defaultValue', 'maxDuration', 'mimeType', 'accept', 'mediaProvider', 'recorderFactory', 'labels',
    'required', 'disabled', 'readOnly', 'label', 'description', 'errorMessage', 'validationBehavior',
    'aria-label', 'aria-labelledby', 'aria-describedby', 'variant', 'radius', 'name', 'onValueChange', 'class', 'ref',
  )
  const id = `${createUniqueId().replace(/[^a-zA-Z0-9_-]/g, '-')}-voice-recorder`
  const state = untrack(() => new VoiceRecorderState(id, fieldOptions(props)))
  const [version, setVersion] = createSignal(0)
  let root: HTMLDivElement | undefined

  const view = createMemo(() => {
    version()
    state.sync(fieldOptions(props))
    return state.view
  })
  const active = createMemo(() => view().recording || view().paused)

  createEffect(view, current => { if (root) syncVoiceRecorder(root, current) })
  onSettled(() => connectVoiceRecorder(root!, state, {
    onValueChange: value => props.onValueChange?.(value),
    render: () => {
      setVersion(v => v + 1)
      flush()
    },
  }))

  return (
    <div
      {...rest}
      ref={node => {
        root = node
        untrack(() => { if (typeof props.ref === 'function') props.ref(node) })
      }}
      class={['voice-recorder', props.class]}
      role="group"
      aria-label={view().groupLabel}
      aria-labelledby={view().groupLabelledby}
      data-variant={props.variant ?? 'flat'}
      data-radius={props.radius}
      data-phase={view().phase}
      data-disabled={props.disabled ? 'true' : undefined}
      data-readonly={props.readOnly ? 'true' : undefined}
      data-required={props.required ? 'true' : undefined}
      data-invalid={view().error ? 'true' : undefined}
    >
      <Show when={props.label}>
        <label id={`${id}-label`} for={`${id}-file`} class="voice-recorder-label">{props.label}</label>
      </Show>
      <div class="voice-recorder-panel">
        <div class="voice-recorder-meter">
          <span class="voice-recorder-indicator" aria-hidden="true" />
          <span class="voice-recorder-duration">{view().formattedDuration}</span>
          <span class="voice-recorder-limit" hidden={!view().formattedMaxDuration}>
            {view().formattedMaxDuration ? `/ ${view().formattedMaxDuration}` : ''}
          </span>
        </div>
        <p class="voice-recorder-empty" hidden={active() || view().hasAudio}>{view().labels.empty}</p>
        {/* oxlint-disable-next-line jsx-a11y/media-has-caption -- User-recorded voice notes do not have a pre-authored caption track. */}
        <audio class="voice-recorder-audio" controls src={view().hasAudio ? view().value : undefined} aria-label={view().labels.playbackLabel} hidden={active() || !view().hasAudio} />
        <div class="voice-recorder-actions">
          <button type="button" class="voice-recorder-button" data-action="record" hidden={active() || view().hasAudio} disabled={view().locked || view().busy}>
            {view().labels.record}
          </button>
          <button type="button" class="voice-recorder-button" data-action="pause" hidden={!view().recording || !view().canPause} disabled={view().locked}>
            {view().labels.pause}
          </button>
          <button type="button" class="voice-recorder-button" data-action="resume" hidden={!view().paused || !view().canPause} disabled={view().locked}>
            {view().labels.resume}
          </button>
          <button type="button" class="voice-recorder-button" data-action="stop" hidden={!active()} disabled={view().locked}>
            {view().labels.stop}
          </button>
          <button type="button" class="voice-recorder-button" data-action="rerecord" hidden={active() || !view().hasAudio} disabled={view().locked}>
            {view().labels.rerecord}
          </button>
          <button type="button" class="voice-recorder-button" data-action="upload" disabled={view().locked || active()}>
            {view().labels.uploadAudio}
          </button>
          <button type="button" class="voice-recorder-button" data-action="remove" hidden={active() || !view().hasAudio} disabled={view().locked}>
            {view().labels.remove}
          </button>
        </div>
      </div>
      <input
        id={`${id}-file`}
        type="file"
        class="voice-recorder-file"
        accept={view().accept}
        disabled={props.disabled}
        required={view().behavior === 'native' && view().inputRequired}
        aria-required={view().behavior === 'aria' && view().inputRequired ? 'true' : undefined}
        aria-describedby={view().describedBy}
        aria-invalid={view().error ? 'true' : undefined}
      />
      <input type="hidden" class="voice-recorder-value" name={props.name} value={view().value} disabled={props.disabled} />
      <p id={`${id}-device-error`} class="voice-recorder-device-error" role="alert" hidden={!view().deviceError}>{view().deviceError}</p>
      <Show when={props.description}>
        <p id={`${id}-description`} class="voice-recorder-description">{props.description}</p>
      </Show>
      <p id={`${id}-error`} class="voice-recorder-error" aria-live="polite" hidden={!view().error}>{view().error}</p>
      <p class="voice-recorder-status" role="status">{view().status}</p>
    </div>
  )
}
