import { createApp, h, nextTick, shallowRef, type Component } from 'vue'
import templates from 'virtual:umstack-cli-templates'
import { cliTemplatesContract } from '../../core/test-support/cli-templates-contract.js'

const { default: Counter } = templates.counter as { default: Component }
const { default: Toggle } = templates.toggle as { default: Component }

function mount<Props extends object>(template: Component) {
  return (initial: Props) => {
    const props = shallowRef(initial)
    const container = document.createElement('div')
    document.body.append(container)
    const app = createApp({ render: () => h(template, props.value) })
    app.mount(container)
    return { container, update: (next: Props) => { props.value = next }, flush: () => nextTick(), destroy: () => app.unmount() }
  }
}

cliTemplatesContract('vue', { counter: mount(Counter), toggle: mount(Toggle) })
