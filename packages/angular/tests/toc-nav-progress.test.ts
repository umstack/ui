import '@angular/compiler'
import { Component, createComponent, provideZonelessChangeDetection, signal, type Type } from '@angular/core'
import { createApplication } from '@angular/platform-browser'
import {
  navigationProgressContract,
  tableOfContentsContract,
  type NavProgressContractProps,
  type TocContractProps,
} from '../../core/test-support/toc-nav-progress-contracts.js'
import { UmNavigationProgress } from '../dist/navigation-progress.js'
import { UmTableOfContents } from '../dist/table-of-contents.js'

class TocHost {
  readonly props = signal<TocContractProps>({ items: [] })
}
Component({
  standalone: true,
  imports: [UmTableOfContents],
  template: `
    <um-table-of-contents
      [items]="props().items"
      [label]="props().label ?? 'On this page'"
      [title]="props().title"
      [activeId]="props().activeId"
      [defaultActiveId]="props().defaultActiveId"
      [offset]="props().offset ?? 96"
      (activeChange)="props().onActiveChange?.($event)"
    />
  `,
})(TocHost)

class NavProgressHost {
  readonly props = signal<NavProgressContractProps>({})
}
Component({
  standalone: true,
  imports: [UmNavigationProgress],
  template: `
    <um-navigation-progress
      [active]="props().active"
      [value]="props().value"
      [useNavigationApi]="props().useNavigationApi ?? true"
      [delay]="props().delay ?? 120"
      [position]="props().position ?? 'fixed'"
      [color]="props().color ?? 'primary'"
      [label]="props().label ?? 'Page loading'"
      [navigation]="props().navigation"
    />
  `,
})(NavProgressHost)

async function mountHost<Host>(host: Type<Host>, setup: (instance: Host) => void) {
  const app = await createApplication({ providers: [provideZonelessChangeDetection()] })
  const container = document.createElement('div')
  document.body.append(container)
  const ref = createComponent(host, { environmentInjector: app.injector, hostElement: container })
  setup(ref.instance)
  app.attachView(ref.hostView)
  const flush = async () => { for (let i = 0; i < 4; i++) { app.tick(); await Promise.resolve() } }
  await flush()
  return { container, flush, instance: ref.instance, destroy: () => { ref.destroy(); app.destroy() } }
}

tableOfContentsContract('Angular', async initial => {
  const { container, flush, instance, destroy } = await mountHost(TocHost, host => host.props.set(initial))
  return { container, update: async next => { instance.props.update(prev => ({ ...prev, ...next })); await flush() }, flush, destroy }
})

navigationProgressContract('Angular', async initial => {
  const { container, flush, instance, destroy } = await mountHost(NavProgressHost, host => host.props.set(initial))
  return { container, update: async next => { instance.props.update(prev => ({ ...prev, ...next })); await flush() }, flush, destroy }
})
