import type { HTMLAttributes } from 'svelte/elements'
import type { MegaMenuOptions } from '@umstack/core'

export interface MegaMenuProps
  extends MegaMenuOptions, Omit<HTMLAttributes<HTMLElement>, 'children' | keyof MegaMenuOptions> {}

export { default as MegaMenu } from './MegaMenu.svelte'
export type { MegaMenuColumn, MegaMenuFeatured, MegaMenuItem, MegaMenuLink, MegaMenuOptions } from '@umstack/core'
