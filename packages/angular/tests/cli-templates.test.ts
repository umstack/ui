import '@angular/compiler'
import { createComponent, inputBinding, outputBinding, provideZonelessChangeDetection, signal, type Binding, type Type } from '@angular/core'
import { createApplication } from '@angular/platform-browser'
import templates from 'virtual:umstack-cli-templates'
import { cliTemplatesContract } from '../../core/test-support/cli-templates-contract.js'

const { Counter } = templates.counter as { Counter: Type<unknown> }
const { Toggle } = templates.toggle as { Toggle: Type<unknown> }

function mount<Props extends object>(template: Type<unknown>, bindings: (props: () => Props) => Binding[]) {
  return async (initial: Props) => {
    const props = signal(initial)
    const app = await createApplication({ providers: [provideZonelessChangeDetection()] })
    const container = document.createElement('div')
    const hostElement = document.createElement('div')
    container.append(hostElement)
    document.body.append(container)
    const view = createComponent(template, { environmentInjector: app.injector, hostElement, bindings: bindings(props) })
    app.attachView(view.hostView)
    return {
      container,
      update: (next: Props) => props.set(next),
      flush: () => app.tick(),
      destroy: () => { view.destroy(); app.destroy() },
    }
  }
}

cliTemplatesContract('angular', {
  counter: mount(Counter, props => [
    inputBinding('initial', () => props().initial ?? 0),
    inputBinding('step', () => props().step ?? 1),
  ]),
  toggle: mount(Toggle, props => [
    inputBinding('defaultActive', () => props().defaultActive ?? false),
    outputBinding<boolean>('toggled', active => {
      const { onToggle } = props()
      if (onToggle) onToggle(active)
    }),
  ]),
})
