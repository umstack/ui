import { flushSync, mount, tick, unmount } from 'svelte'
import { carouselContract } from '../../core/test-support/carousel-contract.js'
import Harness from './CarouselHarness.svelte'

carouselContract('Svelte', async initial => {
  const container = document.createElement('div')
  document.body.append(container)
  const app = mount(Harness, { target: container, props: { initial } })
  const flush = async () => { flushSync(); await tick(); flushSync() }
  await flush()
  return {
    container,
    flush,
    destroy: () => unmount(app),
    async update(next) {
      app.update(next)
      await flush()
    },
  }
})
