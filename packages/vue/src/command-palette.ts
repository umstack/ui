import type { CommandPaletteOptions } from '@umstack/core'

/** Option callbacks are the `update:open`/`openChange`, `queryChange`, `pageChange`, `recentChange`, `favoriteChange` and `action` events in Vue. */
export interface CommandPaletteProps extends Omit<CommandPaletteOptions, 'onOpenChange' | 'onQueryChange' | 'onPageChange' | 'onRecentChange' | 'onFavoriteChange' | 'onAction'> {
  defaultOpen?: boolean
  disableAnimation?: boolean
}

export { default as CommandPalette } from './CommandPalette.vue'
export type { CommandItem } from '@umstack/core'
