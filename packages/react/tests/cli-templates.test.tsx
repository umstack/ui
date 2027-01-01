import { StrictMode, type ComponentType } from 'react'
import { flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'
import templates from 'virtual:umstack-cli-templates'
import { cliTemplatesContract, type CounterTemplateProps, type ToggleTemplateProps } from '../../core/test-support/cli-templates-contract.js'

const { Counter } = templates.counter as { Counter: ComponentType<CounterTemplateProps> }
const { Toggle } = templates.toggle as { Toggle: ComponentType<ToggleTemplateProps> }

function mount<Props extends object>(Template: ComponentType<Props>) {
  return (props: Props) => {
    const container = document.createElement('div')
    document.body.append(container)
    const root = createRoot(container)
    const update = (next: Props) => flushSync(() => root.render(<StrictMode><Template {...next} /></StrictMode>))
    update(props)
    return { container, update, flush: () => flushSync(() => {}), destroy: () => flushSync(() => root.unmount()) }
  }
}

cliTemplatesContract('react', { counter: mount(Counter), toggle: mount(Toggle) })
