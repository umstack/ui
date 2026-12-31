import { createEffect, createMemo, createSignal, For, omit, onSettled, Show, untrack } from 'solid-js'
import type { JSX } from '@solidjs/web'
import { FileViewerController, fileViewerDownloadIcon } from '@umstack/core'
import type { FileViewerError, FileViewerOptions, FileViewerTool, I18nContextValue } from '@umstack/core'
import { useI18n } from './i18n.js'
import '@umstack/core/css/file-viewer'

export type { FileViewerError, FileViewerFile, FileViewerLabels, FileViewerRenderer, FileViewerSource } from '@umstack/core'

export interface FileViewerProps extends FileViewerOptions, Omit<JSX.HTMLAttributes<HTMLElement>, 'children' | 'aria-label' | keyof FileViewerOptions> {
  /** Reports the file the reader moves to. */
  onIndexChange?: (index: number) => void
  /** Reports a file that could not be shown. */
  onFileError?: (error: FileViewerError) => void
}

const viewerOptions = (props: FileViewerProps, i18n: I18nContextValue): FileViewerOptions => ({
  files: props.files,
  index: props.index,
  defaultIndex: props.defaultIndex,
  label: props.label,
  labels: props.labels,
  i18n,
  hideDownload: props.hideDownload,
  maxTextSize: props.maxTextSize,
  renderers: props.renderers,
  fetchFile: props.fetchFile,
})

function Icon(props: { path: string }) {
  return <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d={props.path} /></svg>
}

export function FileViewer(props: FileViewerProps) {
  const contextI18n = useI18n()
  const i18n = () => props.i18n ?? contextI18n()
  const rest = omit(
    props,
    'files', 'index', 'defaultIndex', 'label', 'labels', 'i18n', 'hideDownload', 'maxTextSize', 'renderers', 'fetchFile',
    'onIndexChange', 'onFileError', 'class', 'ref',
  )
  const controller = untrack(() => new FileViewerController(viewerOptions(props, i18n())))
  const [version, setVersion] = createSignal(0)
  let root: HTMLElement | undefined

  const view = createMemo(() => {
    version()
    controller.sync(viewerOptions(props, i18n()))
    return controller.view
  })
  const actions = createMemo(() => view().tools.map(tool => tool.action))

  createEffect(view, () => { controller.update() })
  onSettled(() => controller.connect(root!, {
    onIndexChange: index => props.onIndexChange?.(index),
    onFileError: error => props.onFileError?.(error),
    render: () => { setVersion(value => value + 1) },
  }))

  return (
    <section
      {...rest}
      ref={node => {
        root = node
        untrack(() => { if (typeof props.ref === 'function') props.ref(node) })
      }}
      class={['file-viewer', props.class]}
      aria-label={view().label}
      data-status={view().status}
    >
      <div class="file-viewer-header">
        <div class="file-viewer-title">
          <bdi class="file-viewer-name">{view().name}</bdi>
          <span class="file-viewer-meta">{view().meta}</span>
        </div>
        <div class="file-viewer-tools" role="group" aria-label={view().toolsLabel}>
          <For each={actions()}>{action => {
            // Keyed by action, so a pressed button keeps focus when the file changes.
            const tool = createMemo<FileViewerTool>(previous => view().tools.find(item => item.action === action) ?? previous!)
            return (
              <button
                type="button"
                class="file-viewer-tool"
                data-file-action={action}
                aria-label={tool().label}
                title={tool().label}
                aria-disabled={tool().disabled ? 'true' : undefined}
              >
                <Show when={tool().icon} fallback={tool().text}><Icon path={tool().icon!} /></Show>
              </button>
            )
          }}</For>
          <Show when={view().download}>
            <a
              class="file-viewer-tool"
              data-file-action="download"
              href={view().download?.href}
              download={view().download?.name}
              target={view().download?.external ? '_blank' : undefined}
              rel={view().download?.external ? 'noopener noreferrer' : undefined}
              aria-label={view().download?.label}
              title={view().download?.label}
              aria-disabled={view().download?.busy || !view().download?.href ? 'true' : undefined}
            >
              <Icon path={fileViewerDownloadIcon} />
            </a>
          </Show>
        </div>
      </div>
      <div class="file-viewer-body">
        <div class="file-viewer-stage" />
        <Show when={view().message}>
          <div class="file-viewer-message">
            <p>{view().message}</p>
            <Show when={view().retry}>
              <button type="button" class="file-viewer-retry" data-file-action="retry">{view().retry}</button>
            </Show>
          </div>
        </Show>
      </div>
      <Show when={view().notice}><p class="file-viewer-notice">{view().notice}</p></Show>
      <p class="file-viewer-status" role="status">{view().announcement}</p>
    </section>
  )
}
