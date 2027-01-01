<script lang="ts">
  import { onMount, untrack } from 'svelte'
  import { cls, connectPasswordField, PasswordFieldState, syncPasswordField } from '@umstack/core'
  import type { PasswordFieldOptions } from '@umstack/core'
  import type { PasswordFieldProps } from './password-field.js'
  import { useI18n } from './i18n.svelte.js'
  import '@umstack/core/css/password-field'

  let {
    value,
    defaultValue,
    purpose,
    autocomplete,
    rules,
    minLength,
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
  }: PasswordFieldProps = $props()

  const componentId = $props.id()
  const id = `${componentId}-password-field`
  const contextI18n = useI18n()
  const i18n = $derived(propsI18n ?? contextI18n.current)
  function fieldOptions(): PasswordFieldOptions {
    return {
      value,
      defaultValue,
      purpose,
      autocomplete,
      rules,
      minLength,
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

  const fieldState = new PasswordFieldState(id, untrack(fieldOptions))
  let version = $state(0)
  let root: HTMLDivElement | undefined = $state()

  const view = $derived.by(() => {
    version
    fieldState.sync(fieldOptions())
    return fieldState.view
  })

  $effect(() => {
    if (root) syncPasswordField(root, view)
  })

  onMount(() => connectPasswordField(root!, fieldState, {
    onValueChange: next => onValueChange?.(next),
    render: () => { version++ },
  }))
</script>

<div
  {...rest}
  bind:this={root}
  class={cls('password-field', className as string | undefined)}
  data-variant={variant}
  data-disabled={disabled ? 'true' : undefined}
  data-required={required ? 'true' : undefined}
  data-invalid={view.error ? 'true' : undefined}
>
  {#if label}
    <label for={`${id}-input`} class="password-field-label">{label}</label>
  {/if}
  <div class="password-field-box">
    <input
      type={view.inputType}
      id={`${id}-input`}
      {name}
      class="password-field-input"
      autocomplete={view.autocomplete as never}
      autocapitalize="none"
      spellcheck="false"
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
    <button
      type="button"
      class="password-field-toggle"
      aria-controls={`${id}-input`}
      aria-label={view.toggleLabel}
      {disabled}
    >
      {view.toggleLabel}
    </button>
  </div>
  {#if view.rules.length > 0}
    <ul id={`${id}-rules`} class="password-field-rules" aria-label={view.rulesHeading}>
      {#each view.rules as rule (rule.id)}
        <li class="password-field-rule" data-met={rule.met ? 'true' : 'false'}>
          <span class="password-field-rule-mark" aria-hidden="true">{rule.met ? '✓' : '•'}</span>
          <span class="password-field-sr-only">{rule.stateText}: </span>
          <span>{rule.label}</span>
        </li>
      {/each}
    </ul>
  {/if}
  <div class="password-field-helper">
    {#if description}
      <p id={`${id}-description`} class="password-field-description">{description}</p>
    {/if}
    <p id={`${id}-error`} class="password-field-error" aria-live="polite" hidden={!view.error}>{view.error}</p>
  </div>
  <p class="password-field-status" role="status">{view.status}</p>
</div>
