<script lang="ts">
  import { onMount, untrack } from 'svelte'
  import { cls, connectDurationField, DurationFieldState, syncDurationField } from '@umstack/core'
  import type { DurationFieldOptions } from '@umstack/core'
  import type { DurationFieldProps } from './duration-field.js'
  import { useI18n } from './i18n.svelte.js'
  import '@umstack/core/css/number-input'
  import '@umstack/core/css/duration-field'

  let {
    value,
    defaultValue,
    minutes,
    defaultMinutes,
    min,
    max,
    step,
    allowZero,
    clearable,
    required,
    disabled,
    readOnly,
    label,
    description,
    errorMessage,
    validationBehavior,
    labels,
    i18n,
    variant = 'flat',
    color = 'default',
    size = 'md',
    radius,
    labelPlacement = 'outside',
    hideStepper = false,
    fullWidth = true,
    name,
    minutesName,
    onValueChange,
    onMinutesChange,
    class: className,
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledby,
    'aria-describedby': ariaDescribedby,
    ...rest
  }: DurationFieldProps = $props()

  const componentId = $props.id()
  const id = `${componentId}-duration-field`
  const contextI18n = useI18n(() => root)
  function fieldOptions(): DurationFieldOptions {
    return {
      value, defaultValue, minutes, defaultMinutes, min, max, step, allowZero, clearable,
      required, disabled, readOnly, label, description, errorMessage, validationBehavior, labels, i18n: i18n ?? contextI18n.current,
      ariaLabel: ariaLabel ?? undefined, ariaLabelledby: ariaLabelledby ?? undefined, ariaDescribedby: ariaDescribedby ?? undefined,
    }
  }

  const fieldState = new DurationFieldState(id, untrack(fieldOptions))
  let version = $state(0)
  let root: HTMLDivElement | undefined = $state()

  const view = $derived.by(() => {
    version
    fieldState.sync(fieldOptions())
    return fieldState.view
  })

  $effect(() => { if (root) syncDurationField(root, view) })
  onMount(() => connectDurationField(root!, fieldState, {
    onValueChange: (next, mins) => onValueChange?.(next, mins),
    onMinutesChange: mins => onMinutesChange?.(mins),
    render: () => { version++ },
  }))
</script>

{#snippet fieldLabel()}
  <label for={`${id}-hours`} class="number-input-label">{label}</label>
{/snippet}

{#snippet stepper(direction: '1' | '-1', stepLabel: string, path: string)}
  <button type="button" class="number-input-stepper" data-duration-step={direction} aria-label={stepLabel} {disabled}>
    <svg class="number-input-stepper-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d={path} />
    </svg>
  </button>
{/snippet}

<div
  {...rest}
  bind:this={root}
  class={cls('number-input-wrapper', 'duration-field', className as string | undefined)}
  data-variant={variant}
  data-color={color}
  data-size={size}
  data-radius={radius}
  data-label-placement={labelPlacement}
  data-full-width={fullWidth ? 'true' : undefined}
  data-disabled={disabled ? 'true' : undefined}
  data-required={required ? 'true' : undefined}
  data-invalid={view.error ? 'true' : undefined}
>
  {#if label && labelPlacement !== 'inside'}{@render fieldLabel()}{/if}
  <div class="number-input-field-wrapper">
    {#if label && labelPlacement === 'inside'}{@render fieldLabel()}{/if}
    <div class="number-input-inner-wrapper">
      <div class="duration-field-segments" role="group" aria-label={view.groupLabel} aria-labelledby={ariaLabelledby}>
        <input
          id={`${id}-hours`}
          type="text"
          inputmode="numeric"
          role="spinbutton"
          class="duration-field-part"
          data-duration-part="hours"
          autocomplete="off"
          placeholder="0"
          value={view.hoursText}
          {disabled}
          readonly={readOnly}
          aria-label={view.hoursLabel}
          aria-describedby={view.describedBy}
          aria-invalid={view.error ? 'true' : undefined}
          aria-required={view.behavior === 'aria' && required ? 'true' : undefined}
          aria-valuemin={0}
          aria-valuenow={view.minutes !== null ? view.hoursValue : undefined}
        />
        <span class="duration-field-unit" aria-hidden="true">{view.hoursUnit}</span>
        <input
          id={`${id}-minutes`}
          type="text"
          inputmode="numeric"
          role="spinbutton"
          class="duration-field-part"
          data-duration-part="minutes"
          autocomplete="off"
          placeholder="00"
          value={view.minutesPartText}
          {disabled}
          readonly={readOnly}
          aria-label={view.minutesLabel}
          aria-describedby={view.describedBy}
          aria-invalid={view.error ? 'true' : undefined}
          aria-required={view.behavior === 'aria' && required ? 'true' : undefined}
          aria-valuemin={0}
          aria-valuemax={59}
          aria-valuenow={view.minutes !== null ? view.minutesValue : undefined}
        />
        <span class="duration-field-unit" aria-hidden="true">{view.minutesUnit}</span>
      </div>
      {#if view.canClear}
        <button type="button" class="duration-field-clear" data-duration-clear="" aria-label={view.clearLabel}>×</button>
      {/if}
      {#if !hideStepper && !readOnly}
        <div class="number-input-stepper-wrapper">
          {@render stepper('1', view.increaseLabel, 'M6 14l6-6 6 6')}
          {@render stepper('-1', view.decreaseLabel, 'M6 10l6 6 6-6')}
        </div>
      {/if}
    </div>
  </div>
  <div class="duration-field-helper">
    {#if description}<p id={`${id}-description`} class="duration-field-description">{description}</p>{/if}
    <p id={`${id}-error`} class="duration-field-error" aria-live="polite" hidden={!view.error}>{view.error}</p>
  </div>
  <p class="duration-field-status" role="status">{view.status}</p>
  <input type="hidden" class="duration-field-value" {name} value={view.value} {disabled} />
  <input type="hidden" class="duration-field-minutes-value" name={minutesName} value={view.minutesText} {disabled} />
  <input type="text" class="duration-field-proxy" tabindex={-1} aria-hidden="true" value={view.value} {disabled} required={view.behavior === 'native' && required && !readOnly} />
</div>
