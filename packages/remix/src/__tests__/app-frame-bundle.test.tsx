import { createRoot } from '@remix-run/component'
import type { Handle } from '@remix-run/component'
import {
  appFrameContract,
  bottomNavContract,
  pageHeaderContract,
  type AppFrameContractProps,
  type BottomNavContractProps,
  type PageHeaderContractProps,
} from '../../../core/test-support/app-frame-contracts.js'
import { AppFrame } from '../app-frame.js'
import { BottomNav } from '../bottom-nav.js'
import { PageHeader } from '../page-header.js'

appFrameContract('Remix', async initial => {
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  let setProps!: (next: Partial<AppFrameContractProps>) => void
  function Owner(handle: Handle) {
    let props = initial
    setProps = next => { props = { ...props, ...next }; void handle.update() }
    return () => (
      <AppFrame
        {...props}
        header={<span>Portal</span>}
        sidebar={<nav><a class="nav-link" href="/courses"><span class="nav-link-label">Courses</span></a></nav>}
      >
        <p>Main content</p>
      </AppFrame>
    )
  }
  const flush = async () => { for (let i = 0; i < 4; i++) { await Promise.resolve(); root.flush() } }
  root.render(<Owner />)
  await flush()
  return { container, update: async next => { setProps(next); await flush() }, flush, destroy: () => root.dispose() }
})

bottomNavContract('Remix', async initial => {
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  let setProps!: (next: Partial<BottomNavContractProps>) => void
  function Owner(handle: Handle) {
    let props = initial
    setProps = next => { props = { ...props, ...next }; void handle.update() }
    return () => <BottomNav {...props} />
  }
  const flush = async () => { for (let i = 0; i < 4; i++) { await Promise.resolve(); root.flush() } }
  root.render(<Owner />)
  await flush()
  return { container, update: async next => { setProps(next); await flush() }, flush, destroy: () => root.dispose() }
})

pageHeaderContract('Remix', async initial => {
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  let setProps!: (next: Partial<PageHeaderContractProps>) => void
  function Owner(handle: Handle) {
    let props = initial
    setProps = next => { props = { ...props, ...next }; void handle.update() }
    return () => <PageHeader {...props} />
  }
  const flush = async () => { for (let i = 0; i < 4; i++) { await Promise.resolve(); root.flush() } }
  root.render(<Owner />)
  await flush()
  return { container, update: async next => { setProps(next); await flush() }, flush, destroy: () => root.dispose() }
})
