import '@angular/compiler'
import { Component, createComponent, provideZonelessChangeDetection, signal } from '@angular/core'
import { createApplication } from '@angular/platform-browser'
import { tabBarContract, type TabBarContractProps } from '../../core/test-support/tab-bar-contract.js'
import { UmTabBar } from '../dist/tab-bar.js'

class TabBarHost {
  readonly props = signal<TabBarContractProps>({ items: [] })
}
Component({
  standalone: true,
  imports: [UmTabBar],
  template: `
    <um-tab-bar
      [items]="props().items"
      [label]="props().label ?? 'Tabs'"
      [value]="props().value"
      [defaultValue]="props().defaultValue"
      [overflow]="props().overflow ?? 'more'"
      [maxVisible]="props().maxVisible"
      [closable]="props().closable ?? false"
      [addable]="props().addable ?? false"
      [reorderable]="props().reorderable ?? false"
      [labels]="props().labels"
      (select)="props().onSelect?.($event.value, $event.item, $event.event)"
      (close)="props().onClose?.($event.value, $event.item)"
      (add)="props().onAdd?.()"
      (reorder)="props().onReorder?.($event)"
    />
  `,
})(TabBarHost)

tabBarContract('Angular', async initial => {
  const app = await createApplication({ providers: [provideZonelessChangeDetection()] })
  const container = document.createElement('div')
  document.body.append(container)
  const ref = createComponent(TabBarHost, { environmentInjector: app.injector, hostElement: container })
  ref.instance.props.set(initial)
  app.attachView(ref.hostView)
  const flush = async () => { for (let i = 0; i < 4; i++) { app.tick(); await Promise.resolve() } }
  await flush()
  return {
    container,
    update: async next => { ref.instance.props.update(prev => ({ ...prev, ...next })); await flush() },
    flush,
    destroy: () => { ref.destroy(); app.destroy() },
  }
})
