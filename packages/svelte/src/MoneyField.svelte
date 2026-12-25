<script lang="ts">
  import { onMount, untrack } from 'svelte'
  import { cls, connectMoneyField, MoneyFieldState, syncMoneyField } from '@umstack/core'
  import type { MoneyFieldOptions } from '@umstack/core'
  import type { MoneyFieldProps } from './money-field.js'
  import { useI18n } from './i18n.svelte.js'
  import '@umstack/core/css/number-input'
  import '@umstack/core/css/money-field'

  let {
    value,
    defaultValue,
    currency,
    defaultCurrency,
    currencies,
    locale,
    min,
    max,
    step,
    allowNegative,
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
    labelPlacement = 'outside',
    hideStepper = false,
    fullWidth = true,
    name,
    currencyName,
    placeholder,
    onValueChange,
    onCurrencyChange,
    class: className,
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledby,
    'aria-describedby': ariaDescribedby,
    ...rest
  }: MoneyFieldProps = $props()

  const componentId = $props.id()
  const id = `${componentId}-money-field`
  let root: HTMLDivElement | undefined = $state()
  const contextI18n = useI18n(() => root)
  const resolvedI18n = $derived(propsI18n ?? contextI18n.current)
  function fieldOptions(): MoneyFieldOptions {
    return {
      value,
      defaultValue,
      currency,
      defaultCurrency,
      currencies,
      locale: locale ?? resolvedI18n.locale,
      i18n: resolvedI18n,
      min,
      max,
      step,
      allowNegative,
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

  const fieldState = new MoneyFieldState(id, untrack(fieldOptions))
  let version = $state(0)

  const view = $derived.by(() => {
    version
    fieldState.sync(fieldOptions())
    return fieldState.view
  })

  $effect(() => {
    if (root) syncMoneyField(root, view)
  })

  onMount(() => connectMoneyField(root!, fieldState, {
    onValueChange: (next) => onValueChange?.(next),
    onCurrencyChange: (next) => onCurrencyChange?.(next),
    render: () => { version++ },
  }))
</script>

{#snippet fieldLabel()}
  <label for={`${id}-input`} class="number-input-label">{label}</label>
{/snippet}

{#snippet stepper(direction: '1' | '-1', stepLabel: string, path: string)}
  <button type="button" class="number-input-stepper" data-money-step={direction} aria-label={stepLabel} {disabled}>
    <svg class="number-input-stepper-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d={path} />
    </svg>
  </button>
{/snippet}

<div
  {...rest}
  bind:this={root}
  class={cls('number-input-wrapper', 'money-field', className as string | undefined)}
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
      {#if !view.currencies.length && view.symbolPosition === 'start'}
        <span class="money-field-symbol" aria-hidden="true">{view.symbol}</span>
      {/if}
      <input
        type="text"
        inputmode="decimal"
        id={`${id}-input`}
        class="number-input money-field-input"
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
      {#if !view.currencies.length && view.symbolPosition === 'end'}
        <span class="money-field-symbol" aria-hidden="true">{view.symbol}</span>
      {/if}
      {#if view.currencies.length}
        <select class="money-field-select" aria-label={view.currencyLabel} value={view.currency} disabled={view.locked}>
          {#each view.currencies as option (option.value)}
            <option value={option.value}>{option.text}</option>
          {/each}
        </select>
      {/if}
      {#if !hideStepper && !readOnly}
        <div class="number-input-stepper-wrapper">
          {@render stepper('1', view.increaseLabel, 'M6 14l6-6 6 6')}
          {@render stepper('-1', view.decreaseLabel, 'M6 10l6 6 6-6')}
        </div>
      {/if}
    </div>
  </div>
  <div class="money-field-helper">
    {#if description}
      <p id={`${id}-description`} class="money-field-description">{description}</p>
    {/if}
    <p id={`${id}-error`} class="money-field-error" aria-live="polite" hidden={!view.error}>{view.error}</p>
  </div>
  {#if !view.currencies.length}
    <span id={`${id}-currency`} class="money-field-note">{view.currencyName}</span>
  {/if}
  <p class="money-field-note money-field-status" role="status">{view.status}</p>
  <input type="hidden" class="money-field-value" {name} value={view.value} {disabled} />
  <input type="hidden" class="money-field-currency-value" name={currencyName} value={view.currency} {disabled} />
</div>
