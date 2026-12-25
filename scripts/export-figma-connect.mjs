import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { collectWorkspaceCatalog } from './component-catalog-source.mjs'
import { readComponentUrls, renderTemplateFile, templateFileName } from './figma-code-connect.mjs'

const root = fileURLToPath(new URL('../', import.meta.url))
// The arguments let tests use other files than the real ones.
const [urlsFile = resolve(root, 'docs/figma/component-urls.json'), output = resolve(root, 'docs/figma/code-connect')] = process.argv.slice(2)

const { linked, errors } = readComponentUrls(JSON.parse(readFileSync(urlsFile, 'utf8')), collectWorkspaceCatalog().adapters.react)
if (errors.length > 0) {
  console.error(`Nothing was written. Repair component-urls.json:\n${errors.join('\n')}`)
  process.exitCode = 1
} else if (linked.length === 0) {
  console.log('No component has a Figma link yet. Paste links into docs/figma/component-urls.json first.')
} else {
  mkdirSync(output, { recursive: true })
  for (const item of linked) {
    const file = join(output, templateFileName(item.component))
    // The names in a file are adapted to the Figma library by hand, so it is only written once.
    const exists = existsSync(file)
    if (!exists) writeFileSync(file, renderTemplateFile(item))
    console.log(`${exists ? 'kept   ' : 'created'} ${templateFileName(item.component)}`)
  }
}
