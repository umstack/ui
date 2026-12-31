import '@umstack/core/css/modal'
import '@umstack/core/css/spinner'
import '@umstack/core/css/kbd'
import '@umstack/core/css/command-palette'
import { CommandPaletteController, CommandPaletteState, cls, xIcon } from '@umstack/core'
import type { CommandItem, CommandPaletteOptions } from '@umstack/core'
import { useId, useLayoutEffect, useReducer, useRef, useState, type ReactNode, type Ref } from 'react'
import { useI18n } from './i18n.js'
import { useMergedRef } from './merge-refs.js'

export type { CommandItem }

export interface CommandPaletteProps extends CommandPaletteOptions {
  defaultOpen?: boolean
  /** Replaces the icon drawn from `item.icon`. */
  renderIcon?: (item: CommandItem) => ReactNode
  disableAnimation?: boolean
  dir?: string
  className?: string
  ref?: Ref<HTMLDialogElement>
}

export function CommandPalette({ defaultOpen, renderIcon, disableAnimation, dir, className, ref, ...options }: CommandPaletteProps) {
  'use no memo'
  const contextI18n = useI18n()
  const resolvedI18n = options.i18n ?? contextI18n
  const resolvedOptions: CommandPaletteOptions = { ...options, i18n: resolvedI18n }
  const id = useId()
  const [state] = useState(() => new CommandPaletteState(id, defaultOpen))
  const [, render] = useReducer((count: number) => count + 1, 0)
  const dialogRef = useRef<HTMLDialogElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const controller = useRef<CommandPaletteController | null>(null)
  const setDialogRef = useMergedRef(dialogRef, ref)

  useLayoutEffect(() => {
    const lifecycle = new AbortController()
    const binding = new CommandPaletteController(
      state, { dialog: dialogRef.current!, input: inputRef.current!, list: listRef.current! }, render,
    )
    binding.connect(lifecycle.signal)
    controller.current = binding
    return () => {
      controller.current = null
      lifecycle.abort()
    }
  }, [state])

  useLayoutEffect(() => { controller.current?.commit(resolvedOptions) })

  const view = state.view(resolvedOptions)
  return (
    <dialog
      ref={setDialogRef}
      dir={dir ?? (resolvedI18n.hasProvider ? resolvedI18n.direction : undefined)}
      className={cls('modal command-palette', className)}
      data-size="xl"
      data-radius="lg"
      data-placement="top"
      data-shadow="lg"
      data-backdrop="opaque"
      data-scroll-behavior="inside"
      data-disable-animation={disableAnimation ? '' : undefined}
    >
      <div className="command-palette-header">
        <svg className="command-palette-search-icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <circle cx="10.5" cy="10.5" r="7.5" />
          <path d="m16 16 5 5" />
        </svg>
        <input
          ref={inputRef}
          className="command-palette-input"
          type="text"
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          enterKeyHint="go"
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
        {view.loading && <span className="spinner" data-size="sm" aria-hidden="true" />}
        <button type="button" className="command-palette-close" aria-label={view.closeLabel} data-dialog-close="">
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <path d={xIcon} />
          </svg>
        </button>
      </div>
      {view.pages.length > 0 && (
        <div className="command-palette-pages">
          <button type="button" className="command-palette-back" data-command-back="">
            {view.backLabel}
          </button>
          {view.pages.map((page, index) => (
            <span key={page.value} className="command-palette-page">
              <span aria-hidden="true">/</span>
              {index < view.pages.length - 1 ? (
                <button type="button" className="command-palette-crumb" data-command-crumb={index + 1}>{page.title}</button>
              ) : (
                <span className="command-palette-page-current">{page.title}</span>
              )}
            </span>
          ))}
        </div>
      )}
      <div
        ref={listRef}
        id={view.listId}
        className="command-palette-list"
        role="listbox"
        aria-label={view.label}
        aria-busy={view.loading}
        hidden={!view.total}
      >
        {view.groups.map(({ section, entries }) => (
          <div key={section} className="command-palette-group" role={section ? 'group' : undefined} aria-label={section || undefined}>
            {section && <div className="command-palette-heading" aria-hidden="true">{section}</div>}
            {entries.map(({ id, item, active, disabled, hasChildren, favorite, favoriteLabel, descriptionId, shortcutKeys, ariaKeyShortcuts }) => {
              const icon = renderIcon ? renderIcon(item) : item.icon && (
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d={item.icon} />
                </svg>
              )
              return (
                <div
                  key={item.value}
                  id={id}
                  className="command-palette-item"
                  role="option"
                  aria-describedby={descriptionId}
                  aria-keyshortcuts={ariaKeyShortcuts}
                  aria-selected={active}
                  aria-disabled={disabled}
                  data-active={active ? 'true' : undefined}
                  data-disabled={disabled ? 'true' : undefined}
                >
                  {icon && <span className="command-palette-icon" aria-hidden="true">{icon}</span>}
                  <span className="command-palette-content">
                    <span className="command-palette-label">{item.label}</span>
                    {descriptionId && <span id={descriptionId} className="command-palette-description" aria-hidden="true">{item.description}</span>}
                  </span>
                  {shortcutKeys.length > 0 && (
                    <span className="command-palette-shortcut" aria-hidden="true">
                      {shortcutKeys.map(key => <kbd key={key} className="kbd" data-size="sm">{key}</kbd>)}
                    </span>
                  )}
                  {favoriteLabel && (
                    <button
                      type="button"
                      className="command-palette-favorite"
                      tabIndex={-1}
                      aria-hidden="true"
                      data-command-favorite={item.value}
                      data-favorite={favorite || undefined}
                      title={favoriteLabel}
                    >
                      <svg aria-hidden="true" viewBox="0 0 24 24" fill={favorite ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2Z" />
                      </svg>
                    </button>
                  )}
                  {hasChildren && (
                    <span className="command-palette-chevron" aria-hidden="true">
                      <svg className="um-mirror-rtl" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="m9 18 6-6-6-6" />
                      </svg>
                    </span>
                  )}
                </div>
              )
            })}
          </div>
        ))}
      </div>
      <div className="command-palette-empty" aria-hidden="true" hidden={view.total > 0}>{view.status}</div>
      <span className="command-palette-status" role="status">{view.announcement}</span>
    </dialog>
  )
}
