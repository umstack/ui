import { mount, unmount } from 'svelte'
import PlaygroundSvelteI18n from './PlaygroundSvelteI18n.svelte'
import SvelteDialogExample from './SvelteDialogExample.svelte'

export function mountSvelteDialog(
  container: HTMLElement,
  kind: 'modal' | 'drawer' | 'alert-dialog',
): () => void {
  const app = mount(PlaygroundSvelteI18n, {
    target: container,
    props: { component: SvelteDialogExample, componentProps: { kind } },
  })
  return () => { void unmount(app) }
}
