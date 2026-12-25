<script lang="ts">
  import { onMount, untrack } from 'svelte'
  import { cls, connectNaturalDateInput, NaturalDateInputState, syncNaturalDateInput, xIcon } from '@umstack/core'
  import type { NaturalDateInputOptions } from '@umstack/core'
  import type { NaturalDateInputProps } from './natural-date-input.js'
  import { useI18n } from './i18n.svelte.js'
  import '@umstack/core/css/natural-date-input'

  let {
    value,
    defaultValue,
    locale,
    referenceDate,
    preferFuture,
    min,
    max,
    unavailableDates,
    isDateUnavailable,
    clearable,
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
    color = 'default',
    size = 'md',
    radius,
    fullWidth = true,
    name,
    placeholder,
    onValueChange,
    class: className,
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledby,
    'aria-describedby': ariaDescribedby,
    ...rest
  }: NaturalDateInputProps = $props()

  const componentId = $props.id()
  const id = `${componentId}-natural-date-input`
  const contextI18n = useI18n()
  function fieldOptions(): NaturalDateInputOptions {
    const resolvedI18n = propsI18n ?? contextI18n.current
    return {
      value,
      defaultValue,
      locale: locale ?? resolvedI18n.locale,
      i18n: resolvedI18n,
      referenceDate,
      preferFuture,
      min,
      max,
      unavailableDates,
      isDateUnavailable,
      clearable,
      labels,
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

  const fieldState = new NaturalDateInputState(id, untrack(fieldOptions))
  let version = $state(0)
  let root: HTMLDivElement | undefined = $state()

  const view = $derived.by(() => {
    version
    fieldState.sync(fieldOptions())
    return fieldState.view
  })

  $effect(() => {
    if (root) syncNaturalDateInput(root, view)
  })

  onMount(() => connectNaturalDateInput(root!, fieldState, {
    onValueChange: (next) => onValueChange?.(next),
    render: () => { version++ },
  }))
</script>

<div
  {...rest}
  bind:this={root}
  class={cls('natural-date-input', className as string | undefined)}
  data-variant={variant}
  data-color={color}
  data-size={size}
  data-radius={radius}
  data-full-width={fullWidth ? 'true' : undefined}
  data-disabled={disabled ? 'true' : undefined}
  data-required={required ? 'true' : undefined}
  data-invalid={view.error ? 'true' : undefined}
>
  {#if label}
    <label for={`${id}-input`} class="natural-date-input-label">{label}</label>
  {/if}
  <div class="natural-date-input-frame">
    <input
      type="text"
      id={`${id}-input`}
      class="natural-date-input-field"
      autocomplete="off"
      value={view.text}
      {placeholder}
      {disabled}
      readonly={readOnly}
      required={view.behavior === 'native' && required}
      aria-required={view.behavior === 'aria' && required ? 'true' : undefined}
      aria-label={view.inputLabel}
      aria-labelledby={ariaLabelledby}
      aria-describedby={view.describedBy}
      aria-invalid={view.error ? 'true' : undefined}
    />
    {#if view.showClear}
      <button
        type="button"
        class="natural-date-input-clear"
        data-natural-date-clear="true"
        aria-label={view.clearLabel}
        disabled={view.locked}
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
          <path d={xIcon} />
        </svg>
      </button>
    {/if}
  </div>
  {#if view.pending}
    <div
      id={`${id}-preview`}
      class="natural-date-input-preview"
      data-invalid={view.pending.canAccept ? undefined : 'true'}
    >
      <div class="natural-date-input-preview-body">
        <span class="natural-date-input-preview-text">{view.pending.label}</span>
        <span class="natural-date-input-preview-meta">
          <code class="natural-date-input-preview-iso">{view.pending.iso}</code>
          <span class="natural-date-input-preview-hint">{view.pending.problem || view.hint}</span>
        </span>
      </div>
      <button
        type="button"
        class="natural-date-input-accept"
        data-natural-date-accept="true"
        disabled={!view.pending.canAccept}
      >
        {view.acceptLabel}
      </button>
    </div>
  {/if}
  <div class="natural-date-input-helper">
    {#if description}
      <p id={`${id}-description`} class="natural-date-input-description">{description}</p>
    {/if}
    <p id={`${id}-error`} class="natural-date-input-error" aria-live="polite" hidden={!view.error}>{view.error}</p>
  </div>
  <p class="natural-date-input-status" role="status">{view.status}</p>
  <input type="hidden" class="natural-date-input-value" {name} value={view.value} {disabled} />
</div>
