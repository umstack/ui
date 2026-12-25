/**
 * Builds the applications in examples/ with their real frameworks.
 *
 * Every example is copied to a temporary folder, gets the packed local `@umstack/*` packages plus its
 * framework from the npm registry, runs its production build, and is then started and requested over HTTP.
 * Needs network access and takes minutes, so it is not part of `pnpm test`; `pnpm check:examples` is the
 * quick source check.
 *
 *   node scripts/build-examples.mjs [names...] [--keep]
 */
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { closeSync, openSync } from 'node:fs'
import { cp, mkdir, mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { createServer } from 'node:net'
import { tmpdir } from 'node:os'
import { basename, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { parseArgs } from 'node:util'
import { GENERATED_FOLDERS } from './check-examples.mjs'
import { recipes } from './example-recipes.mjs'
import { workspacePackages } from './workspace-packages.mjs'

const examplesDir = fileURLToPath(new URL('../examples/', import.meta.url))
const parallelBuilds = 4

const buildEnvironment = {
  ...process.env,
  CI: '1',
  NODE_ENV: undefined,
  NEXT_TELEMETRY_DISABLED: '1',
  NUXT_TELEMETRY_DISABLED: '1',
  ASTRO_TELEMETRY_DISABLED: '1',
  NG_CLI_ANALYTICS: 'false',
  DOTNET_CLI_TELEMETRY_OPTOUT: '1',
  npm_config_registry: 'https://registry.npmjs.org/',
}

/** Points every `@umstack/*` dependency of an example at the packed local package. */
export function usePackedPackages(manifest, tarballs) {
  const replaced = structuredClone(manifest)
  for (const section of ['dependencies', 'devDependencies']) {
    for (const name of Object.keys(replaced[section] ?? {})) {
      if (!name.startsWith('@umstack/')) continue
      const tarball = tarballs.get(name)
      if (!tarball) throw new Error(`${manifest.name} depends on ${name}, which is not a public workspace package`)
      replaced[section][name] = `file:${tarball}`
    }
  }
  return replaced
}

async function run(command, args, { cwd, log, env = {} }) {
  const output = openSync(log, 'a')
  try {
    const child = spawn(command, args, { cwd, env: { ...buildEnvironment, ...env }, stdio: ['ignore', output, output] })
    const [code] = await once(child, 'exit')
    if (code !== 0) {
      const tail = (await readFile(log, 'utf8')).split('\n').slice(-40).join('\n')
      throw new Error(`"${[command, ...args].join(' ')}" exited with ${code}\n${tail}`)
    }
  } finally {
    closeSync(output)
  }
}

async function packPackages(directory, log) {
  const packages = (await workspacePackages()).filter(({ manifest }) => !manifest.private)
  await Promise.all(packages.map(({ directory: source }) =>
    run('pnpm', ['pack', '--pack-destination', directory], { cwd: fileURLToPath(source), log })))
  const files = await readdir(directory)
  return new Map(packages.map(({ manifest }) => {
    const file = `${manifest.name.slice(1).replace('/', '-')}-${manifest.version}.tgz`
    if (!files.includes(file)) throw new Error(`pnpm pack did not write ${file}`)
    return [manifest.name, join(directory, file)]
  }))
}

async function freePort() {
  const server = createServer().listen(0, '127.0.0.1')
  await once(server, 'listening')
  const { port } = server.address()
  server.close()
  await once(server, 'close')
  return port
}

async function waitUntilReady(url, child) {
  const deadline = Date.now() + 60_000
  while (Date.now() < deadline) {
    if (child.exitCode !== null) throw new Error(`The server stopped with exit code ${child.exitCode}`)
    try {
      await fetch(url)
      return
    } catch {
      await new Promise(resolve => setTimeout(resolve, 200))
    }
  }
  throw new Error(`No answer from ${url} within 60 seconds`)
}

/** Starts the built application, lets `visit` request it, and always stops the whole process group. */
async function withServer(recipe, { cwd, log }, visit) {
  const port = await freePort()
  const [command, ...args] = recipe.start(port)
  const output = openSync(log, 'a')
  const child = spawn(command, args, {
    cwd: join(cwd, recipe.startIn ?? '.'),
    env: { ...buildEnvironment, HOST: '127.0.0.1', PORT: String(port), ...recipe.startEnv?.(port) },
    stdio: ['ignore', output, output],
    detached: true,
  })
  const exited = once(child, 'exit')
  try {
    const url = `http://127.0.0.1:${port}`
    await waitUntilReady(url, child)
    await visit(url)
  } finally {
    if (child.exitCode === null) process.kill(-child.pid, 'SIGTERM')
    await exited
    closeSync(output)
  }
}

async function buildExample(name, { workDir, tarballs }) {
  const recipe = recipes[name]
  const cwd = join(workDir, name)
  const log = join(workDir, `${name}.log`)
  await mkdir(cwd)
  if (recipe.source !== false) {
    await cp(join(examplesDir, name), cwd, {
      recursive: true,
      filter: source => !GENERATED_FOLDERS.has(basename(source)),
    })
  }
  const context = { cwd, log, tarballs, run: (command, args, options) => run(command, args, { cwd, log, ...options }) }

  if (recipe.npm !== false) {
    const manifestPath = join(cwd, 'package.json')
    const manifest = JSON.parse(await readFile(manifestPath, 'utf8'))
    await writeFile(manifestPath, `${JSON.stringify(usePackedPackages(manifest, tarballs), null, 2)}\n`)
    await context.run('npm', ['install', '--prefer-offline', '--no-audit', '--no-fund'])
  }
  await recipe.build(context)
  if (recipe.start) await withServer(recipe, context, url => recipe.visit(url, context))
  return recipe.proves
}

async function main() {
  const { values, positionals } = parseArgs({ allowPositionals: true, options: { keep: { type: 'boolean', default: false } } })
  const names = positionals.length ? positionals : Object.keys(recipes)
  const unknown = names.filter(name => !recipes[name])
  if (unknown.length) throw new Error(`No build recipe for: ${unknown.join(', ')}. Known: ${Object.keys(recipes).join(', ')}`)

  const workDir = await mkdtemp(join(tmpdir(), 'umstack-examples-'))
  const failures = []
  try {
    const packDir = join(workDir, 'packages')
    await mkdir(packDir)
    const tarballs = await packPackages(packDir, join(workDir, 'pack.log'))
    const queue = [...names]
    await Promise.all(Array.from({ length: parallelBuilds }, async () => {
      for (let name = queue.shift(); name; name = queue.shift()) {
        const started = Date.now()
        try {
          const proves = await buildExample(name, { workDir, tarballs })
          console.log(`✓ ${name} (${Math.round((Date.now() - started) / 1000)}s): ${proves}`)
        } catch (error) {
          failures.push(name)
          console.error(`✗ ${name}: ${error.message}\n`)
        }
      }
    }))
  } finally {
    if (values.keep) console.log(`Kept ${workDir}`)
    else await rm(workDir, { recursive: true, force: true, maxRetries: 5 })
  }

  if (failures.length) {
    console.error(`${failures.length} of ${names.length} example builds failed: ${failures.join(', ')}`)
    process.exitCode = 1
  } else {
    console.log(`Built ${names.length} examples with their real frameworks.`)
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main()
