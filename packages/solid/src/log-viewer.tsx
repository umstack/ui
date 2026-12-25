import { createEffect, omit, onSettled, untrack } from 'solid-js'
import type { JSX } from '@solidjs/web'
import { LogViewerController, logViewerView } from '@umstack/core'
import type { LogViewerOptions } from '@umstack/core'
import { firstContent } from './view-content.js'
import '@umstack/core/css/log-viewer'

export type { LogEntry, LogLevel, LogViewerLabels } from '@umstack/core'

export interface LogViewerProps extends LogViewerOptions, Omit<JSX.HTMLAttributes<HTMLElement>, keyof LogViewerOptions | 'children' | 'ref'> {
  ref?: (element: HTMLElement) => void
}

export function LogViewer(props: LogViewerProps) {
  const rest = omit(props, 'entries', 'text', 'label', 'levels', 'defaultLevels', 'onLevelsChange', 'query', 'defaultQuery',
    'onQueryChange', 'follow', 'defaultFollow', 'onFollowChange', 'showLineNumbers', 'showTimestamps', 'wrapLines', 'hideCopyButton', 'onCopy', 'labels', 'class', 'ref')
  let root!: HTMLElement
  let controller: LogViewerController | undefined
  const first = untrack(() => firstContent(() => logViewerView(props)))
  onSettled(() => {
    const current = controller = new LogViewerController(root, () => props)
    untrack(() => current.connect())
    return () => current.disconnect()
  })
  createEffect(
    () => [props.entries, props.text, props.label, props.levels, props.query, props.follow, props.showLineNumbers, props.showTimestamps, props.wrapLines, props.hideCopyButton, props.labels],
    () => { untrack(() => controller?.sync()) },
  )

  return (
    <section
      aria-label={props.label}
      {...rest}
      {...first.attributes}
      ref={node => { root = node; untrack(() => props.ref?.(node)) }}
      class={['log-viewer', props.class]}
    >
      {first.children()}
    </section>
  )
}
