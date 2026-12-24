import { resolve } from 'node:path'

const root = resolve(import.meta.dirname, '../..')

export default {
  oxc: { jsxImportSource: '@remix-run/component' },
  resolve: {
    alias: [
      { find: /^@umstack\/core\/css\/(.+)$/, replacement: resolve(root, 'packages/core/src/css/$1.css') },
      { find: '@umstack/core/css', replacement: resolve(root, 'packages/core/src/css/index.css') },
      { find: /^@umstack\/core$/, replacement: resolve(root, 'packages/core/src/index.ts') },
      { find: /^@umstack\/web$/, replacement: resolve(root, 'packages/web/src/index.ts') },
      { find: /^@umstack\/remix$/, replacement: resolve(root, 'packages/remix/src/index.ts') },
      { find: '@remix-run/component/jsx-runtime', replacement: resolve(root, 'packages/remix/node_modules/@remix-run/component/dist/jsx-runtime.js') },
      { find: '@remix-run/component/jsx-dev-runtime', replacement: resolve(root, 'packages/remix/node_modules/@remix-run/component/dist/jsx-runtime.js') },
      { find: '@remix-run/component', replacement: resolve(root, 'packages/remix/node_modules/@remix-run/component/dist/index.js') },
      { find: '@internationalized/date', replacement: resolve(root, 'packages/core/node_modules/@internationalized/date/dist/index.mjs') },
    ],
  },
  test: {
    environment: 'jsdom',
    setupFiles: [resolve(root, 'packages/remix/src/__tests__/setup.ts')],
    include: [resolve(import.meta.dirname, 'perf.bench.tsx')],
    testTimeout: 60000,
  },
}
