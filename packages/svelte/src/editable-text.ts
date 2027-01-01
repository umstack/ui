import type { HTMLAttributes } from 'svelte/elements'
import type { EditableTextOptions } from '@umstack/core'

export interface EditableTextProps extends EditableTextOptions, Omit<HTMLAttributes<HTMLSpanElement>, keyof EditableTextOptions | 'children'> {}

export { default as EditableText } from './EditableText.svelte'
export type { EditableTextLabels, EditableTextOptions, EditableTextRefusal, EditableTextSaveResult } from '@umstack/core'
