import '@angular/compiler'
import { Component, createComponent, provideZonelessChangeDetection, signal, type Type } from '@angular/core'
import { createApplication } from '@angular/platform-browser'
import {
  breadcrumbsCollapseContract,
  sidebarNavCollapseContract,
  type BreadcrumbsCollapseContractProps,
  type SidebarNavCollapseProps,
} from '../../core/test-support/app-nav-extensions-contract.js'
import { UmBreadcrumbItem, UmBreadcrumbs } from '../dist/breadcrumbs.js'
import { UmSidebarNav } from '../dist/sidebar-nav.js'

class SidebarHost {
  readonly props = signal<SidebarNavCollapseProps>({ label: 'Primary navigation' })
}
Component({
  standalone: true,
  imports: [UmSidebarNav],
  template: `
    <um-sidebar-nav
      [label]="props().label"
      [collapsible]="props().collapsible ?? false"
      [collapsed]="props().collapsed"
      [defaultCollapsed]="props().defaultCollapsed ?? false"
      [collapseLabel]="props().collapseLabel"
      [expandLabel]="props().expandLabel"
      (collapsedChange)="props().onCollapsedChange?.($event)"
    >
      <a class="nav-link" href="/courses"><span class="nav-link-label">Courses</span></a>
    </um-sidebar-nav>
  `,
})(SidebarHost)

class BreadcrumbsHost {
  readonly props = signal<BreadcrumbsCollapseContractProps>({})
}
Component({
  standalone: true,
  imports: [UmBreadcrumbs, UmBreadcrumbItem],
  template: `
    <um-breadcrumbs
      [aria-label]="props()['aria-label']"
      [maxItems]="props().maxItems"
      [itemsBeforeCollapse]="props().itemsBeforeCollapse"
      [itemsAfterCollapse]="props().itemsAfterCollapse"
      [expandLabel]="props().expandLabel"
      [collapsedMenuLabel]="props().collapsedMenuLabel"
    >
      <um-breadcrumb-item href="/university">University</um-breadcrumb-item>
      <um-breadcrumb-item href="/university/faculty">Faculty</um-breadcrumb-item>
      <um-breadcrumb-item href="/university/faculty/dept">Department</um-breadcrumb-item>
      <um-breadcrumb-item href="/university/faculty/dept/courses">Courses</um-breadcrumb-item>
      <um-breadcrumb-item [isCurrent]="true">Algorithms</um-breadcrumb-item>
    </um-breadcrumbs>
  `,
})(BreadcrumbsHost)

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

sidebarNavCollapseContract('Angular', async initial => {
  const { container, flush, instance, destroy } = await mountHost(SidebarHost, host => host.props.set(initial))
  return {
    container,
    update: async next => { instance.props.set(next); await flush() },
    flush,
    destroy,
  }
})

breadcrumbsCollapseContract('Angular', async initial => {
  const { container, flush, instance, destroy } = await mountHost(BreadcrumbsHost, host => host.props.set(initial))
  return {
    container,
    update: async next => { instance.props.set(next); await flush() },
    flush,
    destroy,
  }
})
