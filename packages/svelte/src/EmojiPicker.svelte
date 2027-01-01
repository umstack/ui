<script lang="ts">
  import { onMount, untrack } from 'svelte'
  import { cls, EmojiPickerController, EmojiPickerState } from '@umstack/core'
  import type { EmojiPickerOptions } from '@umstack/core'
  import type { EmojiPickerProps } from './emoji-picker.js'
  import { useI18n } from './i18n.svelte.js'
  import '@umstack/core/css/emoji-picker'

  let {
    value, defaultValue, inline, recent, defaultRecent, recentStorageKey, maxRecent, skinTone, defaultSkinTone,
    columns, emojis, locale, clearable, required, disabled, readOnly, label, placeholder,
    description, errorMessage, validationBehavior, labels, i18n: propsI18n, variant = 'flat', size = 'md',
    radius, fullWidth = true, name, onValueChange, onRecentChange, onSkinToneChange,
    class: className, 'aria-label': ariaLabel, 'aria-labelledby': ariaLabelledby, 'aria-describedby': ariaDescribedby,
  }: EmojiPickerProps = $props()

  const componentId = $props.id()
  const id = `${componentId}-emoji-picker`
  const contextI18n = useI18n()
  const i18n = $derived(propsI18n ?? contextI18n.current)
  const options = $derived<EmojiPickerOptions>({
    value, defaultValue, inline, recent, defaultRecent, recentStorageKey, maxRecent, skinTone, defaultSkinTone,
    columns, emojis, locale, clearable, required, disabled, readOnly, label, placeholder,
    description, errorMessage, validationBehavior, labels, i18n,
    ariaLabel: ariaLabel ?? undefined, ariaLabelledby: ariaLabelledby ?? undefined,
    ariaDescribedby: ariaDescribedby ?? undefined,
  })

  const fieldState = new EmojiPickerState(id, untrack(() => options))
  let version = $state(0)
  let root: HTMLDivElement | undefined = $state()
  let controller: EmojiPickerController | undefined

  const view = $derived.by(() => {
    version
    fieldState.sync(options)
    return fieldState.view
  })

  $effect(() => {
    view
    untrack(() => controller?.sync())
  })

  onMount(() => {
    controller = new EmojiPickerController(root!, fieldState, {
      onValueChange: val => onValueChange?.(val),
      onRecentChange: list => onRecentChange?.(list),
      onSkinToneChange: tone => onSkinToneChange?.(tone),
      render: () => { version++ },
    })
    controller.connect()
    return () => {
      controller?.disconnect()
      controller = undefined
    }
  })
</script>

<div
  bind:this={root}
  class={cls('emoji-picker', className as string | undefined)}
  data-variant={variant}
  data-size={size}
  data-radius={radius}
  data-full-width={fullWidth ? 'true' : undefined}
  data-disabled={disabled ? 'true' : undefined}
  data-required={required ? 'true' : undefined}
  data-invalid={view.error ? 'true' : undefined}
>
  {#if label}
    <label id={`${id}-label`} for={view.inline ? undefined : `${id}-trigger`} class="emoji-picker-label">{label}</label>
  {/if}
  {#if !view.inline}
    <div class="emoji-picker-control">
      <button
        type="button"
        id={`${id}-trigger`}
        class="emoji-picker-trigger"
        role="combobox"
        {disabled}
        data-empty={view.empty ? 'true' : undefined}
        aria-haspopup="dialog"
        aria-expanded={view.open}
        aria-controls={`${id}-panel`}
        aria-label={view.triggerLabel}
        aria-labelledby={view.triggerLabelledby}
        aria-describedby={view.describedBy}
        aria-required={required || undefined}
        aria-readonly={readOnly || undefined}
        aria-invalid={view.error ? 'true' : undefined}
      >
        {view.displayText}
      </button>
      {#if view.showClear}
        <button type="button" class="emoji-picker-clear" aria-label={view.labels.clear}>×</button>
      {/if}
    </div>
  {/if}
  <div
    id={`${id}-panel`}
    class="emoji-picker-panel"
    popover={view.inline ? undefined : 'manual'}
    role={view.inline ? 'group' : 'dialog'}
    aria-label={view.triggerLabel ?? view.labels.field}
    aria-labelledby={view.triggerLabelledby}
    aria-describedby={view.inline ? view.describedBy : undefined}
    hidden={!view.inline && !view.open}
  ></div>
  <input
    type="text"
    class="emoji-picker-value"
    {name}
    value={view.value}
    {disabled}
    required={view.behavior === 'native' && required}
    tabindex={-1}
    aria-hidden="true"
    autocomplete="off"
  />
  {#if description}
    <p id={`${id}-description`} class="emoji-picker-description">{description}</p>
  {/if}
  <p id={`${id}-error`} class="emoji-picker-error" aria-live="polite" hidden={!view.error}>{view.error}</p>
  <p class="emoji-picker-status" role="status">{view.status}</p>
</div>
