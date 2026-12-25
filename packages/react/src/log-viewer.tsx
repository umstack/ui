import type { HTMLAttributes, Ref } from 'react'
import { cls, LogViewerController, logViewerView } from '@umstack/core'
import type { LogViewerOptions } from '@umstack/core'
import { useView } from './use-view.js'
import { useI18n } from './i18n.js'
import '@umstack/core/css/log-viewer'

export type { LogEntry, LogLevel, LogViewerLabels } from '@umstack/core'

export interface LogViewerProps extends LogViewerOptions, Omit<HTMLAttributes<HTMLElement>, keyof LogViewerOptions | 'children' | 'dangerouslySetInnerHTML'> {
  ref?: Ref<HTMLElement>
}

export function LogViewer(props: LogViewerProps) {
  const {
    entries, text, label, levels, defaultLevels, onLevelsChange, query, defaultQuery, onQueryChange,
    follow, defaultFollow, onFollowChange, showLineNumbers, showTimestamps, wrapLines, hideCopyButton, onCopy, labels, i18n,
    className, ref, ...rest
  } = props
  const contextI18n = useI18n()
  const options = { ...props, i18n: props.i18n ?? contextI18n }
  const view = useView(options, ref, logViewerView, LogViewerController)

  return <section aria-label={label} {...rest} {...view} className={cls('log-viewer', className)} />
}
