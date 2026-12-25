import { readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { renderFigmaFiles } from './figma-tokens.mjs'
import { readThemeTokens } from './theme-tokens.mjs'

const root = fileURLToPath(new URL('../', import.meta.url))
const check = process.argv.includes('--check')

const css = await Promise.all(['theme.css', 'animations.css']
  .map(file => readFile(resolve(root, 'packages/core/src/css', file), 'utf8')))
const stale = []
for (const [name, content] of renderFigmaFiles(readThemeTokens(css.join('\n')))) {
  const file = resolve(root, 'docs/figma', name)
  if (!check) await writeFile(file, content)
  else if (await readFile(file, 'utf8') !== content) stale.push(`docs/figma/${name}`)
}
if (stale.length > 0) {
  console.error(`Out of date with packages/core/src/css:\n${stale.join('\n')}\nRun pnpm tokens:figma.`)
  process.exitCode = 1
} else {
  console.log(check ? 'Figma token files match the CSS.' : 'Wrote docs/figma.')
}
