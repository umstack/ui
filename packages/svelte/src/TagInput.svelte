<script lang="ts">
  import { onMount, untrack } from 'svelte'
  import { cls, connectTagInput, syncTagInput, TagInputState, xIcon } from '@umstack/core'
  import type { TagInputOptions } from '@umstack/core'
  import type { TagInputProps } from './tag-input.js'
  import { useI18n } from './i18n.svelte.js'
  import '@umstack/core/css/tag-input'

  let {
    value,
    defaultValue,
    type,
    validate,
    normalize,
    separators,
    caseSensitive,
    maxTags,
    addOnBlur,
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
    name,
    placeholder,
    onValueChange,
    onReject,
    class: className,
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledby,
    'aria-describedby': ariaDescribedby,
    ...rest
  }: TagInputProps = $props()

  const componentId = $props.id()
  const id = `${componentId}-tag-input`
  const contextI18n = useI18n()
  const i18n = $derived(propsI18n ?? contextI18n.current)
  function fieldOptions(): TagInputOptions {
    return {
      value,
      defaultValue,
      type,
      validate,
      normalize,
      separators,
      caseSensitive,
      maxTags,
      addOnBlur,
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

  const fieldState = new TagInputState(id, untrack(fieldOptions))
  let version = $state(0)
  let root: HTMLDivElement | undefined = $state()

  const view = $derived.by(() => {
    version
    fieldState.sync(fieldOptions())
    return fieldState.view
  })

  $effect(() => {
    if (root) syncTagInput(root, view, name, !!disabled)
  })

  onMount(() => connectTagInput(root!, fieldState, {
    name: () => name,
    disabled: () => !!disabled,
    onValueChange: next => onValueChange?.(next),
    onReject: rejected => onReject?.(rejected),
    render: () => { version++ },
  }))
</script>

<div
  {...rest}
  bind:this={root}
  class={cls('tag-input', className as string | undefined)}
  data-variant={variant}
  data-color={color}
  data-size={size}
  data-radius={radius}
  data-disabled={disabled ? 'true' : undefined}
  data-readonly={readOnly ? 'true' : undefined}
  data-required={required ? 'true' : undefined}
  data-invalid={view.error ? 'true' : undefined}
>
  {#if label}
    <label for={`${id}-input`} class="tag-input-label">{label}</label>
  {/if}
  <div class="tag-input-box">
    <ul class="tag-input-list" aria-label={view.listLabel}>
      {#each view.tags as tag (`${tag.index}-${tag.value}`)}
        <li class="tag-input-tag">
          <span class="tag-input-tag-text">{tag.value}</span>
          {#if !readOnly}
            <button
              type="button"
              class="tag-input-remove"
              data-tag-index={tag.index}
              aria-label={tag.removeLabel}
              {disabled}
            >
              <svg class="tag-input-remove-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d={xIcon} />
              </svg>
            </button>
          {/if}
        </li>
      {/each}
    </ul>
    <input
      type="text"
      id={`${id}-input`}
      class="tag-input-input"
      autocomplete="off"
      value={view.draft}
      {placeholder}
      {disabled}
      readonly={readOnly}
      required={view.behavior === 'native' && required && view.values.length === 0}
      aria-required={view.behavior === 'aria' && required ? 'true' : undefined}
      aria-label={view.inputLabel}
      aria-labelledby={ariaLabelledby}
      aria-describedby={view.describedBy}
      aria-invalid={view.error ? 'true' : undefined}
    />
  </div>
  <div class="tag-input-helper">
    {#if description}
      <p id={`${id}-description`} class="tag-input-description">{description}</p>
    {/if}
    <p id={`${id}-error`} class="tag-input-error" aria-live="polite" hidden={!view.error}>{view.error}</p>
  </div>
  <p class="tag-input-status" role="status">{view.status}</p>
  <span class="tag-input-values" hidden></span>
</div>
