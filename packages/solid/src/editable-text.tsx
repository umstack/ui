import { omit } from 'solid-js'
import type { JSX } from '@solidjs/web'
import { EditableTextController } from '@umstack/core'
import type { EditableTextOptions } from '@umstack/core'
import { useView } from './use-view.js'
import '@umstack/core/css/editable-text'

export type { EditableTextLabels, EditableTextOptions, EditableTextRefusal, EditableTextSaveResult } from '@umstack/core'

export interface EditableTextProps extends EditableTextOptions, Omit<JSX.HTMLAttributes<HTMLSpanElement>, keyof EditableTextOptions | 'children' | 'ref'> {
  ref?: (element: HTMLSpanElement) => void
}

export function EditableText(props: EditableTextProps) {
  const rest = omit(props,
    'value', 'defaultValue', 'editing', 'name', 'label', 'description', 'errorMessage', 'placeholder', 'maxLength',
    'required', 'disabled', 'readOnly', 'blurBehavior', 'labels', 'i18n', 'onSave', 'onValueChange', 'onEditingChange',
    'aria-label', 'aria-labelledby', 'aria-describedby', 'class', 'ref')
  const view = useView(
    props,
    () => [
      props.value, props.defaultValue, props.editing, props.name, props.label, props.description, props.errorMessage,
      props.placeholder, props.maxLength, props.required, props.disabled, props.readOnly, props.labels,
      props['aria-label'], props['aria-labelledby'], props['aria-describedby'],
    ],
    EditableTextController,
  )

  return (
    <span {...rest} {...view.attributes} ref={view.ref} class={['editable-text', props.class]}>
      {view.children()}
    </span>
  )
}
