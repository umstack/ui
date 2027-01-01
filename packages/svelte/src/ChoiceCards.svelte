<script lang="ts">
  import { onMount, untrack } from 'svelte'
  import { ChoiceCardsState, cls, connectChoiceCards, syncChoiceCards } from '@umstack/core'
  import type { ChoiceCardsOptions } from '@umstack/core'
  import type { ChoiceCardsProps } from './choice-cards.js'
  import { useI18n } from './i18n.svelte.js'
  import '@umstack/core/css/choice-cards'

  let {
    options,
    selectionMode,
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
  }: ChoiceCardsProps = $props()

  const componentId = $props.id()
  const id = `${componentId}-choice-cards`
  const contextI18n = useI18n()
  const i18n = $derived(propsI18n ?? contextI18n.current)
  function fieldOptions(): ChoiceCardsOptions {
    return {
      options,
      selectionMode,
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

  const fieldState = new ChoiceCardsState(id, untrack(fieldOptions))
  let version = $state(0)
  let root: HTMLFieldSetElement | undefined = $state()

  const view = $derived.by(() => {
    version
    fieldState.sync(fieldOptions())
    return fieldState.view
  })

  $effect(() => {
    if (root) syncChoiceCards(root, view)
  })

  onMount(() => connectChoiceCards(root!, fieldState, {
    onValueChange: next => onValueChange?.(next),
    render: () => { version++ },
  }))
</script>

<fieldset
  {...rest}
  bind:this={root}
  class={cls('choice-cards', className as string | undefined)}
  aria-label={view.groupLabel}
  aria-labelledby={view.groupLabelledby}
  aria-describedby={view.describedBy}
  data-disabled={disabled ? 'true' : undefined}
  data-readonly={readOnly ? 'true' : undefined}
  data-required={required ? 'true' : undefined}
  data-invalid={view.error ? 'true' : undefined}
>
  {#if label}
    <legend id={`${id}-label`} class="choice-cards-label">{label}</legend>
  {/if}
  {#if description}
    <p id={`${id}-description`} class="choice-cards-description">{description}</p>
  {/if}
  <div class="choice-cards-grid">
    {#each view.items as item (item.value)}
      <label
        for={item.id}
        class="choice-card"
        data-checked={item.checked ? 'true' : undefined}
        data-disabled={item.disabled ? 'true' : undefined}
      >
        {#if item.imageSrc}
          <img class="choice-card-media" src={item.imageSrc} alt={item.imageAlt} />
        {/if}
        <div class="choice-card-body">
          <div class="choice-card-top">
            <div class="choice-card-heading">
              <span class="choice-card-title">{item.title}</span>
              {#if item.badge}<span class="choice-card-badge">{item.badge}</span>{/if}
            </div>
            <input
              id={item.id}
              type={item.inputType}
              name={item.inputName}
              value={item.value}
              class="choice-card-input"
              checked={item.checked}
              disabled={item.disabled}
              required={view.required && !item.disabled}
            />
          </div>
          {#if item.description}
            <span class="choice-card-description">{item.description}</span>
          {/if}
        </div>
      </label>
    {/each}
  </div>
  <p id={`${id}-error`} class="choice-cards-error" aria-live="polite" hidden={!view.error}>{view.error}</p>
  <p class="choice-cards-status" role="status">{view.status}</p>
</fieldset>
