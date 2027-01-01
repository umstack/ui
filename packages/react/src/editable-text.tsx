import type { HTMLAttributes, Ref } from 'react'
import { cls, EditableTextController } from '@umstack/core'
import type { EditableTextOptions } from '@umstack/core'
import { useView } from './use-view.js'
import '@umstack/core/css/editable-text'

export type { EditableTextLabels, EditableTextOptions, EditableTextRefusal, EditableTextSaveResult } from '@umstack/core'

export interface EditableTextProps extends EditableTextOptions, Omit<HTMLAttributes<HTMLSpanElement>, keyof EditableTextOptions | 'children' | 'dangerouslySetInnerHTML'> {
  ref?: Ref<HTMLSpanElement>
}

export function EditableText(props: EditableTextProps) {
  const {
    value, defaultValue, editing, name, label, description, errorMessage, placeholder, maxLength, required, disabled,
    readOnly, blurBehavior, labels, i18n, onSave, onValueChange, onEditingChange,
    'aria-label': ariaLabel, 'aria-labelledby': ariaLabelledby, 'aria-describedby': ariaDescribedby,
    className, ref, ...rest
  } = props
  const view = useView(props, ref, EditableTextController)

  return <span {...rest} {...view} className={cls('editable-text', className)} />
}
