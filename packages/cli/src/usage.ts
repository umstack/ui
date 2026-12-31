import type { JSXOpeningElement, Program } from 'oxc-parser'
import { cliCatalog } from './catalog'
import { readTags, SPREAD } from './markup'
import { isStringLiteral, parseSource, walk } from './syntax'

export interface Usage {
  component: string
  props: string[]
}

const ADAPTER = /^@umstack\/(?:react|remix|solid|vue|svelte|angular|web)(?:\/|$)/
const elements = new Map(Object.entries(cliCatalog.customElements))

/** The `um-*` elements and adapter components a file uses, or `undefined` when it cannot be parsed. */
export function findUsage(path: string, source: string): Usage[] | undefined {
  if (!source.includes('@umstack/') && !source.includes('<um-')) return []
  if (path.endsWith('.html')) return elementUsage(source)
  return /\.(?:vue|svelte)$/.test(path) ? singleFileUsage(source) : scriptUsage(path, source)
}

const componentName = (exported: string): string => exported.replace(/^Um(?=[A-Z])/, '')

/** Finds the component behind a tag name such as `Btn` or `Um.Button`. */
function importedComponents(programs: readonly Program[]): (tag: string) => string | undefined {
  const names = new Map<string, string>()
  const namespaces = new Set<string>()
  for (const program of programs) {
    for (const statement of program.body) {
      if (statement.type !== 'ImportDeclaration' || !ADAPTER.test(statement.source.value)) continue
      for (const specifier of statement.specifiers) {
        if (specifier.type === 'ImportNamespaceSpecifier') namespaces.add(specifier.local.name)
        if (specifier.type !== 'ImportSpecifier') continue
        const imported = specifier.imported.type === 'Identifier' ? specifier.imported.name : specifier.imported.value
        if (/^[A-Z]/.test(imported)) names.set(specifier.local.name, componentName(imported))
      }
    }
  }
  return tag => {
    const [object, member] = tag.split('.')
    return member !== undefined && namespaces.has(object!) ? componentName(member) : names.get(tag)
  }
}

function scriptUsage(path: string, source: string): Usage[] | undefined {
  const parsed = parseSource(path, source)
  if (!parsed.ok) return undefined
  const resolve = importedComponents([parsed.program])
  const found: Usage[] = []
  walk(parsed.program, node => {
    if (node.type === 'JSXOpeningElement') {
      const tag = jsxTag(node)
      const component = tag && (elements.get(tag) ?? resolve(tag))
      if (component) found.push({ component, props: jsxProps(node) })
    }
    // Angular templates and `innerHTML` text.
    if (isStringLiteral(node)) found.push(...elementUsage(node.value))
    if (node.type === 'TemplateLiteral') found.push(...elementUsage(node.quasis.map(part => part.value.cooked ?? '').join('0')))
  })
  return found
}

function jsxTag({ name }: JSXOpeningElement): string | undefined {
  if (name.type === 'JSXIdentifier') return name.name
  return name.type === 'JSXMemberExpression' && name.object.type === 'JSXIdentifier' ? `${name.object.name}.${name.property.name}` : undefined
}

function jsxProps(opening: JSXOpeningElement): string[] {
  return opening.attributes.flatMap(attribute => {
    if (attribute.type === 'JSXSpreadAttribute') return [SPREAD]
    const name = attribute.name.type === 'JSXIdentifier' ? attribute.name.name : `${attribute.name.namespace.name}:${attribute.name.name.name}`
    const value = attribute.value?.type === 'JSXExpressionContainer' ? attribute.value.expression : undefined
    if (name !== 'setup' || value?.type !== 'ObjectExpression') return [name]
    return [name, ...value.properties.flatMap(property => {
      if (property.type !== 'Property' || property.computed || property.method || property.kind !== 'init') return []
      if (property.key.type === 'Identifier') return [`setup.${property.key.name}`]
      return isStringLiteral(property.key) ? [`setup.${property.key.value}`] : []
    })]
  })
}

function singleFileUsage(source: string): Usage[] | undefined {
  const scripts: Program[] = []
  let broken = false
  const markup = source
    .replace(/<script\b(?:"[^"]*"|'[^']*'|[^'">])*>([\s\S]*?)<\/script>/g, (_, script: string) => {
      const parsed = parseSource('script.ts', script)
      if (parsed.ok) scripts.push(parsed.program)
      else broken = true
      return ''
    })
    .replace(/<style\b[\s\S]*?<\/style>/g, '')
  if (broken) return undefined
  const resolve = importedComponents(scripts)
  return tagUsage(markup, tag => elements.get(tag) ?? resolve(tag) ?? resolve(pascalCase(tag)))
}

function elementUsage(markup: string): Usage[] {
  return markup.includes('<um-') ? tagUsage(markup, tag => elements.get(tag)) : []
}

function tagUsage(markup: string, resolve: (tag: string) => string | undefined): Usage[] {
  return readTags(markup).flatMap(tag => {
    const component = resolve(tag.name)
    return component ? [{ component, props: tag.attributes.flatMap(propName) }] : []
  })
}

/** Vue templates may write `<tab-list>` for `TabList`. */
function pascalCase(tag: string): string {
  return tag.includes('-') ? tag.replace(/(?:^|-)([a-z])/g, (_, letter: string) => letter.toUpperCase()) : tag
}

/** Removes the binding syntax of Vue, Angular and Svelte from an attribute. */
function propName(attribute: string): string[] {
  if (attribute === 'v-bind' || attribute === SPREAD) return [SPREAD]
  // Vue slots, Angular references and control flow, and other directives are not props.
  if (/^(?:#|\*|v-(?!bind:|on:|model)|(?:use|transition|in|out|animate|class|style):)/.test(attribute)) return []
  if (attribute === 'v-model') return ['modelValue']
  const name = attribute.replace(/^(?:v-(?:bind|on|model):|bind:|:|@)/, '').replace(/^\[\(?|^\(|\)?\]$|\)$/g, '').replace(/(?<=.)\..*$/, '')
  return [name]
}
