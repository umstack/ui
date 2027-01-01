<script lang="ts">
  import { onMount, untrack } from 'svelte'
  import { cls, connectConsentField, ConsentFieldState, syncConsentField } from '@umstack/core'
  import type { ConsentFieldOptions } from '@umstack/core'
  import type { ConsentFieldProps } from './consent-field.js'
  import { useI18n } from './i18n.svelte.js'
  import '@umstack/core/css/consent-field'

  let {
    text,
    version,
    name,
    versionName,
    hashName,
    value,
    required = true,
    disabled,
    readOnly,
    labels,
    i18n: propsI18n,
    description,
    errorMessage,
    validationBehavior,
    onConsentChange,
    class: className,
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledby,
    'aria-describedby': ariaDescribedby,
    ...rest
  }: ConsentFieldProps = $props()

  const componentId = $props.id()
  const id = `${componentId}-consent-field`
  const contextI18n = useI18n()
  const i18n = $derived(propsI18n ?? contextI18n.current)
  function fieldOptions(): ConsentFieldOptions {
    return {
      text,
      version,
      name,
      versionName,
      hashName,
      value,
      required,
      disabled,
      readOnly,
      labels,
      i18n,
      description,
      errorMessage,
      validationBehavior,
      ariaLabel: ariaLabel ?? undefined,
      ariaLabelledby: ariaLabelledby ?? undefined,
      ariaDescribedby: ariaDescribedby ?? undefined,
    }
  }

  const fieldState = new ConsentFieldState(id, untrack(fieldOptions))
  let tick = $state(0)
  let root: HTMLDivElement | undefined = $state()

  const view = $derived.by(() => {
    tick
    fieldState.sync(fieldOptions())
    return fieldState.view
  })

  $effect(() => {
    if (root) syncConsentField(root, view)
  })

  onMount(() => connectConsentField(root!, fieldState, {
    onConsentChange: next => onConsentChange?.(next),
    render: () => { tick++ },
  }))
</script>

<div
  {...rest}
  bind:this={root}
  class={cls('consent-field', className as string | undefined)}
  data-disabled={disabled ? 'true' : undefined}
  data-readonly={readOnly ? 'true' : undefined}
  data-invalid={view.error ? 'true' : undefined}
>
  <label for={`${id}-input`} class="consent-field-row">
    <input
      id={`${id}-input`}
      type="checkbox"
      name={view.checkboxName}
      value={view.checkboxValue}
      class="consent-field-input"
      checked={view.agreed}
      {disabled}
      required={view.behavior === 'native' && view.required}
      aria-required={view.behavior === 'aria' && view.required ? 'true' : undefined}
      aria-label={view.inputLabel}
      aria-labelledby={view.labelledBy}
      aria-describedby={view.describedBy}
      aria-invalid={view.error ? 'true' : undefined}
    />
    <span class="consent-field-body">
      <span id={`${id}-text`} class="consent-field-text">{view.text}</span>
      <span id={`${id}-meta`} class="consent-field-meta">{view.versionLabel} · SHA-256: {view.hash.slice(0, 12)}…</span>
    </span>
  </label>
  {#if description}
    <p id={`${id}-description`} class="consent-field-description">{description}</p>
  {/if}
  <p id={`${id}-error`} class="consent-field-error" aria-live="polite" hidden={!view.error}>{view.error}</p>
  <p class="consent-field-status" role="status">{view.status}</p>
  <input type="hidden" class="consent-field-version" name={view.versionName} value={view.version} disabled={!(view.agreed && !disabled)} />
  <input type="hidden" class="consent-field-hash" name={view.hashName} value={view.hash} disabled={!(view.agreed && !disabled)} />
</div>
