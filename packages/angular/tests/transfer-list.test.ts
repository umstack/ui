import '@angular/compiler'
import { Component, createComponent, provideZonelessChangeDetection, signal } from '@angular/core'
import { createApplication } from '@angular/platform-browser'
import { transferListContract } from '../../core/test-support/transfer-list-contract.js'
import type { TransferListContractProps } from '../../core/test-support/transfer-list-contract.js'
import { UmTransferList } from '../dist/transfer-list.js'

class TransferListHost {
  readonly props = signal<TransferListContractProps>({ items: [] })
  onValueChange(value: string[]): void {
    this.props().onValueChange?.(value)
  }
}
Component({
  standalone: true,
  imports: [UmTransferList],
  template: `
    <form>
      <um-transfer-list
        [items]="props().items"
        [value]="props().value"
        [defaultValue]="props().defaultValue"
        [reorderable]="props().reorderable"
        [searchable]="props().searchable"
        [labels]="props().labels"
        [required]="props().required"
        [disabled]="props().disabled"
        [readOnly]="props().readOnly"
        [name]="props().name"
        [label]="props().label"
        [description]="props().description"
        [errorMessage]="props().errorMessage"
        [validationBehavior]="props().validationBehavior"
        (valueChange)="onValueChange($event)"
      />
    </form>
  `,
})(TransferListHost)

transferListContract('Angular', async (host, initial) => {
  const app = await createApplication({ providers: [provideZonelessChangeDetection()] })
  const ref = createComponent(TransferListHost, { environmentInjector: app.injector, hostElement: host })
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
