import { registerHooks } from 'node:module'

// Node runs TypeScript, but does not map `./file.js` to `./file.ts` as the package's bundler does.
const hooks = registerHooks({
  resolve(specifier, context, nextResolve) {
    const isSource = specifier.startsWith('./') && context.parentURL?.includes('/packages/mcp/src/')
    return nextResolve(isSource ? specifier.replace(/\.js$/, '.ts') : specifier, context)
  },
})

/** The checker of `@umstack/mcp`, read from source so that scoring needs no build. */
export const { checkCode } = await import('../../packages/mcp/src/code-checker.ts')
hooks.deregister()
