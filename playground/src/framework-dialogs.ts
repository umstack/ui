import { withFrameworkSelector, type FrameworkLoaders } from './framework-preview'
import { t } from './i18n'

type DialogKind = 'modal' | 'drawer' | 'alert-dialog'

const loaders: FrameworkLoaders<DialogKind> = {
  React: async () => (await import('./react-dialogs')).mountReactDialog,
  Vue: async () => (await import('./vue-dialogs')).mountVueDialog,
  Svelte: async () => (await import('./svelte-dialogs')).mountSvelteDialog,
  Solid: async () => (await import('./solid-dialogs')).mountSolidDialog,
  Angular: async () => (await import('./angular-dialogs')).mountAngularDialog,
}

export function withDialogFrameworkPreview(base: (container: HTMLElement) => () => void, kind: DialogKind) {
  return withFrameworkSelector(base, kind, loaders, () => ({
    heading: t('framework.dialog'),
    choice: t('framework.choose'),
  }), 'dialog-framework-preview')
}
