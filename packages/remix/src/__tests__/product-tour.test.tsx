import { createRoot } from '@remix-run/component'
import type { RemixNode } from '@remix-run/component'
import { productTourContract } from '../../../core/test-support/product-tour-contract.js'
import { FeatureHint, ProductTour } from '../product-tour.js'

const mount = <Props extends object>(view: (props: Props) => RemixNode) => (host: HTMLElement, initial: Props) => {
  const root = createRoot(host)
  const update = (props: Props) => {
    root.render(view(props))
    root.flush()
  }
  update(initial)
  return {
    update,
    flush: async () => {
      root.flush()
      await Promise.resolve()
      root.flush()
    },
    destroy: () => root.dispose(),
  }
}
productTourContract('Remix', mount(props => <ProductTour {...props} />), mount(props => <FeatureHint {...props} />))
