import type { UmLocale } from '@umstack/web'
import { getContentLocale } from './i18n'
import { section, showcase } from './showcase'

const texts = {
  en: {
    ukrainian: 'Ukrainian: a language pack of the library',
    arabic: 'Arabic: a pack of the application, right to left',
    messages: 'One text replaced: the next page is “More courses”',
    next: 'More courses',
    date: 'Date',
    failed: 'The language packs did not load. Reload the page to try again.',
    more: 'Languages, formats and guides',
  },
  uk: {
    ukrainian: 'Українська: словник бібліотеки',
    arabic: 'Арабська: словник застосунку, справа наліво',
    messages: 'Один текст замінено: наступна сторінка — «Більше курсів»',
    next: 'Більше курсів',
    date: 'Дата',
    failed: 'Словники не завантажилися. Перезавантажте сторінку, щоб спробувати ще раз.',
    more: 'Мови, формати й посібники',
  },
}

export function localePreview(container: HTMLElement): () => void {
  const text = texts[getContentLocale()]
  const demo = (label: string) => `<div class="stack" data-gap="sm">
    <um-pagination total="8" page="2" show-controls></um-pagination>
    <um-date-input label="${label}" value="2026-03-15" clearable></um-date-input>
  </div>`
  container.innerHTML = showcase(
    section(text.ukrainian, `<um-locale lang="uk">${demo('Дата')}</um-locale>`),
    section(text.arabic, `<um-locale lang="ar">${demo('التاريخ')}</um-locale>`),
    section(text.messages, `<um-locale data-own-text>${demo(text.date)}</um-locale>`),
  ) + `<p role="status"></p><p><a class="link" href="#localization">${text.more}</a></p>`

  const own = container.querySelector<UmLocale>('um-locale[data-own-text]')!
  own.messages = { 'pagination.next': text.next }

  let disposed = false
  // Only visitors of this page load the two packs.
  Promise.all([import('@umstack/core/locales/uk'), import('./locales/ar')]).then(([{ uk }, { ar }]) => {
    if (disposed) return
    container.querySelector<UmLocale>('um-locale[lang="uk"]')!.locales = [uk]
    container.querySelector<UmLocale>('um-locale[lang="ar"]')!.locales = [ar]
  }, () => {
    if (!disposed) container.querySelector('[role="status"]')!.textContent = text.failed
  })
  return () => { disposed = true }
}
