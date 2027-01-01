import 'virtual:umstack-cli-templates'
import { cliTemplatesContract } from '../../../core/test-support/cli-templates-contract.js'

function mount<Props>(tag: string, apply: (element: HTMLElement, props: Props) => void) {
  return (props: Props) => {
    const container = document.createElement('div')
    const element = document.createElement(tag)
    apply(element, props)
    container.append(element)
    document.body.append(container)
    return { container, update: (next: Props) => apply(element, next), flush: () => {}, destroy: () => container.remove() }
  }
}

let stopListening = () => {}

// The contract also moves each element into a form, which connects it a second time.
cliTemplatesContract('web', {
  counter: mount('app-counter', (element, { initial, step }) => {
    if (initial !== undefined) element.setAttribute('initial', String(initial))
    if (step !== undefined) element.setAttribute('step', String(step))
  }),
  toggle: mount('app-toggle', (element, { defaultActive, onToggle }) => {
    element.toggleAttribute('default-active', defaultActive === true)
    stopListening()
    const listener = (event: Event) => {
      if (event instanceof CustomEvent && onToggle) onToggle(event.detail)
    }
    element.addEventListener('toggled', listener)
    stopListening = () => element.removeEventListener('toggled', listener)
  }),
})
