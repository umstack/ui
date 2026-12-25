import { createEffect, merge, omit, onSettled, untrack } from 'solid-js'
import type { JSX } from '@solidjs/web'
import { FormulaViewerController, formulaViewerView } from '@umstack/core'
import type { FormulaViewerOptions } from '@umstack/core'
import { firstContent } from './view-content.js'
import { useI18n } from './i18n.js'
import '@umstack/core/css/formula-viewer'

export type { FormulaDisplay, FormulaViewerLabels } from '@umstack/core'

export interface FormulaViewerProps extends FormulaViewerOptions, Omit<JSX.HTMLAttributes<HTMLSpanElement>, keyof FormulaViewerOptions | 'children' | 'ref'> {
  ref?: (element: HTMLSpanElement) => void
}

export function FormulaViewer(props: FormulaViewerProps) {
  const contextI18n = useI18n()
  const options = merge(props, { get i18n() { return props.i18n ?? contextI18n() } })
  const rest = omit(props, 'formula', 'display', 'label', 'showCopyButton', 'showSourceToggle', 'maxLength', 'onCopy', 'labels', 'i18n', 'class', 'ref')
  let root!: HTMLSpanElement
  let controller: FormulaViewerController | undefined
  const first = untrack(() => firstContent(() => formulaViewerView(options)))
  onSettled(() => {
    const current = controller = new FormulaViewerController(root, () => options)
    untrack(() => current.connect())
    return () => current.disconnect()
  })
  createEffect(
    () => [props.formula, props.display, props.label, props.showCopyButton, props.showSourceToggle, props.maxLength, props.labels, options.i18n],
    () => { untrack(() => controller?.sync()) },
  )

  return (
    <span
      {...rest}
      {...first.attributes}
      ref={node => { root = node; untrack(() => props.ref?.(node)) }}
      class={['formula-viewer', props.class]}
    >
      {first.children()}
    </span>
  )
}
