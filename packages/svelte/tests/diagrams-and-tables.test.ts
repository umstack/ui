import { resolve } from 'node:path'
import { svelte } from '@sveltejs/vite-plugin-svelte'
import { flushSync, hydrate, mount, tick, unmount } from 'svelte'
import { createServer, type ViteDevServer } from 'vite'
import { afterAll, beforeAll } from 'vitest'
import { orgChartContract } from '../../core/test-support/org-chart-contract.js'
import { flowDiagramContract } from '../../core/test-support/flow-diagram-contract.js'
import { comparisonTableContract } from '../../core/test-support/comparison-table-contract.js'
import { pivotTableContract } from '../../core/test-support/pivot-table-contract.js'
import { commentThreadContract } from '../../core/test-support/comment-thread-contract.js'
import { activityFeedContract } from '../../core/test-support/activity-feed-contract.js'
import { seatMapContract } from '../../core/test-support/seat-map-contract.js'
import { serverPage, serverViewContract } from '../../core/test-support/server-view-contract.js'
import Harness from './DiagramsTablesHarness.svelte'
import Page from './DiagramsTablesPage.svelte'

function makeMount<P extends object>(kind: 'org-chart' | 'flow-diagram' | 'comparison-table' | 'pivot-table' | 'comment-thread' | 'activity-feed' | 'seat-map') {
  return async (initial: P) => {
    const container = document.createElement('div')
    document.body.append(container)
    const app = mount(Harness, { target: container, props: { kind, initial } })
    const flush = async () => { flushSync(); await tick(); flushSync() }
    await flush()
    return {
      container,
      flush,
      destroy: () => unmount(app),
      async update(next: Partial<P>) { app.update(next as Record<string, unknown>); await flush() },
    }
  }
}

orgChartContract('Svelte', makeMount('org-chart'))
flowDiagramContract('Svelte', makeMount('flow-diagram'))
comparisonTableContract('Svelte', makeMount('comparison-table'))
pivotTableContract('Svelte', makeMount('pivot-table'))
commentThreadContract('Svelte', makeMount('comment-thread'))
activityFeedContract('Svelte', makeMount('activity-feed'))
seatMapContract('Svelte', makeMount('seat-map'))

// This suite compiles components for the browser, so a second Vite compiles the same page for a server.
let vite: ViteDevServer
let renderOnServer: () => string
beforeAll(async () => {
  const core = resolve(import.meta.dirname, '../../core/src')
  vite = await createServer({
    // Servers of other test files run at the same time, and a shared cache makes them reload each other.
    cacheDir: resolve(import.meta.dirname, '../node_modules/.vite/diagrams-and-tables'),
    configFile: false,
    root: resolve(import.meta.dirname, '..'),
    // Test files run at the same time: a shared cache folder would be rewritten while another server reads it.
    cacheDir: resolve(import.meta.dirname, '../node_modules/.vite/diagrams-and-tables'),
    logLevel: 'error',
    appType: 'custom',
    server: { middlewareMode: true, hmr: false, watch: null, ws: false },
    optimizeDeps: { noDiscovery: true },
    // Test files run at the same time, and a shared folder would be rewritten under another server.
    cacheDir: resolve(import.meta.dirname, '../node_modules/.vite/server-diagrams'),
    plugins: [svelte({ configFile: false })],
    resolve: { alias: [
      { find: /^@umstack\/core\/css\/(.+)$/, replacement: `${core}/css/$1.css` },
      { find: /^@umstack\/core$/, replacement: `${core}/index.ts` },
    ] },
  })
  const { render } = await vite.ssrLoadModule('svelte/server')
  const { default: ServerPage } = await vite.ssrLoadModule('/tests/DiagramsTablesPage.svelte')
  renderOnServer = () => render(ServerPage, { props: { page: serverPage } }).body
  // Compiling takes seconds on a busy machine, so it has its own limit and does not count for a test.
}, 60_000)
afterAll(() => vite.close())
serverViewContract('Svelte', {
  render: () => renderOnServer(),
  async hydrate(container) {
    const app = hydrate(Page, { target: container, props: { page: serverPage } })
    flushSync()
    await tick()
    return { destroy: () => unmount(app) }
  },
})
