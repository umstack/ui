import { createApp, h, nextTick, shallowRef } from 'vue'
import type { Component } from 'vue'
import { productTourContract } from '../../core/test-support/product-tour-contract.js'
import { FeatureHint, ProductTour } from '../src/product-tour.js'

const mount = (component: Component) => (host: HTMLElement, initial: object) => {
  const props = shallowRef(initial)
  const app = createApp({ render: () => h(component, props.value) })
  app.mount(host)
  return {
    update: async (next: object) => {
      props.value = next
      await nextTick()
    },
    flush: async () => {
      await nextTick()
      await nextTick()
    },
    destroy: () => app.unmount(),
  }
}
productTourContract('Vue', mount(ProductTour), mount(FeatureHint))
