import '@angular/compiler'
import { Component, createComponent, provideZonelessChangeDetection, signal } from '@angular/core'
import { createApplication } from '@angular/platform-browser'
import { textEditorContract, type TextEditorContractProps } from '../../core/test-support/text-editor-contract.js'
import { UmTextEditor } from '../dist/text-editor.js'

class TextEditorHost {
  readonly props = signal<TextEditorContractProps>({})
  onValueChange(value: string): void {
    this.props().onValueChange?.(value)
  }
}
Component({
  standalone: true,
  imports: [UmTextEditor],
  template: `
    <form>
      <um-text-editor
        [value]="props().value"
        [defaultValue]="props().defaultValue"
        [features]="props().features"
        [placeholder]="props().placeholder"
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
      />
    </form>
  `,
})(TextEditorHost)

textEditorContract('Angular', async (host, initial) => {
  const app = await createApplication({ providers: [provideZonelessChangeDetection()] })
  const ref = createComponent(TextEditorHost, { environmentInjector: app.injector, hostElement: host })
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
