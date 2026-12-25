import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { dirname, extname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { buildFigmaTokens } from './figma-tokens.mjs'
import { readThemeTokens } from './theme-tokens.mjs'

const defaultRoot = fileURLToPath(new URL('../', import.meta.url))
const ADAPTERS = ['web', 'remix', 'react', 'vue', 'svelte', 'solid', 'angular']

export function componentSlug(name) {
  return name.replace(/^Um(?=[A-Z])/, '')
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1-$2')
    .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
    .toLowerCase()
}

function resolveModuleSync(importer, specifier) {
  const target = resolve(dirname(importer), specifier)
  const stem = target.replace(/\.js$/, '')
  const candidates = extname(target) && !target.endsWith('.js')
    ? [target]
    : [`${stem}.ts`, `${stem}.tsx`, `${stem}/index.ts`, target]
  for (const candidate of candidates) {
    if (existsSync(candidate)) return candidate
  }
  return undefined
}

/**
 * Reads PascalCase component exports from an adapter's `src/index.ts` barrel without
 * importing UI runtimes. Follows `export *` re-exports synchronously.
 */
export function readComponentExportsSync(barrel, seen = new Set()) {
  if (seen.has(barrel) || !existsSync(barrel)) return []
  seen.add(barrel)
  const source = readFileSync(barrel, 'utf8')
  const results = []
  for (const match of source.matchAll(/^export\s+(?:\{([^}]+)\}|\*)\s+from\s+['"](\.[^'"]+)['"]/gm)) {
    const [, declarations, specifier] = match
    if (!specifier) continue
    const file = resolveModuleSync(barrel, specifier)
    if (!file) continue
    if (declarations === undefined) {
      results.push(...readComponentExportsSync(file, seen))
      continue
    }
    for (const declaration of declarations.split(',')) {
      const item = declaration.trim()
      if (!item || item.startsWith('type ')) continue
      const exportName = item.split(/\s+as\s+/).at(-1)
      if (exportName && /^(?:[A-Z]|use[A-Z])\w*$/.test(exportName)) results.push({ exportName, file })
    }
  }
  for (const match of source.matchAll(/^export\s+(?:class|function|const)\s+((?:[A-Z]|use[A-Z])\w*)/gm)) {
    const exportName = match[1]
    if (exportName) results.push({ exportName, file: barrel })
  }
  return results
}

function readWebTags(root) {
  const tags = new Map()
  const registerFile = resolve(root, 'packages/web/src/register.ts')
  if (!existsSync(registerFile)) return tags
  const source = readFileSync(registerFile, 'utf8')
  for (const match of source.matchAll(/customElements\.define\(\s*['"](um-[a-z0-9-]+)['"]\s*,\s*([A-Z]\w*)/g)) {
    const [, tag, className] = match
    if (tag && className) tags.set(tag, className.replace(/^Um(?=[A-Z])/, ''))
  }
  return tags
}

function readAngularSelectors(root) {
  const tags = new Map()
  const dir = resolve(root, 'packages/angular/src')
  if (!existsSync(dir)) return tags
  for (const entry of readdirSync(dir)) {
    if (!entry.endsWith('.component.ts')) continue
    const source = readFileSync(resolve(dir, entry), 'utf8')
    const blocks = source.matchAll(/@Component\s*\(\s*\{[\s\S]*?selector\s*:\s*['"](um-[a-z0-9-]+)['"][\s\S]*?\}\s*\)\s*export\s+class\s+([A-Z]\w*)/g)
    for (const match of blocks) {
      const [, selector, className] = match
      if (selector && className) tags.set(selector, className.replace(/^Um(?=[A-Z])/, ''))
    }
  }
  return tags
}

function readPeerSupport(root) {
  const support = {}
  for (const id of ADAPTERS) {
    const manifestPath = resolve(root, 'packages', id, 'package.json')
    if (!existsSync(manifestPath)) continue
    const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'))
    support[manifest.name] = {
      version: manifest.version,
      peerDependencies: manifest.peerDependencies ?? {},
      exports: Object.keys(manifest.exports ?? {}),
    }
  }
  const coreManifestPath = resolve(root, 'packages/core/package.json')
  if (existsSync(coreManifestPath)) {
    const manifest = JSON.parse(readFileSync(coreManifestPath, 'utf8'))
    support[manifest.name] = {
      version: manifest.version,
      peerDependencies: manifest.peerDependencies ?? {},
      exports: Object.keys(manifest.exports ?? {}),
    }
  }
  return support
}

function readThemeModes(root) {
  const css = ['theme.css', 'animations.css'].map(file => readFileSync(resolve(root, 'packages/core/src/css', file), 'utf8'))
  return readThemeTokens(css.join('\n'))
}

/** The accent token of each hex color in the light theme. A plain name such as `--um-primary` wins over its step. */
function readAccentColors(modes) {
  const { color } = buildFigmaTokens(modes).light
  const steps = ['', '-50', ...Array.from({ length: 9 }, (_, index) => `-${index + 1}00`)]
  const accents = ['primary', 'secondary', 'success', 'warning', 'danger']
  const names = steps.flatMap(step => accents.map(accent => `${accent}${step}`))
  return Object.fromEntries(names.toReversed().map(name => [color[name].$value.hex.toLowerCase(), `--um-${name}`]))
}

/**
 * Interactive button/link controls derived from the exported component names so new
 * `*Button` / `*Link` components are picked up automatically by lint rules.
 */
export function deriveInteractiveControls(componentNames) {
  const controls = []
  for (const name of componentNames) {
    if (/Group$|Bar$|Region$|List$|Section$|Header$|Body$|Footer$|Item$|Panel$|Menu$|Divider$|Icon$/.test(name)) {
      continue
    }
    if (
      name === 'Button'
      || name === 'Link'
      || name === 'FloatingAction'
      || name === 'NavbarMenuToggle'
      || name.endsWith('Button')
      || name.endsWith('Link')
    ) {
      controls.push(name)
    }
  }
  return [...new Set(controls)].sort()
}

/**
 * Collects live workspace metadata directly from source files so CLI, Oxlint rules,
 * VS Code snippets, usage reports, and Figma Code Connect always include new components.
 */
export function collectWorkspaceCatalog(root = defaultRoot) {
  const adapters = {}
  const hooks = {}
  const allNames = new Set()
  const componentFiles = {}

  for (const id of ADAPTERS) {
    const barrel = resolve(root, 'packages', id, 'src/index.ts')
    const exported = readComponentExportsSync(barrel)
    const componentExports = exported.filter(item => /^[A-Z]/.test(item.exportName))
    const hookExports = exported.filter(item => /^use[A-Z]/.test(item.exportName))
    const names = [...new Set(componentExports.map(item => item.exportName))].sort()
    adapters[id] = names
    hooks[id] = [...new Set(hookExports.map(item => item.exportName))].sort()
    for (const item of componentExports) {
      const normalized = id === 'web' || id === 'angular'
        ? item.exportName.replace(/^Um(?=[A-Z])/, '')
        : item.exportName
      allNames.add(normalized)
      if (id === 'react' && !componentFiles[normalized]) {
        componentFiles[normalized] = item.file
      }
    }
  }

  const webTags = readWebTags(root)
  const angularTags = readAngularSelectors(root)
  const customElements = Object.fromEntries([...new Map([...angularTags, ...webTags]).entries()].sort(([a], [b]) => a.localeCompare(b)))
  const components = [...allNames].sort()
  const interactiveControls = deriveInteractiveControls(components)
  const packages = readPeerSupport(root)
  const modes = readThemeModes(root)

  return {
    components,
    adapters,
    hooks,
    interactiveControls,
    customElements,
    webTags: Object.fromEntries([...webTags.entries()].sort(([a], [b]) => a.localeCompare(b))),
    angularTags: Object.fromEntries([...angularTags.entries()].sort(([a], [b]) => a.localeCompare(b))),
    packages,
    themeTokens: [...modes.light.keys()],
    accentColors: readAccentColors(modes),
  }
}
