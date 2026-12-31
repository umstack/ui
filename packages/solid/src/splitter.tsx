import { omit } from 'solid-js'
import type { JSX } from '@solidjs/web'
import { SplitterController } from '@umstack/core'
import type { SplitterOptions } from '@umstack/core'
import { useView } from './use-view.js'
import '@umstack/core/css/splitter'

export type { SplitterLabels, SplitterOptions, SplitterOrientation } from '@umstack/core'

export interface SplitterProps extends SplitterOptions, Omit<JSX.HTMLAttributes<HTMLDivElement>, keyof SplitterOptions | 'children' | 'start' | 'end' | 'ref'> {
  start: JSX.Element
  end: JSX.Element
  ref?: (element: HTMLDivElement) => void
}

export function Splitter(props: SplitterProps) {
  const rest = omit(props,
    'orientation', 'size', 'defaultSize', 'minSize', 'maxSize', 'step', 'collapsible', 'disabled', 'label', 'labels',
    'i18n', 'onSizeChange', 'onSizeCommit', 'start', 'end', 'class', 'ref')
  const view = useView(
    props,
    () => [
      props.orientation, props.size, props.minSize, props.maxSize, props.step, props.collapsible, props.disabled,
      props.label, props.labels,
    ],
    SplitterController,
  )

  return (
    <div {...view.attributes} {...rest} ref={view.ref} class={['splitter', props.class]}>
      <div class="splitter-panel splitter-start">{props.start}</div>
      <div class="splitter-handle" />
      <div class="splitter-panel splitter-end">{props.end}</div>
    </div>
  )
}
