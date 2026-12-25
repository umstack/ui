// `pnpm size` checks built packages against bundle-sizes.json; `pnpm size:update` rebuilds and records them.
import { readFile, writeFile } from 'node:fs/promises'
import { workspacePackages } from '../workspace-packages.mjs'
import { compareSizes, formatSizes, heaviest } from './compare-sizes.mjs'
import { measurePackages, measuredPackages } from './measure-bundles.mjs'

const recordedFile = new URL('bundle-sizes.json', import.meta.url)
const list = (title, items) => items.length ? `${title}\n${items.map(item => `  - ${item}`).join('\n')}\n` : ''

const measured = await measurePackages(measuredPackages(await workspacePackages()))
const count = Object.values(measured).reduce((total, entries) => total + Object.keys(entries).length, 0)

if (process.argv.includes('--update')) {
  await writeFile(recordedFile, formatSizes(measured))
  console.log(`Recorded ${count} sizes in scripts/bench/bundle-sizes.json. Review the diff before committing it.`)
} else {
  const { failures, notes } = compareSizes(JSON.parse(await readFile(recordedFile, 'utf8')), measured)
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
