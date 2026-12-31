import type { HTMLAttributes } from 'svelte/elements'
import type { TextEditorFeature, TextEditorLabels, TextEditorOptions } from '@umstack/core'

type EditorOptions = Omit<TextEditorOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'>

export interface TextEditorProps
  extends EditorOptions, Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'role' | keyof EditorOptions> {
  variant?: 'bordered' | 'flat'
  name?: string
  onValueChange?: (value: string) => void
}

export { default as TextEditor } from './TextEditor.svelte'
export type { TextEditorFeature, TextEditorLabels }
