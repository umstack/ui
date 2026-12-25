import { resolve } from 'node:path'
import { svelte } from '@sveltejs/vite-plugin-svelte'
import type { I18nConfig } from '@umstack/core'
import { flushSync, hydrate, mount, tick, unmount } from 'svelte'
import { createServer, type ViteDevServer } from 'vite'
import { afterAll, beforeAll } from 'vitest'
import { localizedPage, localizedPageContract } from '../../core/test-support/localized-page-contract.js'
import LocalizedPage from './LocalizedPage.svelte'

// This suite compiles components for the browser, so a second Vite compiles the same page for a server.
let server: ViteDevServer
let renderServer: (config: I18nConfig) => string
beforeAll(async () => {
  const core = resolve(import.meta.dirname, '../../core/src')
  server = await createServer({
    root: resolve(import.meta.dirname, '..'),
    configFile: false,
    logLevel: 'error',
    plugins: [svelte({ configFile: false })],
    resolve: { alias: [
      { find: /^@umstack\/core\/css\/(.+)$/, replacement: `${core}/css/$1.css` },
      { find: /^@umstack\/core$/, replacement: `${core}/index.ts` },
    ] },
    server: { middlewareMode: true, hmr: false, ws: false, watch: null },
    optimizeDeps: { noDiscovery: true },
  })
  const { render } = await server.ssrLoadModule('svelte/server') as typeof import('svelte/server')
  const { default: ServerPage } = await server.ssrLoadModule('/tests/LocalizedPage.svelte') as { default: typeof LocalizedPage }
  renderServer = initial => render(ServerPage, { props: { page: localizedPage, initial } }).body
  // Compiling takes seconds on a busy machine, so it has its own limit and does not count for a test.
}, 60_000)
afterAll(() => server.close())

const start = (create: typeof mount) => (host: HTMLElement, initial: I18nConfig) => {
  const app = create(LocalizedPage, { target: host, props: { page: localizedPage, initial } })
  const flush = async () => { flushSync(); await tick(); flushSync() }
  return {
    flush,
    destroy: () => unmount(app),
    async update(next: I18nConfig) { app.update(next); await flush() },
  }
}

localizedPageContract('Svelte', {
  mount: start(mount),
  renderServer: config => renderServer(config),
  hydrate: start(hydrate as typeof mount),
})
