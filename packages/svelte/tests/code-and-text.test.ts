import { flushSync, mount, tick, unmount } from 'svelte'
import { jsonViewerContract } from '../../core/test-support/json-viewer-contract.js'
import { logViewerContract } from '../../core/test-support/log-viewer-contract.js'
import { codeBlockContract } from '../../core/test-support/code-block-contract.js'
import { markdownViewerContract } from '../../core/test-support/markdown-viewer-contract.js'
import { formulaViewerContract } from '../../core/test-support/formula-viewer-contract.js'
import { expandableTextContract } from '../../core/test-support/expandable-text-contract.js'
import Harness from './CodeAndTextHarness.svelte'

type Kind = 'json-viewer' | 'log-viewer' | 'code-block' | 'markdown-viewer' | 'formula-viewer' | 'expandable-text'

function makeHarness<P extends object>(kind: Kind) {
  return async (initial: P) => {
    const container = document.createElement('div')
    document.body.append(container)
    const app = mount(Harness, { target: container, props: { kind, initial: initial as Record<string, unknown> } })
    const flush = async () => { flushSync(); await tick(); flushSync() }
    await flush()
    return {
      container,
      flush,
      destroy: () => unmount(app),
      async update(next: Partial<P>) {
        app.update(next as Record<string, unknown>)
        await flush()
      },
    }
  }
}

jsonViewerContract('Svelte', makeHarness('json-viewer'))
logViewerContract('Svelte', makeHarness('log-viewer'))
codeBlockContract('Svelte', makeHarness('code-block'))
markdownViewerContract('Svelte', makeHarness('markdown-viewer'))
formulaViewerContract('Svelte', makeHarness('formula-viewer'))
expandableTextContract('Svelte', makeHarness('expandable-text'))
