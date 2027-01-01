import { useEffect, useId, useRef, useState, type Ref } from 'react'
import { cls, connectVoiceRecorder, syncVoiceRecorder, VoiceRecorderState } from '@umstack/core'
import type { AccessibilityProps, Radius, VoiceRecorderOptions, VoiceRecorderVariant } from '@umstack/core'
import { useI18n } from './i18n.js'
import { useMergedRef } from './merge-refs.js'
import '@umstack/core/css/voice-recorder'

export { formatRecordingDuration } from '@umstack/core'
export type { VoiceRecorderEngine, VoiceRecorderFactory, VoiceRecorderLabels, VoiceRecorderPhase, VoiceRecorderVariant } from '@umstack/core'

export interface VoiceRecorderProps
  extends AccessibilityProps, Omit<VoiceRecorderOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'> {
  variant?: VoiceRecorderVariant
  radius?: Radius
  name?: string
  /** `null` after the voice note was removed. */
  onValueChange?: (value: File | null) => void
  className?: string
  ref?: Ref<HTMLDivElement>
}

export function VoiceRecorder({
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledby,
  'aria-describedby': ariaDescribedby,
  variant = 'flat',
  radius,
  name,
  onValueChange,
  className,
  ref,
  ...field
}: VoiceRecorderProps) {
  'use no memo'
  const id = `um-vr-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`
  const contextI18n = useI18n()
  const options: VoiceRecorderOptions = { ...field, i18n: field.i18n ?? contextI18n, ariaLabel, ariaLabelledby, ariaDescribedby }
  const [state] = useState(() => new VoiceRecorderState(id, options))
  const [, setVersion] = useState(0)
  const rootRef = useRef<HTMLDivElement | null>(null)
  const callbackRef = useRef(onValueChange)
  const setRootRef = useMergedRef(rootRef, ref)

  state.sync(options)
  const view = state.view
  const { active } = view

  useEffect(() => {
    callbackRef.current = onValueChange
    if (rootRef.current) syncVoiceRecorder(rootRef.current, view)
  })
  useEffect(() => {
    if (!rootRef.current) return
    return connectVoiceRecorder(rootRef.current, state, {
      onValueChange: value => callbackRef.current?.(value),
      render: () => setVersion(version => version + 1),
    })
  }, [state])

  return (
    <div
      ref={setRootRef}
      className={cls('voice-recorder', className)}
      role="group"
      aria-label={view.groupLabel}
      aria-labelledby={view.groupLabelledby}
      data-variant={variant}
      data-radius={radius}
      data-phase={view.phase}
      data-disabled={field.disabled ? 'true' : undefined}
      data-readonly={field.readOnly ? 'true' : undefined}
      data-required={field.required ? 'true' : undefined}
      data-invalid={view.error ? 'true' : undefined}
    >
      {field.label && (
        <label id={`${id}-label`} htmlFor={`${id}-file`} className="voice-recorder-label">{field.label}</label>
      )}
      <div className="voice-recorder-panel">
        <div className="voice-recorder-meter">
          <span className="voice-recorder-indicator" aria-hidden="true" />
          <span className="voice-recorder-duration">{view.formattedDuration}</span>
          <span className="voice-recorder-limit" hidden={!view.formattedMaxDuration}>
            {view.formattedMaxDuration ? `/ ${view.formattedMaxDuration}` : ''}
          </span>
        </div>
        <p className="voice-recorder-empty" hidden={active || view.hasAudio}>{view.labels.empty}</p>
        {/* oxlint-disable-next-line jsx-a11y/media-has-caption -- User-recorded voice notes do not have a pre-authored caption track. */}
        <audio
          className="voice-recorder-audio"
          controls
          src={view.src || undefined}
          aria-label={view.labels.playbackLabel}
          hidden={active || !view.hasAudio}
        />
        <div className="voice-recorder-actions">
          <button type="button" className="voice-recorder-button" data-action="record" hidden={active || view.hasAudio} disabled={view.locked}>
            {view.labels.record}
          </button>
          <button type="button" className="voice-recorder-button" data-action="pause" hidden={!view.recording || !view.canPause} disabled={view.locked}>
            {view.labels.pause}
          </button>
          <button type="button" className="voice-recorder-button" data-action="resume" hidden={!view.paused || !view.canPause} disabled={view.locked}>
            {view.labels.resume}
          </button>
          <button type="button" className="voice-recorder-button" data-action="stop" hidden={!active} disabled={view.locked}>
            {view.labels.stop}
          </button>
          <button type="button" className="voice-recorder-button" data-action="rerecord" hidden={active || !view.hasAudio} disabled={view.locked}>
            {view.labels.rerecord}
          </button>
          <button type="button" className="voice-recorder-button" data-action="upload" disabled={view.locked || active}>
            {view.labels.uploadAudio}
          </button>
          <button type="button" className="voice-recorder-button" data-action="remove" hidden={active || !view.hasAudio} disabled={view.locked}>
            {view.labels.remove}
          </button>
        </div>
      </div>
      <input
        id={`${id}-file`}
        type="file"
        className="voice-recorder-file"
        data-name={name}
        accept={view.accept}
        aria-label={view.groupLabel}
        aria-labelledby={view.groupLabelledby}
        disabled={field.disabled}
        required={view.behavior === 'native' && view.inputRequired}
        aria-required={(view.behavior === 'aria' && view.inputRequired) || undefined}
        aria-describedby={view.describedBy}
        aria-invalid={view.error ? 'true' : undefined}
      />
      <p id={`${id}-device-error`} className="voice-recorder-device-error" role="alert" hidden={!view.deviceError}>{view.deviceError}</p>
      {field.description && <p id={`${id}-description`} className="voice-recorder-description">{field.description}</p>}
      <p id={`${id}-error`} className="voice-recorder-error" aria-live="polite" hidden={!view.error}>{view.error}</p>
      <p className="voice-recorder-status" role="status">{view.status}</p>
    </div>
  )
}
