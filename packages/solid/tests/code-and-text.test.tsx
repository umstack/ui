import { createSignal, flush as flushSolid } from 'solid-js'
import { render, type JSX } from '@solidjs/web'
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

function makeHarness<P extends object>(renderNode: (props: () => P) => JSX.Element) {
  return async (initial: P) => {
    const container = document.createElement('div')
    document.body.append(container)
    const [props, setProps] = createSignal<P>(() => initial)
    const destroy = render(() => renderNode(props), container)
    const flush = async () => { flushSolid(); await Promise.resolve(); await Promise.resolve() }
    await flush()
    return {
      container,
      flush,
      destroy,
      async update(next: Partial<P>) {
        setProps(previous => ({ ...previous, ...next }))
        await flush()
      },
    }
  }
}

jsonViewerContract('Solid', makeHarness(props => <JsonViewer {...props()} />))
logViewerContract('Solid', makeHarness(props => <LogViewer {...props()} />))
codeBlockContract('Solid', makeHarness(props => <CodeBlock {...props()} />))
markdownViewerContract('Solid', makeHarness(props => <MarkdownViewer {...props()} />))
formulaViewerContract('Solid', makeHarness(props => <FormulaViewer {...props()} />))
expandableTextContract('Solid', makeHarness(props => <ExpandableText {...props()} />))
