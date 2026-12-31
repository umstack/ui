import { formatMoney, toMinorUnits } from '@umstack/core'
import type { MoneyFieldLabels } from '@umstack/core'
import { getContentLocale } from './i18n'

const ukrainianLabels: MoneyFieldLabels = {
  field: 'Сума',
  currency: 'Валюта',
  increase: 'Збільшити суму',
  decrease: 'Зменшити суму',
  required: 'Введіть суму.',
  invalid: 'Введіть суму, наприклад {example}.',
  decimals: 'Введіть не більше {digits} знаків після коми для {currency}.',
  whole: 'Введіть цілу суму для {currency}.',
  otherCurrency: 'Введіть суму в одній із валют: {currencies}.',
  negative: 'Введіть суму, не меншу за нуль.',
  min: 'Введіть {min} або більше.',
  max: 'Введіть {max} або менше.',
}

const english = {
  locale: 'en-US',
  labels: undefined as Partial<MoneyFieldLabels> | undefined,
  price: 'Course price',
  priceHelp: 'Type or paste an amount, such as €1,234.50 or 1 234,50.',
  submit: 'Save price',
  reset: 'Reset',
  empty: 'no amount',
  current: 'Amount',
  minorUnits: 'minor units',
  submitted: 'Submitted',
}

const ukrainian: typeof english = {
  locale: 'uk-UA',
  labels: ukrainianLabels,
  price: 'Ціна курсу',
  priceHelp: 'Введіть або вставте суму, наприклад €1,234.50 чи 1 234,50.',
  submit: 'Зберегти ціну',
  reset: 'Скинути',
  empty: 'немає суми',
  current: 'Сума',
  minorUnits: 'у мінімальних одиницях',
  submitted: 'Надіслано',
}

/** Text and starting values of the MoneyField demos in the page's language, shared by every framework. */
export function moneyExample() {
  const text = getContentLocale() === 'uk' ? ukrainian : english
  return {
    ...text,
    currencies: ['UAH', 'USD', 'EUR', 'JPY'],
    defaultCurrency: 'UAH',
    defaultPrice: '1234.50',
    describe(value: string, currency: string) {
      const units = toMinorUnits(value, currency)
      if (units === undefined) return `${text.current}: ${text.empty}`
      return `${text.current}: ${value} ${currency} (${formatMoney(value, currency, text.locale)}), ${text.minorUnits}: ${units}`
    },
    describeSubmission(form: HTMLFormElement) {
      const data = new FormData(form)
      return `${text.submitted}: price=${String(data.get('price'))}, currency=${String(data.get('currency'))}`
    },
  }
}
