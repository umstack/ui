<script lang="ts">
  import { onMount, untrack } from 'svelte'
  import { cls, connectRating, RatingState, syncRating } from '@umstack/core'
  import type { RatingOptions } from '@umstack/core'
  import type { RatingProps } from './rating.js'
  import { useI18n } from './i18n.svelte.js'
  import '@umstack/core/css/rating'

  const STAR_PATH = 'M12 2.5l2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.3l-5.8 3.1 1.1-6.5L2.6 9.3l6.5-.9L12 2.5z'

  let {
    value,
    defaultValue,
    max,
    variant,
    allowClear,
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
  }: RatingProps = $props()

  const componentId = $props.id()
  const id = `${componentId}-rating`
  const contextI18n = useI18n()
  const i18n = $derived(propsI18n ?? contextI18n.current)
  function fieldOptions(): RatingOptions {
    return {
      value,
      defaultValue,
      max,
      variant,
      allowClear,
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

  const fieldState = new RatingState(id, untrack(fieldOptions))
  let version = $state(0)
  let root: HTMLFieldSetElement | undefined = $state()

  const view = $derived.by(() => {
    version
    fieldState.sync(fieldOptions())
    return fieldState.view
  })

  $effect(() => {
    if (root) syncRating(root, view)
  })

  onMount(() => connectRating(root!, fieldState, {
    onValueChange: next => onValueChange?.(next),
    render: () => { version++ },
  }))
</script>

<fieldset
  {...rest}
  bind:this={root}
  class={cls('rating', className as string | undefined)}
  aria-label={view.groupLabel}
  aria-labelledby={view.groupLabelledby}
  aria-describedby={view.describedBy}
  data-variant={view.variant}
  data-disabled={disabled ? 'true' : undefined}
  data-readonly={readOnly ? 'true' : undefined}
  data-required={required ? 'true' : undefined}
  data-invalid={view.error ? 'true' : undefined}
>
  {#if label}
    <legend id={`${id}-label`} class="rating-label">{label}</legend>
  {/if}
  <div class="rating-row">
    <div class="rating-items">
      {#each view.items as item (item.value)}
        <label
          for={item.id}
          class="rating-item"
          data-checked={item.checked ? 'true' : undefined}
          data-filled={item.filled ? 'true' : undefined}
        >
          <input
            id={item.id}
            type="radio"
            name={view.inputName}
            value={item.value}
            class="rating-input"
            checked={item.checked}
            {disabled}
            required={view.required}
            aria-label={item.label}
          />
          {#if view.variant === 'star'}
            <svg class="rating-star-icon" viewBox="0 0 24 24" aria-hidden="true">
              <path d={STAR_PATH} fill={item.filled ? 'currentColor' : 'none'} stroke="currentColor" stroke-width="1.75" />
            </svg>
          {:else}
            <span class="rating-number" aria-hidden="true">{item.value}</span>
          {/if}
        </label>
      {/each}
    </div>
    {#if view.canClear}
      <button type="button" class="rating-clear" {disabled}>{view.clearLabel}</button>
    {/if}
  </div>
  {#if description}
    <p id={`${id}-description`} class="rating-description">{description}</p>
  {/if}
  <p id={`${id}-error`} class="rating-error" aria-live="polite" hidden={!view.error}>{view.error}</p>
  <p class="rating-status" role="status">{view.status}</p>
</fieldset>
