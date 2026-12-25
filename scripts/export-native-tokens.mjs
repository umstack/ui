import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { renderNativeFiles } from './native-tokens.mjs'
import { readThemeTokens } from './theme-tokens.mjs'

const root = fileURLToPath(new URL('../', import.meta.url))
const check = process.argv.includes('--check')

const css = await Promise.all(['theme.css', 'animations.css']
  .map(file => readFile(resolve(root, 'packages/core/src/css', file), 'utf8')))
const outDir = resolve(root, 'docs/native')
if (!check) await mkdir(outDir, { recursive: true })

const stale = []
for (const [name, content] of renderNativeFiles(readThemeTokens(css.join('\n')))) {
  const file = resolve(outDir, name)
  if (!check) {
    await writeFile(file, content)
  } else {
    const existing = await readFile(file, 'utf8').catch(() => null)
    if (existing !== content) stale.push(`docs/native/${name}`)
  }
}

if (stale.length > 0) {
  console.error(`Out of date with packages/core/src/css:\n${stale.join('\n')}\nRun pnpm tokens:native.`)
  process.exitCode = 1
} else {
  console.log(check ? 'Native Swift and Kotlin token files match the CSS.' : 'Wrote docs/native.')
}
