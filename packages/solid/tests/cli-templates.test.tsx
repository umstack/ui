import type { Component } from 'solid-js'
import { createSignal, flush } from 'solid-js'
import { render } from '@solidjs/web'
import templates from 'virtual:umstack-cli-templates'
import { cliTemplatesContract, type CounterTemplateProps, type ToggleTemplateProps } from '../../core/test-support/cli-templates-contract.js'

const { Counter } = templates.counter as { Counter: Component<CounterTemplateProps> }
const { Toggle } = templates.toggle as { Toggle: Component<ToggleTemplateProps> }

cliTemplatesContract('solid', {
  counter: initial => {
    const [props, setProps] = createSignal<CounterTemplateProps>(initial)
    const container = document.createElement('div')
    document.body.append(container)
    const destroy = render(() => <Counter initial={props().initial} step={props().step} />, container)
    return { container, update: next => { setProps(next) }, flush, destroy }
  },
  toggle: initial => {
    const [props, setProps] = createSignal<ToggleTemplateProps>(initial)
    const container = document.createElement('div')
    document.body.append(container)
    const destroy = render(() => <Toggle defaultActive={props().defaultActive} onToggle={props().onToggle} />, container)
    return { container, update: next => { setProps(next) }, flush, destroy }
  },
})
