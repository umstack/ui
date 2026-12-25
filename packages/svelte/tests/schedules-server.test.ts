import { resolve } from 'node:path'
import { svelte } from '@sveltejs/vite-plugin-svelte'
import { flushSync, hydrate, unmount, type Component } from 'svelte'
import { createServer, type ViteDevServer } from 'vite'
import { afterAll, beforeAll } from 'vitest'
import { scheduleServerContract } from '../../core/test-support/schedule-server-contract.js'
import * as schedules from './schedules-server.js'

let server: ViteDevServer
beforeAll(async () => {
  server = await createServer({
    root: resolve(import.meta.dirname, '..'),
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
})
afterAll(() => server.close())

scheduleServerContract(
  'Svelte',
  async (name, props) => {
    const { render } = await server.ssrLoadModule('svelte/server') as typeof import('svelte/server')
    const compiled = await server.ssrLoadModule('/tests/schedules-server.ts') as Record<string, Component>
    return render(compiled[name]!, { props }).body
  },
  async (name, props, container) => {
    const app = hydrate(schedules[name] as Component, { target: container, props })
    flushSync()
    return () => unmount(app)
  },
)
