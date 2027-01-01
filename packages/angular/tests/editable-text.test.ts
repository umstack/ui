import '@angular/compiler'
import { Component, createComponent, provideZonelessChangeDetection, signal } from '@angular/core'
import { createApplication } from '@angular/platform-browser'
import type { EditableTextOptions } from '@umstack/core'
import { editableTextContract } from '../../core/test-support/editable-text-contract.js'
import { UmEditableText } from '../dist/editable-text.js'

class Host { readonly props = signal<EditableTextOptions>({}) }
Component({
  standalone: true, imports: [UmEditableText],
  template: `<um-editable-text [value]="props().value" [defaultValue]="props().defaultValue" [editing]="props().editing" [name]="props().name" [label]="props().label" [description]="props().description" [errorMessage]="props().errorMessage" [placeholder]="props().placeholder" [maxLength]="props().maxLength" [required]="props().required" [disabled]="props().disabled" [readOnly]="props().readOnly" [blurBehavior]="props().blurBehavior" [labels]="props().labels" [saveAction]="props().onSave" (valueChange)="props().onValueChange?.($event)" (editingChange)="props().onEditingChange?.($event)" />`,
})(Host)

editableTextContract('Angular', async (initial, parent = document.body) => {
  const app = await createApplication({ providers: [provideZonelessChangeDetection()] })
  const container = document.createElement('div')
  parent.append(container)
  const ref = createComponent(Host, { environmentInjector: app.injector, hostElement: container })
  ref.instance.props.set(initial)
  app.attachView(ref.hostView)
  const flush = async () => { app.tick(); await Promise.resolve(); app.tick() }
  await flush()
  return {
    container,
    flush,
    async update(next) { ref.instance.props.update(current => ({ ...current, ...next })); await flush() },
    destroy() { ref.destroy(); app.destroy() },
  }
})
