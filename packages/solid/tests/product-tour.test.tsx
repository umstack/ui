import { createSignal, flush } from 'solid-js'
import { render } from '@solidjs/web'
import type { JSX } from '@solidjs/web'
import { productTourContract } from '../../core/test-support/product-tour-contract.js'
import { FeatureHint, ProductTour } from '../src/product-tour.js'

const mount = <Props extends object>(view: (props: () => Props) => JSX.Element) => (host: HTMLElement, initial: Props) => {
  const [props, setProps] = createSignal<{ value: Props }>({ value: initial })
  const destroy = render(() => view(() => props().value), host)
  return {
    update: (next: Props) => {
      setProps({ value: next })
      flush()
    },
    flush: async () => {
      flush()
      await Promise.resolve()
      flush()
    },
    destroy,
  }
}
productTourContract('Solid', mount(props => <ProductTour {...props()} />), mount(props => <FeatureHint {...props()} />))
