import { createSignal, flush as flushSolid } from 'solid-js'
import { render } from '@solidjs/web'
import {
  appFrameContract,
  bottomNavContract,
  pageHeaderContract,
  type AppFrameContractProps,
  type BottomNavContractProps,
  type PageHeaderContractProps,
} from '../../core/test-support/app-frame-contracts.js'
import { AppFrame } from '../src/app-frame.js'
import { BottomNav } from '../src/bottom-nav.js'
import { PageHeader } from '../src/page-header.js'

const flush = async () => { for (let i = 0; i < 4; i++) { flushSolid(); await Promise.resolve() } }

appFrameContract('Solid', async initial => {
  const container = document.createElement('div')
  document.body.append(container)
  const [props, setProps] = createSignal<AppFrameContractProps>({ ...initial })
  const destroy = render(() => (
    <AppFrame
      {...props()}
      header={<span>Portal</span>}
      sidebar={<nav><a class="nav-link" href="/courses"><span class="nav-link-label">Courses</span></a></nav>}
    >
      <p>Main content</p>
    </AppFrame>
  ), container)
  await flush()
  return { container, update: async next => { setProps(prev => ({ ...prev, ...next })); await flush() }, flush, destroy }
})

bottomNavContract('Solid', async initial => {
  const container = document.createElement('div')
  document.body.append(container)
  const [props, setProps] = createSignal<BottomNavContractProps>({ ...initial })
  const destroy = render(() => <BottomNav {...props()} />, container)
  await flush()
  return { container, update: async next => { setProps(prev => ({ ...prev, ...next })); await flush() }, flush, destroy }
})

pageHeaderContract('Solid', async initial => {
  const container = document.createElement('div')
  document.body.append(container)
  const [props, setProps] = createSignal<PageHeaderContractProps>({ ...initial })
  const destroy = render(() => <PageHeader {...props()} />, container)
  await flush()
  return { container, update: async next => { setProps(prev => ({ ...prev, ...next })); await flush() }, flush, destroy }
})
