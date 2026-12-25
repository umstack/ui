import '@angular/compiler'
import { Component, createComponent, provideZonelessChangeDetection, signal } from '@angular/core'
import { createApplication } from '@angular/platform-browser'
import type { InputMaskValue } from '@umstack/core'
import { maskedInputContract } from '../../core/test-support/masked-input-contract.js'
import type { MaskedInputContractProps } from '../../core/test-support/masked-input-contract.js'
import { UmMaskedInput } from '../dist/masked-input.js'

class MaskedInputHost {
  readonly props = signal<MaskedInputContractProps>({ mask: '' })
  details: InputMaskValue | undefined
  onValueChange(value: string): void {
    this.props().onValueChange?.(value, this.details!)
  }
}
Component({
  standalone: true,
  imports: [UmMaskedInput],
  template: `
    <form>
      <um-masked-input
        [mask]="props().mask"
        [value]="props().value"
        [defaultValue]="props().defaultValue"
        [submitValue]="props().submitValue"
        [incompleteMessage]="props().incompleteMessage"
        [name]="props().name"
        [label]="props().label"
        [description]="props().description"
        [errorMessage]="props().errorMessage"
        [placeholder]="props().placeholder"
        [autoComplete]="props().autoComplete"
        [required]="props().required"
        [disabled]="props().disabled"
        [readOnly]="props().readOnly"
        (maskChange)="details = $event"
        (valueChange)="onValueChange($event)"
      />
    </form>
  `,
})(MaskedInputHost)

maskedInputContract('Angular', async (host, initial) => {
  const app = await createApplication({ providers: [provideZonelessChangeDetection()] })
  const ref = createComponent(MaskedInputHost, { environmentInjector: app.injector, hostElement: host })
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
