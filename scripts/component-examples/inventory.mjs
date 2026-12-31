import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { frameworkIds } from '../../packages/mcp/src/catalog-types.ts'
import { componentSlug, readComponentExports, resolveComponentModule } from '../component-exports.ts'
import { examples as displayExamples } from './display.mjs'
import { examples as formExamples } from './forms.mjs'
import { examples as navigationExamples } from './navigation.mjs'
import { examples as overlayExamples } from './overlays.mjs'

export const examples = [...displayExamples, ...formExamples, ...navigationExamples, ...overlayExamples]

const read = file => readFile(file, 'utf8')

async function componentEntry(id, slug, { exportName, file }) {
  let source = await read(file)
  if (id === 'vue' || id === 'svelte') {
    const reexport = [...source.matchAll(/export\s*\{\s*default\s+as\s+(\w+)\s*\}\s*from\s*['"](\.[^'"]+)['"]/g)]
      .find(match => match[1] === exportName)
    if (reexport) {
      file = await resolveComponentModule(file, reexport[2])
      source = await read(file)
    }
  }
  let tag = exportName
  if (id === 'web') tag = `um-${slug}`
  if (id === 'angular') {
    const classOffset = source.indexOf(`export class ${exportName} `)
    const selectors = [...source.slice(0, classOffset).matchAll(/\bselector:\s*['"]([^'"]+)['"]/g)]
    tag = selectors.at(-1)?.[1]
    if (classOffset < 0 || !tag) throw new Error(`No Angular selector for ${exportName} in ${file}`)
  }
  return {
    exportName,
    file,
    tag,
    // Angular's own components also use `um-` selectors; only the schema opts into Custom Elements.
    registerWeb: id === 'angular'
      ? source.includes('CUSTOM_ELEMENTS_SCHEMA')
      : id !== 'web' && /<um-[\w-]+\b/.test(source),
  }
}

/** Read the components each adapter exports, by framework id and then by slug. */
export async function readInventory(root) {
  return new Map(await Promise.all(frameworkIds.map(async id => {
    const declarations = await readComponentExports(resolve(root, `packages/${id}/src/index.ts`))
    const entries = await Promise.all(declarations.map(async declaration => {
      const slug = componentSlug(declaration.exportName)
      return [slug, await componentEntry(id, slug, declaration)]
    }))
    const map = new Map(entries)
    if (map.size !== entries.length) throw new Error(`Duplicate component names in ${id}'s exports`)
    return [id, map]
  })))
}
