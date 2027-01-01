<script lang="ts">
  import { onMount, untrack } from 'svelte'
  import { cls, connectSlugField, SlugFieldState, syncSlugField } from '@umstack/core'
  import type { SlugFieldOptions } from '@umstack/core'
  import type { SlugFieldProps } from './slug-field.js'
  import { useI18n } from './i18n.svelte.js'
  import '@umstack/core/css/slug-field'

  let {
    value,
    defaultValue,
    source,
    prefix,
    maxLength,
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
    placeholder,
    onValueChange,
    class: className,
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledby,
    'aria-describedby': ariaDescribedby,
    ...rest
  }: SlugFieldProps = $props()

  const componentId = $props.id()
  const id = `${componentId}-slug-field`
  const contextI18n = useI18n()
  const i18n = $derived(propsI18n ?? contextI18n.current)
  function fieldOptions(): SlugFieldOptions {
    return {
      value,
      defaultValue,
      source,
      prefix,
      maxLength,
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

  const fieldState = new SlugFieldState(id, untrack(fieldOptions))
  let version = $state(0)
  let root: HTMLDivElement | undefined = $state()

  const view = $derived.by(() => {
    version
    fieldState.sync(fieldOptions())
    return fieldState.view
  })

  $effect(() => {
    if (root) syncSlugField(root, view)
  })

  onMount(() => connectSlugField(root!, fieldState, {
    onValueChange: next => onValueChange?.(next),
    render: () => { version++ },
  }))
</script>

<div
  {...rest}
  bind:this={root}
  class={cls('slug-field', className as string | undefined)}
  data-variant={variant}
  data-disabled={disabled ? 'true' : undefined}
  data-required={required ? 'true' : undefined}
  data-invalid={view.error ? 'true' : undefined}
>
  {#if label}
    <label for={`${id}-input`} class="slug-field-label">{label}</label>
  {/if}
  <div class="slug-field-box">
    {#if view.prefix}
      <span id={`${id}-prefix`} class="slug-field-prefix">{view.prefix}</span>
    {/if}
    <input
      type="text"
      id={`${id}-input`}
      {name}
      class="slug-field-input"
      autocomplete="off"
      spellcheck={false}
      value={view.value}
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
    {#if view.canFollowAgain}
      <button type="button" class="slug-field-follow" {disabled}>{view.followLabel}</button>
    {/if}
  </div>
  <div class="slug-field-helper">
    {#if description}
      <p id={`${id}-description`} class="slug-field-description">{description}</p>
    {/if}
    <p id={`${id}-error`} class="slug-field-error" aria-live="polite" hidden={!view.error}>{view.error}</p>
  </div>
  <p class="slug-field-status" role="status">{view.status}</p>
</div>
