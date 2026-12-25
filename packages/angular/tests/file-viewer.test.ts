import '@angular/compiler'
import { Component, createComponent, provideZonelessChangeDetection, signal } from '@angular/core'
import { createApplication } from '@angular/platform-browser'
import { fileViewerContract } from '../../core/test-support/file-viewer-contract.js'
import type { FileViewerContractProps } from '../../core/test-support/file-viewer-contract.js'
import { UmFileViewer } from '../dist/file-viewer.js'

class FileViewerHost {
  readonly props = signal<FileViewerContractProps>({})
}
Component({
  standalone: true,
  imports: [UmFileViewer],
  template: `
    <um-file-viewer
      [files]="props().files"
      [index]="props().index"
      [defaultIndex]="props().defaultIndex"
      [label]="props().label"
      [labels]="props().labels"
      [hideDownload]="props().hideDownload"
      [maxTextSize]="props().maxTextSize"
      [renderers]="props().renderers"
      [fetchFile]="props().fetchFile"
      (indexChange)="props().onIndexChange?.($event)"
      (fileError)="props().onFileError?.($event)"
    />
  `,
})(FileViewerHost)

fileViewerContract('Angular', async (host, initial) => {
  const app = await createApplication({ providers: [provideZonelessChangeDetection()] })
  const ref = createComponent(FileViewerHost, { environmentInjector: app.injector, hostElement: host })
  ref.instance.props.set(initial)
  app.attachView(ref.hostView)
  const flush = async () => {
    app.tick()
    await Promise.resolve()
    app.tick()
  }
  return {
    async update(next) {
      ref.instance.props.set(next)
      await flush()
    },
    flush,
    destroy() {
      ref.destroy()
      app.destroy()
    },
  }
})
