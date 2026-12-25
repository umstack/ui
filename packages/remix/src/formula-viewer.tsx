import { ref } from '@remix-run/component'
import type { Handle, MixValue } from '@remix-run/component'
import { cls, FormulaViewerController, formulaViewerView } from '@umstack/core'
import type { FormulaViewerOptions } from '@umstack/core'
import { ViewContent } from './view-content.js'
import { useI18n } from './i18n.js'
import '@umstack/core/css/formula-viewer'

export type { FormulaDisplay, FormulaViewerLabels } from '@umstack/core'

export interface FormulaViewerProps extends FormulaViewerOptions {
  id?: string
  class?: string
  mix?: MixValue<HTMLSpanElement>
}

export function FormulaViewer(handle: Handle<FormulaViewerProps>) {
  const contextI18n = useI18n(handle)
  const options = () => ({ ...handle.props, i18n: handle.props.i18n ?? contextI18n() })
  const view = formulaViewerView(options())
  let controller: FormulaViewerController | undefined
  const bind = ref((node: HTMLSpanElement, signal: AbortSignal) => {
    const current = controller = new FormulaViewerController(node, options)
    current.connect()
    signal.addEventListener('abort', () => { current.disconnect(); controller = undefined }, { once: true })
  })

  return () => {
    const { id, class: className, mix } = handle.props
    handle.queueTask(() => controller?.sync())
    return (
      <span id={id} class={cls('formula-viewer', className)} {...view.attributes} mix={[bind, mix]}>
        <ViewContent nodes={view.children} />
      </span>
    )
  }
}
