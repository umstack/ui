import { createSignal, flush } from 'solid-js'
import { render } from '@solidjs/web'
import { commandPaletteContract } from '../../core/test-support/command-palette-contract.js'
import { CommandPalette } from '../src/command-palette.js'

commandPaletteContract('Solid', (host, initial) => {
  const [props, setProps] = createSignal(initial)
  const destroy = render(() => <CommandPalette {...props()} />, host)
  return {
    update: next => {
      setProps(() => next)
      flush()
    },
    flush: async () => {
      flush()
      await Promise.resolve()
      flush()
    },
    destroy,
  }
})
