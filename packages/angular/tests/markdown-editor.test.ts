import '@angular/compiler'
import { Component, createComponent, provideZonelessChangeDetection, signal } from '@angular/core'
import { createApplication } from '@angular/platform-browser'
import type { MarkdownEditorMode } from '@umstack/core'
import { markdownEditorContract, type MarkdownEditorContractProps } from '../../core/test-support/markdown-editor-contract.js'
import { UmMarkdownEditor } from '../dist/markdown-editor.js'

class MarkdownEditorHost {
  readonly props = signal<MarkdownEditorContractProps>({})
  onValueChange(value: string): void {
    this.props().onValueChange?.(value)
  }
  onModeChange(mode: MarkdownEditorMode): void {
    this.props().onModeChange?.(mode)
  }
}
Component({
  standalone: true,
  imports: [UmMarkdownEditor],
  template: `
    <form>
      <um-markdown-editor
        [value]="props().value"
        [defaultValue]="props().defaultValue"
        [mode]="props().mode"
        [defaultMode]="props().defaultMode"
        [placeholder]="props().placeholder"
        [rows]="props().rows"
        [maxLength]="props().maxLength"
        [required]="props().required"
        [disabled]="props().disabled"
        [readOnly]="props().readOnly"
        [label]="props().label"
        [description]="props().description"
        [errorMessage]="props().errorMessage"
        [validationBehavior]="props().validationBehavior"
        [labels]="props().labels"
        [name]="props().name"
        (valueChange)="onValueChange($event)"
        (modeChange)="onModeChange($event)"
      />
    </form>
  `,
})(MarkdownEditorHost)

markdownEditorContract('Angular', async (host, initial) => {
  const app = await createApplication({ providers: [provideZonelessChangeDetection()] })
  const ref = createComponent(MarkdownEditorHost, { environmentInjector: app.injector, hostElement: host })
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
