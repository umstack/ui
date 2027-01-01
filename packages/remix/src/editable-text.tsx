import type { Handle, MixValue } from '@remix-run/component'
import { cls, EditableTextController } from '@umstack/core'
import type { EditableTextOptions } from '@umstack/core'
import { useView } from './use-view.js'
import '@umstack/core/css/editable-text'

export type { EditableTextLabels, EditableTextOptions, EditableTextRefusal, EditableTextSaveResult } from '@umstack/core'

export interface EditableTextProps extends EditableTextOptions {
  id?: string
  class?: string
  mix?: MixValue<HTMLSpanElement>
}

export function EditableText(handle: Handle<EditableTextProps>) {
  const render = useView(handle, EditableTextController)

  return () => {
    const { id, class: className, mix } = handle.props
    const { attributes, content, bind } = render()
    return <span id={id} class={cls('editable-text', className)} {...attributes} mix={[bind, mix]}>{content}</span>
  }
}
