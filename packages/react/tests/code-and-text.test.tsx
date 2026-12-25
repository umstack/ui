import { act, StrictMode } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import { afterEach, expect, it, vi } from 'vitest'
import { jsonViewerContract } from '../../core/test-support/json-viewer-contract.js'
import { logViewerContract } from '../../core/test-support/log-viewer-contract.js'
import { codeBlockContract } from '../../core/test-support/code-block-contract.js'
import { markdownViewerContract } from '../../core/test-support/markdown-viewer-contract.js'
import { formulaViewerContract } from '../../core/test-support/formula-viewer-contract.js'
import { expandableTextContract } from '../../core/test-support/expandable-text-contract.js'
import { JsonViewer } from '../src/json-viewer.js'
import { LogViewer } from '../src/log-viewer.js'
import { CodeBlock } from '../src/code-block.js'
import { MarkdownViewer } from '../src/markdown-viewer.js'
import { FormulaViewer } from '../src/formula-viewer.js'
import { ExpandableText } from '../src/expandable-text.js'

const testGlobal = globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }
const runAct = async (fn: () => void | Promise<void>) => {
  testGlobal.IS_REACT_ACT_ENVIRONMENT = true
  try {
    await act(fn)
  } finally {
    delete testGlobal.IS_REACT_ACT_ENVIRONMENT
  }
}

function makeHarness<P extends object>(Component: (props: P) => React.JSX.Element) {
  return async (initial: P) => {
    const container = document.createElement('div')
    document.body.append(container)
    const root = createRoot(container)
    let current = initial
    const draw = () => runAct(async () => { root.render(<StrictMode><Component {...current} /></StrictMode>) })
    await draw()
    return {
      container,
      flush: () => runAct(async () => { await Promise.resolve() }),
      update: async (next: Partial<P>) => { current = { ...current, ...next }; await draw() },
      destroy: () => runAct(async () => { root.unmount() }),
    }
  }
}

jsonViewerContract('React', makeHarness(JsonViewer))
logViewerContract('React', makeHarness(LogViewer))
codeBlockContract('React', makeHarness(CodeBlock))
markdownViewerContract('React', makeHarness(MarkdownViewer))
formulaViewerContract('React', makeHarness(FormulaViewer))
expandableTextContract('React', makeHarness(ExpandableText))

afterEach(() => document.body.replaceChildren())

it('hydrates all six code-and-text components cleanly without hydration errors', async () => {
  const tree = (
    <div>
      <JsonViewer value={{ a: 1 }} label="Payload" />
      <LogViewer entries={[{ level: 'info', message: 'Ready' }]} label="Logs" />
      <CodeBlock code="const x = 1" language="ts" label="Snippet" />
      <MarkdownViewer content="# Hello" label="Doc" />
      <FormulaViewer formula="x^2 + 1" label="Formula" />
      <ExpandableText text="Short text" maxChars={20} />
    </div>
  )
  const container = document.createElement('div')
  container.innerHTML = renderToString(tree)
  document.body.append(container)
  const error = vi.spyOn(console, 'error').mockImplementation(() => {})
  let root!: ReturnType<typeof hydrateRoot>
  await runAct(async () => { root = hydrateRoot(container, tree) })
  expect(container.querySelector('[role="tree"]')).not.toBeNull()
  expect(container.querySelector('math')).not.toBeNull()
  expect(container.querySelector('h1')!.textContent).toBe('Hello')
  expect(error).not.toHaveBeenCalled()
  error.mockRestore()
  await runAct(async () => { root.unmount() })
})
