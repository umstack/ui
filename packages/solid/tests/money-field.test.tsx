import { createSignal, flush } from 'solid-js'
import { render } from '@solidjs/web'
import { moneyFieldContract } from '../../core/test-support/money-field-contract.js'
import { MoneyField } from '../src/money-field.js'

moneyFieldContract('Solid', (host, initial) => {
  const [props, setProps] = createSignal({ ...initial })
  const destroy = render(() => <form><MoneyField {...props()} /></form>, host)
  const settle = async () => {
    flush()
    await Promise.resolve()
    flush()
  }
  return {
    update: async next => {
      setProps(() => ({ ...next }))
      await settle()
    },
    flush: settle,
    destroy,
  }
})
