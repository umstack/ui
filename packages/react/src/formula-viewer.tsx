import type { HTMLAttributes, Ref } from 'react'
import { cls, FormulaViewerController } from '@umstack/core'
import type { FormulaViewerOptions } from '@umstack/core'
import { useView } from './use-view.js'
import '@umstack/core/css/formula-viewer'

export type { FormulaDisplay, FormulaViewerLabels } from '@umstack/core'

export interface FormulaViewerProps extends FormulaViewerOptions, Omit<HTMLAttributes<HTMLSpanElement>, keyof FormulaViewerOptions | 'children' | 'dangerouslySetInnerHTML'> {
  ref?: Ref<HTMLSpanElement>
}

export function FormulaViewer(props: FormulaViewerProps) {
  const {
    formula, display, label: _label, showCopyButton, showSourceToggle, maxLength, onCopy, labels, i18n,
    className, ref, ...rest
  } = props
  const view = useView(props, ref, FormulaViewerController)

  return <span {...rest} {...view} className={cls('formula-viewer', className)} />
}
