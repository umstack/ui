<script lang="ts">
  import { onMount, untrack } from 'svelte'
  import { cls, connectUkrainianNameField, syncUkrainianNameField, UkrainianNameFieldState } from '@umstack/core'
  import type { UkrainianNameFieldOptions } from '@umstack/core'
  import type { UkrainianNameFieldProps } from './ukrainian-name-field.js'
  import { useI18n } from './i18n.svelte.js'
  import '@umstack/core/css/ukrainian-name-field'

  let {
    value,
    defaultValue,
    name,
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
  }: UkrainianNameFieldProps = $props()

  const componentId = $props.id()
  const id = `${componentId}-uk-name`
  const contextI18n = useI18n()
  const i18n = $derived(propsI18n ?? contextI18n.current)
  function fieldOptions(): UkrainianNameFieldOptions {
    return {
      value,
      defaultValue,
      name,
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

  const fieldState = new UkrainianNameFieldState(id, untrack(fieldOptions))
  let version = $state(0)
  let root: HTMLFieldSetElement | undefined = $state()

  const view = $derived.by(() => {
    version
    fieldState.sync(fieldOptions())
    return fieldState.view
  })

  $effect(() => {
    if (root) syncUkrainianNameField(root, view)
  })

  onMount(() => connectUkrainianNameField(root!, fieldState, {
    onValueChange: next => onValueChange?.(next),
    render: () => { version++ },
  }))
</script>

<fieldset
  {...rest}
  bind:this={root}
  class={cls('uk-name-field', className as string | undefined)}
  aria-label={view.groupLabel}
  aria-labelledby={view.groupLabelledby}
  aria-describedby={view.describedBy}
  data-disabled={disabled ? 'true' : undefined}
  data-readonly={readOnly ? 'true' : undefined}
  data-required={required ? 'true' : undefined}
  data-invalid={view.error ? 'true' : undefined}
>
  {#if label}
    <legend id={`${id}-label`} class="uk-name-label">{label}</legend>
  {/if}
  {#if description}
    <p id={`${id}-description`} class="uk-name-description">{description}</p>
  {/if}
  <div class="uk-name-parts">
    {#each view.parts as part (part.key)}
      <div class="uk-name-part">
        <label for={part.id} class="uk-name-part-label">
          <span>{part.label}</span>
          {#if part.hint}<span class="uk-name-part-hint">{part.hint}</span>{/if}
        </label>
        <input
          id={part.id}
          type="text"
          name={part.name}
          class="uk-name-input"
          data-name-part={part.key}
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
  <p id={`${id}-error`} class="uk-name-error" aria-live="polite" hidden={!view.error}>{view.error}</p>
  <div class="uk-name-notice">
    <p class="uk-name-status" role="status">{view.status}</p>
    {#if view.canUndo}
      <button type="button" class="uk-name-undo">{view.undoLabel}</button>
    {/if}
  </div>
</fieldset>
