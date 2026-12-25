import type { HTMLAttributes } from 'svelte/elements'
import type { FileViewerError, FileViewerOptions } from '@umstack/core'

export interface FileViewerProps
  extends FileViewerOptions, Omit<HTMLAttributes<HTMLElement>, 'children' | 'aria-label' | keyof FileViewerOptions> {
  /** Reports the file the reader moves to. */
  onIndexChange?: (index: number) => void
  /** Reports a file that could not be shown. */
  onFileError?: (error: FileViewerError) => void
}

export { default as FileViewer } from './FileViewer.svelte'
export type { FileViewerError, FileViewerFile, FileViewerLabels, FileViewerRenderer, FileViewerSource } from '@umstack/core'
