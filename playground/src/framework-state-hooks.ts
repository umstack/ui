import { withFrameworkSelector, type FrameworkLoaders } from './framework-preview'
import { getLocale } from './i18n'
import './state-hooks-examples.css'

const loaders: FrameworkLoaders<'state-hooks'> = {
  React: async () => (await import('./react-state-hooks-example')).mountReactStateHooks,
  Vue: async () => (await import('./vue-state-hooks-example')).mountVueStateHooks,
  Svelte: async () => {
    const [{ mount, unmount }, { default: Example }] = await Promise.all([
      import('svelte'),
      import('./SvelteStateHooksExample.svelte'),
    ])
    return (target) => {
      const app = mount(Example, { target })
      return () => { void unmount(app) }
    }
  },
  Solid: async () => (await import('./solid-state-hooks-example')).mountSolidStateHooks,
  Angular: async () => (await import('./angular-state-hooks-example')).mountAngularStateHooks,
  Remix: async () => (await import('./remix-state-hooks-example')).mountRemixStateHooks,
}

export function withStateHooksExamples(base: (container: HTMLElement) => void | (() => void)) {
  return withFrameworkSelector(base, 'state-hooks', loaders, () => getLocale() === 'uk'
    ? { heading: 'Хуки стану у вашому фреймворку', choice: 'Оберіть фреймворк' }
    : { heading: 'State hooks in your framework', choice: 'Choose a framework' })
}
