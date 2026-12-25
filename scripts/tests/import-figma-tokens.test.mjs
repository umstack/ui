import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

const root = new URL('../../', import.meta.url)
const script = fileURLToPath(new URL('scripts/import-figma-tokens.mjs', root))
const themeCssPath = fileURLToPath(new URL('packages/core/src/css/theme.css', root))
const figmaLightPath = fileURLToPath(new URL('docs/figma/light.tokens.json', root))

test('CLI previews zero diffs for unmodified Figma files and writes only on --write', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'umstack-figma-import-'))
  t.after(() => rm(dir, { recursive: true, force: true }))

  const themeCopy = join(dir, 'theme.css')
  const originalTheme = await readFile(themeCssPath, 'utf8')
  await writeFile(themeCopy, originalTheme)

  const unchanged = spawnSync(process.execPath, [script, '--light', figmaLightPath, '--theme', themeCopy, '--json'], { encoding: 'utf8' })
  assert.equal(unchanged.status, 0, unchanged.stderr)
  const unchangedReport = JSON.parse(unchanged.stdout)
  assert.equal(unchangedReport.valid, true)
  assert.equal(unchangedReport.changes.length, 0)

  // Modify one token and preview without writing
  const modified = JSON.parse(await readFile(figmaLightPath, 'utf8'))
  modified.dimension['radius-medium'].$value = { value: 18, unit: 'px' }
  const modifiedPath = join(dir, 'light.modified.json')
  await writeFile(modifiedPath, JSON.stringify(modified))

  const preview = spawnSync(process.execPath, [script, '--light', modifiedPath, '--theme', themeCopy], { encoding: 'utf8' })
  assert.equal(preview.status, 0, preview.stderr)
  assert.match(preview.stdout, /--um-radius-medium: 12px -> 18px/)
  assert.equal(await readFile(themeCopy, 'utf8'), originalTheme, 'preview mode must not modify theme.css')

  // Apply with --write
  const applied = spawnSync(process.execPath, [script, '--light', modifiedPath, '--theme', themeCopy, '--write'], { encoding: 'utf8' })
  assert.equal(applied.status, 0, applied.stderr)
  const updated = await readFile(themeCopy, 'utf8')
  assert.match(updated, /--um-radius-medium: 18px;/)

  // Invalid file exits non-zero and leaves file untouched
  const brokenPath = join(dir, 'light.broken.json')
  await writeFile(brokenPath, JSON.stringify({ dimension: { 'radius-medium': { $type: 'dimension', $value: { value: -10, unit: 'px' } } } }))
  const failed = spawnSync(process.execPath, [script, '--light', brokenPath, '--theme', themeCopy, '--write'], { encoding: 'utf8' })
  assert.equal(failed.status, 1)
  assert.equal(await readFile(themeCopy, 'utf8'), updated)
})

test('the JSON report says whether the file was written, and a missing file name is an error', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'umstack-figma-import-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  const theme = join(dir, 'theme.css')
  const light = join(dir, 'light.json')
  await writeFile(theme, await readFile(themeCssPath, 'utf8'))
  await writeFile(light, JSON.stringify({ dimension: { 'radius-medium': { $type: 'dimension', $value: { value: 18, unit: 'px' } } } }))

  const report = (...flags) => JSON.parse(spawnSync(process.execPath, [script, '--light', light, '--theme', theme, '--json', ...flags], { encoding: 'utf8' }).stdout)
  assert.equal(report().wrote, false)
  assert.equal(report('--write').wrote, true)
  assert.match(await readFile(theme, 'utf8'), /--um-radius-medium: 18px;/)

  const missing = spawnSync(process.execPath, [script, '--light', '--dark', light], { encoding: 'utf8' })
  assert.equal(missing.status, 1)
  assert.match(missing.stderr, /--light needs a file/)
})
