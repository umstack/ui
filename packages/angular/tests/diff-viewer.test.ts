import '@angular/compiler'
import { Component, createComponent, provideZonelessChangeDetection, signal } from '@angular/core'
import { createApplication } from '@angular/platform-browser'
import type { DiffViewerOptions, DiffViewerResult, DiffViewerView } from '@umstack/core'
import { diffViewerContract } from '../../core/test-support/diff-viewer-contract.js'
import { UmDiffViewer } from '../dist/diff-viewer.js'

class DiffViewerHost {
  readonly props = signal<DiffViewerOptions>({ oldText: '', newText: '' })
  onViewChange(view: DiffViewerView): void { this.props().onViewChange?.(view) }
  onCompare(result: DiffViewerResult): void { this.props().onCompare?.(result) }
}

Component({
  standalone: true,
  imports: [UmDiffViewer],
  template: `
    <um-diff-viewer
      [oldText]="props().oldText"
      [newText]="props().newText"
      [label]="props().label"
      [view]="props().view"
      [defaultView]="props().defaultView"
      [context]="props().context"
      [maxLength]="props().maxLength"
      [hideViewSwitch]="props().hideViewSwitch"
      [textLang]="props().textLang"
      [labels]="props().labels"
      (viewChange)="onViewChange($event)"
      (compare)="onCompare($event)"
    />
  `,
})(DiffViewerHost)

diffViewerContract('Angular', async (initial) => {
  const app = await createApplication({ providers: [provideZonelessChangeDetection()] })
  const container = document.createElement('div')
  document.body.append(container)
  const ref = createComponent(DiffViewerHost, { environmentInjector: app.injector, hostElement: container })
  ref.instance.props.set(initial)
  app.attachView(ref.hostView)
  const flush = async () => {
    app.tick()
    await Promise.resolve()
    app.tick()
  }
  await flush()
  return {
    container,
    flush,
    async update(next) {
      ref.instance.props.update((current) => ({ ...current, ...next }))
      await flush()
    },
    destroy() {
      ref.destroy()
      app.destroy()
    },
  }
})
