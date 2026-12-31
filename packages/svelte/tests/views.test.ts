import '../../core/test-support/trusted-types.js'
import { resolve } from 'node:path'
import { flushSync, hydrate, mount, tick, unmount } from 'svelte'
import { createServer, type ViteDevServer } from 'vite'
import { afterAll, beforeAll } from 'vitest'
import { viewContract, type ViewComponentName } from '../../core/test-support/view-contract.js'
import { areaServerContract, type SlottedName } from '../../core/test-support/area-controls-contract.js'
import AreaHarness from './AreaControlsHarness.svelte'
import Harness from './ViewsHarness.svelte'

// Svelte compiles a component for the server separately, so the server output needs its own Vite.
let server: ViteDevServer
let render: (name: ViewComponentName, props: object) => string
let renderArea: (name: SlottedName, props: object) => string
beforeAll(async () => {
  const root = resolve(import.meta.dirname, '..')
  server = await createServer({
    root, configFile: resolve(root, 'vitest.config.ts'), logLevel: 'error', appType: 'custom',
    // Other test files run a Vite of their own at the same time.
    cacheDir: resolve(root, 'node_modules/.vite/views'),
    server: { middlewareMode: true, ws: false, watch: null }, optimizeDeps: { noDiscovery: true },
    resolve: { conditions: [] },
  })
  const svelte = await server.ssrLoadModule('svelte/server') as typeof import('svelte/server')
  const { default: Page } = await server.ssrLoadModule('/tests/ViewsHarness.svelte') as { default: typeof Harness }
  const { default: AreaPage } = await server.ssrLoadModule('/tests/AreaControlsHarness.svelte') as { default: typeof AreaHarness }
  renderArea = (name, initial) => svelte.render(AreaPage, { props: { name, initial } }).body
  render = (name, initial) => svelte.render(Page, { props: { name, initial } }).body
}, 60_000)
afterAll(() => server.close())

const flush = async () => { flushSync(); await tick(); flushSync() }
async function live(app: ReturnType<typeof Harness>) {
  await flush()
  return {
    flush,
    update: async (next: object) => { app.update(next); await flush() },
    destroy: () => unmount(app),
  }
}

viewContract('Svelte', {
  async mount(name, props) {
    const container = document.createElement('div')
    document.body.append(container)
    return { container, ...await live(mount(Harness, { target: container, props: { name, initial: props } })) }
  },
  render: (name, props) => render(name, props),
  hydrate: (container, name, props) => live(hydrate(Harness, { target: container, props: { name, initial: props } })),
})

areaServerContract('Svelte', {
  render: (name, props) => renderArea(name, props),
  async hydrate(container, name, props) {
    const app = hydrate(AreaHarness, { target: container, props: { name, initial: props } })
    return { flush, destroy: () => unmount(app) }
  },
})
