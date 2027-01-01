import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { ancestors, dependenciesOf, readJsonObject } from './files'

/** One adapter per framework. `web` is for plain custom elements. */
export const ADAPTERS = ['web', 'react', 'remix', 'vue', 'svelte', 'solid', 'angular'] as const
export type Adapter = (typeof ADAPTERS)[number]

/** The adapter for a framework that the project already uses. Remix comes first, as its projects may also hold React. */
const FRAMEWORKS = [['@remix-run/component', 'remix'], ['react', 'react'], ['vue', 'vue'], ['svelte', 'svelte'], ['solid-js', 'solid'], ['@angular/core', 'angular']] as const

export function isAdapter(name: string): name is Adapter {
  return ADAPTERS.some(adapter => adapter === name)
}

/** The umstack adapters that the dependencies name, or the adapters for their frameworks when there are none. */
export function adaptersFor(dependencies: Map<string, string>): Adapter[] {
  const declared = ADAPTERS.filter(id => dependencies.has(`@umstack/${id}`))
  return declared.length > 0 ? declared : FRAMEWORKS.filter(([framework]) => dependencies.has(framework)).map(([, adapter]) => adapter)
}

/** The one adapter of the project around a folder, or why it is not certain. */
export function findAdapter(directory: string): { adapter: Adapter } | { error: string } {
  for (const folder of ancestors(directory)) {
    const manifest = readJsonObject(join(folder, 'package.json'))
    if (manifest.kind === 'invalid') return { error: `package.json cannot be read: ${manifest.reason}` }
    if (manifest.kind === 'object') {
      const [adapter, ...others] = adaptersFor(dependenciesOf(manifest.value, 'peerDependencies', 'devDependencies', 'dependencies'))
      if (adapter === undefined) return { error: 'The closest package.json names no framework that umstack supports.' }
      if (others.length > 0) return { error: `The closest package.json names more than one framework: ${[adapter, ...others].join(', ')}.` }
      return { adapter }
    }
    // The end of the repository. A package.json above it belongs to something else.
    if (existsSync(join(folder, '.git'))) break
  }
  return { error: 'There is no package.json here or in a folder above, so the framework is not known.' }
}
