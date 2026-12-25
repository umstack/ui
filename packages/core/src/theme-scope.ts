const dark = '[data-theme="dark"], .dark'
const light = '[data-theme="light"], .light'

export interface ThemeScopeSelectors {
  /** The scope and every theme inside it. */
  readonly shared: string
  readonly light: string
  readonly dark: string
}

/**
 * Selectors for a theme that belongs to one part of a page. The scope follows the nearest theme around it,
 * also when that is a light part of a dark page, and themes inside the scope keep its colors.
 * Give `boundary` when scopes can be inside each other, so that the outer one does not reach into the inner one.
 */
export function themeScopeSelectors(scope: string, boundary?: string): ThemeScopeSelectors {
  const inside = boundary ? `:not(${boundary}, ${scope} :is(${boundary}) *)` : ''
  return {
    shared: `${scope},\n${scope} :is([data-theme], .light, .dark)${inside}`,
    light: [
      `${scope}:not(${dark}, :is(${dark}) *)`,
      `${scope}[data-theme="light"]`,
      `${scope}.light`,
      `:is(${dark}) :is(${light}) ${scope}:not(${dark})`,
      `${scope} :is(${light})${inside}`,
    ].join(',\n'),
    dark: [
      `:is(${dark}) ${scope}:not(${light}, :is(${dark}) :is(${light}) *)`,
      `${scope}[data-theme="dark"]`,
      `${scope}.dark`,
      `${scope} :is(${dark})${inside}`,
    ].join(',\n'),
  }
}
