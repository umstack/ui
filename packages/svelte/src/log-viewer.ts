import type { HTMLAttributes } from 'svelte/elements'
import type { LogViewerOptions } from '@umstack/core'

export interface LogViewerProps
  extends LogViewerOptions, Omit<HTMLAttributes<HTMLElement>, 'children' | keyof LogViewerOptions> {}

export { default as LogViewer } from './LogViewer.svelte'
export type { LogEntry, LogLevel, LogViewerLabels } from '@umstack/core'
