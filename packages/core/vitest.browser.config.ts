import { resolve } from 'node:path'
import { playwright } from '@vitest/browser-playwright'
import { defineConfig, type UserConfig } from 'vitest/config'

// Behavior that jsdom cannot prove, in a real browser: `pnpm test:browser`. `pnpm test` never starts it.
// Every project reuses the compiler and aliases of its package, so there is no second setup to keep in step.
// Not with `extends`: it would add the jsdom tests of the package to `include`.
const adapters = ['web', 'react', 'vue', 'svelte', 'solid', 'remix', 'angular']
const browsers = (process.env.UMSTACK_BROWSERS ?? 'chromium').split(',') as ('chromium' | 'firefox' | 'webkit')[]

const projects = await Promise.all(adapters.map(async name => {
  const root = resolve(import.meta.dirname, '..', name)
  const { default: config } = await import(resolve(root, 'vitest.config.ts')) as { default: UserConfig }
  return {
    ...config,
    root,
    // The examples are virtual modules, which Vite does not scan. A package found late reloads the running test.
    optimizeDeps: {
      entries: ['src/index.ts', '**/*.browser.{ts,tsx}'],
      include: name === 'angular' ? ['@angular/common', '@umstack/core > @internationalized/date'] : [],
    },
    test: {
      name,
      include: ['tests/**/*.browser.{ts,tsx}', 'src/__tests__/**/*.browser.{ts,tsx}'],
      browser: {
        enabled: true,
        headless: true,
        screenshotFailures: false,
        provider: playwright(),
        instances: browsers.map(browser => ({ browser })),
      },
    },
  }
}))

export default defineConfig({ test: { maxWorkers: 2, projects } })
