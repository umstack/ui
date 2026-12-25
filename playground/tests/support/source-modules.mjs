import { readFileSync } from 'node:fs'
import { registerHooks } from 'node:module'
import { fileURLToPath } from 'node:url'

// Lets Node import the playground's own source the way Vite does: extensionless TypeScript paths,
// `?raw` text, and stylesheets, which have no effect without a browser.
registerHooks({
  resolve(specifier, context, nextResolve) {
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
    if (!url.endsWith('?raw')) return nextLoad(url, context)
    const text = readFileSync(fileURLToPath(url.slice(0, -'?raw'.length)), 'utf8')
    return { format: 'module', source: `export default ${JSON.stringify(text)}`, shortCircuit: true }
  },
})
