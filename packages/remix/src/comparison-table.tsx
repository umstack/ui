import type { Handle, MixValue } from '@remix-run/component'
import { cls, ComparisonTableController } from '@umstack/core'
import type { ComparisonTableOptions } from '@umstack/core'
import { useView } from './use-view.js'
import '@umstack/core/css/comparison-table'

export type { ComparisonCellObject, ComparisonCellStatus, ComparisonCellValue, ComparisonColumn, ComparisonRow, ComparisonTableLabels, ComparisonTableOptions } from '@umstack/core'

export interface ComparisonTableProps extends ComparisonTableOptions {
  id?: string
  class?: string
  mix?: MixValue<HTMLElement>
}

export function ComparisonTable(handle: Handle<ComparisonTableProps>) {
  const render = useView(handle, ComparisonTableController)

  return () => {
    const { id, label, class: className, mix } = handle.props
    const { attributes, content, bind } = render()
    return <section id={id} class={cls('comparison-table', className)} aria-label={label} {...attributes} mix={[bind, mix]}>{content}</section>
  }
}
