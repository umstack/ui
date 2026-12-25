import { createSignal, flush } from 'solid-js'
import { render } from '@solidjs/web'
import { colorPickerContract } from '../../core/test-support/color-picker-contract.js'
import { ColorPicker } from '../src/color-picker.js'

colorPickerContract('Solid', (host, initial) => {
  const [props, setProps] = createSignal({ ...initial })
  const destroy = render(() => <form><ColorPicker {...props()} /></form>, host)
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
