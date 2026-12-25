import type { UmPhoneField } from '@umstack/web'
import { phoneExamples } from './catalog-example-data'
import { getContentLocale } from './i18n'
import { grid, section, showcase } from './showcase'

const texts = {
  en: {
    delivery: 'Delivery form', hint: 'Try 0671234567, or paste +48 512 345 678.', courier: 'Phone for the courier', save: 'Save order',
    reset: 'Reset', empty: 'Nothing submitted yet', saved: 'Submitted', limited: 'Only some countries', limitedLabel: 'Branch phone',
    check: 'Extra check', checkLabel: 'Kyivstar number', checkHint: 'Accepts +380 67, 96, 97, 98 and 77.', checkError: 'This is not a Kyivstar number.',
    remix: 'Remix adapter', variants: 'Variants', sizes: 'Sizes', small: 'Small', medium: 'Medium', large: 'Large',
    states: 'States', none: 'No country', error: 'With error', taken: 'Another account uses this number', disabled: 'Disabled', readOnly: 'Read only',
    rtl: 'Right to left',
  },
  uk: {
    delivery: 'Форма доставки', hint: 'Спробуйте 0671234567 або вставте +48 512 345 678.', courier: 'Телефон для кур’єра', save: 'Зберегти замовлення',
    reset: 'Скинути', empty: 'Ще нічого не надіслано', saved: 'Надіслано', limited: 'Лише деякі країни', limitedLabel: 'Телефон філії',
    check: 'Додаткова перевірка', checkLabel: 'Номер Київстар', checkHint: 'Приймає +380 67, 96, 97, 98 і 77.', checkError: 'Це не номер Київстар.',
    remix: 'Адаптер Remix', variants: 'Варіанти', sizes: 'Розміри', small: 'Малий', medium: 'Середній', large: 'Великий',
    states: 'Стани', none: 'Без країни', error: 'З помилкою', taken: 'Цей номер належить іншому обліковому запису', disabled: 'Вимкнене', readOnly: 'Лише читання',
    rtl: 'Справа наліво',
  },
}

export function phoneFieldPreview(container: HTMLElement): () => void {
  const localeKey = getContentLocale()
  const t = texts[localeKey]
  const { locale, labels } = phoneExamples[localeKey]
  const field = (attributes: string) => `<um-phone-field locale="${locale}" ${attributes}></um-phone-field>`
  const sample = 'default-value="+380671234567"'

  container.innerHTML = showcase(
    section(t.delivery, `<um-form>${field(`label="${t.courier}" name="phone" default-country="UA" description="${t.hint}" required`)}
      <um-button type="submit">${t.save}</um-button><um-button type="reset">${t.reset}</um-button></um-form><output aria-live="polite">${t.empty}</output>`),
    section(t.limited, field(`label="${t.limitedLabel}" default-country="UA" countries="UA PL DE CZ SK"`)),
    section(t.check, field(`data-check label="${t.checkLabel}" default-country="UA" description="${t.checkHint}"`)),
    section(t.variants, grid(['flat', 'bordered', 'faded', 'underlined']
      .map(variant => field(`variant="${variant}" label="${variant}" ${sample}`)).join(''))),
    section(t.sizes, grid([['sm', t.small], ['md', t.medium], ['lg', t.large]]
      .map(([size, label]) => field(`variant="bordered" size="${size}" label="${label}" ${sample}`)).join(''))),
    section(t.states, grid([
      field(`variant="bordered" label="${t.none}"`),
      field(`variant="bordered" label="${t.error}" ${sample} error-message="${t.taken}"`),
      field(`variant="bordered" label="${t.disabled}" ${sample} disabled`),
      field(`variant="bordered" label="${t.readOnly}" ${sample} readonly`),
    ].join(''))),
    section(t.rtl, '<div dir="rtl"><um-phone-field locale="ar" label="رقم الهاتف" default-value="+201001234567"></um-phone-field></div>'),
    section(t.remix, '<div data-remix-phone></div>'),
  )

  for (const phone of container.querySelectorAll<UmPhoneField>('um-phone-field')) phone.labels = labels
  container.querySelector<UmPhoneField>('[data-check]')!.validate = value =>
    /^\+380(?:67|77|9[678])/.test(value) ? undefined : t.checkError
  container.querySelector('um-form')!.addEventListener('um-submit', event => {
    event.preventDefault()
    const { data } = (event as CustomEvent<{ data: FormData }>).detail
    container.querySelector('output')!.textContent = `${t.saved}: ${data.get('phone')}`
  })

  let disposed = false
  let unmount: (() => void) | undefined
  void import('./remix-phone-field').then(({ mountRemixPhoneField }) => {
    if (!disposed) unmount = mountRemixPhoneField(container.querySelector<HTMLElement>('[data-remix-phone]')!)
  })
  return () => {
    disposed = true
    unmount?.()
  }
}
