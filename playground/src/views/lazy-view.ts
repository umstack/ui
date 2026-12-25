import { t } from '../i18n'
import { clear, el } from '../ui'

/** Draws a page and returns its cleanup, when it needs one. */
export type RenderView = (container: HTMLElement) => (() => void) | void

/**
 * Loads the code of a page when a visitor opens it, so it adds nothing to the first load of the site.
 * Leaving before the code arrives cancels the page; a failed load offers another try.
 */
export function mountLazyView(container: HTMLElement, load: () => Promise<RenderView>, onReady?: () => void): () => void {
  let disposed = false
  let cleanup: (() => void) | void

  const attempt = async () => {
    clear(container)
    container.append(el('p', { className: 'lazy-view__status', role: 'status' }, t('view.loading')))
    try {
      const render = await load()
      if (disposed) return
      clear(container)
      cleanup = render(container)
    } catch (error) {
      if (disposed) return
      console.error(error)
      container.replaceChildren(el('div', { className: 'lazy-view__error', role: 'alert' },
        el('p', null, t('view.loadError')),
        el('button', {
          type: 'button',
          className: 'preview__retry',
          onClick() {
            // The button goes away with the message, so keep the focus on the page.
            container.focus({ preventScroll: true })
            void attempt()
          },
        }, t('preview.retry'))))
      return
    }
    onReady?.()
  }

  void attempt()
  return () => {
    disposed = true
    cleanup?.()
  }
}
