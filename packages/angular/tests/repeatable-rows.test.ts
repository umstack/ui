import '@angular/compiler'
import { Component, createComponent, provideZonelessChangeDetection, signal } from '@angular/core'
import { createApplication } from '@angular/platform-browser'
import { repeatableRowsContract } from '../../core/test-support/repeatable-rows-contract.js'
import type { RepeatableRowsContractProps } from '../../core/test-support/repeatable-rows-contract.js'
import type { RepeatableRowValues } from '@umstack/core'
import { UmRepeatableRows } from '../dist/repeatable-rows.js'

class RepeatableRowsHost {
  readonly props = signal<RepeatableRowsContractProps>({ fields: [] })
  onValueChange(value: RepeatableRowValues[]): void {
    this.props().onValueChange?.(value)
  }
}
Component({
  standalone: true,
  imports: [UmRepeatableRows],
  template: `
    <form>
      <um-repeatable-rows
        [fields]="props().fields"
        [value]="props().value"
        [defaultValue]="props().defaultValue"
        [name]="props().name"
        [minRows]="props().minRows"
        [maxRows]="props().maxRows"
        [allowDuplicate]="props().allowDuplicate"
        [allowReorder]="props().allowReorder"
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
})(RepeatableRowsHost)

repeatableRowsContract('Angular', async (host, initial) => {
  const app = await createApplication({ providers: [provideZonelessChangeDetection()] })
  const ref = createComponent(RepeatableRowsHost, { environmentInjector: app.injector, hostElement: host })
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
