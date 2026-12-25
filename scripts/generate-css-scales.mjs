import { readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { componentStylesheets, renderDensityCss, renderTextSizeCss } from './css-scales.mjs'

const directory = new URL('../packages/core/src/css/', import.meta.url)
const check = process.argv.includes('--check')
const read = name => readFile(new URL(name, directory), 'utf8')

const files = await Promise.all(componentStylesheets(await read('index.css')).map(async name => ({ name, css: await read(name) })))
const stale = []
for (const [name, content] of [['density.css', renderDensityCss(files)], ['text-size.css', renderTextSizeCss(files)]]) {
  if (!check) await writeFile(new URL(name, directory), content)
  else if (await read(name) !== content) stale.push(name)
}
if (stale.length > 0) {
  console.error(`Out of date with the component stylesheets: ${stale.join(', ')}\nRun pnpm css:scales.`)
  process.exitCode = 1
} else {
  console.log(check ? 'Density and text size styles match the component stylesheets.' : `Wrote density.css and text-size.css in ${fileURLToPath(directory)}`)
}
