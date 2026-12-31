import { useEffect, useRef, useState, type HTMLAttributes, type Ref } from 'react'
import { cls, FileViewerController, fileViewerDownloadIcon } from '@umstack/core'
import type { FileViewerError, FileViewerOptions } from '@umstack/core'
import { useI18n } from './i18n.js'
import { useMergedRef } from './merge-refs.js'
import '@umstack/core/css/file-viewer'

export type { FileViewerError, FileViewerFile, FileViewerLabels, FileViewerRenderer, FileViewerSource } from '@umstack/core'

export interface FileViewerProps extends FileViewerOptions, Omit<HTMLAttributes<HTMLElement>, 'children' | 'aria-label'> {
  /** Reports the file the reader moves to. */
  onIndexChange?: (index: number) => void
  /** Reports a file that could not be shown. */
  onFileError?: (error: FileViewerError) => void
  ref?: Ref<HTMLElement>
}

const icon = (path: string) => (
  <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d={path} /></svg>
)

export function FileViewer({
  files, index, defaultIndex, label, labels, hideDownload, maxTextSize, renderers, fetchFile, i18n: propsI18n,
  onIndexChange, onFileError, className, ref, ...rest
}: FileViewerProps) {
  'use no memo'
  const contextI18n = useI18n()
  const options: FileViewerOptions = { files, index, defaultIndex, label, labels, hideDownload, maxTextSize, renderers, fetchFile, i18n: propsI18n ?? contextI18n }
  const [controller] = useState(() => new FileViewerController(options))
  const [, setVersion] = useState(0)
  const rootRef = useRef<HTMLElement | null>(null)
  const callbacks = useRef({ onIndexChange, onFileError })
  const setRootRef = useMergedRef(rootRef, ref)

  controller.sync(options)
  const view = controller.view

  useEffect(() => {
    callbacks.current = { onIndexChange, onFileError }
    controller.update()
  })
  useEffect(() => controller.connect(rootRef.current!, {
    onIndexChange: next => callbacks.current.onIndexChange?.(next),
    onFileError: error => callbacks.current.onFileError?.(error),
    render: () => setVersion(version => version + 1),
  }), [controller])

  return (
    <section {...rest} ref={setRootRef} className={cls('file-viewer', className)} aria-label={view.label} data-status={view.status}>
      <div className="file-viewer-header">
        <div className="file-viewer-title">
          <bdi className="file-viewer-name">{view.name}</bdi>
          <span className="file-viewer-meta">{view.meta}</span>
        </div>
        <div className="file-viewer-tools" role="group" aria-label={view.toolsLabel}>
          {view.tools.map(tool => (
            <button
              key={tool.action}
              type="button"
              className="file-viewer-tool"
              data-file-action={tool.action}
              aria-label={tool.label}
              title={tool.label}
              aria-disabled={tool.disabled || undefined}
            >
              {tool.icon ? icon(tool.icon) : tool.text}
            </button>
          ))}
          {view.download && (
            <a
              className="file-viewer-tool"
              data-file-action="download"
              href={view.download.href}
              download={view.download.name}
              target={view.download.external ? '_blank' : undefined}
              rel={view.download.external ? 'noopener noreferrer' : undefined}
              aria-label={view.download.label}
              title={view.download.label}
              aria-disabled={view.download.busy || !view.download.href || undefined}
            >
              {icon(fileViewerDownloadIcon)}
            </a>
          )}
        </div>
      </div>
      <div className="file-viewer-body">
        <div className="file-viewer-stage" />
        {view.message && (
          <div className="file-viewer-message">
            <p>{view.message}</p>
            {view.retry && <button type="button" className="file-viewer-retry" data-file-action="retry">{view.retry}</button>}
          </div>
        )}
      </div>
      {view.notice && <p className="file-viewer-notice">{view.notice}</p>}
      <p className="file-viewer-status" role="status">{view.announcement}</p>
    </section>
  )
}
