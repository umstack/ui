import '@angular/compiler'
import { Component, createComponent, provideZonelessChangeDetection, signal, type Type } from '@angular/core'
import { createApplication } from '@angular/platform-browser'
import {
  appFrameContract,
  bottomNavContract,
  pageHeaderContract,
  type AppFrameContractProps,
  type BottomNavContractProps,
  type PageHeaderContractProps,
} from '../../core/test-support/app-frame-contracts.js'
import { UmAppFrame } from '../dist/app-frame.js'
import { UmBottomNav } from '../dist/bottom-nav.js'
import { UmPageHeader } from '../dist/page-header.js'

class AppFrameHost {
  readonly props = signal<AppFrameContractProps>({})
}
Component({
  standalone: true,
  imports: [UmAppFrame],
  template: `
    <um-app-frame
      [label]="props().label"
      [mainId]="props().mainId ?? 'um-app-main'"
      [collapsible]="props().collapsible ?? false"
      [sidebarCollapsed]="props().sidebarCollapsed"
      [defaultSidebarCollapsed]="props().defaultSidebarCollapsed ?? false"
      [mobileMenuOpen]="props().mobileMenuOpen"
      [defaultMobileMenuOpen]="props().defaultMobileMenuOpen ?? false"
      [labels]="props().labels"
      (sidebarCollapsedChange)="props().onSidebarCollapsedChange?.($event)"
      (mobileMenuOpenChange)="props().onMobileMenuOpenChange?.($event)"
    >
      <span slot="header">Portal</span>
      <nav slot="sidebar"><a class="nav-link" href="/courses"><span class="nav-link-label">Courses</span></a></nav>
      <p>Main content</p>
    </um-app-frame>
  `,
})(AppFrameHost)

class BottomNavHost {
  readonly props = signal<BottomNavContractProps>({ items: [] })
}
Component({
  standalone: true,
  imports: [UmBottomNav],
  template: `
    <um-bottom-nav
      [items]="props().items"
      [label]="props().label ?? 'Bottom navigation'"
      [value]="props().value"
      [defaultValue]="props().defaultValue"
      [position]="props().position ?? 'sticky'"
      (select)="props().onSelect?.($event.value, $event.item, $event.event)"
    />
  `,
})(BottomNavHost)

class PageHeaderHost {
  readonly props = signal<PageHeaderContractProps>({ title: '' })
}
Component({
  standalone: true,
  imports: [UmPageHeader],
  template: `
    <um-page-header
      [title]="props().title"
      [subtitle]="props().subtitle"
      [headingLevel]="props().headingLevel ?? 1"
      [backHref]="props().backHref"
      [backLabel]="props().backLabel ?? 'Back'"
      [breadcrumbs]="props().breadcrumbs"
      [tabs]="props().tabs"
      [activeTab]="props().activeTab"
      [defaultActiveTab]="props().defaultActiveTab"
      (tabSelect)="props().onTabSelect?.($event.value, $event.tab, $event.event)"
    />
  `,
})(PageHeaderHost)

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

appFrameContract('Angular', async initial => {
  const { container, flush, instance, destroy } = await mountHost(AppFrameHost, host => host.props.set(initial))
  return { container, update: async next => { instance.props.update(prev => ({ ...prev, ...next })); await flush() }, flush, destroy }
})

bottomNavContract('Angular', async initial => {
  const { container, flush, instance, destroy } = await mountHost(BottomNavHost, host => host.props.set(initial))
  return { container, update: async next => { instance.props.update(prev => ({ ...prev, ...next })); await flush() }, flush, destroy }
})

pageHeaderContract('Angular', async initial => {
  const { container, flush, instance, destroy } = await mountHost(PageHeaderHost, host => host.props.set(initial))
  return { container, update: async next => { instance.props.update(prev => ({ ...prev, ...next })); await flush() }, flush, destroy }
})
