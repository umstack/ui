import { createApp, createSSRApp, h, nextTick, shallowReactive, type Component } from 'vue'
import { renderToString } from 'vue/server-renderer'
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

function makeHarness<P extends object>(Comp: Component) {
  return async (initial: P) => {
    const container = document.createElement('div')
    document.body.append(container)
    const state = shallowReactive({ ...initial })
    const app = createApp({ render: () => h(Comp, { ...state }) })
    app.mount(container)
    const flush = async () => { await nextTick(); await nextTick() }
    await flush()
    return {
      container,
      flush,
      destroy: () => app.unmount(),
      async update(next: Partial<P>) {
        Object.assign(state, next)
        await flush()
      },
    }
  }
}

jsonViewerContract('Vue', makeHarness(JsonViewer))
logViewerContract('Vue', makeHarness(LogViewer))
codeBlockContract('Vue', makeHarness(CodeBlock))
markdownViewerContract('Vue', makeHarness(MarkdownViewer))
formulaViewerContract('Vue', makeHarness(FormulaViewer))
expandableTextContract('Vue', makeHarness(ExpandableText))

const components: Record<CodeAndTextKind, Component> = {
  'json-viewer': JsonViewer, 'log-viewer': LogViewer, 'code-block': CodeBlock,
  'markdown-viewer': MarkdownViewer, 'formula-viewer': FormulaViewer, 'expandable-text': ExpandableText,
}
const ssrApp = (kind: CodeAndTextKind, props: object) => createSSRApp({ render: () => h(components[kind], props) })

codeAndTextServerContract('Vue', {
  renderToString: (kind, props) => renderToString(ssrApp(kind, props)),
  async hydrate(container, kind, props) {
    const app = ssrApp(kind, props)
    app.mount(container)
    return { flush: async () => { await nextTick(); await nextTick() }, destroy: () => app.unmount() }
  },
})
