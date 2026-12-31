import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import type { CommandPalettePage } from '@umstack/core'
import { commandPaletteContract } from '../../../core/test-support/command-palette-contract.js'
import type { CommandPaletteContractProps } from '../../../core/test-support/command-palette-contract.js'
import { UmCommandPalette } from '../elements/um-command-palette.js'

if (!customElements.get('um-command-palette')) customElements.define('um-command-palette', UmCommandPalette)

commandPaletteContract('Web', (host, initial) => {
  const palette = document.createElement('um-command-palette') as UmCommandPalette
  let props: CommandPaletteContractProps = {}
  const update = (next: CommandPaletteContractProps) => {
    props = next
    const attributes: Record<string, string | undefined> = {
      hotkey: next.hotkey, label: next.label, 'close-label': next.closeLabel,
      'empty-content': next.emptyContent, 'loading-content': next.loadingContent,
      filter: next.filter === false ? 'false' : undefined,
      'back-label': next.backLabel, 'max-recent': next.maxRecent?.toString(), 'storage-key': next.storageKey,
    }
    for (const [name, value] of Object.entries(attributes)) {
      if (value === undefined) palette.removeAttribute(name)
      else palette.setAttribute(name, value)
    }
    palette.toggleAttribute('loading', !!next.loading)
    palette.toggleAttribute('keep-open', next.closeOnSelect === false)
    palette.toggleAttribute('show-recent', !!next.showRecent)
    palette.toggleAttribute('allow-favorites', !!next.allowFavorites)
    palette.recentValues = next.recentValues
    palette.defaultRecentValues = next.defaultRecentValues
    palette.favoriteValues = next.favoriteValues
    palette.defaultFavoriteValues = next.defaultFavoriteValues
    palette.favoriteAddLabel = next.favoriteAddLabel
    palette.favoriteRemoveLabel = next.favoriteRemoveLabel
    palette.formatFavorite = next.formatFavorite
    palette.formatResults = next.formatResults
    palette.items = next.items ?? []
    if (next.open !== undefined) palette.open = next.open
  }
  palette.addEventListener('um-open-change', event => {
    // The Web owner refuses a change by cancelling it.
    if (props.open !== undefined) event.preventDefault()
    props.onOpenChange?.((event as CustomEvent<{ open: boolean }>).detail.open)
  })
  palette.addEventListener('um-query-change', event => props.onQueryChange?.((event as CustomEvent<{ query: string }>).detail.query))
  palette.addEventListener('um-page-change', event => props.onPageChange?.((event as CustomEvent<{ pages: readonly CommandPalettePage[] }>).detail.pages))
  palette.addEventListener('um-recent-change', event => props.onRecentChange?.((event as CustomEvent<{ values: string[] }>).detail.values))
  palette.addEventListener('um-favorite-change', event => props.onFavoriteChange?.((event as CustomEvent<{ values: string[] }>).detail.values))
  palette.addEventListener('um-action', event => {
    const { value, item } = (event as CustomEvent).detail
    props.onAction?.(value, item)
  })
  update(initial)
  palette.open = initial.open ?? initial.defaultOpen ?? false
  host.append(palette)
  return { update, flush: () => Promise.resolve(), destroy: () => palette.remove() }
})

beforeEach(() => {
  Object.defineProperties(HTMLDialogElement.prototype, {
    showModal: { configurable: true, value(this: HTMLDialogElement) { this.open = true } },
    close: { configurable: true, value(this: HTMLDialogElement) { this.open = false } },
  })
})
afterEach(() => {
  document.body.replaceChildren()
  Reflect.deleteProperty(HTMLDialogElement.prototype, 'showModal')
  Reflect.deleteProperty(HTMLDialogElement.prototype, 'close')
})

it('reads commands from markup, renders a custom icon and keeps rows mounted while the highlight moves', () => {
  document.body.innerHTML = `<um-command-palette open items='[{"value":"a","label":"One"},{"value":"b","label":"Two"},{"label":"broken"}]'></um-command-palette>`
  const palette = document.querySelector<UmCommandPalette>('um-command-palette')!
  palette.renderIcon = item => item.value === 'a' ? '★' : undefined
  const rows = [...palette.querySelectorAll('[role="option"]')]
  expect(rows.map(row => row.querySelector('.command-palette-icon')?.textContent)).toEqual(['★', undefined])
  palette.querySelector('input')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }))
  expect([...palette.querySelectorAll('[role="option"]')]).toEqual(rows)
  expect(rows[1]!.getAttribute('aria-selected')).toBe('true')
})

it('binds its shortcut once after reconnecting and releases it on disconnect', () => {
  const palette = document.createElement('um-command-palette') as UmCommandPalette
  palette.setAttribute('hotkey', 'ctrl+k')
  const changed = vi.fn()
  palette.addEventListener('um-open-change', changed)
  const press = () => document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true, bubbles: true, cancelable: true }))
  document.body.append(palette)
  palette.remove()
  press()
  expect(changed).not.toHaveBeenCalled()
  document.body.append(palette)
  press()
  expect(changed).toHaveBeenCalledOnce()
  expect(palette.open).toBe(true)
})
