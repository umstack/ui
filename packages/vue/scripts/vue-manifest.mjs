import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'

export const VIRTUAL_VUE_MANIFEST_ID = 'virtual:umstack-vue-manifest'
export const RESOLVED_VUE_MANIFEST_ID = `\0${VIRTUAL_VUE_MANIFEST_ID}`

function parseExportedNames(source) {
  const names = new Set()
  const cleaned = source
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\/\/[^\n]*/g, '')

  for (const match of cleaned.matchAll(/export\s*\{([^}]+)\}/g)) {
    const full = match[0]
    if (/^export\s+type\s*\{/.test(full)) continue
    for (const part of match[1].split(',')) {
      const trimmed = part.trim()
      if (!trimmed || trimmed.startsWith('type ')) continue
      const alias = /\bas\s+([A-Za-z_$][\w$]*)$/.exec(trimmed)
      names.add(alias ? alias[1] : trimmed)
    }
  }

  for (const match of cleaned.matchAll(/export\s+(?:async\s+)?(?:function|const|let|class)\s+([A-Za-z_$][\w$]*)/g)) {
    names.add(match[1])
  }

  return [...names]
}

export function discoverVueManifest(packageDir) {
  const manifestPath = resolve(packageDir, 'package.json')
  const pkg = JSON.parse(readFileSync(manifestPath, 'utf8'))
  const components = []
  const composables = []
  const seenComponents = new Set()
  const seenComposables = new Set()

  for (const subpathKey of Object.keys(pkg.exports ?? {})) {
    if (subpathKey === '.' || subpathKey === './nuxt') continue
    const subpath = subpathKey.slice(2)
    const entryFile = resolve(packageDir, 'src', `${subpath}.ts`)
    if (!existsSync(entryFile)) continue

    const exported = parseExportedNames(readFileSync(entryFile, 'utf8'))
    for (const name of exported) {
      if (subpath === 'hooks') {
        if (/^use[A-Z]/.test(name) && !seenComposables.has(name)) {
          seenComposables.add(name)
          composables.push({ name, subpath })
        }
        continue
      }
      if (/^use[A-Z]/.test(name) || name === 'createToastQueue') {
        if (!seenComposables.has(name)) {
          seenComposables.add(name)
          composables.push({ name, subpath })
        }
        continue
      }
      if (/^[A-Z]/.test(name) && !seenComponents.has(name)) {
        seenComponents.add(name)
        components.push({ name, subpath })
      }
    }
  }

  components.sort((a, b) => a.name.localeCompare(b.name))
  composables.sort((a, b) => a.name.localeCompare(b.name))
  return { components, composables }
}

export function vueManifestPlugin(packageDir) {
  return {
    name: 'umstack-vue-manifest',
    resolveId(id) {
      if (id === VIRTUAL_VUE_MANIFEST_ID) return RESOLVED_VUE_MANIFEST_ID
      return undefined
    },
    load(id) {
      if (id !== RESOLVED_VUE_MANIFEST_ID) return undefined
      const { components, composables } = discoverVueManifest(packageDir)
      return [
        `export const umstackVueComponents = ${JSON.stringify(components)};`,
        `export const umstackVueComposables = ${JSON.stringify(composables)};`,
      ].join('\n')
    },
  }
}
