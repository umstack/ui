import { registerHooks } from 'node:module'

// Node runs TypeScript, but does not map `./file.js` to `./file.ts` as the package's bundler does.
const hooks = registerHooks({
  resolve(specifier, context, nextResolve) {
    const isSource = specifier.startsWith('./') && context.parentURL?.includes('/packages/mcp/src/')
    return nextResolve(isSource ? specifier.replace(/\.js$/, '.ts') : specifier, context)
  },
})

// The checker of `@umstack/mcp`, read from source so that its rules need no build.
export const { checkCode } = await import('../../packages/mcp/src/code-checker.ts')
const { maskComments, parseImports, parseSetup, parseTags } = await import('../../packages/mcp/src/code-parser.ts')
const { createComponentLookup } = await import('../../packages/mcp/src/component-lookup.ts')
hooks.deregister()

/** The tags of a screen, each with the umstack component it renders and its props, including Remix setup options. */
export function readScreen(source, framework, manifest) {
  const code = maskComments(source, framework).replace(/<!--[\s\S]*?-->/g, comment => comment.replace(/[^\n]/g, ' '))
  const lookup = createComponentLookup(framework, manifest, code, parseImports(code))
  const tags = parseTags(code, framework).map(tag => {
    const match = lookup.match(tag)
    const slug = match.kind === 'component' ? match.component.slug : tag.tagName === 'form' ? 'form' : undefined
    const setup = tag.attrs.find(attr => attr.name === 'setup')
    const options = (setup && parseSetup(setup) || []).map(({ name, literal }) => ({ rawName: name, name, value: literal, isLiteral: literal !== undefined, isDynamic: literal === undefined, isEvent: false }))
    return { ...tag, slug, props: [...tag.attrs, ...options] }
  })
  return { code, tags }
}
