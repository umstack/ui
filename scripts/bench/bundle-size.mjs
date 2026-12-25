// `pnpm size` checks built packages against bundle-sizes.json; `pnpm size:update` rebuilds and records them.
// `pnpm size:css` (or `--css`) checks every component CSS file in `@umstack/core` against its hard ceiling and recorded baseline.
import { readdir, readFile, writeFile } from 'node:fs/promises'
import { basename, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { workspacePackages } from '../workspace-packages.mjs'
import { checkCssLimits, compareSizes, formatSizes, heaviest, heaviestCss } from './compare-sizes.mjs'
import { measurePackages, measuredPackages } from './measure-bundles.mjs'

const recordedFile = new URL('bundle-sizes.json', import.meta.url)
const list = (title, items) => items.length ? `${title}\n${items.map(item => `  - ${item}`).join('\n')}\n` : ''

/** Verify every `src/css/*.css` file in `@umstack/core` is exported so no component CSS escapes size checks. */
export async function findUnexportedCssFiles(coreTarget) {
  const cssDir = resolve(fileURLToPath(coreTarget.directory), 'src/css')
  const files = (await readdir(cssDir)).filter(file => file.endsWith('.css')).sort()
  const exported = new Set(Object.keys(coreTarget.manifest.exports ?? {}))
  const missing = []
  for (const file of files) {
    const stem = basename(file, '.css')
    const subpath = stem === 'index' ? './css' : `./css/${stem}`
    if (!exported.has(subpath)) missing.push(`packages/core/src/css/${file} (missing export "${subpath}")`)
  }
  return missing
}

const cssOnly = process.argv.includes('--css')
const update = process.argv.includes('--update')
const targets = measuredPackages(await workspacePackages())

if (cssOnly) {
  const core = targets.find(({ manifest }) => manifest.name === '@umstack/core')
  if (!core) throw new Error('@umstack/core package not found')
  const cssOnlyTarget = {
    ...core,
    manifest: {
      ...core.manifest,
      exports: Object.fromEntries(
        Object.entries(core.manifest.exports ?? {}).filter(([key]) => key === './css' || key.startsWith('./css/')),
      ),
    },
  }
  const unexported = await findUnexportedCssFiles(core)
  const measured = await measurePackages([cssOnlyTarget])
  const recorded = JSON.parse(await readFile(recordedFile, 'utf8'))
  const recordedCss = {
    '@umstack/core': Object.fromEntries(
      Object.entries(recorded['@umstack/core'] ?? {}).filter(([key]) => key === 'css' || key.startsWith('css/')),
    ),
  }
  const cssLimits = checkCssLimits(measured)
  const { failures: driftFailures, notes } = compareSizes(recordedCss, measured)
  const failures = [
    ...unexported.map(item => `Unexported CSS file: ${item}`),
    ...cssLimits.failures,
    ...driftFailures,
  ]
  if (notes.length) console.log(list('Smaller CSS than recorded (run `pnpm size:update` to keep the gain):', notes))
  if (failures.length) {
    console.error(list(`CSS size check failed (${failures.length}):`, failures))
    console.error('Sizes are minified, Brotli-compressed bytes.')
    process.exitCode = 1
  } else {
    console.log(`CSS sizes are within their limits (${cssLimits.entries.length} stylesheets).`)
  }
  console.log(list('\nHeaviest component stylesheets:', heaviestCss(measured, 8)).trimEnd())
} else {
  const measured = await measurePackages(targets)
  const count = Object.values(measured).reduce((total, entries) => total + Object.keys(entries).length, 0)

  if (update) {
    await writeFile(recordedFile, formatSizes(measured))
    console.log(`Recorded ${count} sizes in scripts/bench/bundle-sizes.json. Review the diff before committing it.`)
  } else {
    const core = targets.find(({ manifest }) => manifest.name === '@umstack/core')
    const unexported = core ? await findUnexportedCssFiles(core) : []
    const cssLimits = checkCssLimits(measured)
    const { failures: driftFailures, notes } = compareSizes(JSON.parse(await readFile(recordedFile, 'utf8')), measured)
    const failures = [
      ...unexported.map(item => `Unexported CSS file: ${item}`),
      ...cssLimits.failures,
      ...driftFailures,
    ]
    if (notes.length) console.log(list('Smaller than recorded (run `pnpm size:update` to keep the gain):', notes))
    if (failures.length) {
      console.error(list(`Bundle size check failed (${failures.length}):`, failures))
      console.error('Sizes are minified, Brotli-compressed bytes without the framework.')
      console.error('If this is intended, run `pnpm size:update` and commit scripts/bench/bundle-sizes.json.')
      process.exitCode = 1
    } else {
      console.log(`Bundle sizes are within their limits (${count} entries).`)
    }
  }
  console.log(list('\nHeaviest components:', heaviest(measured, 5)).trimEnd())
  console.log(list('\nHeaviest component stylesheets:', heaviestCss(measured, 5)).trimEnd())
}
