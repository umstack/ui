import { flushSync, mount as mountComponent, unmount, type Component } from 'svelte'
import templates from 'virtual:umstack-cli-templates'
import { cliTemplatesContract } from '../../core/test-support/cli-templates-contract.js'
import CliTemplateHarness from './CliTemplateHarness.svelte'

type Template = Component<Record<string, unknown>>
const { default: Counter } = templates.counter as { default: Template }
const { default: Toggle } = templates.toggle as { default: Template }

function mount<Props extends object>(Template: Template) {
  return (initial: Props) => {
    const container = document.createElement('div')
    document.body.append(container)
    const app = mountComponent(CliTemplateHarness, { target: container, props: { Template, initial } })
    return { container, update: (next: Props) => app.update(next), flush: () => flushSync(), destroy: () => unmount(app) }
  }
}

cliTemplatesContract('svelte', { counter: mount(Counter), toggle: mount(Toggle) })
