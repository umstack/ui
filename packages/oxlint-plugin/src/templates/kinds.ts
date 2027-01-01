import type { ESTree } from '@oxlint/plugins'
import { adapterSource, webElement, type ElementKind, type Framework } from '../jsx.js'
import { angularTags } from '../catalog.js'

export interface ImportedName {
  source: string
  /** Missing for a default or namespace import. */
  imported: string | undefined
  isNamespace: boolean
  node: ESTree.Node
}

/** The names that the script of a file imports, by their local name. */
export function readImports(program: ESTree.Program): Map<string, ImportedName> {
  const imports = new Map<string, ImportedName>()
  for (const statement of program.body) {
    if (statement.type !== 'ImportDeclaration' || statement.importKind === 'type') continue
    for (const specifier of statement.specifiers) {
      let imported: string | undefined
      if (specifier.type === 'ImportSpecifier') {
        if (specifier.importKind === 'type') continue
        imported = specifier.imported.type === 'Identifier' ? specifier.imported.name : String(specifier.imported.value)
      }
      imports.set(specifier.local.name, {
        source: String(statement.source.value), imported, isNamespace: specifier.type === 'ImportNamespaceSpecifier', node: specifier,
      })
    }
  }
  return imports
}

const pascalCase = (name: string): string => name.replace(/(?:^|-)([a-z])/g, (_, letter: string) => letter.toUpperCase())

/** What a tag of a Vue or Svelte template refers to. */
export function importedKind(tag: string, isComponent: boolean, imports: ReadonlyMap<string, ImportedName>): ElementKind {
  const [local = tag, member] = tag.split('.')
  const pascal = pascalCase(local)
  const binding = imports.get(local) ?? imports.get(pascal) ?? imports.get(pascal.charAt(0).toLowerCase() + pascal.slice(1))
  if (binding === undefined || (!isComponent && !tag.includes('-'))) {
    return webElement(tag) ?? (isComponent ? { type: 'foreign', name: tag, source: undefined } : { type: 'native', name: tag })
  }
  const name = member ?? binding.imported ?? local
  const adapter = adapterSource.exec(binding.source)
  if (adapter !== null && (binding.isNamespace ? member !== undefined : binding.imported !== undefined && member === undefined)) {
    return { type: 'umstack', framework: adapter[1] as Framework, name }
  }
  return { type: 'foreign', name, source: binding.source }
}

/** What a tag of an Angular template refers to. Some tags exist in both packages, so the import decides. */
export function angularKind(tag: string, imports: ReadonlyMap<string, ImportedName>): ElementKind {
  const component = angularTags.get(tag)
  const isImported = [...imports.values()].some(({ source, imported }) =>
    source.startsWith('@umstack/angular') && (imported === `Um${component}` || !String(imported).startsWith('Um')))
  if (component !== undefined && isImported) return { type: 'umstack', framework: 'angular', name: component }
  if (component === undefined) {
    const web = webElement(tag)
    if (web !== undefined) return web
  }
  return tag.includes('-') ? { type: 'foreign', name: tag, source: undefined } : { type: 'native', name: tag.replace(/^:\w+:/, '') }
}
