<script lang="ts">
  import { onMount, untrack } from 'svelte'
  import { cls, connectUnitField, syncUnitField, UnitFieldState } from '@umstack/core'
  import type { UnitFieldOptions } from '@umstack/core'
  import type { UnitFieldProps } from './unit-field.js'
  import { useI18n } from './i18n.svelte.js'
  import '@umstack/core/css/unit-field'

  let {
    value,
    defaultValue,
    unit,
    defaultUnit,
    unitSymbol,
    unitLabel,
    units,
    min,
    max,
    step,
    allowNegative,
    locale,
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
    name,
    unitName,
    placeholder,
    onValueChange,
    onUnitChange,
    class: className,
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledby,
    'aria-describedby': ariaDescribedby,
    ...rest
  }: UnitFieldProps = $props()

  const componentId = $props.id()
  const id = `${componentId}-unit-field`
  const contextI18n = useI18n()
  const i18n = $derived(propsI18n ?? contextI18n.current)
  function fieldOptions(): UnitFieldOptions {
    return {
      value,
      defaultValue,
      unit,
      defaultUnit,
      unitSymbol,
      unitLabel,
      units,
      min,
      max,
      step,
      allowNegative,
      locale,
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

  const fieldState = new UnitFieldState(id, untrack(fieldOptions))
  let version = $state(0)
  let root: HTMLDivElement | undefined = $state()

  const view = $derived.by(() => {
    version
    fieldState.sync(fieldOptions())
    return fieldState.view
  })

  $effect(() => {
    if (root) syncUnitField(root, view)
  })

  onMount(() => connectUnitField(root!, fieldState, {
    onValueChange: next => onValueChange?.(next),
    onUnitChange: next => onUnitChange?.(next),
    render: () => { version++ },
  }))
</script>

<div
  {...rest}
  bind:this={root}
  class={cls('unit-field', className as string | undefined)}
  data-variant={variant}
  data-disabled={disabled ? 'true' : undefined}
  data-required={required ? 'true' : undefined}
  data-invalid={view.error ? 'true' : undefined}
>
  {#if label}
    <label for={`${id}-input`} class="unit-field-label">{label}</label>
  {/if}
  <div class="unit-field-box">
    <input
      type="text"
      inputmode="decimal"
      id={`${id}-input`}
      class="unit-field-input"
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
    {#if view.units.length > 0}
      <select class="unit-field-select" aria-label={view.unitSelectLabel} value={view.unit} disabled={view.locked}>
        {#each view.units as opt (opt.value)}
          <option value={opt.value}>{opt.symbol}</option>
        {/each}
      </select>
    {:else if view.symbol}
      <span class="unit-field-symbol" aria-hidden="true">{view.symbol}</span>
    {/if}
  </div>
  <div class="unit-field-helper">
    {#if description}
      <p id={`${id}-description`} class="unit-field-description">{description}</p>
    {/if}
    <p id={`${id}-error`} class="unit-field-error" aria-live="polite" hidden={!view.error}>{view.error}</p>
  </div>
  {#if view.units.length === 0 && view.unitName}
    <span id={`${id}-unit`} class="unit-field-note">{view.unitName}</span>
  {/if}
  <p class="unit-field-status" role="status">{view.status}</p>
  <input type="hidden" class="unit-field-value" {name} value={view.value} {disabled} />
  <input type="hidden" class="unit-field-unit-value" name={unitName} value={view.unit} {disabled} />
</div>
