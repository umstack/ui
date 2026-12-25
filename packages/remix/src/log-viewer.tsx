import type { Handle, MixValue } from '@remix-run/component'
import { cls, LogViewerController } from '@umstack/core'
import type { LogViewerOptions } from '@umstack/core'
import { useView } from './use-view.js'
import '@umstack/core/css/log-viewer'

export type { LogEntry, LogLevel, LogViewerLabels } from '@umstack/core'

export interface LogViewerProps extends LogViewerOptions {
  id?: string
  class?: string
  mix?: MixValue<HTMLElement>
}

export function LogViewer(handle: Handle<LogViewerProps>) {
  const render = useView(handle, LogViewerController)

  return () => {
    const { id, label, class: className, mix } = handle.props
    const { attributes, content, bind } = render()
    return <section id={id} class={cls('log-viewer', className)} aria-label={label} {...attributes} mix={[bind, mix]}>{content}</section>
  }
}
