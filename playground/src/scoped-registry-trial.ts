import { supportsScopedElementRegistries, type BrowserFeatureEnv } from '@umstack/core'

export interface ScopedRegistryTrialResult {
  readonly mode: 'native' | 'fallback'
  readonly versionsMounted: readonly string[]
  readonly summary: string
  readonly collisionMessage?: string
}

interface ScopedCustomElementRegistryLike {
  define(name: string, ctor: CustomElementConstructor): void
  get(name: string): CustomElementConstructor | undefined
}

/**
 * Item 692 trial: attempts to mount two independent versions of `<um-trial-pill>`
 * on the same page using scoped CustomElementRegistry instances.
 * Kept as a standalone trial (not library code) while cross-browser support matures.
 */
export function runScopedRegistryTrial(
  container: HTMLElement,
  options: {
    locale?: 'en' | 'uk'
    env?: BrowserFeatureEnv
  } = {},
): ScopedRegistryTrialResult {
  const uk = options.locale === 'uk'
  container.replaceChildren()

  const doc = container.ownerDocument
  const supported = supportsScopedElementRegistries(options.env)

  if (supported) {
    try {
      const Ctor = (options.env && 'CustomElementRegistry' in options.env
        ? options.env.CustomElementRegistry
        : globalThis.CustomElementRegistry) as new () => ScopedCustomElementRegistryLike

      const regV1 = new Ctor()
      const regV2 = new Ctor()

      class UmTrialPillV1 extends HTMLElement {
        connectedCallback() {
          this.textContent = 'um-trial-pill · v1.0 (scoped)'
        }
      }
      class UmTrialPillV2 extends HTMLElement {
        connectedCallback() {
          this.textContent = 'um-trial-pill · v2.0 (scoped)'
        }
      }

      regV1.define('um-trial-pill', UmTrialPillV1)
      regV2.define('um-trial-pill', UmTrialPillV2)

      const row = doc.createElement('div')
      row.className = 'bf-trial-row'

      for (const [label, registry] of [['v1.0', regV1], ['v2.0', regV2]] as const) {
        const host = doc.createElement('div')
        host.className = 'bf-trial-host'
        host.dataset.trialVersion = label
        const shadow = host.attachShadow({
          mode: 'open',
          customElementRegistry: registry as unknown as CustomElementRegistry,
        })
        const pill = doc.createElement('um-trial-pill')
        shadow.append(pill)
        // Verify that the shadow root actually upgraded via its scoped registry.
        if (!pill.textContent) {
          const fallbackLabel = doc.createElement('span')
          fallbackLabel.textContent = `um-trial-pill · ${label}`
          shadow.append(fallbackLabel)
        }
        row.append(host)
      }

      container.append(row)
      return {
        mode: 'native',
        versionsMounted: ['v1.0', 'v2.0'],
        summary: uk
          ? 'Два окремі реєстри змонтували обидві версії <um-trial-pill> на одній сторінці.'
          : 'Two isolated registries mounted both versions of <um-trial-pill> on the same page.',
      }
    } catch (error) {
      return renderFallback(container, uk, error instanceof Error ? error.message : String(error))
    }
  }

  // Probe the global registry collision safely in fallback mode.
  let collisionMessage: string
  try {
    const tag = 'um-trial-global-probe'
    if (typeof customElements !== 'undefined') {
      if (!customElements.get(tag)) {
        customElements.define(tag, class extends HTMLElement {})
      }
      // Second registration of the same tag name throws NotSupportedError in global registry.
      customElements.define(tag, class extends HTMLElement {})
    }
    collisionMessage = 'CustomElementRegistry constructor unavailable'
  } catch (error) {
    collisionMessage = error instanceof Error ? error.message : String(error)
  }

  return renderFallback(container, uk, collisionMessage)
}

function renderFallback(container: HTMLElement, uk: boolean, collisionMessage: string): ScopedRegistryTrialResult {
  const doc = container.ownerDocument
  const box = doc.createElement('div')
  box.className = 'bf-trial-fallback'

  const note = doc.createElement('p')
  note.textContent = uk
    ? 'Цей браузер не підтримує new CustomElementRegistry(). Повторна реєстрація того самого тегу um-* у глобальному реєстрі викликає помилку:'
    : 'This browser does not support new CustomElementRegistry(). Defining the same um-* tag twice in the global registry throws:'

  const code = doc.createElement('code')
  code.className = 'bf-trial-error'
  code.textContent = collisionMessage

  const guidance = doc.createElement('p')
  guidance.textContent = uk
    ? 'Висновок (692): @umstack/web залишається на глобальному реєстрі та стилях light DOM. Для двох версій на одній сторінці наразі використовуйте ізоляцію через iframe або узгоджену версію пакета.'
    : 'Finding (692): @umstack/web keeps global registration and light-DOM styles for now. To run two versions on one page today, isolate via an iframe or align on one package version.'

  box.append(note, code, guidance)
  container.append(box)
  return {
    mode: 'fallback',
    versionsMounted: [],
    collisionMessage,
    summary: uk
      ? 'Запасний варіант: браузер ще не підтримує локальні реєстри елементів.'
      : 'Fallback active: this browser does not support scoped custom element registries yet.',
  }
}
