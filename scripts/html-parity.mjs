// `pnpm html-parity` compares the HTML that all seven adapters render for every documented example.
// `pnpm html-parity:update` also writes the shared HTML and the recorded differences in
// packages/core/test-support/html-parity/. Read the diff before committing it: a line there is a user-visible change.
import { execFile } from 'node:child_process'
import { mkdir, mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
const directory = resolve(root, 'packages/core/test-support/html-parity')
const differencesFile = resolve(directory, 'differences.json')
/** On a tie, the HTML of the first adapter in this order becomes the shared one. */
export const adapters = ['react', 'vue', 'svelte', 'solid', 'angular', 'remix', 'web']

/** The HTML most adapters render, and which adapters render something else. */
export function agree(byAdapter, difference) {
  const candidates = [...new Set(adapters.map(id => byAdapter[id]))]
  const votes = candidates.map(shared => {
    const lines = adapters.map(id => [id, difference(shared, byAdapter[id])]).filter(([, changes]) => changes.length)
    return { shared, differences: Object.fromEntries(lines), count: lines.length }
  })
  return votes.reduce((best, vote) => vote.count < best.count ? vote : best)
}

/** Keep the reason of a difference that is still there. A new one gets none, so the script fails until someone writes it. */
export function withReasons(differences, recorded) {
  return Object.fromEntries(Object.entries(differences).map(([id, lines]) =>
    [id, { reason: recorded?.[id]?.reason ?? '', lines }]))
}

function run(id, output) {
  const cwd = resolve(root, `packages/${id}`)
  const vitest = resolve(cwd, 'node_modules/.bin/vitest')
  return new Promise((done, fail) => execFile(vitest, ['run', 'examples', '-t', 'HTML parity', '--maxWorkers=1'], {
    cwd, env: { ...process.env, ...output && { UMSTACK_HTML_PARITY_OUT: output } }, maxBuffer: 64 * 1024 * 1024,
  }, (error, stdout, stderr) => error ? fail(new Error(`The ${id} suite failed:\n${stdout}${stderr}`)) : done()))
}

/** Two suites at a time: each one compiles a whole adapter. */
async function runAll(output) {
  const waiting = [...adapters]
  const failures = []
  await Promise.all([0, 1].map(async () => {
    for (let id; (id = waiting.shift());) await run(id, output).catch(error => failures.push(error.message))
  }))
  if (failures.length) throw new Error(failures.join('\n'))
}

async function update() {
  // The comparison is TypeScript that the suites share; Node strips its types.
  const { htmlDifference } = await import('../packages/core/test-support/html-difference.ts')
  const output = await mkdtemp(join(tmpdir(), 'umstack-html-parity-'))
  try {
    await runAll(output)
    const recorded = JSON.parse(await readFile(differencesFile, 'utf8').catch(() => '{}'))
    const names = (await readdir(join(output, adapters[0]))).sort()
    const differences = {}
    await mkdir(directory, { recursive: true })
    for (const file of names) {
      const name = file.slice(0, -'.html'.length)
      const byAdapter = Object.fromEntries(await Promise.all(adapters.map(async id =>
        [id, await readFile(join(output, id, file), 'utf8')])))
      const result = agree(byAdapter, htmlDifference)
      await writeFile(join(directory, file), result.shared)
      if (result.count) differences[name] = withReasons(result.differences, recorded[name])
    }
    for (const file of await readdir(directory)) {
      if (file.endsWith('.html') && !names.includes(file)) await rm(join(directory, file))
    }
    await writeFile(differencesFile, `${JSON.stringify(differences, null, 2)}\n`)
  } finally {
    await rm(output, { recursive: true, force: true })
  }
}

/** Differences without a reason that says why this adapter has to differ. */
export const unexplained = differences => Object.entries(differences).flatMap(([name, byAdapter]) =>
  Object.entries(byAdapter).filter(([, { reason }]) => reason.trim().length < 20).map(([id]) => `${name} in ${id}`))

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (process.argv.includes('--update')) await update()
  else await runAll()
  const differences = JSON.parse(await readFile(differencesFile, 'utf8'))
  const total = (await readdir(directory)).filter(file => file.endsWith('.html')).length
  const different = Object.values(differences).reduce((count, byAdapter) => count + Object.keys(byAdapter).length, 0)
  console.log(`${total} examples compared in ${adapters.length} adapters: ${total - Object.keys(differences).length} are the same in all of them, `
    + `and ${different} of ${total * adapters.length} renderings have a recorded difference.`)
  const missing = unexplained(differences)
  if (missing.length) {
    console.error(`Fix these differences, or write in differences.json why the adapter has to differ:\n${missing.map(item => `  - ${item}`).join('\n')}`)
    process.exitCode = 1
  }
}
