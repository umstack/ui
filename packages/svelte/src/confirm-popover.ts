import type { Snippet } from 'svelte'
import type { ConfirmPopoverOptions } from '@umstack/core'

export interface ConfirmPopoverProps extends ConfirmPopoverOptions {
  class?: string
  children?: Snippet
}

export { default as ConfirmPopover } from './ConfirmPopover.svelte'
export type { ConfirmPopoverOptions } from '@umstack/core'
