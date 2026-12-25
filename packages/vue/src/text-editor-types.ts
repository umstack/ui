import type { TextEditorFeature, TextEditorLabels, TextEditorOptions } from '@umstack/core'

export type { TextEditorFeature, TextEditorLabels }

export interface TextEditorProps extends TextEditorOptions {
  variant?: 'bordered' | 'flat'
  name?: string
}
