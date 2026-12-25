import type { MarkdownEditorLabels, MarkdownEditorMode, MarkdownEditorOptions } from '@umstack/core'

export type { MarkdownEditorLabels, MarkdownEditorMode }

export interface MarkdownEditorProps extends MarkdownEditorOptions {
  name?: string
}
