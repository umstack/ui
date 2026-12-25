import type { CatalogKind } from './catalog-example-data'
import { withFrameworkSelector, type FrameworkLoaders } from './framework-preview'
import { t } from './i18n'

const loaders: FrameworkLoaders<CatalogKind> = {
  React: async () => (await import('./react-catalog-examples')).mount,
  Vue: async () => (await import('./vue-catalog-examples')).mount,
  Svelte: async () => {
    const [{ mount, unmount }, { default: Wrapper }, { default: Example }] = await Promise.all([
      import('svelte'),
      import('./PlaygroundSvelteI18n.svelte'),
      import('./SvelteCatalogExample.svelte'),
    ])
    return (target, kind) => {
      const app = mount(Wrapper, { target, props: { component: Example, componentProps: { kind } } })
      return () => { void unmount(app) }
    }
  },
  Solid: async () => (await import('./solid-catalog-examples')).mount,
  Angular: async () => (await import('./angular-catalog-examples')).mount,
}

export function withCatalogPreview(base: (container: HTMLElement) => void | (() => void), kind: CatalogKind) {
  // Nothing mounts until a framework is chosen, so page-wide queries still match only the main demo.
  return withFrameworkSelector(base, kind, loaders, () => ({
    heading: t('framework.adapter'),
    choice: t('framework.choose'),
  }))
}
