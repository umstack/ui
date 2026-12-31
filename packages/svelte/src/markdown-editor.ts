import type { HTMLAttributes } from 'svelte/elements'
import type { MarkdownEditorLabels, MarkdownEditorMode, MarkdownEditorOptions } from '@umstack/core'

type EditorOptions = Omit<MarkdownEditorOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'>

export interface MarkdownEditorProps
  extends EditorOptions, Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'role' | keyof EditorOptions> {
  name?: string
  onValueChange?: (value: string) => void
  onModeChange?: (mode: MarkdownEditorMode) => void
}

export { default as MarkdownEditor } from './MarkdownEditor.svelte'
export type { MarkdownEditorLabels, MarkdownEditorMode }
