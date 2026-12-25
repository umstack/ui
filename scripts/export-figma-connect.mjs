import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  buildCodeConnectManifest,
  buildFigmaConfig,
  renderCodeConnectFile,
  validateComponentUrls,
} from './figma-code-connect.mjs'

const root = fileURLToPath(new URL('../', import.meta.url))
const args = process.argv.slice(2)
const check = args.includes('--check')
const emitIndex = args.findIndex(a => a === '--emit' || a === '--emit-all')
const emitAll = args.includes('--emit-all')
const emitDir = emitIndex !== -1 ? args[emitIndex + 1] : undefined

const urlsPath = resolve(root, 'docs/figma/component-urls.json')
const urlConfig = existsSync(urlsPath)
  ? JSON.parse(readFileSync(urlsPath, 'utf8'))
  : { fileKey: null, components: {} }

const urlErrors = validateComponentUrls(urlConfig)
if (urlErrors.length > 0) {
  console.error(`Invalid docs/figma/component-urls.json:\n${urlErrors.join('\n')}`)
  process.exit(1)
}

const configJson = `${JSON.stringify(buildFigmaConfig(urlConfig), null, 2)}\n`
const manifest = buildCodeConnectManifest(undefined, urlConfig)
const manifestJson = `${JSON.stringify(manifest, null, 2)}\n`

const targets = [
  ['docs/figma/figma.config.json', configJson],
  ['docs/figma/code-connect.manifest.json', manifestJson],
]

if (check) {
  const stale = []
  for (const [rel, expected] of targets) {
    const full = resolve(root, rel)
    const actual = existsSync(full) ? readFileSync(full, 'utf8') : null
    if (actual !== expected) stale.push(rel)
  }
  if (stale.length > 0) {
    console.error(`Out of date with workspace exports:\n${stale.join('\n')}\nRun pnpm figma:connect.`)
    process.exit(1)
  }
  console.log(
    `Figma Code Connect files match source (${manifest.totalComponents} components: ${manifest.linkedComponents} linked, ${manifest.unlinkedComponents} awaiting Figma URLs).`,
  )
} else {
  for (const [rel, content] of targets) {
    writeFileSync(resolve(root, rel), content)
  }
  console.log(
    `Wrote docs/figma/figma.config.json and docs/figma/code-connect.manifest.json (${manifest.totalComponents} components: ${manifest.linkedComponents} linked, ${manifest.unlinkedComponents} unlinked).`,
  )
}

if (emitIndex !== -1) {
  const outDir = resolve(root, emitDir ?? 'docs/figma/code-connect')
  const selected = emitAll ? manifest.components : manifest.components.filter(c => c.status === 'linked')
  mkdirSync(outDir, { recursive: true })
  for (const entry of selected) {
    writeFileSync(resolve(outDir, `${entry.slug}.figma.tsx`), renderCodeConnectFile(entry))
  }
  console.log(`Emitted ${selected.length} .figma.tsx file${selected.length === 1 ? '' : 's'} into ${outDir}.`)
}
