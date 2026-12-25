interface PluginCatalogData {
  components: string[]
  interactiveControls: string[]
  themeTokens: string[]
}

declare const __UMSTACK_OXLINT_CATALOG__: PluginCatalogData

const data: PluginCatalogData = __UMSTACK_OXLINT_CATALOG__

/** All public component names read from workspace adapter barrels at build time. */
export const allUmstackComponents = new Set<string>(data.components)

/** Interactive button and link components derived from workspace exports at build time. */
export const interactiveUmstackControls = new Set<string>(data.interactiveControls)

/** Available `--um-*` CSS custom property names read from core CSS at build time. */
export const themeTokenNames = new Set<string>(data.themeTokens)
