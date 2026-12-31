import { ref } from '@remix-run/component'
import type { Handle, MixValue, RemixNode } from '@remix-run/component'
import { CommandPaletteController, CommandPaletteState, cls, xIcon } from '@umstack/core'
import type { CommandItem, CommandPaletteOptions } from '@umstack/core'
import { useI18n } from './i18n.js'
import '@umstack/core/css/modal'
import '@umstack/core/css/spinner'
import '@umstack/core/css/kbd'
import '@umstack/core/css/command-palette'

export type { CommandItem }

export interface CommandPaletteProps extends CommandPaletteOptions {
  dir?: 'ltr' | 'rtl' | 'auto'
  defaultOpen?: boolean
  /** Replaces the icon drawn from `item.icon`. */
  renderIcon?: (item: CommandItem) => RemixNode
  disableAnimation?: boolean
  class?: string
  mix?: MixValue<HTMLDialogElement>
}

export function CommandPalette(handle: Handle<CommandPaletteProps>) {
  const contextI18n = useI18n(handle)
  const state = new CommandPaletteState(`${handle.id}-command-palette`, handle.props.defaultOpen)
  let controller: CommandPaletteController | undefined
  let options: CommandPaletteOptions = handle.props
  const bind = ref((dialog: HTMLDialogElement, signal) => {
    controller = new CommandPaletteController(state, {
      dialog,
      input: dialog.querySelector<HTMLInputElement>('.command-palette-input')!,
      list: dialog.querySelector<HTMLElement>('.command-palette-list')!,
    }, () => { void handle.update() })
    controller.connect(signal)
    signal.addEventListener('abort', () => { controller = undefined }, { once: true })
  })

  return () => {
    const { dir, renderIcon, disableAnimation, class: className, mix } = handle.props
    const resolvedI18n = handle.props.i18n ?? contextI18n()
    // A new object per render: items may have been edited in place.
    options = { ...handle.props, i18n: resolvedI18n, locale: handle.props.locale ?? resolvedI18n.locale }
    const view = state.view(options)
    handle.queueTask(() => { controller?.commit(options) })
    return (
      <dialog dir={dir ?? (resolvedI18n.hasProvider ? resolvedI18n.direction : undefined)} class={cls('modal command-palette', className)} data-size="xl" data-radius="lg" data-placement="top" data-shadow="lg"
        data-backdrop="opaque" data-scroll-behavior="inside" {...(disableAnimation ? { 'data-disable-animation': '' } : {})}
        mix={[bind, ...(Array.isArray(mix) ? mix : mix ? [mix] : [])]}>
        <div class="command-palette-header">
          <svg class="command-palette-search-icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
            <circle cx="10.5" cy="10.5" r="7.5" /><path d="m16 16 5 5" />
          </svg>
          <input class="command-palette-input" type="text" autoComplete="off" autoCapitalize="off" spellCheck={false} enterKeyHint="go"
            role="combobox" aria-autocomplete="list" aria-haspopup="listbox" aria-label={view.label} aria-controls={view.listId}
            aria-expanded={view.total > 0} aria-activedescendant={view.active?.id} aria-keyshortcuts={view.favoriteShortcut} placeholder={view.placeholder} />
          {view.loading && <span class="spinner" data-size="sm" aria-hidden="true" />}
          <button type="button" class="command-palette-close" aria-label={view.closeLabel} data-dialog-close="">
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d={xIcon} /></svg>
          </button>
        </div>
        {view.pages.length > 0 && (
          <div class="command-palette-pages">
            <button type="button" class="command-palette-back" data-command-back="">{view.backLabel}</button>
            {view.pages.map((page, index) => (
              <span key={page.value} class="command-palette-page">
                <span aria-hidden="true">/</span>
                {index < view.pages.length - 1
                  ? <button type="button" class="command-palette-crumb" data-command-crumb={String(index + 1)}>{page.title}</button>
                  : <span class="command-palette-page-current">{page.title}</span>}
              </span>
            ))}
          </div>
        )}
        <div id={view.listId} class="command-palette-list" role="listbox" aria-label={view.label} aria-busy={view.loading} hidden={!view.total}>
          {view.groups.map(({ section, entries }) => (
            <div key={section} class="command-palette-group" role={section ? 'group' : undefined} aria-label={section || undefined}>
              {section && <div class="command-palette-heading" aria-hidden="true">{section}</div>}
              {entries.map(({ id, item, active, disabled, hasChildren, favorite, favoriteLabel, descriptionId, shortcutKeys, ariaKeyShortcuts }) => {
                const icon = renderIcon ? renderIcon(item) : item.icon && (
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d={item.icon} /></svg>
                )
                return (
                  <div key={item.value} id={id} class="command-palette-item" role="option" aria-describedby={descriptionId}
                    aria-keyshortcuts={ariaKeyShortcuts} aria-selected={active} aria-disabled={disabled}
                    data-active={active ? 'true' : undefined} data-disabled={disabled ? 'true' : undefined}>
                    {icon && <span class="command-palette-icon" aria-hidden="true">{icon}</span>}
                    <span class="command-palette-content">
                      <span class="command-palette-label">{item.label}</span>
                      {descriptionId && <span id={descriptionId} class="command-palette-description" aria-hidden="true">{item.description}</span>}
                    </span>
                    {shortcutKeys.length > 0 && <span class="command-palette-shortcut" aria-hidden="true">
                      {shortcutKeys.map(key => <kbd key={key} class="kbd" data-size="sm">{key}</kbd>)}
                    </span>}
                    {favoriteLabel && (
                      <button type="button" class="command-palette-favorite" tabIndex={-1} aria-hidden="true" data-command-favorite={item.value} data-favorite={favorite || undefined} title={favoriteLabel}>
                        <svg aria-hidden="true" viewBox="0 0 24 24" fill={favorite ? 'currentColor' : 'none'} stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                          <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2Z" />
                        </svg>
                      </button>
                    )}
                    {hasChildren && (
                      <span class="command-palette-chevron" aria-hidden="true">
                        <svg class="um-mirror-rtl" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6-6-6" /></svg>
                      </span>
                    )}
                  </div>
                )
              })}
            </div>
          ))}
        </div>
        <div class="command-palette-empty" aria-hidden="true" hidden={view.total > 0}>{view.status}</div>
        <span class="command-palette-status" role="status">{view.announcement}</span>
      </dialog>
    )
  }
}
