<script lang="ts">
  import { onMount, untrack } from 'svelte'
  import { cls, ColorPickerState, connectColorPicker, syncColorPicker } from '@umstack/core'
  import type { ColorPickerOptions } from '@umstack/core'
  import type { ColorPickerProps } from './color-picker.js'
  import { useI18n } from './i18n.svelte.js'
  import '@umstack/core/css/color-picker'

  let {
    value,
    defaultValue,
    alpha,
    swatches,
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
  }: ColorPickerProps = $props()

  const componentId = $props.id()
  const id = `${componentId}-color-picker`
  let root: HTMLDivElement | undefined = $state()
  const contextI18n = useI18n(() => root)
  const resolvedI18n = $derived(propsI18n ?? contextI18n.current)
  function fieldOptions(): ColorPickerOptions {
    return {
      value,
      defaultValue,
      alpha,
      swatches,
      labels,
      i18n: resolvedI18n,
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

  const fieldState = new ColorPickerState(id, untrack(fieldOptions))
  let version = $state(0)

  const view = $derived.by(() => {
    version
    fieldState.sync(fieldOptions())
    return fieldState.view
  })

  $effect(() => {
    if (root) syncColorPicker(root, view)
  })

  onMount(() => connectColorPicker(root!, fieldState, {
    onValueChange: (next) => onValueChange?.(next),
    render: () => { version++ },
  }))
</script>

<div
  {...rest}
  bind:this={root}
  class={cls('color-picker', className as string | undefined)}
  role="group"
  aria-label={view.groupLabel}
  aria-labelledby={view.groupLabelledby}
  data-variant={variant}
  data-size={size}
  data-radius={radius}
  data-full-width={fullWidth ? 'true' : undefined}
  data-disabled={disabled ? 'true' : undefined}
  data-required={required ? 'true' : undefined}
  data-invalid={view.error ? 'true' : undefined}
>
  {#if label}
    <label id={`${id}-label`} for={`${id}-input`} class="color-picker-label">{label}</label>
  {/if}
  <div class="color-picker-field">
    <span class="color-picker-well" data-empty={view.paint ? undefined : 'true'} style:--color-picker-value={view.paint}>
      <input
        type="color"
        class="color-picker-native"
        aria-label={view.nativeLabel}
        value={view.nativeValue}
        disabled={view.locked}
      />
    </span>
    <input
      type="text"
      id={`${id}-input`}
      class="color-picker-input"
      dir="ltr"
      autocomplete="off"
      autocapitalize="none"
      spellcheck="false"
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
  </div>
  {#if alpha}
    <label class="color-picker-opacity" style:--color-picker-opaque={view.paint && view.nativeValue}>
      <span>{view.labels.opacity}</span>
      <input
        type="range"
        class="color-picker-range"
        min="0"
        max="100"
        value={view.opacity}
        disabled={view.opacityLocked}
        aria-valuetext={view.opacityText}
      />
      <span class="color-picker-opacity-value" aria-hidden="true">{view.opacityText}</span>
    </label>
  {/if}
  {#if view.swatches.length}
    <div class="color-picker-swatches" role="group" aria-label={view.labels.swatches}>
      {#each view.swatches as swatch (swatch.value)}
        <button
          type="button"
          class="color-picker-swatch"
          data-color-value={swatch.value}
          style:--color-picker-value={swatch.value}
          aria-label={swatch.label}
          aria-pressed={swatch.selected}
          disabled={view.locked}
        ></button>
      {/each}
    </div>
  {/if}
  <input type="hidden" class="color-picker-value" {name} value={view.value} {disabled} />
  {#if description}
    <p id={`${id}-description`} class="color-picker-description">{description}</p>
  {/if}
  <p id={`${id}-error`} class="color-picker-error" aria-live="polite" hidden={!view.error}>{view.error}</p>
  <p class="color-picker-status" role="status">{view.status}</p>
</div>
