import '../../core/test-support/trusted-types.js'
import { resolve } from 'node:path'
import solid from '@solidjs/vite-plugin'
import { render, type JSX } from '@solidjs/web'
import { createSignal, flush as flushSolid } from 'solid-js'
import { createServer, type ViteDevServer } from 'vite'
import { afterAll, beforeAll } from 'vitest'
import { viewContract } from '../../core/test-support/view-contract.js'
import { areaServerContract } from '../../core/test-support/area-controls-contract.js'
import * as views from './views.js'

let server: ViteDevServer
let renderViewComponent: typeof import('./views-server.jsx').renderViewComponent
let renderSlotted: typeof import('./views-server.jsx').renderSlotted
beforeAll(async () => {
  server = await createServer({
    root: resolve(import.meta.dirname, '..'),
    configFile: false,
    logLevel: 'error',
    plugins: [solid({ ssr: true })],
    resolve: {
      alias: [
        { find: /^@umstack\/core\/css\/(.+)$/, replacement: resolve(import.meta.dirname, '../../core/src/css/$1.css') },
        { find: /^@umstack\/core$/, replacement: resolve(import.meta.dirname, '../../core/src/index.ts') },
      ],
    },
    server: { middlewareMode: true, hmr: false, ws: false, watch: null },
    optimizeDeps: { noDiscovery: true },
  })
  ;({ renderViewComponent, renderSlotted } = await server.ssrLoadModule('/tests/views-server.tsx') as typeof import('./views-server.jsx'))
}, 60_000)
afterAll(() => server.close())

const flush = async () => { flushSolid(); await Promise.resolve(); await Promise.resolve() }

viewContract('Solid', {
  async mount(name, initial) {
    const container = document.createElement('div')
    document.body.append(container)
    const View = views[name] as (props: object) => JSX.Element
    const [props, setProps] = createSignal<object>(() => initial)
    const destroy = render(() => <View {...props()} />, container)
    await flush()
    return {
      container,
      flush,
      destroy,
      update: async next => { setProps(previous => ({ ...previous, ...next })); await flush() },
    }
  },
  render: (name, props) => renderViewComponent(name, props),
})

areaServerContract('Solid', { render: (name, props) => renderSlotted(name, props) })
