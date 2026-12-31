import { omit } from 'solid-js'
import type { JSX } from '@solidjs/web'
import { FormulaViewerController } from '@umstack/core'
import type { FormulaViewerOptions } from '@umstack/core'
import { useView } from './use-view.js'
import '@umstack/core/css/formula-viewer'

export type { FormulaDisplay, FormulaViewerLabels } from '@umstack/core'

export interface FormulaViewerProps extends FormulaViewerOptions, Omit<JSX.HTMLAttributes<HTMLSpanElement>, keyof FormulaViewerOptions | 'children' | 'ref'> {
  ref?: (element: HTMLSpanElement) => void
}

export function FormulaViewer(props: FormulaViewerProps) {
  const rest = omit(props, 'formula', 'display', 'label', 'showCopyButton', 'showSourceToggle', 'maxLength', 'onCopy', 'labels', 'i18n', 'class', 'ref')
  const view = useView(
    props,
    () => [props.formula, props.display, props.label, props.showCopyButton, props.showSourceToggle, props.maxLength, props.labels],
    FormulaViewerController,
  )

  return (
    <span
      {...rest}
      {...view.attributes}
      ref={view.ref}
      class={['formula-viewer', props.class]}
    >
      {view.children()}
    </span>
  )
}
