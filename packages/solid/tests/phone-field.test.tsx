import { createSignal, flush } from 'solid-js'
import { render } from '@solidjs/web'
import { phoneFieldContract } from '../../core/test-support/phone-field-contract.js'
import { PhoneField } from '../src/phone-field.js'

phoneFieldContract('Solid', (host, initial) => {
  const [props, setProps] = createSignal({ ...initial })
  const destroy = render(() => <form><PhoneField {...props()} /></form>, host)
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
