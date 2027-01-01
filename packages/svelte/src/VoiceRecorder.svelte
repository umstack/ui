<script lang="ts">
  import { onMount, untrack } from 'svelte'
  import { cls, connectVoiceRecorder, syncVoiceRecorder, VoiceRecorderState } from '@umstack/core'
  import type { VoiceRecorderOptions } from '@umstack/core'
  import type { VoiceRecorderProps } from './voice-recorder.js'
  import { useI18n } from './i18n.svelte.js'
  import '@umstack/core/css/voice-recorder'

  let {
    value,
    defaultValue,
    src,
    maxDuration,
    maxSize,
    mimeType,
    accept,
    mediaProvider,
    recorderFactory,
    labels,
    i18n: propsI18n,
    required,
    disabled,
    readOnly,
    label,
    description,
    errorMessage,
    validationBehavior,
    variant = 'flat',
    radius,
    name,
    onValueChange,
    class: className,
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledby,
    'aria-describedby': ariaDescribedby,
    ...rest
  }: VoiceRecorderProps = $props()

  const componentId = $props.id()
  const id = `${componentId}-voice-recorder`
  const contextI18n = useI18n()
  const i18n = $derived(propsI18n ?? contextI18n.current)
  function fieldOptions(): VoiceRecorderOptions {
    return {
      value,
      defaultValue,
      src,
      maxDuration,
      maxSize,
      mimeType,
      accept,
      mediaProvider,
      recorderFactory,
      labels,
      i18n,
      required,
      disabled,
      readOnly,
      label,
      description,
      errorMessage,
      validationBehavior,
      ariaLabel: ariaLabel ?? undefined,
      ariaLabelledby: ariaLabelledby ?? undefined,
      ariaDescribedby: ariaDescribedby ?? undefined,
    }
  }

  const fieldState = new VoiceRecorderState(id, untrack(fieldOptions))
  let version = $state(0)
  let root: HTMLDivElement | undefined = $state()

  const view = $derived.by(() => {
    version
    fieldState.sync(fieldOptions())
    return fieldState.view
  })

  $effect(() => {
    if (root) syncVoiceRecorder(root, view)
  })

  onMount(() => connectVoiceRecorder(root!, fieldState, {
    onValueChange: next => onValueChange?.(next),
    render: () => { version++ },
  }))
</script>

<div
  {...rest}
  bind:this={root}
  class={cls('voice-recorder', className as string | undefined)}
  role="group"
  aria-label={view.groupLabel}
  aria-labelledby={view.groupLabelledby}
  data-variant={variant}
  data-radius={radius}
  data-phase={view.phase}
  data-disabled={disabled ? 'true' : undefined}
  data-readonly={readOnly ? 'true' : undefined}
  data-required={required ? 'true' : undefined}
  data-invalid={view.error ? 'true' : undefined}
>
  {#if label}
    <label id={`${id}-label`} for={`${id}-file`} class="voice-recorder-label">{label}</label>
  {/if}
  <div class="voice-recorder-panel">
    <div class="voice-recorder-meter">
      <span class="voice-recorder-indicator" aria-hidden="true"></span>
      <span class="voice-recorder-duration">{view.formattedDuration}</span>
      <span class="voice-recorder-limit" hidden={!view.formattedMaxDuration}>
        {view.formattedMaxDuration ? `/ ${view.formattedMaxDuration}` : ''}
      </span>
    </div>
    <p class="voice-recorder-empty" hidden={view.active || view.hasAudio}>{view.labels.empty}</p>
    <audio
      class="voice-recorder-audio"
      controls
      src={view.src || undefined}
      aria-label={view.labels.playbackLabel}
      hidden={view.active || !view.hasAudio}
    ></audio>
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
    data-name={name}
    accept={view.accept}
    aria-label={view.groupLabel}
    aria-labelledby={view.groupLabelledby}
    {disabled}
    required={view.behavior === 'native' && view.inputRequired}
    aria-required={view.behavior === 'aria' && view.inputRequired ? 'true' : undefined}
    aria-describedby={view.describedBy}
    aria-invalid={view.error ? 'true' : undefined}
  />
  <p id={`${id}-device-error`} class="voice-recorder-device-error" role="alert" hidden={!view.deviceError}>{view.deviceError}</p>
  {#if description}
    <p id={`${id}-description`} class="voice-recorder-description">{description}</p>
  {/if}
  <p id={`${id}-error`} class="voice-recorder-error" aria-live="polite" hidden={!view.error}>{view.error}</p>
  <p class="voice-recorder-status" role="status">{view.status}</p>
</div>
