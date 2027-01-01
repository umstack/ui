import { resolve } from 'node:path'
import { svelte } from '@sveltejs/vite-plugin-svelte'
import { flushSync, hydrate, mount, tick, unmount } from 'svelte'
import { createServer, type ViteDevServer } from 'vite'
import { afterAll, beforeAll } from 'vitest'
import { datePickerContract } from '../../core/test-support/date-picker-contract.js'
import Harness from './DateFieldsHarness.svelte'

let server: ViteDevServer
let render: typeof import('svelte/server').render
let ServerHarness: typeof Harness
beforeAll(async () => {
  server = await createServer({
    root: resolve(import.meta.dirname, '..'),
    // Test files run at the same time: a shared cache folder would be rewritten while another server reads it.
    cacheDir: resolve(import.meta.dirname, '../node_modules/.vite/date-picker'),
    configFile: false,
    logLevel: 'error',
    plugins: [svelte({ configFile: false })],
    resolve: {
      alias: [
        { find: /^@umstack\/core\/css\/(.+)$/, replacement: resolve(import.meta.dirname, '../../core/src/css/$1.css') },
        { find: /^@umstack\/core$/, replacement: resolve(import.meta.dirname, '../../core/src/index.ts') },
      ],
    },
    server: { middlewareMode: true, hmr: false, ws: false, watch: null },
    optimizeDeps: { noDiscovery: true },
  })
  // Compiled here, because a busy computer can need longer than one test may take.
  ;({ render } = await server.ssrLoadModule('svelte/server') as typeof import('svelte/server'))
  ServerHarness = (await server.ssrLoadModule('/tests/DateFieldsHarness.svelte')).default as typeof Harness
}, 60_000)
afterAll(() => server.close())

const flush = async () => {
  flushSync()
  await tick()
  flushSync()
}

datePickerContract('Svelte', (host, initial) => {
  const app = mount(Harness, { target: host, props: { kind: 'date-picker', initial } })
  return {
    update: async next => { app.update(next); await flush() },
    flush,
    destroy: () => unmount(app),
  }
}, {
  render: initial => render(ServerHarness, { props: { kind: 'date-picker', initial } }).body,
  async hydrate(host, initial) {
    const app = hydrate(Harness, { target: host, props: { kind: 'date-picker', initial } })
    await flush()
    return { destroy: () => unmount(app) }
  },
})
