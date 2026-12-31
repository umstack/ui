import { omit } from 'solid-js'
import type { JSX } from '@solidjs/web'
import { LogViewerController } from '@umstack/core'
import type { LogViewerOptions } from '@umstack/core'
import { useView } from './use-view.js'
import '@umstack/core/css/log-viewer'

export type { LogEntry, LogLevel, LogViewerLabels } from '@umstack/core'

export interface LogViewerProps extends LogViewerOptions, Omit<JSX.HTMLAttributes<HTMLElement>, keyof LogViewerOptions | 'children' | 'ref'> {
  ref?: (element: HTMLElement) => void
}

export function LogViewer(props: LogViewerProps) {
  const rest = omit(props, 'entries', 'text', 'label', 'levels', 'defaultLevels', 'onLevelsChange', 'query', 'defaultQuery',
    'onQueryChange', 'follow', 'defaultFollow', 'onFollowChange', 'showLineNumbers', 'showTimestamps', 'wrapLines', 'hideCopyButton', 'onCopy', 'labels', 'i18n', 'class', 'ref')
  const view = useView(
    props,
    () => [props.entries, props.text, props.label, props.levels, props.query, props.follow, props.showLineNumbers, props.showTimestamps, props.wrapLines, props.hideCopyButton, props.labels],
    LogViewerController,
  )

  return (
    <section
      aria-label={props.label}
      {...rest}
      {...view.attributes}
      ref={view.ref}
      class={['log-viewer', props.class]}
    >
      {view.children()}
    </section>
  )
}
