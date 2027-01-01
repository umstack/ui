// Vite plugin for the tests of the CLI templates. It serves each file that `library add` writes for one
// framework, and that framework's own compiler transforms it, as in an application.
import { resolve } from 'node:path'
import { registry } from '../packages/cli/src/registry.ts'
import { compileAngular } from './compile-samples.mjs'

const root = resolve(import.meta.dirname, '..')
const templatesId = 'virtual:umstack-cli-templates'

/** `entry` is what `@umstack/<id>` means in the suite, for templates that import the adapter. */
export function cliTemplates(id, entry) {
  const directory = resolve(root, `packages/${id}/__cli-templates__`)
  const files = registry.flatMap(({ name, files }) => files.filter(({ framework }) => framework === id).map(file => ({ ...file, entry: name })))
  return {
    name: 'umstack-cli-templates',
    enforce: 'pre',
    resolveId(source, importer) {
      if (source === templatesId) return `\0${templatesId}`
      if (source.startsWith(directory)) return source
      // Vite asks for a file below its root by the address the browser would use.
      if (source.startsWith('/__cli-templates__/')) return resolve(directory, `..${source}`)
      if (entry && source === `@umstack/${id}` && importer && importer.startsWith(directory)) return resolve(root, `packages/${id}`, entry)
      return null
    },
    async load(source) {
      if (source === `\0${templatesId}`) {
        return [
          ...files.map(({ name }, index) => `import * as template${index} from ${JSON.stringify(`${directory}/${name}`)}`),
          `export default {${files.map(({ entry }, index) => `${entry}: template${index}`).join(', ')}}`,
        ].join('\n')
      }
      const file = files.find(({ name }) => source === `${directory}/${name}`)
      if (!file) return null
      if (id === 'angular') return compileAngular(file.content)
      // The file does not exist, so the compiler finds no tsconfig.json that names the JSX runtime.
      return id === 'remix' ? `/** @jsxImportSource @remix-run/component */\n${file.content}` : file.content
    },
  }
}
