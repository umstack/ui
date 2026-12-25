import { act, StrictMode } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import { afterEach, expect, it, vi } from 'vitest'
import { diffViewerContract } from '../../core/test-support/diff-viewer-contract.js'
import { DiffViewer } from '../src/diff-viewer.js'

const testGlobal = globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }
const runAct = async (fn: () => void | Promise<void>) => {
  testGlobal.IS_REACT_ACT_ENVIRONMENT = true
  try {
    await act(fn)
  } finally {
    delete testGlobal.IS_REACT_ACT_ENVIRONMENT
  }
}

diffViewerContract('React', async initial => {
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  let current = initial
  const draw = () => runAct(async () => { root.render(<StrictMode><DiffViewer {...current} /></StrictMode>) })
  await draw()
  return {
    container,
    flush: () => runAct(async () => { await Promise.resolve() }),
    update: async next => {
      current = { ...current, ...next }
      await draw()
    },
    destroy: () => runAct(async () => { root.unmount() }),
  }
})

afterEach(() => document.body.replaceChildren())

it('hydrates the named empty region, forwards the ref and attributes, and keeps rows on an unrelated render', async () => {
  const ref = vi.fn()
  const app = (className: string) => <DiffViewer oldText="a" newText="b" label="Rules" id="rules" lang="uk" className={className} labels={{ position: () => 'x' }} ref={ref} />
  const container = document.createElement('div')
  container.innerHTML = renderToString(app('one'))
  document.body.append(container)
  const error = vi.spyOn(console, 'error').mockImplementation(() => {})
  let root!: ReturnType<typeof hydrateRoot>
  await runAct(async () => { root = hydrateRoot(container, app('one')) })
  const section = container.querySelector<HTMLElement>('#rules')!
  expect(ref).toHaveBeenCalledWith(section)
  expect(section.lang).toBe('uk')
  const table = section.querySelector('table')
  await runAct(async () => { root.render(app('two')) })
  expect(section.className).toBe('diff-viewer two')
  expect(table).not.toBeNull()
  expect(section.querySelector('table')).toBe(table)
  expect(error).not.toHaveBeenCalled()
  error.mockRestore()
  await runAct(async () => { root.unmount() })
})
