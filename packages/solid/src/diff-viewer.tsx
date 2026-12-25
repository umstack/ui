import { createEffect, omit, onSettled, untrack } from 'solid-js'
import type { JSX } from '@solidjs/web'
import { DiffViewerController } from '@umstack/core'
import type { DiffViewerOptions } from '@umstack/core'
import '@umstack/core/css/diff-viewer'

export type { DiffViewerLabels, DiffViewerResult, DiffViewerView } from '@umstack/core'

export interface DiffViewerProps extends DiffViewerOptions, Omit<JSX.HTMLAttributes<HTMLElement>, keyof DiffViewerOptions | 'children' | 'ref'> {
  ref?: (element: HTMLElement) => void
}

export function DiffViewer(props: DiffViewerProps) {
  const rest = omit(props, 'oldText', 'newText', 'label', 'view', 'defaultView', 'onViewChange', 'onCompare', 'context', 'maxLength',
    'hideViewSwitch', 'textLang', 'labels', 'class', 'ref')
  let root!: HTMLElement
  let controller: DiffViewerController | undefined
  onSettled(() => {
    const current = controller = new DiffViewerController(root, () => props)
    untrack(() => current.connect())
    return () => current.disconnect()
  })
  createEffect(
    () => [props.oldText, props.newText, props.label, props.view, props.context, props.maxLength, props.hideViewSwitch, props.textLang, props.labels],
    () => { untrack(() => controller?.sync()) },
  )

  // The controller fills the element.
  return (
    <section
      aria-label={props.label}
      {...rest}
      ref={node => { root = node; untrack(() => props.ref?.(node)) }}
      class={['diff-viewer', props.class]}
    />
  )
}
