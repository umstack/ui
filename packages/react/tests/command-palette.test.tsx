import { StrictMode, act } from 'react'
import { createRoot } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import { expect, it } from 'vitest'
import { commandPaletteContract } from '../../core/test-support/command-palette-contract.js'
import type { CommandPaletteContractProps } from '../../core/test-support/command-palette-contract.js'
import { CommandPalette } from '../src/command-palette.js'

commandPaletteContract('React', async (host, initial) => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
  const root = createRoot(host)
  const update = (props: CommandPaletteContractProps) =>
    act(async () => root.render(<StrictMode><CommandPalette {...props} /></StrictMode>))
  await update(initial)
  return { update, flush: () => act(async () => {}), destroy: () => act(async () => root.unmount()) }
})

it('renders a closed palette without commands on the server', () => {
  const html = renderToString(<CommandPalette items={[{ value: 'a', label: 'One', shortcut: 'mod+a' }]} />)
  expect(html).toContain('role="combobox"')
  expect(html).not.toContain('role="option"')
})
