import type { HTMLAttributes } from 'svelte/elements'
import type { TableOfContentsOptions } from '@umstack/core'

export interface TableOfContentsProps
  extends TableOfContentsOptions, Omit<HTMLAttributes<HTMLElement>, 'children' | 'title' | keyof TableOfContentsOptions> {}

export { default as TableOfContents } from './TableOfContents.svelte'
export type { FlatTocItem, TableOfContentsOptions, TocItem } from '@umstack/core'
