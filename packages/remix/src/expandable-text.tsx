import type { Handle, MixValue } from '@remix-run/component'
import { cls, ExpandableTextController, expandableTextView } from '@umstack/core'
import type { ExpandableTextOptions } from '@umstack/core'
import { useView } from './use-view.js'
import '@umstack/core/css/expandable-text'

export type { ExpandableTextLabels } from '@umstack/core'

export interface ExpandableTextProps extends ExpandableTextOptions {
  id?: string
  class?: string
  mix?: MixValue<HTMLDivElement>
}

export function ExpandableText(handle: Handle<ExpandableTextProps>) {
  const render = useView(handle, ExpandableTextController, options => expandableTextView(options, `${handle.id}-expandable-text`))

  return () => {
    const { id, class: className, mix } = handle.props
    const { attributes, content, bind } = render()
    return <div id={id} class={cls('expandable-text', className)} {...attributes} mix={[bind, mix]}>{content}</div>
  }
}
