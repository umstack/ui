import type { BilingualText } from './app-showcase-model'
import { getContentLocale } from './i18n'
import { el } from './ui'

/** A picture of a component in a real application, without personal data. */
export interface AppPicture {
  /** Address of a file in `playground/public/`, such as `/app-shots/table-grades.webp`. */
  readonly src: string
  readonly width: number
  readonly height: number
  readonly alt: BilingualText
  readonly caption: BilingualText
}

/**
 * Pictures by component slug. A component page shows the section "In real apps" only when its component has one.
 * `docs/app-screenshots.md` explains what to prepare.
 */
export const appPictures: Readonly<Record<string, readonly AppPicture[]>> = {}

export function getAppPictures(slug: string, pictures = appPictures): readonly AppPicture[] {
  return pictures[slug] ?? []
}

export function renderAppPictures(pictures: readonly AppPicture[]): HTMLElement {
  const locale = getContentLocale()
  return el('div', { className: 'app-pictures' }, ...pictures.map(picture =>
    el('figure', { className: 'app-pictures__item' },
      el('img', {
        className: 'app-pictures__image',
        src: picture.src,
        width: picture.width,
        height: picture.height,
        alt: picture.alt[locale],
        loading: 'lazy',
      }),
      el('figcaption', { className: 'app-pictures__caption' }, picture.caption[locale]))))
}
