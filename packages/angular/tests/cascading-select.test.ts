import '@angular/compiler'
import { Component, createComponent, provideZonelessChangeDetection, signal } from '@angular/core'
import { createApplication } from '@angular/platform-browser'
import { cascadingSelectContract } from '../../core/test-support/cascading-select-contract.js'
import type { CascadingSelectContractProps } from '../../core/test-support/cascading-select-contract.js'
import { UmCascadingSelect } from '../dist/cascading-select.js'

class CascadingSelectHost {
  readonly props = signal<CascadingSelectContractProps>({ levels: [] })
  onValueChange(value: string[]): void {
    this.props().onValueChange?.(value)
  }
}
Component({
  standalone: true,
  imports: [UmCascadingSelect],
  template: `
    <form>
      <um-cascading-select
        [levels]="props().levels"
        [value]="props().value"
        [defaultValue]="props().defaultValue"
        [name]="props().name"
        [loadLevel]="props().loadLevel"
        [labels]="props().labels"
        [required]="props().required"
        [disabled]="props().disabled"
        [readOnly]="props().readOnly"
        [label]="props().label"
        [description]="props().description"
        [errorMessage]="props().errorMessage"
        [validationBehavior]="props().validationBehavior"
        (valueChange)="onValueChange($event)"
      />
    </form>
  `,
})(CascadingSelectHost)

cascadingSelectContract('Angular', async (host, initial) => {
  const app = await createApplication({ providers: [provideZonelessChangeDetection()] })
  const ref = createComponent(CascadingSelectHost, { environmentInjector: app.injector, hostElement: host })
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
