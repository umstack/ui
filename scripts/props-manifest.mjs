import { readFile } from 'node:fs/promises'
import { relative, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { catalogUk } from '../playground/src/catalog-uk.ts'
import { registry } from '../playground/src/registry.ts'
import { componentSlug, readComponentExports, resolveComponentModule } from './component-exports.ts'
import { extractAngular, extractFunctionComponent, extractRemix, extractSvelte, extractVue, extractWeb } from './props-extractors.mjs'
import { assertResolved, createAdapterProgram, loadCompilers } from './props-program.mjs'
import { sortProps, stringValues } from './props-types.mjs'

export const FRAMEWORK_IDS = ['web', 'remix', 'react', 'vue', 'svelte', 'solid', 'angular']

const DEFAULT_ROOT = fileURLToPath(new URL('../', import.meta.url))

const EXTRACTORS = {
  web: extractWeb,
  remix: extractRemix,
  react: extractFunctionComponent,
  vue: extractVue,
  svelte: extractSvelte,
  solid: extractFunctionComponent,
  angular: extractAngular,
}

/** Parse `customElements.define('um-...', UmClass)` from `packages/web/src/register.ts`. */
async function loadWebTagNames(root) {
  const registerText = await readFile(resolve(root, 'packages/web/src/register.ts'), 'utf8')
  const map = new Map()
  for (const match of registerText.matchAll(/customElements\.define\(\s*['"]([^'"]+)['"]\s*,\s*([A-Za-z_$]\w*)\s*\)/g)) {
    map.set(match[2], match[1])
  }
  return map
}

/** File that declares the component: Vue and Svelte barrels point at a `.ts` file that re-exports a `.vue`/`.svelte` file. */
async function componentFile(file, exportName) {
  if (!file.endsWith('.ts')) return file
  const source = await readFile(file, 'utf8')
  const reExport = new RegExp(`export\\s+\\{[^}]*\\bdefault\\s+as\\s+${exportName}\\b[^}]*\\}\\s+from\\s+['"]([^'"]+)['"]`).exec(source)
  return reExport ? resolveComponentModule(file, reExport[1]) : file
}

/** Read the props of a list of components of one adapter. Exported for tests that use their own component files. */
export function extractComponents(root, id, components, compilers = loadCompilers(root)) {
  const files = [...new Set(components.map(component => component.path))]
  const context = { ...createAdapterProgram(root, id, compilers, files), compilers, nativeAttributes: new Map() }
  for (const file of files) assertResolved(context, file)
  const problems = []
  const results = components.flatMap(component => {
    try {
      const extracted = EXTRACTORS[id](context, component)
      return [{ component, ...extracted, props: sortProps(extracted.props) }]
    } catch (error) {
      problems.push(`Cannot read the props of ${component.exportName} (${id}, ${relative(root, component.path)}): ${error.message}`)
      return []
    }
  })
  // Never write a list with a component missing or empty: name every component that was not understood.
  if (problems.length > 0) throw new Error(problems.join('\n'))
  return { context, results }
}

/** String-literal unions that core exports, such as `ButtonVariant`. */
function sharedUnions(context, root) {
  const { ts, program, checker } = context
  const index = program.getSourceFile(resolve(root, 'packages/core/src/index.ts'))
  if (!index) throw new Error('packages/core/src/index.ts is not part of the program.')
  const unions = {}
  const symbols = checker.getExportsOfModule(checker.getSymbolAtLocation(index))
  for (const exported of symbols.sort((a, b) => a.getName() < b.getName() ? -1 : 1)) {
    const symbol = exported.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(exported) : exported
    const alias = symbol.declarations?.find(ts.isTypeAliasDeclaration)
    if (!alias || alias.typeParameters) continue
    const values = stringValues(context, checker.getDeclaredTypeOfSymbol(symbol), alias.type)
    if (values && values.length >= 2) unions[exported.getName()] = values
  }
  return unions
}

const plainName = name => name.replaceAll('-', '').toLowerCase()

/**
 * HTML attributes are always text, so a Web Component's own types say nothing about the allowed values.
 * When every adapter that has the same prop agrees on its values or its simple type, the attribute gets them too.
 */
function describeWebAttributes(component) {
  const { web, ...others } = component.frameworks
  if (!web) return
  for (const prop of web.props) {
    if (prop.property || prop.type !== 'string' || prop.values) continue
    const same = Object.values(others).flatMap(info => info.props.filter(p => plainName(p.name) === plainName(prop.name)))
    if (same.length < 2) continue
    const [first] = same
    const key = p => p.values ? [...p.values].sort().join('|') : p.type
    if (!same.every(p => key(p) === key(first))) continue
    if (first.values) Object.assign(prop, { type: first.type, values: first.values })
    else if (first.type === 'boolean' || first.type === 'number') prop.type = first.type
  }
}

/** Build the machine-readable props manifest of all seven adapters from their TypeScript types. */
export async function buildPropsManifest(root = DEFAULT_ROOT) {
  const compilers = loadCompilers(root)
  const webTags = await loadWebTagNames(root)
  const metadata = new Map(registry.map(entry => [entry.slug, entry]))
  const components = new Map()
  const frameworks = {}
  const nativeAttributes = {}
  let types

  for (const id of FRAMEWORK_IDS) {
    const manifest = JSON.parse(await readFile(resolve(root, 'packages', id, 'package.json'), 'utf8'))
    const publicExports = Object.keys(manifest.exports).map(key => key === '.' ? manifest.name : `${manifest.name}/${key.slice(2)}`)
    frameworks[id] = { packageName: manifest.name, version: manifest.version }

    const exported = []
    for (const { exportName, file } of await readComponentExports(resolve(root, 'packages', id, 'src/index.ts'))) {
      exported.push({ exportName, file, path: await componentFile(file, exportName), tagName: webTags.get(exportName) })
    }
    const { context, results } = extractComponents(root, id, exported, compilers)
    if (id === 'react') types = sharedUnions(context, root)
    if (context.nativeAttributes.size > 0) {
      nativeAttributes[id] = Object.fromEntries([...context.nativeAttributes].sort(([a], [b]) => a < b ? -1 : 1))
    }

    for (const { component: { exportName, file, path }, tagName, props, native, events, slots } of results) {
      const slug = componentSlug(exportName)
      const name = exportName.replace(/^Um(?=[A-Z])/, '')
      const entry = components.get(slug) ?? {
        slug,
        name,
        category: metadata.get(slug)?.category ?? 'Related components',
        description: metadata.get(slug)?.description ?? `${name} public component export.`,
        ...(catalogUk[metadata.get(slug)?.description] ? { descriptionUk: catalogUk[metadata.get(slug).description] } : {}),
        frameworks: {},
      }
      if (entry.frameworks[id]) throw new Error(`${id} exports two components with the slug "${slug}".`)
      const moduleName = file.split(sep).at(-1).replace(/\.(tsx?|vue|svelte)$/, '').replace(/\.component$/, '').replace(/^um-/, '')
      const subpath = `${manifest.name}/${moduleName}`
      entry.frameworks[id] = {
        exportName,
        importPath: publicExports.includes(subpath) ? subpath : manifest.name,
        sourceFile: relative(root, path).split(sep).join('/'),
        ...(tagName ? { tagName } : {}),
        ...(native ? { native } : {}),
        ...(events.length > 0 ? { events } : {}),
        ...(slots.length > 0 ? { slots } : {}),
        props,
      }
      components.set(slug, entry)
    }
  }

  const sorted = [...components.values()].sort((a, b) => a.slug < b.slug ? -1 : 1)
  for (const component of sorted) describeWebAttributes(component)
  return {
    schemaVersion: 1,
    version: frameworks.react.version,
    stats: {
      componentCount: sorted.length,
      frameworkCount: FRAMEWORK_IDS.length,
      propCount: sorted.flatMap(c => Object.values(c.frameworks)).reduce((sum, info) => sum + info.props.length, 0),
      sharedTypeCount: Object.keys(types).length,
    },
    frameworks,
    types,
    nativeAttributes,
    components: sorted,
  }
}

/** One prop per line, so that a changed prop is one changed line in a diff. */
export function serializePropsManifest(manifest) {
  const { components, frameworks, types, nativeAttributes, ...top } = manifest
  const table = (entries, indent) => Object.entries(entries)
    .map(([key, value]) => `${indent}${JSON.stringify(key)}: ${JSON.stringify(value)}`).join(',\n')
  const block = (name, text) => `  ${JSON.stringify(name)}: {\n${text}\n  }`
  const component = ({ frameworks: adapters, ...info }) => {
    const adapter = ([id, { props, ...rest }]) => [
      `        ${JSON.stringify(id)}: {`,
      `${table(rest, '          ')},`,
      props.length === 0
        ? '          "props": []'
        : `          "props": [\n${props.map(prop => `            ${JSON.stringify(prop)}`).join(',\n')}\n          ]`,
      '        }',
    ].join('\n')
    return `    {\n${table(info, '      ')},\n      "frameworks": {\n${Object.entries(adapters).map(adapter).join(',\n')}\n      }\n    }`
  }
  return [
    '{',
    [
      table(top, '  '),
      block('frameworks', table(frameworks, '    ')),
      block('types', table(types, '    ')),
      block('nativeAttributes', Object.entries(nativeAttributes)
        .map(([id, groups]) => `    ${JSON.stringify(id)}: {\n${table(groups, '      ')}\n    }`).join(',\n')),
      `  "components": [\n${components.map(component).join(',\n')}\n  ]`,
    ].join(',\n'),
    '}',
    '',
  ].join('\n')
}
