import '@angular/compiler'
import { Component, createComponent, provideZonelessChangeDetection, signal } from '@angular/core'
import { createApplication } from '@angular/platform-browser'
import { colorPickerContract } from '../../core/test-support/color-picker-contract.js'
import type { ColorPickerContractProps } from '../../core/test-support/color-picker-contract.js'
import { UmColorPicker } from '../dist/color-picker.js'

class ColorPickerHost {
  readonly props = signal<ColorPickerContractProps>({})
  onValueChange(value: string): void {
    this.props().onValueChange?.(value)
  }
}
Component({
  standalone: true,
  imports: [UmColorPicker],
  template: `
    <form>
      <um-color-picker
        [value]="props().value"
        [defaultValue]="props().defaultValue"
        [alpha]="props().alpha"
        [swatches]="props().swatches"
        [labels]="props().labels"
        [required]="props().required"
        [disabled]="props().disabled"
        [readOnly]="props().readOnly"
        [name]="props().name"
        [placeholder]="props().placeholder"
        [label]="props().label"
        [description]="props().description"
        [errorMessage]="props().errorMessage"
        [validationBehavior]="props().validationBehavior"
        (valueChange)="onValueChange($event)"
      />
    </form>
  `,
})(ColorPickerHost)

colorPickerContract('Angular', async (host, initial) => {
  const app = await createApplication({ providers: [provideZonelessChangeDetection()] })
  const ref = createComponent(ColorPickerHost, { environmentInjector: app.injector, hostElement: host })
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
