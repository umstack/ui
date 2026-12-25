import type { HTMLAttributes } from 'svelte/elements'
import type { MarkdownViewerOptions } from '@umstack/core'

export interface MarkdownViewerProps
  extends MarkdownViewerOptions, Omit<HTMLAttributes<HTMLElement>, 'children' | keyof MarkdownViewerOptions> {}

export { default as MarkdownViewer } from './MarkdownViewer.svelte'
export type { MarkdownViewerLabels } from '@umstack/core'
