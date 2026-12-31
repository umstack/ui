import { createRoot } from '@remix-run/component'
import type { Handle } from '@remix-run/component'
import {
  navigationProgressContract,
  tableOfContentsContract,
  type NavProgressContractProps,
  type TocContractProps,
} from '../../../core/test-support/toc-nav-progress-contracts.js'
import { NavigationProgress } from '../navigation-progress.js'
import { TableOfContents } from '../table-of-contents.js'

tableOfContentsContract('Remix', async initial => {
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  let setProps!: (next: Partial<TocContractProps>) => void
  function Owner(handle: Handle) {
    let props = initial
    setProps = next => { props = { ...props, ...next }; void handle.update() }
    return () => <TableOfContents {...props} />
  }
  const flush = async () => { for (let i = 0; i < 4; i++) { await Promise.resolve(); root.flush() } }
  root.render(<Owner />)
  await flush()
  return { container, update: async next => { setProps(next); await flush() }, flush, destroy: () => root.dispose() }
})

navigationProgressContract('Remix', async initial => {
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  let setProps!: (next: Partial<NavProgressContractProps>) => void
  function Owner(handle: Handle) {
    let props = initial
    setProps = next => { props = { ...props, ...next }; void handle.update() }
    return () => <NavigationProgress {...props} />
  }
  const flush = async () => { for (let i = 0; i < 4; i++) { await Promise.resolve(); root.flush() } }
  root.render(<Owner />)
  await flush()
  return { container, update: async next => { setProps(next); await flush() }, flush, destroy: () => root.dispose() }
})
