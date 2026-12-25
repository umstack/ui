import { supportsScopedElementRegistries, type BrowserFeatureEnv } from '@umstack/core'

export interface ScopedRegistryTrialResult {
  readonly mode: 'native' | 'fallback'
  readonly versionsMounted: readonly string[]
  /** Why the page cannot hold two versions, when it cannot. */
  readonly error?: string
}

interface TrialPill extends HTMLElement {
  readonly version?: string
}

const tag = 'um-trial-pill'

/**
 * Puts two versions of `<um-trial-pill>` on one page, each from its own registry and without Shadow DOM.
 * This is a trial, not library code: see docs/decisions/2026-12-25-browser-features.md for its result.
 */
export function runScopedRegistryTrial(
  container: HTMLElement,
  options: { locale?: 'en' | 'uk'; env?: BrowserFeatureEnv } = {},
): ScopedRegistryTrialResult {
  const uk = options.locale === 'uk'
  const doc = container.ownerDocument
  container.replaceChildren()

  let error: string
  if (supportsScopedElementRegistries(options.env)) {
    try {
      const Registry = (options.env?.CustomElementRegistry ?? globalThis.CustomElementRegistry) as typeof CustomElementRegistry
      const row = doc.createElement('div')
      row.className = 'bf-trial-row'
      const versions = [
        ['1.0', class extends HTMLElement { get version() { return '1.0' } }],
        ['2.0', class extends HTMLElement { get version() { return '2.0' } }],
      ] as const
      for (const [version, Pill] of versions) {
        const customElementRegistry = new Registry()
        customElementRegistry.define(tag, Pill)
        // Without the option the element would use the registry of the page.
        const pill = doc.createElement(tag, { customElementRegistry } as ElementCreationOptions) as TrialPill
        if (pill.version !== version) throw new Error(`<${tag}> ${version} was not created from its own registry`)
        pill.className = 'bf-trial-host'
        pill.dataset.trialVersion = version
        pill.textContent = `<${tag}> ${pill.version}`
        row.append(pill)
      }
      container.append(row, finding(doc, uk))
      return { mode: 'native', versionsMounted: versions.map(([version]) => version) }
    } catch (caught) {
      error = caught instanceof Error ? caught.message : String(caught)
    }
  } else {
    error = collisionInGlobalRegistry()
  }

  const box = doc.createElement('div')
  box.className = 'bf-trial-fallback'
  const note = doc.createElement('p')
  note.textContent = uk
    ? 'Цей браузер не може розмістити дві версії одного тегу на сторінці. Він повідомляє:'
    : 'This browser cannot keep two versions of one tag on a page. It reports:'
  const code = doc.createElement('code')
  code.className = 'bf-trial-error'
  code.textContent = error
  box.append(note, code, finding(doc, uk))
  container.append(box)
  return { mode: 'fallback', versionsMounted: [], error }
}

/** The error an application gets today when it loads a second version. */
function collisionInGlobalRegistry(): string {
  const name = 'um-trial-global-probe'
  try {
    if (!customElements.get(name)) customElements.define(name, class extends HTMLElement {})
    customElements.define(name, class extends HTMLElement {})
    return 'new CustomElementRegistry() is not available'
  } catch (error) {
    return error instanceof Error ? error.message : String(error)
  }
}

function finding(doc: Document, uk: boolean): HTMLElement {
  const text = doc.createElement('p')
  text.className = 'bf-feature-note'
  text.textContent = uk
    ? '@umstack/web поки що реєструє теги для всієї сторінки. Окремі реєстри потребують змін у пакеті, а стилі обох версій однаково мали б спільні класи й токени. Тож використовуйте на сторінці одну версію або винесіть другу в iframe.'
    : '@umstack/web still registers its tags for the whole page. Separate registries need changes in the package, and both versions would still share CSS classes and tokens. Use one version per page, or put the second one in an iframe.'
  return text
}
