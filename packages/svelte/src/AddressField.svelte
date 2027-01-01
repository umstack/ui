<script lang="ts">
  import { onMount, untrack } from 'svelte'
  import { AddressFieldState, cls, connectAddressField, syncAddressField } from '@umstack/core'
  import type { AddressFieldOptions } from '@umstack/core'
  import type { AddressFieldProps } from './address-field.js'
  import { useI18n } from './i18n.svelte.js'
  import '@umstack/core/css/address-field'

  let {
    value,
    defaultValue,
    name,
    autocompleteSection,
    postcodePattern,
    labels,
    i18n: propsI18n,
    required,
    disabled,
    readOnly,
    label,
    description,
    errorMessage,
    validationBehavior,
    onValueChange,
    class: className,
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledby,
    'aria-describedby': ariaDescribedby,
    ...rest
  }: AddressFieldProps = $props()

  const componentId = $props.id()
  const id = `${componentId}-address-field`
  const contextI18n = useI18n()
  const i18n = $derived(propsI18n ?? contextI18n.current)
  function fieldOptions(): AddressFieldOptions {
    return {
      value,
      defaultValue,
      name,
      autocompleteSection,
      postcodePattern,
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

  const fieldState = new AddressFieldState(id, untrack(fieldOptions))
  let version = $state(0)
  let root: HTMLFieldSetElement | undefined = $state()

  const view = $derived.by(() => {
    version
    fieldState.sync(fieldOptions())
    return fieldState.view
  })

  $effect(() => {
    if (root) syncAddressField(root, view)
  })

  onMount(() => connectAddressField(root!, fieldState, {
    onValueChange: next => onValueChange?.(next),
    render: () => { version++ },
  }))
</script>

<fieldset
  {...rest}
  bind:this={root}
  class={cls('address-field', className as string | undefined)}
  aria-label={view.groupLabel}
  aria-labelledby={view.groupLabelledby}
  aria-describedby={view.describedBy}
  data-disabled={disabled ? 'true' : undefined}
  data-readonly={readOnly ? 'true' : undefined}
  data-required={required ? 'true' : undefined}
  data-invalid={view.error ? 'true' : undefined}
>
  {#if label}
    <legend id={`${id}-label`} class="address-field-label">{label}</legend>
  {/if}
  {#if description}
    <p id={`${id}-description`} class="address-field-description">{description}</p>
  {/if}
  <div class="address-field-grid">
    {#each view.parts as part (part.key)}
      <div class="address-field-part">
        <label for={part.id} class="address-field-part-label">{part.label}</label>
        <input
          id={part.id}
          type="text"
          inputmode={part.inputMode}
          name={part.name}
          class="address-field-input"
          data-address-part={part.key}
          autocomplete={part.autocomplete as never}
          value={part.value}
          {disabled}
          readonly={readOnly}
          required={view.behavior === 'native' && part.required}
          aria-required={view.behavior === 'aria' && part.required ? 'true' : undefined}
          aria-invalid={part.invalid ? 'true' : undefined}
          aria-describedby={part.describedBy}
        />
      </div>
    {/each}
  </div>
  <p id={`${id}-error`} class="address-field-error" aria-live="polite" hidden={!view.error}>{view.error}</p>
</fieldset>
