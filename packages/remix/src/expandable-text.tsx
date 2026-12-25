import { ref } from '@remix-run/component'
import type { Handle, MixValue } from '@remix-run/component'
import { cls, ExpandableTextController, expandableTextView } from '@umstack/core'
import type { ExpandableTextOptions } from '@umstack/core'
import { ViewContent } from './view-content.js'
import '@umstack/core/css/expandable-text'

export type { ExpandableTextLabels } from '@umstack/core'

export interface ExpandableTextProps extends ExpandableTextOptions {
  id?: string
  class?: string
  mix?: MixValue<HTMLDivElement>
}

export function ExpandableText(handle: Handle<ExpandableTextProps>) {
  const view = expandableTextView(handle.props, `${handle.id}-expandable-text`)
  let controller: ExpandableTextController | undefined
  const bind = ref((node: HTMLDivElement, signal: AbortSignal) => {
    const current = controller = new ExpandableTextController(node, () => handle.props)
    current.connect()
    signal.addEventListener('abort', () => { current.disconnect(); controller = undefined }, { once: true })
  })

  return () => {
    const { id, class: className, mix } = handle.props
    handle.queueTask(() => controller?.sync())
    return (
      <div id={id} class={cls('expandable-text', className)} {...view.attributes} mix={[bind, mix]}>
        <ViewContent nodes={view.children} />
      </div>
    )
  }
}
