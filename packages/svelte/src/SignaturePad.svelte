<script lang="ts">
  import { onMount, untrack } from 'svelte'
  import { cls, connectSignaturePad, SignaturePadState, syncSignaturePad } from '@umstack/core'
  import type { SignaturePadOptions } from '@umstack/core'
  import type { SignaturePadProps } from './signature-pad.js'
  import { useI18n } from './i18n.svelte.js'
  import '@umstack/core/css/signature-pad'

  let {
    value,
    defaultValue,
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
    radius,
    name,
    onValueChange,
    class: className,
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledby,
    'aria-describedby': ariaDescribedby,
    ...rest
  }: SignaturePadProps = $props()

  const componentId = $props.id()
  const id = `${componentId}-signature-pad`
  let root: HTMLDivElement | undefined = $state()
  const contextI18n = useI18n(() => root)
  const resolvedI18n = $derived(propsI18n ?? contextI18n.current)
  function fieldOptions(): SignaturePadOptions {
    return {
      value,
      defaultValue,
      labels,
      i18n: resolvedI18n,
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

  const fieldState = new SignaturePadState(id, untrack(fieldOptions))
  let version = $state(0)

  const view = $derived.by(() => {
    version
    fieldState.sync(fieldOptions())
    return fieldState.view
  })

  $effect(() => {
    if (root) syncSignaturePad(root, view)
  })

  onMount(() => connectSignaturePad(root!, fieldState, {
    onValueChange: (next) => onValueChange?.(next),
    render: () => { version++ },
  }))
</script>

<div
  {...rest}
  bind:this={root}
  class={cls('signature-pad', className as string | undefined)}
  role="group"
  aria-label={view.groupLabel}
  aria-labelledby={view.groupLabelledby}
  data-variant={variant}
  data-radius={radius}
  data-disabled={disabled ? 'true' : undefined}
  data-readonly={readOnly ? 'true' : undefined}
  data-required={required ? 'true' : undefined}
  data-invalid={view.error ? 'true' : undefined}
>
  {#if label}
    <label id={`${id}-label`} for={`${id}-input`} class="signature-pad-label">{label}</label>
  {/if}
  <div class="signature-pad-surface" data-blank={view.blank ? '' : undefined}>
    <svg class="signature-pad-image" viewBox="0 0 480 160" role="img" aria-label={view.imageLabel}>
      <g fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
        <path class="signature-pad-ink" d={view.path} />
        <path class="signature-pad-live" />
      </g>
      <text
        class="signature-pad-name"
        x="240"
        y={view.nameY}
        text-anchor="middle"
        font-family="Segoe Script, Snell Roundhand, cursive"
        font-size={view.nameSize}
        fill="currentColor"
      >{view.name}</text>
    </svg>
    <span class="signature-pad-hint" aria-hidden="true">{view.labels.hint}</span>
  </div>
  <div class="signature-pad-actions">
    <button
      type="button"
      class="signature-pad-button"
      data-action="undo"
      disabled={view.locked}
      aria-disabled={view.canUndo ? undefined : 'true'}
    >{view.labels.undo}</button>
    <button
      type="button"
      class="signature-pad-button"
      data-action="clear"
      disabled={view.locked}
      aria-disabled={view.canClear ? undefined : 'true'}
    >{view.labels.clear}</button>
  </div>
  <label for={`${id}-input`} class="signature-pad-type">{view.labels.type}</label>
  <input
    id={`${id}-input`}
    type="text"
    class="signature-pad-input"
    dir="auto"
    autocomplete="name"
    spellcheck="false"
    maxlength="100"
    value={view.text}
    {disabled}
    readonly={readOnly}
    required={view.behavior === 'native' && view.inputRequired}
    aria-required={view.behavior === 'aria' && view.inputRequired ? 'true' : undefined}
    aria-describedby={view.describedBy}
    aria-invalid={view.error ? 'true' : undefined}
  />
  <input type="hidden" class="signature-pad-value" {name} value={view.value} {disabled} />
  {#if description}
    <p id={`${id}-description`} class="signature-pad-description">{description}</p>
  {/if}
  <p id={`${id}-error`} class="signature-pad-error" aria-live="polite" hidden={!view.error}>{view.error}</p>
  <p class="signature-pad-status" role="status">{view.status}</p>
</div>
