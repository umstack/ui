<script lang="ts">
  import { onMount, untrack } from 'svelte'
  import { cls, connectPhoneField, PhoneFieldState, syncPhoneField } from '@umstack/core'
  import type { PhoneFieldOptions } from '@umstack/core'
  import type { PhoneFieldProps } from './phone-field.js'
  import { useI18n } from './i18n.svelte.js'
  import '@umstack/core/css/phone-field'

  let {
    value,
    defaultValue,
    defaultCountry,
    countries,
    locale,
    validate,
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
    autoComplete = 'tel',
    onValueChange,
    onCountryChange,
    class: className,
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledby,
    'aria-describedby': ariaDescribedby,
    ...rest
  }: PhoneFieldProps = $props()

  const componentId = $props.id()
  const id = `${componentId}-phone-field`
  let root: HTMLDivElement | undefined = $state()
  const contextI18n = useI18n(() => root)
  const resolvedI18n = $derived(propsI18n ?? contextI18n.current)
  function fieldOptions(): PhoneFieldOptions {
    return {
      value,
      defaultValue,
      defaultCountry,
      countries,
      locale: locale ?? resolvedI18n.locale,
      i18n: resolvedI18n,
      validate,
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

  const fieldState = new PhoneFieldState(id, untrack(fieldOptions))
  let version = $state(0)

  const view = $derived.by(() => {
    version
    fieldState.sync(fieldOptions())
    return fieldState.view
  })

  $effect(() => {
    view
    if (root) syncPhoneField(root, fieldState)
  })

  onMount(() => connectPhoneField(root!, fieldState, {
    onValueChange: (next) => onValueChange?.(next),
    onCountryChange: (next) => onCountryChange?.(next),
    render: () => { version++ },
  }))
</script>

<div
  {...rest}
  bind:this={root}
  class={cls('phone-field', className as string | undefined)}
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
    <label id={`${id}-label`} for={`${id}-input`} class="phone-field-label">{label}</label>
  {/if}
  <div class="phone-field-control">
    <button
      type="button"
      class="phone-field-country"
      aria-label={view.countryLabel}
      aria-haspopup="dialog"
      aria-expanded={view.open}
      aria-controls={`${id}-popup`}
      disabled={view.locked}
    >
      <span dir="ltr">{view.countryText}</span>
      <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="m6 9 6 6 6-6" />
      </svg>
    </button>
    <div id={`${id}-popup`} class="phone-field-popup" popover="manual" role="dialog" dir={rest.dir ?? (resolvedI18n.hasProvider ? resolvedI18n.direction : undefined)} aria-label={view.labels.country}>
      <input
        type="text"
        class="phone-field-search"
        role="combobox"
        autocomplete="off"
        autocapitalize="none"
        spellcheck="false"
        enterkeyhint="go"
        aria-autocomplete="list"
        aria-haspopup="listbox"
        aria-expanded={view.entries.length > 0}
        aria-controls={`${id}-list`}
        aria-activedescendant={view.activeId}
        aria-label={view.labels.search}
        placeholder={view.labels.search}
      />
      <div id={`${id}-list`} class="phone-field-list" role="listbox" aria-label={view.labels.country} hidden={!view.entries.length}>
        {#each view.entries as entry (entry.code)}
          <div
            id={entry.id}
            class="phone-field-option"
            role="option"
            aria-selected={entry.selected}
            data-country={entry.code}
            data-active={entry.active ? 'true' : undefined}
          >
            <span class="phone-field-option-name">{entry.name}</span>
            <span class="phone-field-option-code" dir="ltr">{entry.callingCode}</span>
          </div>
        {/each}
      </div>
      <p class="phone-field-empty" aria-hidden="true" hidden={view.entries.length > 0}>{view.labels.empty}</p>
    </div>
    <input
      type="tel"
      id={`${id}-input`}
      class="phone-field-input"
      dir="ltr"
      autocomplete={autoComplete}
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
  <input type="hidden" class="phone-field-value" {name} value={view.value} {disabled} />
  {#if description}
    <p id={`${id}-description`} class="phone-field-description">{description}</p>
  {/if}
  <p id={`${id}-error`} class="phone-field-error" aria-live="polite" hidden={!view.error}>{view.error}</p>
  <p class="phone-field-status" role="status">{view.status}</p>
</div>
