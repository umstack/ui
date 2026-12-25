import '@umstack/core/css/file-viewer'
import {
  afterNextRender,
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  input,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core'
import { cls, FileViewerController, fileViewerDownloadIcon } from '@umstack/core'
import type {
  FileViewerError,
  FileViewerFile,
  FileViewerLabels,
  FileViewerOptions,
  FileViewerRenderer,
  FileViewerSource,
} from '@umstack/core'
import { injectI18n } from './i18n.js'

export type { FileViewerError, FileViewerFile, FileViewerLabels, FileViewerRenderer, FileViewerSource }

@Component({
  selector: 'um-file-viewer',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `
    <section #rootEl [class]="cls('file-viewer', class())" [attr.aria-label]="view().label" [attr.data-status]="view().status">
      <div class="file-viewer-header">
        <div class="file-viewer-title">
          <bdi class="file-viewer-name">{{ view().name }}</bdi>
          <span class="file-viewer-meta">{{ view().meta }}</span>
        </div>
        <div class="file-viewer-tools" role="group" [attr.aria-label]="view().toolsLabel">
          @for (tool of view().tools; track tool.action) {
            <button
              type="button"
              class="file-viewer-tool"
              [attr.data-file-action]="tool.action"
              [attr.aria-label]="tool.label"
              [attr.title]="tool.label"
              [attr.aria-disabled]="tool.disabled ? 'true' : null"
            >
              @if (tool.icon) {
                <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path [attr.d]="tool.icon" /></svg>
              } @else {
                {{ tool.text }}
              }
            </button>
          }
          @if (view().download; as download) {
            <a
              class="file-viewer-tool"
              data-file-action="download"
              [attr.href]="download.href ?? null"
              [attr.download]="download.name"
              [attr.target]="download.external ? '_blank' : null"
              [attr.rel]="download.external ? 'noopener noreferrer' : null"
              [attr.aria-label]="download.label"
              [attr.title]="download.label"
              [attr.aria-disabled]="download.busy || !download.href ? 'true' : null"
            >
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path [attr.d]="downloadIcon" /></svg>
            </a>
          }
        </div>
      </div>
      <div class="file-viewer-body">
        <div class="file-viewer-stage"></div>
        @if (view().message) {
          <div class="file-viewer-message">
            <p>{{ view().message }}</p>
            @if (view().retry) {
              <button type="button" class="file-viewer-retry" data-file-action="retry">{{ view().retry }}</button>
            }
          </div>
        }
      </div>
      @if (view().notice) {
        <p class="file-viewer-notice">{{ view().notice }}</p>
      }
      <p class="file-viewer-status" role="status">{{ view().announcement }}</p>
    </section>
  `,
})
export class UmFileViewer {
  readonly files = input<readonly FileViewerSource[] | undefined>(undefined)
  readonly index = input<number | undefined>(undefined)
  readonly defaultIndex = input<number | undefined>(undefined)
  readonly label = input<string | undefined>(undefined)
  readonly labels = input<Partial<FileViewerLabels> | undefined>(undefined)
  readonly hideDownload = input<boolean | undefined>(undefined)
  readonly maxTextSize = input<number | undefined>(undefined)
  readonly renderers = input<readonly FileViewerRenderer[] | undefined>(undefined)
  readonly fetchFile = input<FileViewerOptions['fetchFile']>(undefined)
  readonly class = input<string | undefined>(undefined)

  /** Emits the file the reader moves to. */
  readonly indexChange = output<number>()
  /** Emits when a file could not be shown. */
  readonly fileError = output<FileViewerError>()

  protected readonly cls = cls
  protected readonly downloadIcon = fileViewerDownloadIcon
  private readonly i18n = injectI18n()
  private readonly rootEl = viewChild.required<ElementRef<HTMLElement>>('rootEl')
  private readonly version = signal(0)
  private controller: FileViewerController | undefined

  protected readonly view = computed(() => {
    this.version()
    const options: FileViewerOptions = {
      files: this.files(),
      index: this.index(),
      defaultIndex: this.defaultIndex(),
      label: this.label(),
      labels: this.labels(),
      hideDownload: this.hideDownload(),
      maxTextSize: this.maxTextSize(),
      renderers: this.renderers(),
      fetchFile: this.fetchFile(),
      i18n: this.i18n(),
    }
    // Inputs are not readable in the constructor, so the controller starts with the first render.
    this.controller ??= new FileViewerController(options)
    this.controller.sync(options)
    return this.controller.view
  })

  constructor() {
    const destroyRef = inject(DestroyRef)
    afterRenderEffect(() => {
      this.view()
      untracked(() => this.controller!.update())
    })
    afterNextRender(() => {
      destroyRef.onDestroy(this.controller!.connect(this.rootEl().nativeElement, {
        onIndexChange: index => this.indexChange.emit(index),
        onFileError: error => this.fileError.emit(error),
        render: () => this.version.update(version => version + 1),
      }))
    })
  }
}
