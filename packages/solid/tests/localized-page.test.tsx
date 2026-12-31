import { resolve } from 'node:path'
import solid from '@solidjs/vite-plugin'
import { render } from '@solidjs/web'
import type { I18nConfig } from '@umstack/core'
import { createSignal, flush as flushSolid } from 'solid-js'
import { createServer, type ViteDevServer } from 'vite'
import { afterAll, beforeAll } from 'vitest'
import { localizedPage, localizedPageContract } from '../../core/test-support/localized-page-contract.js'
import { LocalizedPage } from './localized-page-view.jsx'

let server: ViteDevServer
let renderPage: typeof import('./localized-page-view.jsx').renderPage
beforeAll(async () => {
  const core = resolve(import.meta.dirname, '../../core/src')
  server = await createServer({
    root: resolve(import.meta.dirname, '..'),
    configFile: false,
    logLevel: 'error',
    plugins: [solid({ ssr: true })],
    resolve: { alias: [
      { find: /^@umstack\/core\/css\/(.+)$/, replacement: `${core}/css/$1.css` },
      { find: /^@umstack\/core$/, replacement: `${core}/index.ts` },
    ] },
    server: { middlewareMode: true, hmr: false, ws: false, watch: null },
    optimizeDeps: { noDiscovery: true },
  })
  // Compiled here, because a busy computer can need longer than one test may take.
  ;({ renderPage } = await server.ssrLoadModule('/tests/localized-page-view.tsx') as typeof import('./localized-page-view.jsx'))
}, 60_000)
afterAll(() => server.close())

// The browser build of this suite is not compiled for hydration, so only the markup of the server is checked.
localizedPageContract('Solid', {
  mount(host, initial) {
    const [config, setConfig] = createSignal<{ value: I18nConfig }>({ value: initial })
    const destroy = render(() => <LocalizedPage page={localizedPage} config={config().value} />, host)
    const flush = async () => { flushSolid(); await Promise.resolve(); flushSolid(); await Promise.resolve() }
    return {
      flush,
      destroy,
      async update(next) { setConfig({ value: next }); await flush() },
    }
  },
  renderServer: config => renderPage(localizedPage, config),
  emptyViewOnServer: true,
})
