<script lang="ts" generics="TOptions extends CatalogPickerOptions">
  import { onMount, untrack } from 'svelte'
  import { CatalogPickerState, cls, connectCatalogPicker, syncCatalogPicker } from '@umstack/core'
  import type { CatalogPickerConfig, CatalogPickerOptions, InputVariant, Radius, Size } from '@umstack/core'
  import { useI18n } from './i18n.svelte.js'

  let {
    config,
    options,
    variant = 'flat',
    size = 'md',
    radius,
    fullWidth = true,
    name,
    onValueChange,
    onOpenChange,
    class: className,
  }: {
    config: CatalogPickerConfig<TOptions>
    options: TOptions
    variant?: InputVariant
    size?: Size
    radius?: Radius
    fullWidth?: boolean
    name?: string
    onValueChange?: (value: string) => void
    onOpenChange?: (open: boolean) => void
    class?: string
  } = $props()

  const prefix = untrack(() => config.prefix)
  const componentId = $props.id()
  const id = `${componentId}-${prefix}`
  const contextI18n = useI18n()
  const localized = $derived({ ...options, i18n: options.i18n ?? contextI18n.current })
  const fieldState = new CatalogPickerState(id, untrack(() => config), untrack(() => localized))
  let version = $state(0)
  let root: HTMLDivElement | undefined = $state()

  const view = $derived.by(() => {
    version
    fieldState.sync(localized)
    return fieldState.view
  })

  $effect(() => {
    view
    if (root) syncCatalogPicker(root, fieldState)
  })

  onMount(() => connectCatalogPicker(root!, fieldState, {
    onValueChange: value => onValueChange?.(value),
    onOpenChange: open => onOpenChange?.(open),
    render: () => { version++ },
  }))
</script>

<div
  bind:this={root}
  class={cls('catalog-picker', prefix, className)}
  data-variant={variant}
  data-size={size}
  data-radius={radius}
  data-full-width={fullWidth ? 'true' : undefined}
  data-disabled={options.disabled ? 'true' : undefined}
  data-required={options.required ? 'true' : undefined}
  data-invalid={view.error ? 'true' : undefined}
>
  {#if options.label}
    <label id={`${id}-label`} for={`${id}-trigger`} class="catalog-picker-label">{options.label}</label>
  {/if}
  <div class="catalog-picker-control">
    <button
      type="button"
      id={`${id}-trigger`}
      class="catalog-picker-trigger"
      role="combobox"
      disabled={options.disabled}
      aria-required={options.required ? 'true' : undefined}
      aria-readonly={options.readOnly ? 'true' : undefined}
      aria-invalid={view.error ? 'true' : undefined}
      data-empty={view.empty ? 'true' : undefined}
      aria-haspopup="dialog"
      aria-expanded={view.open}
      aria-controls={`${id}-popup`}
      aria-label={view.triggerLabel}
      aria-labelledby={view.triggerLabelledby}
      aria-describedby={view.describedBy}
    >
      <span class="catalog-picker-trigger-main">
        {#if view.selected?.badge}
          <span class="catalog-picker-badge" aria-hidden="true">{view.selected.badge}</span>
        {/if}
        <span>{view.displayText}</span>
      </span>
      {#if view.selected?.trailing}
        <span class="catalog-picker-code" dir={view.selected.trailingDir ?? 'ltr'}>{view.selected.trailing}</span>
      {/if}
      <svg class="catalog-picker-chevron" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="m6 9 6 6 6-6" />
      </svg>
    </button>
    {#if view.showClear}
      <button type="button" class="catalog-picker-clear" aria-label={view.labels.clear}>×</button>
    {/if}
    <input
      type="text"
      class="catalog-picker-value"
      {name}
      value={view.value}
      disabled={options.disabled}
      required={view.required}
      tabindex={-1}
      aria-hidden="true"
      autocomplete="off"
    />
  </div>
  <div id={`${id}-popup`} class="catalog-picker-popup" popover="manual" role="dialog" aria-label={view.name} hidden={!view.open}>
    <input
      type="text"
      class="catalog-picker-search"
      role="combobox"
      autocomplete="off"
      autocapitalize="none"
      spellcheck={false}
      aria-autocomplete="list"
      aria-haspopup="listbox"
      aria-expanded={view.entries.length > 0}
      aria-controls={`${id}-list`}
      aria-activedescendant={view.activeId}
      aria-label={view.labels.search}
      placeholder={view.labels.search}
    />
    <div id={`${id}-list`} class="catalog-picker-list" role="listbox" aria-label={view.name} hidden={!view.entries.length}>
      {#each view.entries as entry (entry.value)}
        <div
          id={entry.id}
          class="catalog-picker-option"
          role="option"
          aria-selected={entry.selected}
          aria-disabled={entry.disabled || undefined}
          data-value={entry.value}
          data-active={entry.active ? 'true' : undefined}
        >
          {#if entry.badge}
            <span class="catalog-picker-badge" aria-hidden="true">{entry.badge}</span>
          {/if}
          {#if entry.secondary}
            <span class="catalog-picker-option-text">
              <span class="catalog-picker-option-label">{entry.label}</span>
              <span class="catalog-picker-secondary" lang={entry.secondaryLang} dir={entry.secondaryLang ? 'auto' : undefined}>{entry.secondary}</span>
            </span>
          {:else}
            <span class="catalog-picker-option-label">{entry.label}</span>
          {/if}
          {#if entry.trailing}
            <span class="catalog-picker-code" dir={entry.trailingDir ?? 'ltr'}>{entry.trailing}</span>
          {/if}
        </div>
      {/each}
    </div>
    <p class="catalog-picker-empty" aria-hidden="true" hidden={view.entries.length > 0}>{view.labels.empty}</p>
  </div>
  {#if options.description}
    <p id={`${id}-description`} class="catalog-picker-description">{options.description}</p>
  {/if}
  <p id={`${id}-error`} class="catalog-picker-error" aria-live="polite" hidden={!view.error}>{view.error}</p>
  <p class="catalog-picker-status" role="status">{view.status}</p>
</div>
