import { act, StrictMode, type ReactElement } from 'react'
import { createRoot } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import { expect, it, vi } from 'vitest'
import { renderOnServer } from '../../core/test-support/server-render.js'
import { editableTextContract } from '../../core/test-support/editable-text-contract.js'
import { EditableText } from '../src/editable-text.js'

const testGlobal = globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }
const runAct = async (fn: () => void | Promise<void>) => {
  testGlobal.IS_REACT_ACT_ENVIRONMENT = true
  try { await act(fn) } finally { delete testGlobal.IS_REACT_ACT_ENVIRONMENT }
}

function makeMount<P extends object>(render: (props: P) => ReactElement) {
  return async (initial: P, parent: HTMLElement = document.body) => {
    const container = document.createElement('div')
    parent.append(container)
    const root = createRoot(container)
    let current = initial
    const draw = () => runAct(async () => { root.render(<StrictMode>{render(current)}</StrictMode>) })
    await draw()
    return {
      container,
      flush: () => runAct(async () => { await Promise.resolve() }),
      update: async (next: Partial<P>) => { current = { ...current, ...next }; await draw() },
      destroy: () => runAct(async () => { root.unmount() }),
    }
  }
}

editableTextContract('React', makeMount(props => <EditableText {...props} />))

it('sends an open input from a server with names that React knows', async () => {
  const complaints = vi.spyOn(console, 'error').mockImplementation(() => {})
  const html = await renderOnServer(() => renderToString(<EditableText aria-label="Course" editing defaultValue="Algebra" maxLength={40} />))
  expect(html).toContain('maxLength="40"')
  expect(complaints).not.toHaveBeenCalled()
  complaints.mockRestore()
})
