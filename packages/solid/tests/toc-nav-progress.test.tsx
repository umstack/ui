import { createSignal, flush as flushSolid } from 'solid-js'
import { render } from '@solidjs/web'
import {
  navigationProgressContract,
  tableOfContentsContract,
  type NavProgressContractProps,
  type TocContractProps,
} from '../../core/test-support/toc-nav-progress-contracts.js'
import { NavigationProgress } from '../src/navigation-progress.js'
import { TableOfContents } from '../src/table-of-contents.js'

const flush = async () => { for (let i = 0; i < 4; i++) { flushSolid(); await Promise.resolve() } }

tableOfContentsContract('Solid', async initial => {
  const container = document.createElement('div')
  document.body.append(container)
  const [props, setProps] = createSignal<TocContractProps>({ ...initial })
  const destroy = render(() => <TableOfContents {...props()} />, container)
  await flush()
  return { container, update: async next => { setProps(prev => ({ ...prev, ...next })); await flush() }, flush, destroy }
})

navigationProgressContract('Solid', async initial => {
  const container = document.createElement('div')
  document.body.append(container)
  const [props, setProps] = createSignal<NavProgressContractProps>({ ...initial })
  const destroy = render(() => <NavigationProgress {...props()} />, container)
  await flush()
  return { container, update: async next => { setProps(prev => ({ ...prev, ...next })); await flush() }, flush, destroy }
})
