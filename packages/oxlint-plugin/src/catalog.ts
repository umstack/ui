interface PluginCatalog {
  interactiveControls: string[]
  accentColors: Record<string, string>
  webTags: Record<string, string>
  angularTags: Record<string, string>
  templateProps: Record<string, Record<string, string[]>>
}

/** `vite.config.ts` reads it from the source of the other packages when the plugin is built. */
declare const __UMSTACK_OXLINT_CATALOG__: PluginCatalog

/** The umstack components that render a button or a link. */
export const interactiveControls = new Set(__UMSTACK_OXLINT_CATALOG__.interactiveControls)

/** The accent token that has a color in the light theme, by lowercase hex value. */
export const accentColors = new Map(Object.entries(__UMSTACK_OXLINT_CATALOG__.accentColors))

/** The component of each custom element, without the `Um` of its class. */
export const webTags = new Map(Object.entries(__UMSTACK_OXLINT_CATALOG__.webTags))
export const angularTags = new Map(Object.entries(__UMSTACK_OXLINT_CATALOG__.angularTags))

/** The props of a component in Vue, Svelte, Angular and Web Components, in camel case. */
export function hasTemplateProp(framework: string, component: string, prop: string): boolean {
  const components = __UMSTACK_OXLINT_CATALOG__.templateProps[framework]
  const props = components === undefined ? undefined : components[component]
  return props !== undefined && props.includes(prop)
}
