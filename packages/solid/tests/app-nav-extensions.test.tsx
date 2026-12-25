import { createSignal, flush as flushSolid } from 'solid-js'
import { render } from '@solidjs/web'
import {
  breadcrumbsCollapseContract,
  sidebarNavCollapseContract,
  type BreadcrumbsCollapseContractProps,
  type SidebarNavCollapseProps,
} from '../../core/test-support/app-nav-extensions-contract.js'
import { BreadcrumbItem, Breadcrumbs } from '../src/breadcrumbs.js'
import { SidebarNav } from '../src/sidebar-nav.js'

const flush = async () => { for (let i = 0; i < 4; i++) { flushSolid(); await Promise.resolve() } }

sidebarNavCollapseContract('Solid', async initial => {
  const container = document.createElement('div')
  document.body.append(container)
  const [props, setProps] = createSignal<SidebarNavCollapseProps>({ ...initial })
  const destroy = render(() => (
    <SidebarNav {...props()}>
      <a class="nav-link" href="/courses"><span class="nav-link-label">Courses</span></a>
    </SidebarNav>
  ), container)
  await flush()
  return {
    container,
    update: async next => { setProps({ ...next }); await flush() },
    flush,
    destroy,
  }
})

breadcrumbsCollapseContract('Solid', async initial => {
  const container = document.createElement('div')
  document.body.append(container)
  const [props, setProps] = createSignal<BreadcrumbsCollapseContractProps>({ ...initial })
  const destroy = render(() => (
    <Breadcrumbs {...props()}>
      <BreadcrumbItem href="/university">University</BreadcrumbItem>
      <BreadcrumbItem href="/university/faculty">Faculty</BreadcrumbItem>
      <BreadcrumbItem href="/university/faculty/dept">Department</BreadcrumbItem>
      <BreadcrumbItem href="/university/faculty/dept/courses">Courses</BreadcrumbItem>
      <BreadcrumbItem isCurrent>Algorithms</BreadcrumbItem>
    </Breadcrumbs>
  ), container)
  await flush()
  return {
    container,
    update: async next => { setProps({ ...next }); await flush() },
    flush,
    destroy,
  }
})
