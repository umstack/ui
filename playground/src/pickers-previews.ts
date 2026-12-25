import { createFilterPredicate, formatFilterSummary } from '@umstack/core'
import { ukrainianTimeZoneCities } from '@umstack/core/time-zone-cities-uk'
import type { UmFilterBuilder, UmMentionField, UmTimeZonePicker } from '@umstack/web'
import { defaultFilterGroup, pickerLocales } from './catalog-example-data'
import { getContentLocale } from './i18n'
import { createPeopleLoader, pickerTexts } from './pickers-example-data'
import { grid, section, showcase } from './showcase'

type PickerRemixKind = 'mention-field' | 'filter-builder' | 'country-picker' | 'language-picker' | 'time-zone-picker' | 'currency-picker' | 'emoji-picker'

function mountRemixLater(container: HTMLElement, selector: string, kind: PickerRemixKind): () => void {
  let disposed = false
  let unmount: (() => void) | undefined
  void import('./remix-pickers').then(({ mountRemixPicker }) => {
    const target = container.querySelector<HTMLElement>(selector)
    if (!disposed && target) unmount = mountRemixPicker(target, kind)
  })
  return () => {
    disposed = true
    unmount?.()
  }
}

/** Gives the web components the texts of the page language. The right-to-left examples keep the built-in ones. */
function translate(container: HTMLElement, selector: string, labels: object | undefined): void {
  for (const picker of container.querySelectorAll<HTMLElement & { labels: unknown }>(selector)) {
    if (!picker.closest('[dir="rtl"]')) picker.labels = labels
  }
}

export function mentionFieldPreview(container: HTMLElement): () => void {
  const t = pickerLocales[getContentLocale()]
  const texts = pickerTexts[getContentLocale()]
  const uk = getContentLocale() === 'uk'
  container.innerHTML = showcase(
    section(
      uk ? 'Форма коментаря' : 'Comment form',
      `<um-form><um-mention-field name="comment" mentions-name="mentions" label="${t.mentionLabel}" description="${t.mentionHint}" placeholder="${uk ? 'Наприклад, @olena…' : 'For example, @olena…'}" required></um-mention-field>
        <um-button type="submit">${t.submit}</um-button><um-button type="reset">${t.reset}</um-button></um-form>
        <output aria-live="polite">${t.empty}</output>`,
    ),
    section(
      uk ? 'Люди із сервера' : 'People from a server',
      `<um-mention-field data-server label="${uk ? 'Повідомлення групі' : 'Message to the group'}" description="${uk ? 'Список завантажується, поки ви пишете. Введіть @error, щоб побачити помилку.' : 'The list loads while you type. Type @error to see a failed request.'}"></um-mention-field>`,
    ),
    section(
      uk ? 'Варіанти і стани' : 'Variants and states',
      grid([
        `<um-mention-field variant="bordered" label="${uk ? 'З рамкою' : 'Bordered'}" default-value="${uk ? 'Вітаю, @olena.koval' : 'Hi @olena.koval'}"></um-mention-field>`,
        `<um-mention-field variant="bordered" label="${uk ? 'З помилкою' : 'Invalid'}" error-message="${uk ? 'Згадайте хоча б одного рецензента.' : 'Mention at least one reviewer.'}"></um-mention-field>`,
        `<um-mention-field variant="bordered" label="${uk ? 'Лише читання' : 'Read only'}" default-value="${uk ? 'Погоджено: @taras' : 'Approved by @taras'}" readonly></um-mention-field>`,
        `<um-mention-field variant="bordered" label="${uk ? 'Вимкнене' : 'Disabled'}" default-value="${uk ? 'Чернетка для @bohdan' : 'Draft @bohdan'}" disabled></um-mention-field>`,
      ].join('')),
    ),
    section(uk ? 'Справа наліво' : 'Right to left', '<div dir="rtl"><um-mention-field label="تعليق" placeholder="اكتب @..." default-value="مرحباً @olena.koval"></um-mention-field></div>'),
    section(uk ? 'Адаптер Remix' : 'Remix adapter', '<div data-remix-picker></div>'),
  )

  for (const field of container.querySelectorAll<UmMentionField>('um-mention-field')) {
    field.items = texts.people
  }
  container.querySelector<UmMentionField>('[data-server]')!.loadItems = createPeopleLoader(texts.people)
  translate(container, 'um-mention-field', texts.mention)
  container.querySelector('um-form')!.addEventListener('um-submit', event => {
    event.preventDefault()
    const { data } = (event as CustomEvent<{ data: FormData }>).detail
    container.querySelector('output')!.textContent = `${t.saved}: ${data.get('comment')} | mentions=${data.get('mentions')}`
  })
  return mountRemixLater(container, '[data-remix-picker]', 'mention-field')
}

export function filterBuilderPreview(container: HTMLElement): () => void {
  const t = pickerLocales[getContentLocale()]
  const texts = pickerTexts[getContentLocale()]
  const uk = getContentLocale() === 'uk'
  container.innerHTML = showcase(
    section(
      uk ? 'Живий фільтр курсів' : 'Live course filter',
      `<um-form><um-filter-builder name="filters" label="${t.filterLabel}" description="${t.filterHint}" required></um-filter-builder>
        <um-button type="submit">${t.submit}</um-button><um-button type="reset">${t.reset}</um-button></um-form>
        <output data-summary aria-live="polite"></output>
        <output data-submit aria-live="polite">${t.empty}</output>`,
    ),
    section(
      uk ? 'Стани' : 'States',
      grid([
        `<um-filter-builder data-ro label="${uk ? 'Лише читання' : 'Read only'}" readonly></um-filter-builder>`,
        `<um-filter-builder data-err label="${uk ? 'З помилкою' : 'With error'}" error-message="${uk ? 'Заповніть умову.' : 'Complete the condition.'}"></um-filter-builder>`,
      ].join('')),
    ),
    section(uk ? 'Справа наліво' : 'Right to left', '<div dir="rtl"><um-filter-builder data-rtl label="عوامل التصفية"></um-filter-builder></div>'),
    section(uk ? 'Адаптер Remix' : 'Remix adapter', '<div data-remix-picker></div>'),
  )

  const summaryEl = container.querySelector<HTMLElement>('[data-summary]')!
  const updateLive = (group: typeof defaultFilterGroup) => {
    const matched = texts.courses.filter(createFilterPredicate(group, texts.fields))
    const expr = formatFilterSummary(group, texts.fields, texts.summary) || (uk ? 'усі записи' : 'all courses')
    summaryEl.textContent = `${expr} → ${matched.map(c => c.title).join(', ') || (uk ? 'немає збігів' : 'no matches')}`
  }

  for (const fb of container.querySelectorAll<UmFilterBuilder>('um-filter-builder')) {
    fb.fields = texts.fields
    if (!fb.hasAttribute('data-err')) fb.defaultValue = defaultFilterGroup
  }
  translate(container, 'um-filter-builder', texts.filter)
  const main = container.querySelector<UmFilterBuilder>('um-form um-filter-builder')!
  updateLive(defaultFilterGroup)
  main.addEventListener('um-value-change', event => {
    updateLive((event as CustomEvent<{ value: typeof defaultFilterGroup }>).detail.value)
  })
  container.querySelector('um-form')!.addEventListener('um-submit', event => {
    event.preventDefault()
    const { data } = (event as CustomEvent<{ data: FormData }>).detail
    container.querySelector<HTMLElement>('[data-submit]')!.textContent = `${t.saved}: ${data.get('filters')}`
  })
  return mountRemixLater(container, '[data-remix-picker]', 'filter-builder')
}

export function countryPickerPreview(container: HTMLElement): () => void {
  const t = pickerLocales[getContentLocale()]
  const uk = getContentLocale() === 'uk'
  container.innerHTML = showcase(
    section(
      uk ? 'Форма вибору країни' : 'Country form',
      `<um-form><um-country-picker name="country" label="${t.countryLabel}" locale="${t.locale}" preferred="UA PL DE GB US" default-value="UA" clearable required></um-country-picker>
        <um-button type="submit">${t.submit}</um-button><um-button type="reset">${t.reset}</um-button></um-form>
        <output aria-live="polite">${t.empty}</output>`,
    ),
    section(
      uk ? 'Варіанти і стани' : 'Variants and states',
      grid([
        `<um-country-picker variant="bordered" locale="${t.locale}" label="${uk ? 'Лише п’ять країн' : 'Five countries only'}" countries="UA PL DE CZ SK" default-value="PL"></um-country-picker>`,
        `<um-country-picker variant="faded" locale="${t.locale}" label="${uk ? 'Без прапорів' : 'Without flags'}" show-flags="false" default-value="DE"></um-country-picker>`,
        `<um-country-picker variant="bordered" locale="${t.locale}" label="${uk ? 'З помилкою' : 'Error'}" error-message="${uk ? 'Країна недоступна.' : 'Shipping unavailable.'}"></um-country-picker>`,
        `<um-country-picker variant="bordered" locale="${t.locale}" label="${uk ? 'Вимкнене' : 'Disabled'}" default-value="UA" disabled></um-country-picker>`,
      ].join('')),
    ),
    section(uk ? 'Справа наліво' : 'Right to left', '<div dir="rtl"><um-country-picker locale="ar" label="الدولة" default-value="UA"></um-country-picker></div>'),
    section(uk ? 'Адаптер Remix' : 'Remix adapter', '<div data-remix-picker></div>'),
  )
  translate(container, 'um-country-picker', pickerTexts[getContentLocale()].country)
  container.querySelector('um-form')!.addEventListener('um-submit', event => {
    event.preventDefault()
    const { data } = (event as CustomEvent<{ data: FormData }>).detail
    container.querySelector('output')!.textContent = `${t.saved}: ${data.get('country')}`
  })
  return mountRemixLater(container, '[data-remix-picker]', 'country-picker')
}

export function languagePickerPreview(container: HTMLElement): () => void {
  const t = pickerLocales[getContentLocale()]
  const uk = getContentLocale() === 'uk'
  container.innerHTML = showcase(
    section(
      uk ? 'Вибір мови інтерфейсу' : 'Language preference form',
      `<um-form><um-language-picker name="language" label="${t.languageLabel}" locale="${t.locale}" preferred="uk en pl de" default-value="uk" clearable required></um-language-picker>
        <um-button type="submit">${t.submit}</um-button><um-button type="reset">${t.reset}</um-button></um-form>
        <output aria-live="polite">${t.empty}</output>`,
    ),
    section(
      uk ? 'Варіанти і стани' : 'Variants and states',
      grid([
        `<um-language-picker variant="bordered" locale="${t.locale}" label="${uk ? 'Мови курсу' : 'Course languages'}" languages="uk en pl de fr es" default-value="en"></um-language-picker>`,
        `<um-language-picker variant="faded" locale="${t.locale}" label="${uk ? 'Без самоназви' : 'Without native name'}" show-native-name="false" default-value="pl"></um-language-picker>`,
        `<um-language-picker variant="bordered" locale="${t.locale}" label="${uk ? 'Лише читання' : 'Read only'}" default-value="uk" readonly></um-language-picker>`,
        `<um-language-picker variant="bordered" locale="${t.locale}" label="${uk ? 'Вимкнене' : 'Disabled'}" default-value="de" disabled></um-language-picker>`,
      ].join('')),
    ),
    section(uk ? 'Справа наліво' : 'Right to left', '<div dir="rtl"><um-language-picker locale="ar" label="اللغة" default-value="ar"></um-language-picker></div>'),
    section(uk ? 'Адаптер Remix' : 'Remix adapter', '<div data-remix-picker></div>'),
  )
  translate(container, 'um-language-picker', pickerTexts[getContentLocale()].language)
  container.querySelector('um-form')!.addEventListener('um-submit', event => {
    event.preventDefault()
    const { data } = (event as CustomEvent<{ data: FormData }>).detail
    container.querySelector('output')!.textContent = `${t.saved}: ${data.get('language')}`
  })
  return mountRemixLater(container, '[data-remix-picker]', 'language-picker')
}

export function timeZonePickerPreview(container: HTMLElement): () => void {
  const t = pickerLocales[getContentLocale()]
  const uk = getContentLocale() === 'uk'
  container.innerHTML = showcase(
    section(
      uk ? 'Часовий пояс із поточним часом' : 'Time zone with live local time',
      `<um-form><um-time-zone-picker name="timezone" label="${t.timeZoneLabel}" locale="${t.locale}" preferred="Europe/Kyiv Europe/Warsaw Europe/London America/New_York UTC" default-value="Europe/Kyiv" clearable required></um-time-zone-picker>
        <um-button type="submit">${t.submit}</um-button><um-button type="reset">${t.reset}</um-button></um-form>
        <output aria-live="polite">${t.empty}</output>`,
    ),
    section(
      uk ? 'Варіанти і стани' : 'Variants and states',
      grid([
        `<um-time-zone-picker variant="bordered" locale="${t.locale}" label="${uk ? '12-годинний формат' : '12-hour clock'}" hour12="true" default-value="America/New_York"></um-time-zone-picker>`,
        `<um-time-zone-picker variant="faded" locale="${t.locale}" label="${uk ? '24-годинний формат' : '24-hour clock'}" hour12="false" default-value="Asia/Tokyo"></um-time-zone-picker>`,
        `<um-time-zone-picker variant="bordered" locale="${t.locale}" label="${uk ? 'Лише читання' : 'Read only'}" default-value="UTC" readonly></um-time-zone-picker>`,
        `<um-time-zone-picker variant="bordered" locale="${t.locale}" label="${uk ? 'Вимкнене' : 'Disabled'}" default-value="Europe/Kyiv" disabled></um-time-zone-picker>`,
      ].join('')),
    ),
    section(uk ? 'Справа наліво' : 'Right to left', '<div dir="rtl"><um-time-zone-picker locale="ar" label="المنطقة الزمنية" default-value="Europe/Kyiv"></um-time-zone-picker></div>'),
    section(uk ? 'Адаптер Remix' : 'Remix adapter', '<div data-remix-picker></div>'),
  )
  translate(container, 'um-time-zone-picker', pickerTexts[getContentLocale()].timeZone)
  if (uk) {
    for (const picker of container.querySelectorAll<UmTimeZonePicker>('um-time-zone-picker')) picker.cityNames = ukrainianTimeZoneCities
  }
  container.querySelector('um-form')!.addEventListener('um-submit', event => {
    event.preventDefault()
    const { data } = (event as CustomEvent<{ data: FormData }>).detail
    container.querySelector('output')!.textContent = `${t.saved}: ${data.get('timezone')}`
  })
  return mountRemixLater(container, '[data-remix-picker]', 'time-zone-picker')
}

export function currencyPickerPreview(container: HTMLElement): () => void {
  const t = pickerLocales[getContentLocale()]
  const uk = getContentLocale() === 'uk'
  container.innerHTML = showcase(
    section(
      uk ? 'Вибір валюти' : 'Invoice currency form',
      `<um-form><um-currency-picker name="currency" label="${t.currencyLabel}" locale="${t.locale}" preferred="UAH USD EUR PLN GBP" default-value="UAH" clearable required></um-currency-picker>
        <um-button type="submit">${t.submit}</um-button><um-button type="reset">${t.reset}</um-button></um-form>
        <output aria-live="polite">${t.empty}</output>`,
    ),
    section(
      uk ? 'Варіанти і стани' : 'Variants and states',
      grid([
        `<um-currency-picker variant="bordered" locale="${t.locale}" label="${uk ? 'Основні валюти' : 'Major currencies'}" currencies="UAH USD EUR GBP PLN CHF" default-value="EUR"></um-currency-picker>`,
        `<um-currency-picker variant="faded" locale="${t.locale}" label="${uk ? 'Без символу' : 'Without symbol'}" show-symbol="false" default-value="USD"></um-currency-picker>`,
        `<um-currency-picker variant="bordered" locale="${t.locale}" label="${uk ? 'З помилкою' : 'With error'}" error-message="${uk ? 'Валюта не підтримується.' : 'Currency not supported.'}"></um-currency-picker>`,
        `<um-currency-picker variant="bordered" locale="${t.locale}" label="${uk ? 'Вимкнене' : 'Disabled'}" default-value="UAH" disabled></um-currency-picker>`,
      ].join('')),
    ),
    section(uk ? 'Справа наліво' : 'Right to left', '<div dir="rtl"><um-currency-picker locale="ar" label="العملة" default-value="USD"></um-currency-picker></div>'),
    section(uk ? 'Адаптер Remix' : 'Remix adapter', '<div data-remix-picker></div>'),
  )
  translate(container, 'um-currency-picker', pickerTexts[getContentLocale()].currency)
  container.querySelector('um-form')!.addEventListener('um-submit', event => {
    event.preventDefault()
    const { data } = (event as CustomEvent<{ data: FormData }>).detail
    container.querySelector('output')!.textContent = `${t.saved}: ${data.get('currency')}`
  })
  return mountRemixLater(container, '[data-remix-picker]', 'currency-picker')
}

export function emojiPickerPreview(container: HTMLElement): () => void {
  const t = pickerLocales[getContentLocale()]
  const uk = getContentLocale() === 'uk'
  container.innerHTML = showcase(
    section(
      uk ? 'Вибір емодзі у формі' : 'Emoji picker in a form',
      `<um-form><um-emoji-picker name="emoji" label="${t.emojiLabel}" locale="${t.locale}" default-value="🚀" clearable required></um-emoji-picker>
        <um-button type="submit">${t.submit}</um-button><um-button type="reset">${t.reset}</um-button></um-form>
        <output aria-live="polite">${t.empty}</output>`,
    ),
    section(
      uk ? 'Вбудована панель' : 'Inline panel',
      `<um-emoji-picker inline locale="${t.locale}" label="${uk ? 'Реакція' : 'Quick reaction'}" description="${uk ? 'Нещодавні емодзі зберігаються в цьому браузері.' : 'Recently used emojis are remembered in this browser.'}" recent-storage-key="playground-recent-emojis" default-value="🇺🇦"></um-emoji-picker>`,
    ),
    section(uk ? 'Справа наліво' : 'Right to left', '<div dir="rtl"><um-emoji-picker inline label="تفاعل" default-value="❤️"></um-emoji-picker></div>'),
    section(uk ? 'Адаптер Remix' : 'Remix adapter', '<div data-remix-picker></div>'),
  )
  translate(container, 'um-emoji-picker', pickerTexts[getContentLocale()].emoji)
  container.querySelector('um-form')!.addEventListener('um-submit', event => {
    event.preventDefault()
    const { data } = (event as CustomEvent<{ data: FormData }>).detail
    container.querySelector('output')!.textContent = `${t.saved}: ${data.get('emoji')}`
  })
  return mountRemixLater(container, '[data-remix-picker]', 'emoji-picker')
}
