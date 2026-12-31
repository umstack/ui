import { act, StrictMode, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  breadcrumbsCollapseContract,
  sidebarNavCollapseContract,
  type BreadcrumbsCollapseContractProps,
  type SidebarNavCollapseProps,
} from '../../core/test-support/app-nav-extensions-contract.js'
import { BreadcrumbItem, Breadcrumbs } from '../src/breadcrumbs.js'
import { SidebarNav } from '../src/sidebar-nav.js'

const testGlobal = globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }
const runAct = async (fn: () => void | Promise<void>) => {
  testGlobal.IS_REACT_ACT_ENVIRONMENT = true
  try { await act(async () => { await fn() }) } finally { delete testGlobal.IS_REACT_ACT_ENVIRONMENT }
}

sidebarNavCollapseContract('React', async initial => {
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  let setProps!: (next: SidebarNavCollapseProps) => void
  function Owner() {
    const [props, set] = useState(initial)
    setProps = set
    return (
      <SidebarNav {...props}>
        <a className="nav-link" href="/courses"><span className="nav-link-label">Courses</span></a>
      </SidebarNav>
    )
  }
  await runAct(() => { root.render(<StrictMode><Owner /></StrictMode>) })
  return {
    container,
    update: next => runAct(() => setProps(next)),
    flush: () => runAct(() => {}),
    destroy: () => runAct(() => { root.unmount() }),
  }
})

breadcrumbsCollapseContract('React', async initial => {
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  let setProps!: (next: BreadcrumbsCollapseContractProps) => void
  function Owner() {
    const [props, set] = useState(initial)
    setProps = set
    return (
      <Breadcrumbs {...props}>
        <BreadcrumbItem href="/university">University</BreadcrumbItem>
        <BreadcrumbItem href="/university/faculty">Faculty</BreadcrumbItem>
        <BreadcrumbItem href="/university/faculty/dept">Department</BreadcrumbItem>
        <BreadcrumbItem href="/university/faculty/dept/courses">Courses</BreadcrumbItem>
        <BreadcrumbItem isCurrent>Algorithms</BreadcrumbItem>
      </Breadcrumbs>
    )
  }
  await runAct(() => { root.render(<StrictMode><Owner /></StrictMode>) })
  return {
    container,
    update: next => runAct(() => setProps(next)),
    flush: () => runAct(() => {}),
    destroy: () => runAct(() => { root.unmount() }),
  }
})
