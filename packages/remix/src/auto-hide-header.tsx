import '@umstack/core/css/auto-hide-header'
import { ref } from '@remix-run/component'
import type { Handle, MixValue, RemixNode } from '@remix-run/component'
import { AutoHideHeaderController, cls, type AutoHideHeaderOptions } from '@umstack/core'

export type { AutoHideHeaderOptions, AutoHideScrollTarget } from '@umstack/core'

export interface AutoHideHeaderProps extends AutoHideHeaderOptions {
  class?: string
  children?: RemixNode
  mix?: MixValue<HTMLElement>
}

export function AutoHideHeader(handle: Handle<AutoHideHeaderProps>) {
  let controller: AutoHideHeaderController | undefined
  const bind = ref((node: HTMLElement, signal: AbortSignal) => {
    const current = controller = new AutoHideHeaderController(() => handle.props)
    current.connect(node)
    signal.addEventListener('abort', () => {
      current.disconnect()
      controller = undefined
    }, { once: true })
  })

  return () => {
    const props = handle.props
    handle.queueTask(() => controller?.sync())
    return (
      <header
        class={cls('auto-hide-header', props.class)}
        data-bordered={props.bordered ? '' : undefined}
        data-blurred={props.blurred ? '' : undefined}
        mix={[bind, props.mix]}
      >
        {props.children}
      </header>
    )
  }
}
