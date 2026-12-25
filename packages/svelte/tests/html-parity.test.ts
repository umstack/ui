import { flushSync, mount, unmount } from 'svelte'
import { htmlParityContract } from '../../core/test-support/html-parity.js'
import HtmlParityHost from './HtmlParityHost.svelte'

htmlParityContract('svelte', async slug => {
  const container = document.createElement('div')
  document.body.append(container)
  const app = mount(HtmlParityHost, { target: container, props: { slug } })
  flushSync()
  return {
    container,
    destroy: () => unmount(app),
  }
})
