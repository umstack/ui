import type { Handle, MixValue, RemixNode } from '@remix-run/component'
import { cls, SplitterController } from '@umstack/core'
import type { SplitterOptions } from '@umstack/core'
import { useView } from './use-view.js'
import '@umstack/core/css/splitter'

export type { SplitterLabels, SplitterOptions, SplitterOrientation } from '@umstack/core'

export interface SplitterProps extends SplitterOptions {
  start: RemixNode
  end: RemixNode
  id?: string
  class?: string
  mix?: MixValue<HTMLDivElement>
}

export function Splitter(handle: Handle<SplitterProps>) {
  const render = useView(handle, SplitterController)

  return () => {
    const { id, start, end, class: className, mix } = handle.props
    const { attributes, bind } = render()
    return (
      <div id={id} class={cls('splitter', className)} {...attributes} mix={[bind, mix]}>
        <div class="splitter-panel splitter-start">{start}</div>
        <div class="splitter-handle" />
        <div class="splitter-panel splitter-end">{end}</div>
      </div>
    )
  }
}
