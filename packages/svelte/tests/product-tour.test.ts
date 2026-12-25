import { flushSync, mount, tick, unmount } from 'svelte'
import type { FeatureHintOptions, ProductTourOptions } from '@umstack/core'
import { productTourContract } from '../../core/test-support/product-tour-contract.js'
import Harness from './ProductTourHarness.svelte'

const mountWith = (hint: boolean) => (host: HTMLElement, initial: ProductTourOptions & FeatureHintOptions) => {
  const app = mount(Harness, { target: host, props: { initial, hint } })
  const flush = async () => {
    flushSync()
    await tick()
    flushSync()
  }
  return {
    update: async (next: ProductTourOptions & FeatureHintOptions) => {
      app.update(next)
      await flush()
    },
    flush,
    destroy: () => unmount(app),
  }
}
productTourContract('Svelte', mountWith(false), mountWith(true))
