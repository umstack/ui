import { resolve } from 'node:path'
import { flushSync, hydrate, mount, tick, unmount } from 'svelte'
import { createServer } from 'vite'
import type { ViteDevServer } from 'vite'
import { afterAll, beforeAll } from 'vitest'
import { codeAndTextServerContract } from '../../core/test-support/code-and-text-server-contract.js'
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

// Svelte compiles a component for the server separately, so the server output needs its own Vite.
let server: ViteDevServer
let renderPage: (kind: string, props: object) => string
beforeAll(async () => {
  const root = resolve(import.meta.dirname, '..')
  server = await createServer({
    // Servers of other test files run at the same time, and a shared cache makes them reload each other.
    cacheDir: resolve(root, 'node_modules/.vite/code-and-text'),
    root, configFile: resolve(root, 'vitest.config.ts'), logLevel: 'error', appType: 'custom',
    // Test files run at the same time: a shared cache folder would be rewritten while another server reads it.
    cacheDir: resolve(root, 'node_modules/.vite/code-and-text'),
    server: { middlewareMode: true, ws: false, watch: null }, optimizeDeps: { noDiscovery: true },
    // Test files run at the same time, and a shared folder would be rewritten under another server.
    cacheDir: resolve(import.meta.dirname, '../node_modules/.vite/server-code-and-text'),
    resolve: { conditions: [] },
  })
  const { render } = await server.ssrLoadModule('svelte/server')
  const { default: Page } = await server.ssrLoadModule('/tests/CodeAndTextHarness.svelte')
  renderPage = (kind, props) => (render(Page, { props: { kind, initial: props } }) as { body: string }).body
}, 60_000)
afterAll(() => server.close())

codeAndTextServerContract('Svelte', {
  renderToString: (kind, props) => renderPage(kind, props),
  async hydrate(container, kind, props) {
    const app = hydrate(Harness, { target: container, props: { kind, initial: props as Record<string, unknown> } })
    const flush = async () => { flushSync(); await tick(); flushSync() }
    return { flush, destroy: () => unmount(app) }
  },
})
