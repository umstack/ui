import '../../../core/test-support/trusted-types.js'
import '../register.js'
import { viewContract } from '../../../core/test-support/view-contract.js'

const kebab = (name: string) => name.replace(/[A-Z]/g, letter => `-${letter.toLowerCase()}`)

/** Data goes into properties, and the rest into attributes, as in the page of an application. */
function assign(element: HTMLElement, props: object) {
  for (const [name, value] of Object.entries(props)) {
    if (name in element) Object.assign(element, { [name]: value })
    else if (typeof value === 'boolean') element.toggleAttribute(kebab(name), value)
    else element.setAttribute(kebab(name), typeof value === 'object' ? JSON.stringify(value) : String(value))
  }
}

viewContract('Web', {
  async mount(name, props) {
    const container = document.createElement('div')
    const element = document.createElement(`um${kebab(name)}`)
    assign(element, props)
    container.append(element)
    document.body.append(container)
    const flush = async () => { await Promise.resolve() }
    return {
      container,
      flush,
      update: async next => { assign(element, next); await flush() },
      destroy: () => container.remove(),
    }
  },
})
