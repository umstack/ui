interface PluginCatalog {
  interactiveControls: string[]
  accentColors: Record<string, string>
}

/** `vite.config.ts` reads it from the source of the other packages when the plugin is built. */
declare const __UMSTACK_OXLINT_CATALOG__: PluginCatalog

/** The umstack components that render a button or a link. */
export const interactiveControls = new Set(__UMSTACK_OXLINT_CATALOG__.interactiveControls)

/** The accent token that has a color in the light theme, by lowercase hex value. */
export const accentColors = new Map(Object.entries(__UMSTACK_OXLINT_CATALOG__.accentColors))
