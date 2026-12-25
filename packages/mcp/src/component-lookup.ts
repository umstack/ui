import type { FrameworkId } from './catalog-types.js'
import type { ImportedName, ParsedTag } from './code-parser.js'
import type { ComponentPropsEntry, FrameworkPropsInfo, PropInfo, PropsManifest } from './props-types.js'

export interface KnownComponent {
  slug: string
  name: string
  info: FrameworkPropsInfo
  props: Map<string, PropInfo>
  events: Set<string>
  slots: Set<string>
  /** Whether the component accepts this HTML attribute or DOM event besides its own props. */
  acceptsNative(name: string): boolean
}

export type TagMatch =
  | { kind: 'component'; component: KnownComponent; missingImport?: boolean }
  /** A name that looks like an umstack component but is not one. */
  | { kind: 'unknown'; suggestion?: string }
  | { kind: 'other' }

/** Prop names from other libraries and older versions of umstack. */
const propAliases: Record<string, string> = {
  isDisabled: 'disabled',
  isLoading: 'loading',
  isRequired: 'required',
  isReadOnly: 'readOnly',
  isInvalid: 'errorMessage',
  isOpen: 'open',
  isSelected: 'selected',
  isIconOnly: 'iconOnly',
  isClearable: 'clearable',
  isDismissable: 'dismissable',
  onChange: 'onValueChange',
  onPress: 'onClick',
}

/** Compare names across `readOnly`, `read-only` and `readonly`. */
export const plain = (name: string) => name.replace(/-/g, '').toLowerCase()

function distance(a: string, b: string): number {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    const next = [i]
    for (let j = 1; j <= b.length; j++) {
      next[j] = Math.min(row[j]! + 1, next[j - 1]! + 1, row[j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1))
    }
    row = next
  }
  return row[b.length]!
}

export function closestName(target: string, candidates: Iterable<string>): string | undefined {
  const list = [...candidates]
  const alias = propAliases[target]
  const exact = list.find(name => plain(name) === plain(alias ?? target)) ?? list.find(name => plain(name) === plain(target))
  if (exact) return exact
  const [best] = list
    .map(name => ({ name, cost: distance(plain(target), plain(name)) }))
    .sort((a, b) => a.cost - b.cost)
  return best && best.cost <= Math.max(1, Math.floor(target.length / 3)) ? best.name : undefined
}

const jsxLike = new Set<FrameworkId>(['react', 'remix', 'solid', 'svelte'])
/** Names the framework itself reads on any component. */
const frameworkNames: Record<FrameworkId, readonly string[]> = {
  react: ['key'],
  solid: [],
  remix: ['key', 'setup'],
  svelte: [],
  vue: ['key', 'ref', 'is'],
  angular: [],
  web: ['is'],
}

const elementNames = (names: string[] | undefined) => (names ?? []).map(name => name === 'className' ? 'class' : name.toLowerCase())

/** Attributes that every HTML element has: the names on which the type packages of the frameworks agree. */
function globalAttributes(manifest: PropsManifest): { attributes: Set<string>; events: Set<string> } {
  const { react = {}, svelte = {}, solid = {} } = manifest.nativeAttributes ?? {}
  const lists = [react, svelte, solid].map(list => new Set([...elementNames(list.HTMLAttributes), ...elementNames(list.ElementAttributes)]))
  const [first, ...others] = lists
  return {
    attributes: new Set([...[...first!].filter(name => others.every(list => list.has(name))), 'class', 'role', 'nonce']),
    events: new Set([...elementNames(react.DOMAttributes), ...elementNames(svelte.DOMAttributes), ...elementNames(solid.EventHandlersElement)]
      .filter(name => name.startsWith('on')).map(name => name.slice(2))),
  }
}

/** The HTML attributes that one adapter takes from its framework's element types. */
function nativeNames(manifest: PropsManifest, framework: FrameworkId, info: FrameworkPropsInfo | undefined): string[] {
  const without = new Set(info?.native?.without)
  return (info?.native?.from ?? [])
    .flatMap(name => manifest.nativeAttributes?.[framework]?.[name] ?? [])
    .filter(name => !without.has(name))
}

function nativeCheck(framework: FrameworkId, manifest: PropsManifest, globals: ReturnType<typeof globalAttributes>, component: ComponentPropsEntry): KnownComponent['acceptsNative'] {
  const own = new Set([...frameworkNames[framework], ...nativeNames(manifest, framework, component.frameworks[framework])])
  // The types are exact here, and TypeScript accepts every name with a hyphen in JSX.
  if (jsxLike.has(framework)) return name => own.has(name) || (framework !== 'svelte' ? name.includes('-') : /^(?:aria|data)-/.test(name))
  // Vue and Angular put other attributes on the rendered element, and a custom element is an element itself.
  // Attributes such as `maxlength` count when another adapter accepts them on the same component.
  const onThisElement = new Set((['react', 'svelte', 'solid'] as const).flatMap(id => [
    ...elementNames(nativeNames(manifest, id, component.frameworks[id])),
    ...elementNames(component.frameworks[id]?.props.filter(prop => prop.native).map(prop => prop.name)),
  ]))
  return name => {
    const lower = name.toLowerCase()
    return own.has(name) || /^(?:aria|data)-/.test(lower) || globals.attributes.has(lower) || onThisElement.has(lower)
      || globals.events.has(lower) || (lower.startsWith('on') && globals.events.has(lower.slice(2)))
  }
}

/** Find the umstack component behind a tag, by selector or by the name that the code imports. */
export function createComponentLookup(framework: FrameworkId, manifest: PropsManifest | undefined, code: string, imports: Map<string, ImportedName>) {
  const byExport = new Map<string, KnownComponent>()
  const byTag = new Map<string, KnownComponent>()
  const byAttribute = new Map<string, KnownComponent>()
  const globals = manifest ? globalAttributes(manifest) : undefined

  for (const component of manifest?.components ?? []) {
    const info = component.frameworks[framework]
    if (!info) continue
    const known: KnownComponent = {
      slug: component.slug,
      name: component.name,
      info,
      props: new Map(info.props.map(prop => [prop.name, prop])),
      events: new Set(info.events),
      // Angular lists a marker attribute as its selector, `[actions]`.
      slots: new Set(info.slots?.map(slot => slot.replace(/^\[(.+)\]$/, '$1'))),
      acceptsNative: nativeCheck(framework, manifest!, globals!, component),
    }
    byExport.set(info.exportName, known)
    for (const selector of info.tagName?.split(',') ?? []) {
      const attribute = /\[([\w-]+)\]$/.exec(selector.trim())
      if (attribute) byAttribute.set(attribute[1]!.toLowerCase(), known)
      else byTag.set(selector.trim().toLowerCase(), known)
    }
  }

  const isUmstack = (source: string) => new RegExp(`^@umstack/${framework}(?:/|$)|(?:^|/)packages/${framework}/`).test(source)
  const hasImports = /^\s*import\s/m.test(code)

  const match = (tag: ParsedTag): TagMatch => {
    if (framework === 'web' || framework === 'angular') {
      const name = tag.tagName.toLowerCase()
      const component = byTag.get(name) ?? tag.attrs.map(attr => byAttribute.get(attr.name.toLowerCase())).find(Boolean)
      if (component) {
        const missingImport = framework === 'angular' && code.includes('@umstack/angular') && !new RegExp(`\\b${component.info.exportName}\\b`).test(code)
        return { kind: 'component', component, missingImport }
      }
      return name.startsWith('um-') && byTag.size > 0 ? { kind: 'unknown', suggestion: closestName(name, byTag.keys()) } : { kind: 'other' }
    }

    // Vue also accepts `<date-picker>`; a name without a hyphen would be an HTML element.
    const local = framework === 'vue' && tag.tagName.includes('-')
      ? tag.tagName.replace(/(?:^|-)([a-z])/g, (_, letter: string) => letter.toUpperCase())
      : tag.tagName
    if (!/^[A-Z]/.test(local)) return { kind: 'other' }
    const [head = local, member] = local.split('.')
    const imported = imports.get(head)
    if (imported) {
      if (!isUmstack(imported.source)) return { kind: 'other' }
      const name = imported.imported === '*' ? member ?? '' : imported.imported
      const component = byExport.get(name)
      if (component) return { kind: 'component', component }
      return byExport.size > 0 ? { kind: 'unknown', suggestion: closestName(name, byExport.keys()) } : { kind: 'other' }
    }
    const component = byExport.get(local)
    if (!component || new RegExp(`\\b(?:const|let|var|function|class)\\s+(?:[{[][^}\\]]*\\b)?${head}\\b`).test(code)) return { kind: 'other' }
    return { kind: 'component', component, missingImport: hasImports }
  }

  return { match, isAttributeSelector: (name: string) => byAttribute.has(name.toLowerCase()) }
}
