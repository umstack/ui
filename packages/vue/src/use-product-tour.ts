import { ProductTourController, ProductTourState } from '@umstack/core'
import type { ProductTourOptions, ProductTourView } from '@umstack/core'
import { computed, onBeforeUnmount, onMounted, ref, useId, watch } from 'vue'
import type { Ref } from 'vue'

export function useProductTour(
  root: Ref<HTMLElement | null>, passive: boolean,
  read: (state: ProductTourState) => { options: ProductTourOptions; view: ProductTourView },
) {
  const state = new ProductTourState(`um-product-tour-${useId()}`)
  const version = ref(0)
  const lifecycle = new AbortController()
  let controller: ProductTourController | undefined
  const current = computed(() => {
    version.value
    return read(state)
  })
  onMounted(() => {
    controller = new ProductTourController(state, root.value!, () => { version.value++ }, passive)
    controller.connect(lifecycle.signal)
    controller.commit(current.value.options)
  })
  watch(current, ({ options }) => { controller?.commit(options) }, { flush: 'post' })
  onBeforeUnmount(() => {
    controller = undefined
    lifecycle.abort()
  })
  return computed(() => current.value.view)
}
