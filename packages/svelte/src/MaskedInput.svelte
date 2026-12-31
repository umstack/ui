<script lang="ts">
  import { onMount, untrack } from 'svelte'
  import type { HTMLInputAttributes } from 'svelte/elements'
  import { cls, InputMaskController, maskedInputView } from '@umstack/core'
  import type { MaskedInputProps } from './masked-input.js'
  import { useI18n } from './i18n.svelte.js'
  import '@umstack/core/css/input'
  import '@umstack/core/css/masked-input'

  let {
    onValueChange,
    class: className,
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledby,
    'aria-describedby': ariaDescribedby,
    ...options
  }: MaskedInputProps = $props()

  const id = $props.id()
  const contextI18n = useI18n()
  const resolvedOptions = $derived({ ...options, i18n: options.i18n ?? contextI18n.current })
  const view = $derived(maskedInputView(id, resolvedOptions, ariaDescribedby))
  // The controller owns the live values, so the markup only supplies the first ones.
  const initial = untrack(() => view)
  const labelPlacement = $derived(options.labelPlacement ?? 'outside')
  let version = $state(0)
  let input: HTMLInputElement | undefined = $state()
  let hiddenInput: HTMLInputElement | undefined = $state()
  let controller: InputMaskController | undefined

  $effect(() => {
    version
    controller?.update(resolvedOptions)
  })
  onMount(() => {
    controller = new InputMaskController(input!, resolvedOptions, {
      hiddenInput,
      onValueChange: (details) => onValueChange?.(details.value, details),
      onSettle: () => { version++ },
    })
    return () => controller?.dispose()
  })
</script>

<div
  class={cls('input-wrapper masked-input-wrapper', className)}
  data-variant={options.variant}
  data-color={options.color}
  data-size={options.size}
  data-radius={options.radius}
  data-label-placement={labelPlacement}
  data-disabled={options.disabled ? 'true' : undefined}
  data-required={options.required ? 'true' : undefined}
  data-invalid={options.errorMessage ? 'true' : undefined}
>
  {#if options.label && labelPlacement !== 'inside'}
    <label for={id} class="input-label">{options.label}</label>
  {/if}
  <div class="input-field-wrapper">
    {#if options.label && labelPlacement === 'inside'}
      <label for={id} class="input-label">{options.label}</label>
    {/if}
    <div class="input-inner-wrapper">
      <input
        bind:this={input}
        {id}
        type="text"
        class="input"
        dir="ltr"
        inputmode={view.inputMode}
        autocomplete={(options.autoComplete ?? 'off') as HTMLInputAttributes['autocomplete']}
        autocapitalize="none"
        autocorrect="off"
        spellcheck="false"
        value={initial.masked}
        placeholder={options.placeholder}
        disabled={options.disabled}
        readonly={options.readOnly}
        required={options.required}
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledby}
        aria-describedby={view.describedBy}
        aria-invalid={options.errorMessage ? 'true' : undefined}
      />
      <input bind:this={hiddenInput} type="hidden" name={options.name} value={initial.submitted} disabled={options.disabled} />
    </div>
  </div>
  {#if view.helper}
    <div class="input-helper" id={`${id}-helper`}>
      <span class={options.errorMessage ? 'input-error' : 'input-description'}>{view.helper}</span>
    </div>
  {/if}
</div>
