import { BUILTIN_DOCS_PAGES, docsPageTitle } from '../docs-pages'
import { hasPageTexts, t } from '../i18n'
import { el } from '../ui'
import type { RenderView } from './lazy-view'

/**
 * Draws a page whose texts exist in English and Ukrainian only. In another language the English text is
 * marked as English and reads left to right, and a short note says why it is not translated.
 */
export function renderPageText(container: HTMLElement, render: RenderView): (() => void) | undefined {
  if (hasPageTexts()) return render(container) ?? undefined

  const { lang, dir } = document.documentElement
  const page = el('div', { className: 'page-text', lang: 'en', dir: 'ltr' })
  container.replaceChildren(el('p', { className: 'page-text__note', role: 'note' }, t('page.englishNote')), page)
  const cleanup = render(page) ?? undefined
  // Titles of these pages come from the interface texts, so they are in the chosen language.
  const heading = page.querySelector<HTMLElement>('h1')
  if (heading && BUILTIN_DOCS_PAGES.some(({ route }) => docsPageTitle(route) === heading.textContent)) {
    heading.lang = lang
    heading.dir = dir
  }
  return cleanup
}
