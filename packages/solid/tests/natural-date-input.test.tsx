import { createSignal, flush } from 'solid-js'
import { render } from '@solidjs/web'
import { naturalDateInputContract } from '../../core/test-support/natural-date-input-contract.js'
import { NaturalDateInput } from '../src/natural-date-input.js'

naturalDateInputContract('Solid', (host, initial) => {
  const [props, setProps] = createSignal({ ...initial })
  const destroy = render(() => <form><NaturalDateInput {...props()} /></form>, host)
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
