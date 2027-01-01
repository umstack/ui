<script lang="ts">
  import { onMount, untrack } from 'svelte'
  import { cls, connectMentionField, MentionFieldState, syncMentionField } from '@umstack/core'
  import type { MentionFieldOptions } from '@umstack/core'
  import type { MentionFieldProps } from './mention-field.js'
  import { useI18n } from './i18n.svelte.js'
  import '@umstack/core/css/mention-field'

  let {
    value, defaultValue, items, loadItems, trigger, triggers, maxSuggestions, allowSpaces, rows, locale,
    placeholder, required, disabled, readOnly, label, description, errorMessage,
    validationBehavior, labels, i18n: propsI18n, variant = 'flat', size = 'md', radius, fullWidth = true,
    name, mentionsName, onValueChange, onSelect, class: className,
    'aria-label': ariaLabel, 'aria-labelledby': ariaLabelledby, 'aria-describedby': ariaDescribedby,
  }: MentionFieldProps = $props()

  const componentId = $props.id()
  const id = `${componentId}-mention-field`
  const contextI18n = useI18n()
  const i18n = $derived(propsI18n ?? contextI18n.current)
  const options = $derived<MentionFieldOptions>({
    value, defaultValue, items, loadItems, trigger, triggers, maxSuggestions, allowSpaces, rows, locale,
    placeholder, required, disabled, readOnly, label, description, errorMessage,
    validationBehavior, labels, i18n, ariaLabel: ariaLabel ?? undefined, ariaLabelledby: ariaLabelledby ?? undefined,
    ariaDescribedby: ariaDescribedby ?? undefined,
  })

  const fieldState = new MentionFieldState(id, untrack(() => options))
  let version = $state(0)
  let root: HTMLDivElement | undefined = $state()

  const view = $derived.by(() => {
    version
    fieldState.sync(options)
    return fieldState.view
  })

  $effect(() => {
    view
    if (root) syncMentionField(root, fieldState)
  })

  onMount(() => connectMentionField(root!, fieldState, {
    onValueChange: (val, mentions) => onValueChange?.(val, mentions),
    onSelect: item => onSelect?.(item),
    render: () => { version++ },
  }))
</script>

<div
  bind:this={root}
  class={cls('mention-field', className as string | undefined)}
  data-variant={variant}
  data-size={size}
  data-radius={radius}
  data-full-width={fullWidth ? 'true' : undefined}
  data-disabled={disabled ? 'true' : undefined}
  data-required={required ? 'true' : undefined}
  data-invalid={view.error ? 'true' : undefined}
>
  {#if label}
    <label id={`${id}-label`} for={`${id}-input`} class="mention-field-label">{label}</label>
  {/if}
  <div class="mention-field-control">
    <textarea
      id={`${id}-input`}
      class="mention-field-input"
      {name}
      rows={view.rows}
      value={view.value}
      {placeholder}
      {disabled}
      readonly={readOnly}
      required={view.behavior === 'native' && required}
      role="combobox"
      aria-autocomplete="list"
      aria-haspopup="listbox"
      aria-expanded={view.expanded}
      aria-controls={`${id}-list`}
      aria-activedescendant={view.activeId}
      aria-label={view.inputLabel}
      aria-labelledby={view.inputLabelledby}
      aria-describedby={view.describedBy}
      aria-invalid={view.error ? 'true' : undefined}
      aria-required={view.behavior === 'aria' && required ? 'true' : undefined}
    ></textarea>
  </div>
  <div id={`${id}-popup`} class="mention-field-popup" popover="manual" hidden={!view.open}>
    <div id={`${id}-list`} class="mention-field-list" role="listbox" aria-label={view.labels.suggestions} hidden={!view.expanded}>
      {#each view.entries as entry (entry.value)}
        <div
          id={entry.id}
          class="mention-field-option"
          role="option"
          aria-selected={entry.active}
          aria-disabled={entry.disabled || undefined}
          data-value={entry.value}
          data-active={entry.active ? 'true' : undefined}
        >
          <span class="mention-field-option-main">
            <span class="mention-field-option-label">{entry.label}</span>
            {#if entry.description}
              <span class="mention-field-option-description">{entry.description}</span>
            {/if}
          </span>
          <span class="mention-field-option-handle" dir="ltr">{entry.handleText}</span>
        </div>
      {/each}
    </div>
    <p class="mention-field-empty" hidden={!view.message}>{view.message}</p>
  </div>
  <input type="hidden" class="mention-field-mentions" name={mentionsName} value={view.mentionsJson} {disabled} />
  {#if description}
    <p id={`${id}-description`} class="mention-field-description">{description}</p>
  {/if}
  <p id={`${id}-error`} class="mention-field-error" aria-live="polite" hidden={!view.error}>{view.error}</p>
  <p class="mention-field-status" role="status">{view.status}</p>
</div>
