import { createRoot } from '@remix-run/component'
import { commandPaletteContract } from '../../../core/test-support/command-palette-contract.js'
import type { CommandPaletteContractProps } from '../../../core/test-support/command-palette-contract.js'
import { CommandPalette } from '../command-palette.js'

commandPaletteContract('Remix', (host, initial) => {
  const root = createRoot(host)
  const update = (props: CommandPaletteContractProps) => {
    root.render(<CommandPalette {...props} />)
    root.flush()
  }
  update(initial)
  return {
    update,
    flush: async () => {
      root.flush()
      await Promise.resolve()
      root.flush()
    },
    destroy: () => root.dispose(),
  }
})
