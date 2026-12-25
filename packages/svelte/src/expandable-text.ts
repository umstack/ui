import type { HTMLAttributes } from 'svelte/elements'
import type { ExpandableTextOptions } from '@umstack/core'

export interface ExpandableTextProps
  extends ExpandableTextOptions, Omit<HTMLAttributes<HTMLDivElement>, 'children' | keyof ExpandableTextOptions> {}

export { default as ExpandableText } from './ExpandableText.svelte'
export type { ExpandableTextLabels } from '@umstack/core'
