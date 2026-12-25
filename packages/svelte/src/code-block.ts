import type { HTMLAttributes } from 'svelte/elements'
import type { CodeBlockOptions } from '@umstack/core'

export interface CodeBlockProps
  extends CodeBlockOptions, Omit<HTMLAttributes<HTMLElement>, 'children' | keyof CodeBlockOptions> {}

export { default as CodeBlock } from './CodeBlock.svelte'
export type { CodeBlockLabels } from '@umstack/core'
