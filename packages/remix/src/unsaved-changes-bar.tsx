import { ref } from '@remix-run/component'
import type { Handle, MixValue } from '@remix-run/component'
import { cls, UnsavedChangesBarController } from '@umstack/core'
import type { UnsavedChangesBarOptions } from '@umstack/core'
import '@umstack/core/css/unsaved-changes-bar'

export type { UnsavedChangesBarOptions } from '@umstack/core'

export interface UnsavedChangesBarProps extends UnsavedChangesBarOptions {
  class?: string
  mix?: MixValue<HTMLDivElement>
}

export function UnsavedChangesBar(handle: Handle<UnsavedChangesBarProps>) {
  let controller: UnsavedChangesBarController | undefined
  const bind = ref((node: HTMLDivElement, signal: AbortSignal) => {
    const current = controller = new UnsavedChangesBarController(node, () => handle.props)
    current.connect()
    signal.addEventListener('abort', () => { current.disconnect(); controller = undefined }, { once: true })
  })
  return () => {
    const { class: className, mix } = handle.props
    handle.queueTask(() => controller?.sync())
    return <div class={cls('unsaved-changes-bar', className)} hidden mix={[bind, ...(Array.isArray(mix) ? mix : mix ? [mix] : [])]} />
  }
}
