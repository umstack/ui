<script lang="ts" generics="TOptions extends CatalogPickerOptions">
  import { onMount, untrack } from 'svelte'
  import { CatalogPickerState, cls, connectCatalogPicker, syncCatalogPicker } from '@umstack/core'
  import type { CatalogPickerConfig, CatalogPickerOptions, InputVariant, Radius, Size } from '@umstack/core'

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
  const fieldState = new CatalogPickerState(id, untrack(() => config), untrack(() => options))
  let version = $state(0)
  let root: HTMLDivElement | undefined = $state()

  const view = $derived.by(() => {
    version
    fieldState.sync(options)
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
  class={cls(prefix, className)}
  data-variant={variant}
  data-size={size}
  data-radius={radius}
  data-full-width={fullWidth ? 'true' : undefined}
  data-disabled={options.disabled ? 'true' : undefined}
  data-required={options.required ? 'true' : undefined}
  data-invalid={view.error ? 'true' : undefined}
>
  {#if options.label}
    <label id={`${id}-label`} for={`${id}-trigger`} class={`${prefix}-label`}>{options.label}</label>
  {/if}
  <div class={`${prefix}-control`}>
    <button
      type="button"
      id={`${id}-trigger`}
      class={`${prefix}-trigger`}
      disabled={view.locked}
      data-empty={view.empty ? 'true' : undefined}
      aria-haspopup="dialog"
      aria-expanded={view.open}
      aria-controls={`${id}-popup`}
      aria-label={view.triggerLabel}
      aria-labelledby={view.triggerLabelledby}
      aria-describedby={view.describedBy}
    >
      <span class={`${prefix}-trigger-main`}>
        {#if view.selected?.badge}
          <span class={`${prefix}-badge`} aria-hidden="true">{view.selected.badge}</span>
        {/if}
        <span>{view.displayText}</span>
      </span>
      {#if view.selected?.trailing}
        <span class={`${prefix}-code`} dir={view.selected.trailingDir ?? 'ltr'}>{view.selected.trailing}</span>
      {/if}
      <svg class={`${prefix}-chevron`} aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="m6 9 6 6 6-6" />
      </svg>
    </button>
    {#if view.showClear}
      <button type="button" class={`${prefix}-clear`} aria-label={view.labels.clear}>×</button>
    {/if}
    <input
      type="text"
      class={`${prefix}-value`}
      {name}
      value={view.value}
      disabled={options.disabled}
      required={view.behavior === 'native' && options.required}
      tabindex={-1}
      aria-hidden="true"
      autocomplete="off"
    />
  </div>
  <div id={`${id}-popup`} class={`${prefix}-popup`} popover="manual" role="dialog" aria-label={view.labels.field} hidden={!view.open}>
    <input
      type="text"
      class={`${prefix}-search`}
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
    <div id={`${id}-list`} class={`${prefix}-list`} role="listbox" aria-label={view.labels.field} hidden={!view.entries.length}>
      {#each view.entries as entry (entry.value)}
        <div
          id={entry.id}
          class={`${prefix}-option`}
          role="option"
          aria-selected={entry.selected}
          aria-disabled={entry.disabled || undefined}
          data-value={entry.value}
          data-active={entry.active ? 'true' : undefined}
        >
          {#if entry.badge}
            <span class={`${prefix}-badge`} aria-hidden="true">{entry.badge}</span>
          {/if}
          {#if entry.secondary}
            <span class={`${prefix}-option-text`}>
              <span class={`${prefix}-option-label`}>{entry.label}</span>
              <span class={`${prefix}-secondary`} lang={entry.secondaryLang} dir={entry.secondaryLang ? 'auto' : undefined}>{entry.secondary}</span>
            </span>
          {:else}
            <span class={`${prefix}-option-label`}>{entry.label}</span>
          {/if}
          {#if entry.trailing}
            <span class={`${prefix}-code`} dir={entry.trailingDir ?? 'ltr'}>{entry.trailing}</span>
          {/if}
        </div>
      {/each}
    </div>
    <p class={`${prefix}-empty`} aria-hidden="true" hidden={view.entries.length > 0}>{view.labels.empty}</p>
  </div>
  {#if options.description}
    <p id={`${id}-description`} class={`${prefix}-description`}>{options.description}</p>
  {/if}
  <p id={`${id}-error`} class={`${prefix}-error`} aria-live="polite" hidden={!view.error}>{view.error}</p>
  <p class={`${prefix}-status`} role="status">{view.status}</p>
</div>
