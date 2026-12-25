import type { BrowserFeatureId } from '@umstack/core'

export interface BrowserFeature {
  readonly id: BrowserFeatureId
  readonly name: string
  /** First version of each browser with the whole feature. */
  readonly support: string
}

/** Versions from @mdn/browser-compat-data 8.1.14 (2026-12-17). */
export const browserFeatureCatalog: readonly BrowserFeature[] = [
  { id: 'css-scope', name: '@scope', support: 'Chrome 118 · Firefox 146 · Safari 26.4' },
  { id: 'container-style-queries', name: '@container style()', support: 'Chrome 111 · Firefox 151 · Safari 18' },
  { id: 'custom-highlights', name: 'CSS.highlights', support: 'Chrome 105 · Firefox 149 · Safari 17.2' },
  { id: 'command-invoker', name: 'commandfor / command', support: 'Chrome 139 · Firefox 144 · Safari 26.2' },
  { id: 'open-pseudo', name: ':open', support: 'Chrome 133 · Firefox 136 · Safari 26.5' },
  { id: 'toggle-event-source', name: 'ToggleEvent.source', support: 'Chrome 140 · Firefox 145 · Safari 26.5' },
  { id: 'trusted-types', name: 'Trusted Types', support: 'Chrome 83 · Firefox 148 · Safari 26' },
  { id: 'scoped-element-registries', name: 'new CustomElementRegistry()', support: 'Chrome 146 · Firefox 159 · Safari 26' },
  { id: 'base-select', name: 'appearance: base-select', support: 'Chrome 135 · Safari 27' },
  { id: 'view-transition-types', name: 'View Transition Types', support: 'Chrome 125 · Firefox 147 · Safari 18.2' },
]
