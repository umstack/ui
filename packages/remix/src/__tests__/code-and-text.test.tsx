import { createElement, createRoot } from '@remix-run/component'
import { renderToString } from '@remix-run/component/server'
import type { RemixNode } from '@remix-run/component'
import { codeAndTextServerContract } from '../../../core/test-support/code-and-text-server-contract.js'
import type { CodeAndTextKind } from '../../../core/test-support/code-and-text-server-contract.js'
import { jsonViewerContract } from '../../../core/test-support/json-viewer-contract.js'
import { logViewerContract } from '../../../core/test-support/log-viewer-contract.js'
import { codeBlockContract } from '../../../core/test-support/code-block-contract.js'
import { markdownViewerContract } from '../../../core/test-support/markdown-viewer-contract.js'
import { formulaViewerContract } from '../../../core/test-support/formula-viewer-contract.js'
import { expandableTextContract } from '../../../core/test-support/expandable-text-contract.js'
import { JsonViewer } from '../json-viewer.js'
import { LogViewer } from '../log-viewer.js'
import { CodeBlock } from '../code-block.js'
import { MarkdownViewer } from '../markdown-viewer.js'
import { FormulaViewer } from '../formula-viewer.js'
import { ExpandableText } from '../expandable-text.js'

function makeHarness<P extends object>(renderNode: (props: P) => RemixNode) {
  return async (initial: P) => {
    const container = document.createElement('div')
    document.body.append(container)
    const root = createRoot(container)
    let current = initial
    const draw = () => {
      root.render(renderNode(current))
      root.flush()
    }
    const flush = async () => { await Promise.resolve(); root.flush(); await Promise.resolve() }
    draw()
    return {
      container,
      flush,
      destroy: () => root.dispose(),
      async update(next: Partial<P>) {
        current = { ...current, ...next }
        draw()
        await flush()
      },
    }
  }
}

jsonViewerContract('Remix', makeHarness(props => <JsonViewer {...props} />))
logViewerContract('Remix', makeHarness(props => <LogViewer {...props} />))
codeBlockContract('Remix', makeHarness(props => <CodeBlock {...props} />))
markdownViewerContract('Remix', makeHarness(props => <MarkdownViewer {...props} />))
formulaViewerContract('Remix', makeHarness(props => <FormulaViewer {...props} />))
expandableTextContract('Remix', makeHarness(props => <ExpandableText {...props} />))

const components = {
  'json-viewer': JsonViewer, 'log-viewer': LogViewer, 'code-block': CodeBlock,
  'markdown-viewer': MarkdownViewer, 'formula-viewer': FormulaViewer, 'expandable-text': ExpandableText,
}
const node = (kind: CodeAndTextKind, props: object) => createElement(components[kind] as typeof JsonViewer, props)

codeAndTextServerContract('Remix', {
  changesIds: true,
  renderToString: (kind, props) => renderToString(node(kind, props)),
  async hydrate(container, kind, props) {
    const root = createRoot(container)
    root.render(node(kind, props))
    root.flush()
    return { flush: async () => { await Promise.resolve(); root.flush(); await Promise.resolve() }, destroy: () => root.dispose() }
  },
})
