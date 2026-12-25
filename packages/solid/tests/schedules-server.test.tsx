import { resolve } from 'node:path'
import solid from '@solidjs/vite-plugin'
import { createServer, type ViteDevServer } from 'vite'
import { afterAll, beforeAll } from 'vitest'
import { scheduleServerContract } from '../../core/test-support/schedule-server-contract.js'

let server: ViteDevServer
let renderSchedule: typeof import('./schedules-server.jsx').renderSchedule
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
  // Compiled here, because a busy computer can need longer than one test may take.
  ;({ renderSchedule } = await server.ssrLoadModule('/tests/schedules-server.tsx') as typeof import('./schedules-server.jsx'))
}, 60_000)
afterAll(() => server.close())

scheduleServerContract('Solid', async (name, props) => renderSchedule(name, props))
