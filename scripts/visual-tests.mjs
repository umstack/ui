#!/usr/bin/env node
/**
 * Builds the scene page and compares its screenshots with e2e/visual/baselines in a pinned Linux container.
 *
 *   pnpm test:visual                    compare
 *   pnpm test:visual --update           write new and changed images, then compare
 *   pnpm test:visual --a11y             compare forced-colors and reduced-motion screenshots
 *   pnpm test:visual --no-build ...     reuse the last built page
 *
 * Other arguments go to `playwright test`, for example `-g button`.
 */
import { spawnSync } from 'node:child_process'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
const { version } = createRequire(import.meta.url)('@playwright/test/package.json')
const image = `mcr.microsoft.com/playwright:v${version}-noble`
const packages = ['core', 'react', 'web', 'angular']

function run(command, args) {
  const { status, error } = spawnSync(command, args, { cwd: root, stdio: 'inherit' })
  if (error) console.error(`Could not run ${command}: ${error.message}`)
  if (status !== 0) process.exit(status ?? 1)
}

const args = process.argv.slice(2)
const take = flag => {
  const index = args.indexOf(flag)
  if (index >= 0) args.splice(index, 1)
  return index >= 0
}
const update = take('--update')
const a11y = take('--a11y')
const configFile = a11y ? 'playwright.visual-a11y.config.ts' : 'playwright.visual.config.ts'
if (!take('--no-build')) {
  run('pnpm', [...packages.flatMap(name => ['--filter', `@umstack/${name}`]), 'build'])
  run('pnpm', ['--filter', 'playground', 'exec', 'vite', 'build', '--config', 'visual/vite.config.ts'])
}

// Apple's `container` on a Mac, Docker elsewhere. Both run the arm64 image: x64 draws text slightly differently.
// The host's node_modules works inside, because Playwright's test runner has no native code.
const mac = process.platform === 'darwin'
if (mac) run('container', ['system', 'start'])
const playwright = extra => run(mac ? 'container' : 'docker', [
  'run', '--rm', '--init',
  ...(mac ? ['--arch', 'arm64', '--cpus', '4', '--memory', '4G', '--shm-size', '1G'] : ['--platform', 'linux/arm64', '--ipc=host']),
  '--volume', `${root}:/work`, '--workdir', '/work',
  '--env', 'UMSTACK_VISUAL_CONTAINER=1',
  ...(process.env.CI ? ['--env', 'CI=1'] : []),
  image,
  'node', 'node_modules/@playwright/test/cli.js', 'test', `--config=${configFile}`, ...extra, ...args,
])

if (update) playwright(['--update-snapshots=changed'])
playwright([])
