import { ref } from '@remix-run/component'
import type { Handle, MixValue } from '@remix-run/component'
import { cls, FormulaViewerController } from '@umstack/core'
import type { FormulaViewerOptions } from '@umstack/core'
import '@umstack/core/css/formula-viewer'

export type { FormulaDisplay, FormulaViewerLabels } from '@umstack/core'

export interface FormulaViewerProps extends FormulaViewerOptions {
  id?: string
  class?: string
  mix?: MixValue<HTMLSpanElement>
}

export function FormulaViewer(handle: Handle<FormulaViewerProps>) {
  let controller: FormulaViewerController | undefined
  const bind = ref((node: HTMLSpanElement, signal: AbortSignal) => {
    const current = controller = new FormulaViewerController(node, () => handle.props)
    current.connect()
    signal.addEventListener('abort', () => { current.disconnect(); controller = undefined }, { once: true })
  })

  return () => {
    const { id, label, class: className, mix } = handle.props
    handle.queueTask(() => controller?.sync())
    return <span id={id} class={cls('formula-viewer', className)} aria-label={label} mix={[bind, mix]} />
  }
}
