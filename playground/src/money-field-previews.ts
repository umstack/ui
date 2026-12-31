import { formatMoney, fromMinorUnits, toMinorUnits } from '@umstack/core'
import type { UmMoneyField } from '@umstack/web'
import { getContentLocale } from './i18n'
import { moneyExample } from './money-example'
import { grid, section, showcase } from './showcase'

/* ── MoneyField ───────────────────────────────── */

const english = {
  form: 'Native form',
  invoice: 'Invoice with an exact total',
  tuition: 'Tuition',
  materials: 'Materials',
  discount: 'Discount',
  discountHelp: 'Enter it below zero.',
  total: 'Total',
  incomplete: 'Enter every amount to see the total.',
  languages: 'Languages',
  decimals: 'Decimal places by currency',
  direction: 'Right-to-left page',
  limits: 'Limits and step',
  limitsHelp: 'From 100 to 5,000 in steps of 50.',
  donation: 'Donation',
  variants: 'Variants',
  colors: 'Colors',
  sizes: 'Sizes',
  placements: 'Label placements',
  states: 'States',
  required: 'Required',
  error: 'With error',
  errorText: 'The price has already changed. Check the new amount',
  disabled: 'Disabled',
  readOnly: 'Read only',
  noStepper: 'No stepper',
}

const ukrainian: typeof english = {
  form: 'Нативна форма',
  invoice: 'Рахунок із точною сумою',
  tuition: 'Навчання',
  materials: 'Матеріали',
  discount: 'Знижка',
  discountHelp: 'Введіть її зі знаком мінус.',
  total: 'Разом',
  incomplete: 'Введіть усі суми, щоб побачити підсумок.',
  languages: 'Мови',
  decimals: 'Знаки після коми залежно від валюти',
  direction: 'Сторінка справа наліво',
  limits: 'Межі та крок',
  limitsHelp: 'Від 100 до 5 000 із кроком 50.',
  donation: 'Внесок',
  variants: 'Варіанти',
  colors: 'Кольори',
  sizes: 'Розміри',
  placements: 'Розташування назви',
  states: 'Стани',
  required: 'Обов’язкове',
  error: 'З помилкою',
  errorText: 'Ціна вже змінилася. Перевірте нову суму',
  disabled: 'Вимкнене',
  readOnly: 'Лише для читання',
  noStepper: 'Без кнопок кроку',
}

export function moneyFieldPreview(c: HTMLElement) {
  const text = getContentLocale() === 'uk' ? ukrainian : english
  const example = moneyExample()
  const field = (label: string, attributes = '') =>
    `<um-money-field label="${label}" ${/\blocale=/.test(attributes) ? '' : `locale="${example.locale}"`} ${/\bcurrency=/.test(attributes) ? '' : 'currency="UAH"'} ${attributes}></um-money-field>`
  const VARIANTS = ['flat', 'bordered', 'faded', 'underlined'] as const
  const COLORS = ['default', 'primary', 'secondary', 'success', 'warning', 'danger'] as const

  c.innerHTML = showcase(
    section(text.form, `<form id="money-form" style="display:grid;gap:0.75rem;inline-size:100%;max-inline-size:22rem">
        ${field(example.price, `name="price" currency-name="currency" default-value="${example.defaultPrice}" currencies="${example.currencies.join(' ')}" description="${example.priceHelp}" required`)}
        <div style="display:flex;gap:0.5rem;flex-wrap:wrap">
          <um-button type="submit" color="primary">${example.submit}</um-button>
          <um-button type="reset" variant="flat">${example.reset}</um-button>
        </div>
        <output aria-live="polite"></output>
      </form>`),
    section(text.invoice, `<div id="money-invoice" style="display:grid;gap:0.75rem;inline-size:100%;max-inline-size:22rem">
        ${field(text.tuition, 'default-value="4200.10" variant="bordered"')}
        ${field(text.materials, 'default-value="350.20" variant="bordered"')}
        ${field(text.discount, `default-value="-420.01" variant="bordered" allow-negative max="0" description="${text.discountHelp}"`)}
        <output aria-live="polite" style="font-weight:600"></output>
      </div>`),
    section(text.languages, grid([
      field('Українська', 'locale="uk-UA" value="1234567.5" hide-stepper'),
      field('English', 'locale="en-US" currency="USD" value="1234567.5" hide-stepper'),
      field('Deutsch', 'locale="de-DE" currency="EUR" value="1234567.5" hide-stepper'),
      field('हिन्दी', 'locale="hi-IN" currency="INR" value="1234567.5" hide-stepper'),
    ].join(''))),
    section(text.decimals, grid([
      field('JPY: 0', 'currency="JPY" value="1500"'),
      field('UAH: 2', 'value="1500"'),
      field('KWD: 3', 'currency="KWD" value="1500"'),
    ].join(''))),
    section(text.direction, `<div dir="rtl" lang="he" style="inline-size:100%;max-inline-size:22rem">
        ${field('יתרה', 'locale="he-IL" currency="ILS" value="-1234.5" allow-negative')}
      </div>`),
    section(text.limits, grid(field(text.donation, `value="500" min="100" max="5000" step="50" description="${text.limitsHelp}"`))),
    section(text.variants, grid(VARIANTS.map(variant => field(variant, `variant="${variant}" value="99.9"`)).join(''))),
    section(text.colors, grid(COLORS.map(color => field(color, `variant="bordered" color="${color}" value="99.9"`)).join(''))),
    section(text.sizes, grid((['sm', 'md', 'lg'] as const).map(size =>
      field(size, `variant="bordered" size="${size}" value="99.9" currencies="UAH USD"`)).join(''))),
    section(text.placements, grid((['inside', 'outside', 'outside-left'] as const).map(placement =>
      field(placement, `variant="bordered" label-placement="${placement}" value="99.9"`)).join(''))),
    section(text.states, grid([
      field(text.required, 'variant="bordered" required'),
      field(text.error, `variant="bordered" value="99.9" error-message="${text.errorText}"`),
      field(text.disabled, 'variant="bordered" value="99.9" currencies="UAH USD" disabled'),
      field(text.readOnly, 'variant="bordered" value="99.9" currencies="UAH USD" readonly'),
      field(text.noStepper, 'variant="bordered" value="99.9" hide-stepper'),
    ].join(''))),
    section('Remix', '<div id="remix-money-field-demo" style="inline-size:100%"></div>'),
  )
  for (const element of c.querySelectorAll<UmMoneyField>('um-money-field')) element.labels = example.labels

  const form = c.querySelector<HTMLFormElement>('#money-form')!
  const price = form.querySelector<UmMoneyField>('um-money-field')!
  const status = form.querySelector('output')!
  const showPrice = () => { status.textContent = example.describe(price.value, price.currency) }
  form.addEventListener('um-value-change', showPrice)
  form.addEventListener('um-currency-change', showPrice)
  form.addEventListener('submit', event => {
    event.preventDefault()
    status.textContent = example.describeSubmission(form)
  })
  // The field restores its default just after this event, so the text uses the known default.
  form.addEventListener('reset', () => {
    status.textContent = example.describe(example.defaultPrice, example.defaultCurrency)
  })
  showPrice()

  // Whole minor units add up exactly: 4200.10 + 350.20 − 420.01.
  const invoice = c.querySelector<HTMLElement>('#money-invoice')!
  const showTotal = () => {
    const amounts = [...invoice.querySelectorAll<UmMoneyField>('um-money-field')].map(line => toMinorUnits(line.value, 'UAH'))
    const total = amounts.reduce((sum, amount) => sum === undefined || amount === undefined ? undefined : sum + amount, 0n)
    invoice.querySelector('output')!.textContent = total === undefined
      ? text.incomplete
      : `${text.total}: ${formatMoney(fromMinorUnits(total, 'UAH'), 'UAH', example.locale)}`
  }
  invoice.addEventListener('um-value-change', showTotal)
  showTotal()

  let disposed = false
  let dispose: (() => void) | undefined
  void import('./remix-money-field').then(({ mountRemixMoneyField }) => {
    if (!disposed) dispose = mountRemixMoneyField(c.querySelector('#remix-money-field-demo')!)
  })
  return () => {
    disposed = true
    dispose?.()
  }
}
