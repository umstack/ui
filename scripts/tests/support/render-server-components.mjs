// Run with `node --conditions=react-server`: React then has no useState, createContext or effects, exactly
// as in a Next.js Server Component. Reads `[specifier, component][]` from argv and prints the failures.
import { registerHooks } from 'node:module'

registerHooks({
  load(url, context, nextLoad) {
    return url.endsWith('.css') ? { format: 'module', shortCircuit: true, source: '' } : nextLoad(url, context)
  },
})

const React = await import('react')
// `useId` is the one hook of these components that a Server Component may call. It needs a running renderer.
React.__SERVER_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE.H = { useId: () => 'id' }

const sampleProps = { children: 'Text', title: 'Title', label: 'Label', value: 1, items: [], options: [], data: [1, 2, 3], 'aria-label': 'Name' }

/** Calls every component in the tree. A function on an HTML element cannot travel to the browser. */
function render(node) {
  if (Array.isArray(node)) return node.forEach(render)
  if (!node || typeof node !== 'object' || !('type' in node)) return
  if (typeof node.type === 'function') return render(node.type(node.props))
  if (typeof node.type === 'string') {
    const handler = Object.keys(node.props).find(name => typeof node.props[name] === 'function')
    if (handler) throw new Error(`<${node.type}> gets the function "${handler}"`)
  }
  render(node.props.children)
}

const failures = {}
for (const [specifier, name] of JSON.parse(process.argv[2])) {
  try {
    const component = (await import(specifier))[name]
    if (!component) throw new Error('not exported')
    render(React.createElement(component, sampleProps))
  } catch (error) {
    failures[`${specifier} ${name}`] = error.message
  }
}
console.log(JSON.stringify(failures))
