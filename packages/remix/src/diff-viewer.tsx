import { ref } from '@remix-run/component'
import type { Handle, MixValue } from '@remix-run/component'
import { cls, DiffViewerController } from '@umstack/core'
import type { DiffViewerOptions } from '@umstack/core'
import '@umstack/core/css/diff-viewer'

export type { DiffViewerLabels, DiffViewerResult, DiffViewerView } from '@umstack/core'

export interface DiffViewerProps extends DiffViewerOptions {
  id?: string
  class?: string
  mix?: MixValue<HTMLElement>
}

export function DiffViewer(handle: Handle<DiffViewerProps>) {
  let controller: DiffViewerController | undefined
  const bind = ref((node: HTMLElement, signal: AbortSignal) => {
    const current = controller = new DiffViewerController(node, () => handle.props)
    current.connect()
    signal.addEventListener('abort', () => { current.disconnect(); controller = undefined }, { once: true })
  })

  return () => {
    const { id, label, class: className, mix } = handle.props
    handle.queueTask(() => controller?.sync())
    // The controller fills the element.
    return <section id={id} class={cls('diff-viewer', className)} aria-label={label} mix={[bind, mix]} />
  }
}
