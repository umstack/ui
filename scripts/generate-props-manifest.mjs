import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { buildPropsManifest, serializePropsManifest } from './props-manifest.mjs'

const root = fileURLToPath(new URL('../', import.meta.url))
export const DEFAULT_OUTPUT = resolve(root, 'docs/props-manifest.json')

const checkOnly = process.argv.includes('--check')
const outFlagIdx = process.argv.indexOf('--out')
const outputPath = outFlagIdx !== -1 && process.argv[outFlagIdx + 1]
  ? resolve(process.cwd(), process.argv[outFlagIdx + 1])
  : DEFAULT_OUTPUT

const manifest = await buildPropsManifest(root)
const expected = serializePropsManifest(manifest)

if (checkOnly) {
  let actual
  try {
    actual = await readFile(outputPath, 'utf8')
  } catch {
    console.error(`Missing props manifest at ${outputPath}. Run \`pnpm props:manifest\` to generate it.`)
    process.exit(1)
  }
  if (actual !== expected) {
    console.error(`Props manifest ${outputPath} is out of date with component types. Run \`pnpm props:manifest\` to regenerate it.`)
    process.exit(1)
  }
  console.log(`Props manifest is up to date (${manifest.stats.componentCount} components, ${manifest.stats.propCount} props across ${manifest.stats.frameworkCount} frameworks).`)
} else {
  await mkdir(dirname(outputPath), { recursive: true })
  await writeFile(outputPath, expected, 'utf8')
  console.log(`Generated ${outputPath} (${manifest.stats.componentCount} components, ${manifest.stats.propCount} props across ${manifest.stats.frameworkCount} frameworks).`)
}
