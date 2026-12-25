import type { Handle, MixValue } from '@remix-run/component'
import { cls, FormulaViewerController } from '@umstack/core'
import type { FormulaViewerOptions } from '@umstack/core'
import { useView } from './use-view.js'
import '@umstack/core/css/formula-viewer'

export type { FormulaDisplay, FormulaViewerLabels } from '@umstack/core'

export interface FormulaViewerProps extends FormulaViewerOptions {
  id?: string
  class?: string
  mix?: MixValue<HTMLSpanElement>
}

export function FormulaViewer(handle: Handle<FormulaViewerProps>) {
  const render = useView(handle, FormulaViewerController)

  return () => {
    const { id, class: className, mix } = handle.props
    const { attributes, content, bind } = render()
    return <span id={id} class={cls('formula-viewer', className)} {...attributes} mix={[bind, mix]}>{content}</span>
  }
}
