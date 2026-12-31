import type { Handle, MixValue } from '@remix-run/component'
import { cls, RichSelectController } from '@umstack/core'
import type { RichSelectOptions } from '@umstack/core'
import { useView } from './use-view.js'
import '@umstack/core/css/rich-select'

export type { RichSelectLabels, RichSelectOption, RichSelectOptions } from '@umstack/core'

export interface RichSelectProps extends RichSelectOptions {
  id?: string
  class?: string
  mix?: MixValue<HTMLDivElement>
}

export function RichSelect(handle: Handle<RichSelectProps>) {
  const render = useView(handle, RichSelectController)

  return () => {
    const { id, class: className, mix } = handle.props
    const { attributes, content, bind } = render()
    return <div id={id} class={cls('catalog-picker rich-select', className)} {...attributes} mix={[bind, mix]}>{content}</div>
  }
}
