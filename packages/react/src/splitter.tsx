import type { HTMLAttributes, ReactNode, Ref } from 'react'
import { cls, SplitterController } from '@umstack/core'
import type { SplitterOptions } from '@umstack/core'
import { useView } from './use-view.js'
import '@umstack/core/css/splitter'

export type { SplitterLabels, SplitterOptions, SplitterOrientation } from '@umstack/core'

export interface SplitterProps extends SplitterOptions, Omit<HTMLAttributes<HTMLDivElement>, keyof SplitterOptions | 'children' | 'start' | 'end' | 'dangerouslySetInnerHTML'> {
  start: ReactNode
  end: ReactNode
  ref?: Ref<HTMLDivElement>
}

export function Splitter(props: SplitterProps) {
  const {
    orientation, size, defaultSize, minSize, maxSize, step, collapsible, disabled, label, labels, i18n, onSizeChange,
    onSizeCommit,
    start, end, className, ref, ...rest
  } = props
  const view = useView(props, ref, SplitterController)

  return (
    <div {...view} {...rest} ref={view.ref} className={cls('splitter', className)}>
      <div className="splitter-panel splitter-start">{start}</div>
      <div className="splitter-handle" />
      <div className="splitter-panel splitter-end">{end}</div>
    </div>
  )
}
