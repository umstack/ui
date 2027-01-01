// Vite plugin for the HTML parity suites. It renders every example of `component-examples/` for one
// framework and serves the result as a module that the framework's own compiler plugin transforms,
// so a component is compared as soon as it has the example that `pnpm docs:components` requires.
import { resolve } from 'node:path'
import { examples, readInventory } from './inventory.mjs'
import { renderFrameworkExample } from './render.mjs'

const root = resolve(import.meta.dirname, '../..')
const casesId = 'virtual:umstack-html-parity'
const extensions = { web: 'ts', remix: 'tsx', react: 'tsx', vue: 'vue', svelte: 'svelte', solid: 'tsx', angular: 'ts' }

function webModule(code) {
  const [, script, markup] = /^<script type="module">\n([\s\S]*?)\n<\/script>\n\n([\s\S]*)$/.exec(code)
  const isImport = line => line.trim().startsWith('import ')
  const lines = script.split('\n')
  return [
    ...lines.filter(isImport),
    `export const markup = ${JSON.stringify(markup)}`,
    `export function run() {\n${lines.filter(line => !isImport(line)).join('\n')}\n}`,
  ].join('\n')
}

// The suite compiles Angular just in time, the way the other Angular tests do.
const angularModule = code => code.replace(/@Component\((\{[\s\S]*?\n\})\)\nexport (class ExampleComponent \{[\s\S]*)$/,
  (_, metadata, declaration) => `export ${declaration}\nComponent(${metadata})(ExampleComponent)`)

const toModule = {
  web: webModule,
  angular: angularModule,
  // The files do not exist, so the compiler finds no tsconfig.json that names the JSX runtime.
  remix: code => `/** @jsxImportSource @remix-run/component */\n${code}`,
}

/** The module source of every example for one framework, by the name of its first component. */
export async function renderParityCases(id) {
  const inventory = await readInventory(root)
  return new Map(examples.map(example => {
    const { code, fallback, unavailable } = renderFrameworkExample({ ...example, ...example.parity }, id, inventory)
    if (fallback || unavailable) throw new Error(`${example.components[0]} is not exported by @umstack/${id}`)
    return [example.components[0], toModule[id]?.(code) ?? code]
  }))
}

/** `entry` is what `@umstack/<id>` means in the suite: the adapter's source, or its build for Angular. */
export function htmlParityCases(id, entry) {
  const directory = resolve(root, `packages/${id}/__html-parity__`)
  let cases
  const load = () => cases ??= renderParityCases(id)
  return {
    name: 'umstack-html-parity',
    enforce: 'pre',
    resolveId(source, importer) {
      if (source === casesId) return `\0${casesId}`
      if (source.startsWith(directory)) return source
      // Vite asks for a file below its root by the address the browser would use.
      if (source.startsWith('/__html-parity__/')) return resolve(directory, `..${source}`)
      if (!importer?.startsWith(directory)) return null
      if (source === `@umstack/${id}`) return resolve(root, `packages/${id}`, entry)
      if (source === '@umstack/core/css') return '\0umstack-html-parity-css'
      // Vue compiles a literal image address into an import.
      if (source.startsWith('/') && source.endsWith('.svg')) return `\0umstack-html-parity-url:${source}`
      return null
    },
    async load(source) {
      if (source === '\0umstack-html-parity-css') return ''
      if (source.startsWith('\0umstack-html-parity-url:')) return `export default ${JSON.stringify(source.slice(source.indexOf(':') + 1))}`
      if (source === `\0${casesId}`) {
        const names = [...(await load()).keys()]
        // Static imports: compiling an adapter must not count towards the timeout of its first test.
        return [
          ...names.map((name, index) => `import * as case${index} from ${JSON.stringify(`${directory}/${name}.${extensions[id]}`)}`),
          `export default {${names.map((name, index) => `${JSON.stringify(name)}: case${index}`).join(', ')}}`,
          `export const sources = ${JSON.stringify(Object.fromEntries(await load()))}`,
        ].join('\n')
      }
      const [file, query] = source.split('?')
      if (query !== undefined || !file.startsWith(directory)) return null
      return (await load()).get(file.slice(directory.length + 1).replace(/\.\w+$/, '')) ?? null
    },
  }
}
