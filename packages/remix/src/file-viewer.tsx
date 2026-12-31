import { ref } from '@remix-run/component'
import type { Handle, MixValue } from '@remix-run/component'
import { cls, FileViewerController, fileViewerDownloadIcon } from '@umstack/core'
import type { FileViewerError, FileViewerOptions } from '@umstack/core'
import { useI18n } from './i18n.js'
import '@umstack/core/css/file-viewer'

export type { FileViewerError, FileViewerFile, FileViewerLabels, FileViewerRenderer, FileViewerSource } from '@umstack/core'

export interface FileViewerProps extends FileViewerOptions {
  /** Reports the file the reader moves to. */
  onIndexChange?: (index: number) => void
  /** Reports a file that could not be shown. */
  onFileError?: (error: FileViewerError) => void
  id?: string
  class?: string
  mix?: MixValue<HTMLElement>
}

const icon = (path: string) => (
  <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d={path} /></svg>
)

export function FileViewer(handle: Handle<FileViewerProps>) {
  const contextI18n = useI18n(handle)
  const controller = new FileViewerController({ ...handle.props, i18n: handle.props.i18n ?? contextI18n() })
  const bind = ref((node: HTMLElement, signal) => {
    const disconnect = controller.connect(node, {
      onIndexChange: index => handle.props.onIndexChange?.(index),
      onFileError: error => handle.props.onFileError?.(error),
      render: () => { if (!signal.aborted) void handle.update() },
    })
    signal.addEventListener('abort', disconnect, { once: true })
  })

  return () => {
    const props = handle.props
    controller.sync({ ...props, i18n: props.i18n ?? contextI18n() })
    const view = controller.view
    handle.queueTask(() => controller.update())
    return (
      <section id={props.id} class={cls('file-viewer', props.class)} aria-label={view.label} data-status={view.status}
        mix={[bind, ...(Array.isArray(props.mix) ? props.mix : props.mix ? [props.mix] : [])]}>
        <div class="file-viewer-header">
          <div class="file-viewer-title">
            <bdi class="file-viewer-name">{view.name}</bdi>
            <span class="file-viewer-meta">{view.meta}</span>
          </div>
          <div class="file-viewer-tools" role="group" aria-label={view.toolsLabel}>
            {view.tools.map(tool => (
              <button key={tool.action} type="button" class="file-viewer-tool" data-file-action={tool.action}
                aria-label={tool.label} title={tool.label} aria-disabled={tool.disabled ? 'true' : undefined}>
                {tool.icon ? icon(tool.icon) : tool.text}
              </button>
            ))}
            {view.download && (
              <a key="download" class="file-viewer-tool" data-file-action="download" href={view.download.href} download={view.download.name}
                target={view.download.external ? '_blank' : undefined} rel={view.download.external ? 'noopener noreferrer' : undefined}
                aria-label={view.download.label} title={view.download.label}
                aria-disabled={view.download.busy || !view.download.href ? 'true' : undefined}>
                {icon(fileViewerDownloadIcon)}
              </a>
            )}
          </div>
        </div>
        <div class="file-viewer-body">
          <div class="file-viewer-stage" />
          {view.message && (
            <div class="file-viewer-message">
              <p>{view.message}</p>
              {view.retry && <button type="button" class="file-viewer-retry" data-file-action="retry">{view.retry}</button>}
            </div>
          )}
        </div>
        {view.notice && <p class="file-viewer-notice">{view.notice}</p>}
        <p class="file-viewer-status" role="status">{view.announcement}</p>
      </section>
    )
  }
}
