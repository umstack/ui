import { act, createElement, StrictMode, type ComponentType } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import { codeAndTextServerContract } from '../../core/test-support/code-and-text-server-contract.js'
import type { CodeAndTextKind } from '../../core/test-support/code-and-text-server-contract.js'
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

const components = {
  'json-viewer': JsonViewer, 'log-viewer': LogViewer, 'code-block': CodeBlock,
  'markdown-viewer': MarkdownViewer, 'formula-viewer': FormulaViewer, 'expandable-text': ExpandableText,
}
const element = (kind: CodeAndTextKind, props: object) => createElement(components[kind] as ComponentType, props)

codeAndTextServerContract('React', {
  renderToString: (kind, props) => renderToString(element(kind, props)),
  async hydrate(container, kind, props) {
    let root!: ReturnType<typeof hydrateRoot>
    await runAct(async () => { root = hydrateRoot(container, element(kind, props)) })
    return {
      flush: () => runAct(async () => { await Promise.resolve() }),
      destroy: () => runAct(async () => { root.unmount() }),
    }
  },
})
