import '@umstack/core/css/modal'
import '@umstack/core/css/spinner'
import '@umstack/core/css/kbd'
import '@umstack/core/css/command-palette'
import { CommandPaletteController, CommandPaletteState, cls, xIcon } from '@umstack/core'
import type { CommandItem, CommandPaletteEntry, CommandPaletteOptions } from '@umstack/core'
import { createEffect, createMemo, createSignal, createUniqueId, For, onSettled, Show, untrack } from 'solid-js'
import type { JSX } from '@solidjs/web'
import { useI18n } from './i18n.js'

export type { CommandItem }

export interface CommandPaletteProps extends CommandPaletteOptions {
  defaultOpen?: boolean
  /** Replaces the icon drawn from `item.icon`. */
  renderIcon?: (item: CommandItem) => JSX.Element
  disableAnimation?: boolean
  class?: string
  ref?: (el: HTMLDialogElement) => void
}

export function CommandPalette(props: CommandPaletteProps) {
  const contextI18n = useI18n()
  const i18n = () => props.i18n ?? contextI18n()
  const state = new CommandPaletteState(`um-command-palette-${createUniqueId()}`, untrack(() => props.defaultOpen))
  const [version, setVersion] = createSignal(0)
  let dialog!: HTMLDialogElement
  let input!: HTMLInputElement
  let list!: HTMLDivElement
  let controller: CommandPaletteController | undefined

  const current = createMemo(() => {
    version()
    const currentI18n = i18n()
    const options: CommandPaletteOptions = {
      items: props.items,
      open: props.open,
      hotkey: props.hotkey,
      defaultQuery: props.defaultQuery,
      filter: props.filter,
      locale: props.locale ?? currentI18n.locale,
      i18n: currentI18n,
      loading: props.loading,
      closeOnSelect: props.closeOnSelect,
      label: props.label,
      placeholder: props.placeholder,
      emptyContent: props.emptyContent,
      loadingContent: props.loadingContent,
      closeLabel: props.closeLabel,
      backLabel: props.backLabel,
      showRecent: props.showRecent,
      maxRecent: props.maxRecent,
      recentValues: props.recentValues,
      defaultRecentValues: props.defaultRecentValues,
      onRecentChange: values => props.onRecentChange?.(values),
      allowFavorites: props.allowFavorites,
      favoriteValues: props.favoriteValues,
      defaultFavoriteValues: props.defaultFavoriteValues,
      onFavoriteChange: values => props.onFavoriteChange?.(values),
      recentSectionLabel: props.recentSectionLabel,
      favoriteSectionLabel: props.favoriteSectionLabel,
      favoriteAddLabel: props.favoriteAddLabel,
      favoriteRemoveLabel: props.favoriteRemoveLabel,
      formatFavorite: props.formatFavorite,
      storageKey: props.storageKey,
      formatResults: props.formatResults,
      onOpenChange: open => props.onOpenChange?.(open),
      onQueryChange: query => props.onQueryChange?.(query),
      onPageChange: pages => props.onPageChange?.(pages),
      onAction: (value, item) => props.onAction?.(value, item),
    }
    return { options, view: state.view(options) }
  })
  const view = () => current().view

  onSettled(() => {
    const lifecycle = new AbortController()
    controller = new CommandPaletteController(state, { dialog, input, list }, () => { setVersion(value => value + 1) })
    controller.connect(lifecycle.signal)
    controller.commit(untrack(current).options)
    return () => {
      controller = undefined
      lifecycle.abort()
    }
  })
  createEffect(current, ({ options }) => { controller?.commit(options) })

  const renderEntry = (entry: () => CommandPaletteEntry) => {
    const icon = createMemo(() => {
      const { item } = entry()
      return props.renderIcon ? props.renderIcon(item) : item.icon && (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d={item.icon} />
        </svg>
      )
    })
    return (
      <div
        id={entry().id}
        class="command-palette-item"
        role="option"
        aria-describedby={entry().descriptionId}
        aria-keyshortcuts={entry().ariaKeyShortcuts}
        aria-selected={entry().active ? 'true' : 'false'}
        aria-disabled={entry().disabled ? 'true' : 'false'}
        data-active={entry().active ? 'true' : undefined}
        data-disabled={entry().disabled ? 'true' : undefined}
      >
        <Show when={icon()}><span class="command-palette-icon" aria-hidden="true">{icon()}</span></Show>
        <span class="command-palette-content">
          <span class="command-palette-label">{entry().item.label}</span>
          <Show when={entry().descriptionId}>
            <span id={entry().descriptionId} class="command-palette-description" aria-hidden="true">{entry().item.description}</span>
          </Show>
        </span>
        <Show when={entry().shortcutKeys.length}>
          <span class="command-palette-shortcut" aria-hidden="true">
            <For each={entry().shortcutKeys}>{key => <kbd class="kbd" data-size="sm">{key}</kbd>}</For>
          </span>
        </Show>
        <Show when={entry().favoriteLabel}>
          <button
            type="button"
            class="command-palette-favorite"
            tabindex={-1}
            aria-hidden="true"
            data-command-favorite={entry().item.value}
            data-favorite={entry().favorite ? 'true' : undefined}
            title={entry().favoriteLabel}
          >
            <svg aria-hidden="true" viewBox="0 0 24 24" fill={entry().favorite ? 'currentColor' : 'none'} stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2Z" />
            </svg>
          </button>
        </Show>
        <Show when={entry().hasChildren}>
          <span class="command-palette-chevron" aria-hidden="true">
            <svg class="um-mirror-rtl" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="m9 18 6-6-6-6" />
            </svg>
          </span>
        </Show>
      </div>
    )
  }

  return (
    <dialog
      ref={(node: HTMLDialogElement) => {
        dialog = node
        untrack(() => props.ref?.(node))
      }}
      class={cls('modal command-palette', props.class)}
      data-size="xl"
      data-radius="lg"
      data-placement="top"
      data-shadow="lg"
      data-backdrop="opaque"
      data-scroll-behavior="inside"
      data-disable-animation={props.disableAnimation ? '' : undefined}
      dir={i18n().hasProvider ? i18n().direction : undefined}
    >
      <div class="command-palette-header">
        <svg class="command-palette-search-icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
          <circle cx="10.5" cy="10.5" r="7.5" />
          <path d="m16 16 5 5" />
        </svg>
        <input
          ref={(node: HTMLInputElement) => { input = node }}
          class="command-palette-input"
          type="text"
          autocomplete="off"
          autocapitalize="off"
          spellcheck="false"
          enterkeyhint="go"
          role="combobox"
          aria-autocomplete="list"
          aria-haspopup="listbox"
          aria-label={view().label}
          aria-controls={view().listId}
          aria-expanded={view().total > 0 ? 'true' : 'false'}
          aria-activedescendant={view().active?.id}
          aria-keyshortcuts={view().favoriteShortcut}
          placeholder={view().placeholder}
        />
        <Show when={view().loading}><span class="spinner" data-size="sm" aria-hidden="true" /></Show>
        <button type="button" class="command-palette-close" aria-label={view().closeLabel} data-dialog-close="">
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
            <path d={xIcon} />
          </svg>
        </button>
      </div>
      <Show when={view().pages.length > 0}>
        <div class="command-palette-pages">
          <button type="button" class="command-palette-back" data-command-back="">{view().backLabel}</button>
          <For each={view().pages} keyed={page => page.value}>
            {(page, index) => (
              <>
                <span aria-hidden="true">/</span>
                <Show when={index() < view().pages.length - 1} fallback={<span class="command-palette-page-current">{page().title}</span>}>
                  <button type="button" class="command-palette-crumb" data-command-crumb={String(index() + 1)}>{page().title}</button>
                </Show>
              </>
            )}
          </For>
        </div>
      </Show>
      <div
        ref={(node: HTMLDivElement) => { list = node }}
        id={view().listId}
        class="command-palette-list"
        role="listbox"
        aria-label={view().label}
        aria-busy={view().loading ? 'true' : 'false'}
        hidden={!view().total}
      >
        <For each={view().groups} keyed={group => group.section}>
          {group => (
            <div class="command-palette-group" role={group().section ? 'group' : undefined} aria-label={group().section || undefined}>
              <Show when={group().section}><div class="command-palette-heading" aria-hidden="true">{group().section}</div></Show>
              <For each={group().entries} keyed={entry => entry.id}>{renderEntry}</For>
            </div>
          )}
        </For>
      </div>
      <div class="command-palette-empty" aria-hidden="true" hidden={view().total > 0}>{view().status}</div>
      <span class="command-palette-status" role="status">{view().announcement}</span>
    </dialog>
  )
}
