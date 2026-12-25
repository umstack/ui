import { spawn } from 'node:child_process'
import { mkdtemp, readdir, rm } from 'node:fs/promises'
import { availableParallelism, tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { workspacePackages } from './workspace-packages.mjs'

const repoRoot = fileURLToPath(new URL('../', import.meta.url))

// Node's own resolution cannot load `.vue` or `.svelte` files, so these packages are only used through a bundler.
const bundlerOnly = new Set(['@umstack/vue', '@umstack/svelte'])

/**
 * Pick the attw problems that break the types of a real consumer.
 *
 * The packages are ESM-only and use `exports` subpaths, so the legacy `node10` resolution and `require()` are not
 * supported. CSS subpaths have no types.
 */
export function relevantProblems(packageName, problems) {
  const supported = bundlerOnly.has(packageName) ? ['bundler'] : ['bundler', 'node16', 'node16-esm']
  const messages = problems
    .filter(problem => !/^\.\/css(\/|$)/.test(problem.entrypoint ?? ''))
    // A few problem kinds describe a file, not a resolution. Those always count.
    .filter(problem => {
      const resolution = problem.resolutionKind ?? problem.resolutionOption
      return resolution === undefined || supported.includes(resolution)
    })
    .map(problem => {
      const where = problem.entrypoint ?? problem.fileName ?? ''
      const target = problem.moduleSpecifier ? ` cannot resolve ${problem.moduleSpecifier}` : ''
      return `${problem.kind} (${problem.resolutionKind ?? problem.resolutionOption ?? 'all'}): ${where}${target}`
    })
  return [...new Set(messages)]
}

function run(command, args, options) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { stdio: ['ignore', 'pipe', 'pipe'], ...options })
    const output = { stdout: '', stderr: '' }
    for (const stream of ['stdout', 'stderr']) {
      child[stream].setEncoding('utf8').on('data', chunk => { output[stream] += chunk })
    }
    child.on('error', reject)
    child.on('close', code => resolve({ code, ...output }))
  })
}

/** Pack one built package and return the type problems its consumers would hit. */
async function checkPackage({ directory, manifest }, tarballs) {
  const packed = await run('pnpm', ['pack', '--pack-destination', tarballs], { cwd: fileURLToPath(directory) })
  if (packed.code !== 0) throw new Error(`Packing ${manifest.name} failed:\n${packed.stdout}${packed.stderr}`)

  const prefix = `${manifest.name.replace('@', '').replace('/', '-')}-${manifest.version}`
  const tarball = (await readdir(tarballs)).find(file => file === `${prefix}.tgz`)
  if (!tarball) throw new Error(`Packing ${manifest.name} did not create ${prefix}.tgz`)

  // attw exits with 1 when it finds any problem, including the ones filtered above, so read its report instead.
  const { stdout, stderr } = await run(join(repoRoot, 'node_modules', '.bin', 'attw'), [
    join(tarballs, tarball), '--format', 'json', '--no-definitely-typed',
  ], { cwd: repoRoot })
  let report
  try {
    report = JSON.parse(stdout)
  } catch (error) {
    throw new Error(`attw gave no report for ${manifest.name}:\n${stdout}${stderr}`, { cause: error })
  }
  if (!report.analysis?.types) throw new Error(`${manifest.name} publishes no types.`)
  return relevantProblems(manifest.name, report.analysis.problems)
}

async function main() {
  // Packages without `exports`, such as the CLI, have nothing to import.
  const queue = (await workspacePackages()).filter(({ manifest }) => !manifest.private && manifest.exports)
  const total = queue.length
  const tarballs = await mkdtemp(join(tmpdir(), 'umstack-types-'))
  const failures = []
  try {
    const worker = async () => {
      for (let entry; (entry = queue.shift());) {
        const problems = await checkPackage(entry, tarballs)
        if (!problems.length) continue
        const shown = problems.slice(0, 10).map(problem => `  ${problem}`)
        if (problems.length > shown.length) shown.push(`  ... and ${problems.length - shown.length} more`)
        failures.push([`${entry.manifest.name}: ${problems.length} type problems`, ...shown].join('\n'))
      }
    }
    await Promise.all(Array.from({ length: Math.min(4, availableParallelism()) }, worker))
  } finally {
    await rm(tarballs, { recursive: true, force: true })
  }
  if (failures.length) {
    console.error(`Published types are broken for consumers:\n${failures.sort().join('\n')}`)
    process.exitCode = 1
    return
  }
  console.log(`Verified the published types of ${total} packages.`)
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main()
