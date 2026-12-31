import { resolve } from 'node:path'
import { svelte } from '@sveltejs/vite-plugin-svelte'
import { flushSync, hydrate, unmount, type Component } from 'svelte'
import { createServer, type ViteDevServer } from 'vite'
import { afterAll, beforeAll } from 'vitest'
import { scheduleServerContract } from '../../core/test-support/schedule-server-contract.js'
import * as schedules from './schedules-server.js'

let server: ViteDevServer
let render: typeof import('svelte/server').render
let compiled: Record<string, Component>
beforeAll(async () => {
  server = await createServer({
    root: resolve(import.meta.dirname, '..'),
    // Test files run at the same time: a shared cache folder would be rewritten while another server reads it.
    cacheDir: resolve(import.meta.dirname, '../node_modules/.vite/schedules'),
    // Servers of other test files run at the same time, and a shared cache makes them reload each other.
    cacheDir: resolve(import.meta.dirname, '../node_modules/.vite/schedules-server'),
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
    // Test files run at the same time, and a shared folder would be rewritten under another server.
    cacheDir: resolve(import.meta.dirname, '../node_modules/.vite/server-schedules'),
  })
  // Compiled here, because a busy computer can need longer than one test may take.
  ;({ render } = await server.ssrLoadModule('svelte/server') as typeof import('svelte/server'))
  compiled = await server.ssrLoadModule('/tests/schedules-server.ts') as Record<string, Component>
}, 60_000)
afterAll(() => server.close())

scheduleServerContract(
  'Svelte',
  async (name, props) => render(compiled[name]!, { props }).body,
  async (name, props, container) => {
    const app = hydrate(schedules[name] as Component, { target: container, props })
    flushSync()
    return () => unmount(app)
  },
)
