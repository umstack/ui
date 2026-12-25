import { createRoot } from '@remix-run/component'
import type { Handle } from '@remix-run/component'
import {
  breadcrumbsCollapseContract,
  sidebarNavCollapseContract,
  type BreadcrumbsCollapseContractProps,
  type SidebarNavCollapseProps,
} from '../../../core/test-support/app-nav-extensions-contract.js'
import { BreadcrumbItem, Breadcrumbs } from '../breadcrumbs.js'
import { SidebarNav } from '../sidebar-nav.js'

sidebarNavCollapseContract('Remix', async initial => {
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  let setProps!: (next: SidebarNavCollapseProps) => void
  function Owner(handle: Handle) {
    let props = initial
    setProps = next => { props = next; void handle.update() }
    return () => (
      <SidebarNav {...props}>
        <a class="nav-link" href="/courses"><span class="nav-link-label">Courses</span></a>
      </SidebarNav>
    )
  }
  const flush = async () => { for (let i = 0; i < 4; i++) { await Promise.resolve(); root.flush() } }
  root.render(<Owner />)
  await flush()
  return {
    container,
    update: async next => { setProps(next); await flush() },
    flush,
    destroy: () => root.dispose(),
  }
})

breadcrumbsCollapseContract('Remix', async initial => {
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  let setProps!: (next: BreadcrumbsCollapseContractProps) => void
  function Owner(handle: Handle) {
    let props = initial
    setProps = next => { props = next; void handle.update() }
    return () => (
      <Breadcrumbs {...props}>
        <BreadcrumbItem href="/university">University</BreadcrumbItem>
        <BreadcrumbItem href="/university/faculty">Faculty</BreadcrumbItem>
        <BreadcrumbItem href="/university/faculty/dept">Department</BreadcrumbItem>
        <BreadcrumbItem href="/university/faculty/dept/courses">Courses</BreadcrumbItem>
        <BreadcrumbItem isCurrent>Algorithms</BreadcrumbItem>
      </Breadcrumbs>
    )
  }
  const flush = async () => { for (let i = 0; i < 4; i++) { await Promise.resolve(); root.flush() } }
  root.render(<Owner />)
  await flush()
  return {
    container,
    update: async next => { setProps(next); await flush() },
    flush,
    destroy: () => root.dispose(),
  }
})
