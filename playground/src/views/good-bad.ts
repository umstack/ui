import { getGoodBadExample, type ExampleSide } from '../good-bad-examples'
import { getContentLocale, t } from '../i18n'
import type { ComponentEntry } from '../registry'
import { el } from '../ui'

/** Cards with a good and a bad use of the component, or none when it has no examples yet. */
export function renderGoodBadCards(entry: Pick<ComponentEntry, 'slug' | 'name'>): HTMLElement[] {
  const example = getGoodBadExample(entry.slug)
  if (!example) return []
  const locale = getContentLocale()

  const card = (kind: 'good' | 'bad', side: ExampleSide) => {
    const label = t(kind === 'good' ? 'page.good' : 'page.bad')
    return el('div', { className: `good-bad__card good-bad__card--${kind}` },
      el('span', { className: `good-bad__badge good-bad__badge--${kind}` }, label),
      el('h3', { className: 'good-bad__title' }, side.title[locale]),
      el('p', { className: 'good-bad__reason' }, side.reason[locale]),
      el('pre', {
        className: 'good-bad__code',
        dir: 'ltr',
        tabindex: '0',
        role: 'region',
        'aria-label': t('page.codeExample', { name: `${entry.name}. ${label}` }),
      }, el('code', null, side.code)))
  }
  return [card('good', example.good), card('bad', example.bad)]
}
