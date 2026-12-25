import { ref } from '@remix-run/component'
import type { Handle, MixValue } from '@remix-run/component'
import { cls, LogViewerController, logViewerView } from '@umstack/core'
import type { LogViewerOptions } from '@umstack/core'
import { ViewContent } from './view-content.js'
import { useI18n } from './i18n.js'
import '@umstack/core/css/log-viewer'

export type { LogEntry, LogLevel, LogViewerLabels } from '@umstack/core'

export interface LogViewerProps extends LogViewerOptions {
  id?: string
  class?: string
  mix?: MixValue<HTMLElement>
}

export function LogViewer(handle: Handle<LogViewerProps>) {
  const contextI18n = useI18n(handle)
  const options = () => ({ ...handle.props, i18n: handle.props.i18n ?? contextI18n() })
  const view = logViewerView(options())
  let controller: LogViewerController | undefined
  const bind = ref((node: HTMLElement, signal: AbortSignal) => {
    const current = controller = new LogViewerController(node, options)
    current.connect()
    signal.addEventListener('abort', () => { current.disconnect(); controller = undefined }, { once: true })
  })

  return () => {
    const { id, label, class: className, mix } = handle.props
    handle.queueTask(() => controller?.sync())
    return (
      <section id={id} class={cls('log-viewer', className)} aria-label={label} {...view.attributes} mix={[bind, mix]}>
        <ViewContent nodes={view.children} />
      </section>
    )
  }
}
