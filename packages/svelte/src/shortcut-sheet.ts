import type { ShortcutSheetOptions } from '@umstack/core'

export interface ShortcutSheetProps extends ShortcutSheetOptions {
  class?: string
}

export { default as ShortcutSheet } from './ShortcutSheet.svelte'
export type { ShortcutGroup, ShortcutItem, ShortcutSheetOptions } from '@umstack/core'
