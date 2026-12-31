import { readFileSync } from 'node:fs'
import { registerHooks } from 'node:module'
import { fileURLToPath } from 'node:url'
import { publicDocsModules } from '../../public-docs.ts'

const repositoryRoot = fileURLToPath(new URL('../../../', import.meta.url))

// Lets Node import the playground's own source the way Vite does: extensionless TypeScript paths,
// `?raw` text, the public docs, and stylesheets, which have no effect without a browser.
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === 'virtual:umstack-sandbox-runtime') {
      return {
        url: 'data:text/javascript,export const runtimeCss = "/* test-css */"; export const runtimeJs = "/* test-js */";',
        shortCircuit: true,
      }
    }
    if (specifier in publicDocsModules) return { url: specifier, shortCircuit: true }
    if (specifier.startsWith('.') && specifier.endsWith('?raw')) {
      return { url: new URL(specifier, context.parentURL).href, format: 'raw-text', shortCircuit: true }
    }
    if (/^@umstack\/core\/css(\/|$)/.test(specifier) || specifier.endsWith('.css')) {
      return { url: 'data:text/javascript,', shortCircuit: true }
    }
    if (/^\.{1,2}\//.test(specifier) && (context.parentURL?.includes('/playground/src/') || context.parentURL?.includes('/packages/mcp/src/'))) {
      if (specifier.endsWith('.js')) {
        return nextResolve(`${specifier.slice(0, -3)}.ts`, context)
      }
      if (!/\.\w+$/.test(specifier)) {
        return nextResolve(`${specifier}.ts`, context)
      }
    }
    return nextResolve(specifier, context)
  },
  load(url, context, nextLoad) {
    const readModule = publicDocsModules[url]
    if (readModule) return { format: 'module', source: readModule(repositoryRoot), shortCircuit: true }
    // Vite and other packages read JSON with `require`, which needs the text itself.
    if (url.endsWith('.json') && context.conditions?.includes('import')) {
      const text = readFileSync(fileURLToPath(url), 'utf8')
      return { format: 'module', source: `export default ${text}`, shortCircuit: true }
    }
    if (!url.endsWith('?raw')) return nextLoad(url, context)
    const text = readFileSync(fileURLToPath(url.slice(0, -'?raw'.length)), 'utf8')
    return { format: 'module', source: `export default ${JSON.stringify(text)}`, shortCircuit: true }
  },
})
