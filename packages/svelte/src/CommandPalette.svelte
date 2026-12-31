<script lang="ts">
  import '@umstack/core/css/modal'
  import '@umstack/core/css/spinner'
  import '@umstack/core/css/kbd'
  import '@umstack/core/css/command-palette'
  import { onMount, untrack } from 'svelte'
  import { CommandPaletteController, CommandPaletteState, cls, xIcon } from '@umstack/core'
  import type { CommandPaletteOptions } from '@umstack/core'
  import type { CommandPaletteProps } from './command-palette.js'
  import { useI18n } from './i18n.svelte.js'

  const id = $props.id()
  let {
    open = $bindable(),
    defaultOpen = false,
    onOpenChange,
    renderIcon,
    disableAnimation = false,
    class: className,
    ...rest
  }: CommandPaletteProps = $props()

  const palette = new CommandPaletteState(`${id}-command-palette`, untrack(() => defaultOpen))
  let version = $state(0)
  let dialog: HTMLDialogElement
  let input: HTMLInputElement
  let list: HTMLDivElement
  let controller: CommandPaletteController | undefined
  const contextI18n = useI18n(() => dialog)
  const resolvedI18n = $derived(rest.i18n ?? contextI18n.current)

  const current = $derived.by(() => {
    version
    const options: CommandPaletteOptions = {
      ...rest,
      locale: rest.locale ?? resolvedI18n.locale,
      i18n: resolvedI18n,
      open,
      onOpenChange: next => {
        // Keeps `bind:open` in step. An unbound palette stays uncontrolled.
        if (open !== undefined) open = next
        onOpenChange?.(next)
      },
    }
    return { options, view: palette.view(options) }
  })
  const view = $derived(current.view)

  onMount(() => {
    const lifecycle = new AbortController()
    controller = new CommandPaletteController(palette, { dialog, input, list }, () => { version++ })
    controller.connect(lifecycle.signal)
    controller.commit(current.options)
    return () => {
      controller = undefined
      lifecycle.abort()
    }
  })
  $effect(() => {
    const { options } = current
    untrack(() => controller?.commit(options))
  })
</script>

<dialog
  bind:this={dialog}
  class={cls('modal command-palette', className)}
  dir={resolvedI18n.hasProvider ? resolvedI18n.direction : undefined}
  data-size="xl"
  data-radius="lg"
  data-placement="top"
  data-shadow="lg"
  data-backdrop="opaque"
  data-scroll-behavior="inside"
  data-disable-animation={disableAnimation ? '' : undefined}
>
  <div class="command-palette-header">
    <svg class="command-palette-search-icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="10.5" cy="10.5" r="7.5" /><path d="m16 16 5 5" /></svg>
    <input
      bind:this={input}
      class="command-palette-input"
      type="text"
      autocomplete="off"
      autocapitalize="off"
      spellcheck="false"
      enterkeyhint="go"
      role="combobox"
      aria-autocomplete="list"
      aria-haspopup="listbox"
      aria-label={view.label}
      aria-controls={view.listId}
      aria-expanded={view.total > 0}
      aria-activedescendant={view.active?.id}
      aria-keyshortcuts={view.favoriteShortcut}
      placeholder={view.placeholder}
    />
    {#if view.loading}<span class="spinner" data-size="sm" aria-hidden="true"></span>{/if}
    <button type="button" class="command-palette-close" aria-label={view.closeLabel} data-dialog-close>
      <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d={xIcon} /></svg>
    </button>
  </div>
  {#if view.pages.length}
    <div class="command-palette-pages">
      <button type="button" class="command-palette-back" data-command-back>{view.backLabel}</button>
      {#each view.pages as page, index (page.value)}
        <span aria-hidden="true">/</span>
        {#if index < view.pages.length - 1}
          <button type="button" class="command-palette-crumb" data-command-crumb={index + 1}>{page.title}</button>
        {:else}
          <span class="command-palette-page-current">{page.title}</span>
        {/if}
      {/each}
    </div>
  {/if}
  <div
    bind:this={list}
    id={view.listId}
    class="command-palette-list"
    role="listbox"
    aria-label={view.label}
    aria-busy={view.loading}
    hidden={!view.total}
  >
    {#each view.groups as { section, entries } (section)}
      <div class="command-palette-group" role={section ? 'group' : undefined} aria-label={section || undefined}>
        {#if section}<div class="command-palette-heading" aria-hidden="true">{section}</div>{/if}
        {#each entries as entry (entry.id)}
          <div
            id={entry.id}
            class="command-palette-item"
            role="option"
            aria-describedby={entry.descriptionId}
            aria-keyshortcuts={entry.ariaKeyShortcuts}
            aria-selected={entry.active}
            aria-disabled={entry.disabled}
            data-active={entry.active ? 'true' : undefined}
            data-disabled={entry.disabled ? 'true' : undefined}
          >
            {#if renderIcon}
              <span class="command-palette-icon" aria-hidden="true">{@render renderIcon(entry.item)}</span>
            {:else if entry.item.icon}
              <span class="command-palette-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d={entry.item.icon} /></svg>
              </span>
            {/if}
            <span class="command-palette-content">
              <span class="command-palette-label">{entry.item.label}</span>
              {#if entry.descriptionId}<span id={entry.descriptionId} class="command-palette-description" aria-hidden="true">{entry.item.description}</span>{/if}
            </span>
            {#if entry.shortcutKeys.length}
              <span class="command-palette-shortcut" aria-hidden="true">
                {#each entry.shortcutKeys as key (key)}<kbd class="kbd" data-size="sm">{key}</kbd>{/each}
              </span>
            {/if}
            {#if entry.favoriteLabel}
              <button
                type="button"
                class="command-palette-favorite"
                tabindex="-1"
                aria-hidden="true"
                data-command-favorite={entry.item.value}
                data-favorite={entry.favorite || undefined}
                title={entry.favoriteLabel}
              >
                <svg aria-hidden="true" viewBox="0 0 24 24" fill={entry.favorite ? 'currentColor' : 'none'} stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2Z" /></svg>
              </button>
            {/if}
            {#if entry.hasChildren}
              <span class="command-palette-chevron" aria-hidden="true">
                <svg class="um-mirror-rtl" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6-6-6" /></svg>
              </span>
            {/if}
          </div>
        {/each}
      </div>
    {/each}
  </div>
  <div class="command-palette-empty" aria-hidden="true" hidden={view.total > 0}>{view.status}</div>
  <span class="command-palette-status" role="status">{view.announcement}</span>
</dialog>
