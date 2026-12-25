import type { Snippet } from 'svelte'
import type { HTMLAttributes } from 'svelte/elements'
import type { PageHeaderOptions } from '@umstack/core'

export interface PageHeaderProps extends PageHeaderOptions, Omit<HTMLAttributes<HTMLElement>, 'children' | 'title' | keyof PageHeaderOptions> {
  actions?: Snippet
  badge?: Snippet
  children?: Snippet
}

export { default as PageHeader } from './PageHeader.svelte'
export type {
  PageHeaderBreadcrumb,
  PageHeaderHeadingLevel,
  PageHeaderOptions,
  PageHeaderTab,
  PageHeaderVariant,
} from '@umstack/core'
