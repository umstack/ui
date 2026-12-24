import type { CommandItem, CommandPaletteOptions } from '@umstack/core'
import type { Snippet } from 'svelte'

export interface CommandPaletteProps extends CommandPaletteOptions {
  defaultOpen?: boolean
  /** Replaces the icon drawn from `item.icon`. */
  renderIcon?: Snippet<[CommandItem]>
  disableAnimation?: boolean
  class?: string
}

export { default as CommandPalette } from './CommandPalette.svelte'
export type { CommandItem }
