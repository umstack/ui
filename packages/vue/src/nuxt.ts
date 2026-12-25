import { umstackVueComponents, umstackVueComposables } from 'virtual:umstack-vue-manifest'

export interface UmstackNuxtComponentEntry {
  readonly name: string
  readonly subpath: string
}

export interface UmstackNuxtComposableEntry {
  readonly name: string
  readonly subpath: string
}

export interface UmstackNuxtOptions {
  /**
   * Prefix added to auto-imported component names.
   * Defaults to `'Um'` (`<UmButton>`, `<UmInput>`). Pass `''` to register bare names (`<Button>`).
   */
  prefix?: string
  /**
   * Automatically add `@umstack/core/css` to `nuxt.options.css`.
   * Defaults to `true`.
   */
  css?: boolean
  /**
   * Automatically register composables from `@umstack/vue/hooks` and `@umstack/vue/toast`.
   * Defaults to `true`.
   */
  composables?: boolean
  /**
   * Register only these base component names (e.g. `['Button', 'Input']`).
   * Omit to register all exported `@umstack/vue` components.
   */
  include?: readonly string[]
  /**
   * Skip these base component names when registering auto-imports.
   */
  exclude?: readonly string[]
}

export interface ResolvedUmstackNuxtOptions {
  prefix: string
  css: boolean
  composables: boolean
  include: readonly string[] | undefined
  exclude: readonly string[]
}

export interface NuxtComponentRegistration {
  pascalName: string
  kebabName: string
  export: string
  filePath: string
  shortPath: string
  chunkName: string
  global?: boolean
  prefetch: boolean
  preload: boolean
  mode?: 'all' | 'client' | 'server'
}

export interface NuxtImportRegistration {
  name: string
  as: string
  from: string
}

/** The part of an unimport preset that names what Nuxt itself auto-imports. */
export interface NuxtImportPreset {
  imports?: readonly (string | { name?: string, as?: string } | NuxtImportPreset)[]
}

export interface NuxtLike {
  options: {
    css?: string[]
    build?: {
      transpile?: (string | RegExp | ((ctx: unknown) => unknown))[]
    }
    umstack?: UmstackNuxtOptions
  }
  hook: (name: string, callback: (...args: any[]) => void) => void
}

export interface UmstackNuxtModuleMeta {
  readonly name: string
  readonly configKey: string
  readonly compatibility: {
    readonly nuxt: string
  }
}

export interface UmstackNuxtModule {
  (inlineOptions: UmstackNuxtOptions | undefined, nuxt: NuxtLike): void
  readonly meta: UmstackNuxtModuleMeta
  getMeta: () => UmstackNuxtModuleMeta
  getOptions: (inlineOptions?: UmstackNuxtOptions, nuxt?: NuxtLike) => ResolvedUmstackNuxtOptions
}

export const umstackNuxtComponents: readonly UmstackNuxtComponentEntry[] = umstackVueComponents
export const umstackNuxtComposables: readonly UmstackNuxtComposableEntry[] = umstackVueComposables

export function toKebabCase(name: string): string {
  return name
    .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1-$2')
    .toLowerCase()
}

export function resolveUmstackNuxtOptions(
  inlineOptions?: UmstackNuxtOptions,
  nuxt?: NuxtLike,
): ResolvedUmstackNuxtOptions {
  const fromConfig = nuxt?.options?.umstack ?? {}
  const merged = { ...fromConfig, ...inlineOptions }
  return {
    prefix: merged.prefix ?? 'Um',
    css: merged.css ?? true,
    composables: merged.composables ?? true,
    include: merged.include ? [...merged.include] : undefined,
    exclude: merged.exclude ? [...merged.exclude] : [],
  }
}

/** Every name that Nuxt's own presets already auto-import. */
function presetNames(presets: readonly NuxtImportPreset[]): string[] {
  return presets.flatMap(preset => (preset.imports ?? []).flatMap((item) => {
    if (typeof item === 'string') return [item]
    if ('imports' in item) return presetNames([item])
    const { as, name } = item as { name?: string, as?: string }
    return as ?? name ?? []
  }))
}

function pushUnique<T>(list: T[], item: T): void {
  if (!list.includes(item)) list.push(item)
}

const moduleMeta: UmstackNuxtModuleMeta = {
  name: '@umstack/vue/nuxt',
  configKey: 'umstack',
  compatibility: {
    nuxt: '>=4.0.0',
  },
}

const umstackNuxtModuleImpl = (inlineOptions: UmstackNuxtOptions | undefined, nuxt: NuxtLike): void => {
  const resolved = resolveUmstackNuxtOptions(inlineOptions, nuxt)

  nuxt.options.css ??= []
  if (resolved.css) pushUnique(nuxt.options.css, '@umstack/core/css')

  nuxt.options.build ??= {}
  nuxt.options.build.transpile ??= []
  pushUnique(nuxt.options.build.transpile, '@umstack/vue')
  pushUnique(nuxt.options.build.transpile, '@umstack/core')

  const includeSet = resolved.include ? new Set(resolved.include) : null
  const excludeSet = new Set(resolved.exclude)

  nuxt.hook('components:extend', (components: NuxtComponentRegistration[]) => {
    const existingNames = new Set(components.map(item => item.pascalName))
    for (const entry of umstackNuxtComponents) {
      if (includeSet && !includeSet.has(entry.name)) continue
      if (excludeSet.has(entry.name)) continue
      const pascalName = `${resolved.prefix}${entry.name}`
      if (existingNames.has(pascalName)) continue
      existingNames.add(pascalName)
      const filePath = `@umstack/vue/${entry.subpath}`
      components.push({
        pascalName,
        kebabName: toKebabCase(pascalName),
        export: entry.name,
        filePath,
        shortPath: filePath,
        chunkName: `umstack/${entry.subpath}`,
        prefetch: false,
        preload: false,
        mode: 'all',
      })
    }
  })

  if (resolved.composables) {
    // Keep the list itself: other modules may still add presets after this hook runs.
    let presets: readonly NuxtImportPreset[] = []
    nuxt.hook('imports:sources', (sources: NuxtImportPreset[]) => { presets = sources })
    nuxt.hook('imports:extend', (imports: NuxtImportRegistration[]) => {
      const existing = new Set(imports.map(item => item.as || item.name))
      const builtIn = new Set(presetNames(presets))
      for (const entry of umstackNuxtComposables) {
        // Nuxt has a `useAnnouncer` of its own. Replacing it would change the behavior of the application.
        const as = builtIn.has(entry.name)
          ? entry.name.replace(/^use/, `use${resolved.prefix || 'Um'}`)
          : entry.name
        if (existing.has(as)) continue
        existing.add(as)
        imports.push({ name: entry.name, as, from: `@umstack/vue/${entry.subpath}` })
      }
    })
  }
}

export const umstackNuxtModule: UmstackNuxtModule = Object.assign(umstackNuxtModuleImpl, {
  meta: moduleMeta,
  getMeta: () => moduleMeta,
  getOptions: resolveUmstackNuxtOptions,
})

export default umstackNuxtModule
