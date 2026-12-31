import { on } from '@remix-run/component'
import type { Handle } from '@remix-run/component'
import { MoneyField } from '@umstack/remix/money-field'
import { moneyExample } from './money-example'
import { mountRemixWithI18n } from './remix-i18n'

function MoneyFieldExample(handle: Handle) {
  const example = moneyExample()
  let value = example.defaultPrice
  let currency = example.defaultCurrency
  let submitted = ''
  return () => (
    <form
      style={{ display: 'grid', gap: '0.75rem', inlineSize: '100%', maxInlineSize: '22rem' }}
      mix={[
        on('submit', event => {
          event.preventDefault()
          submitted = example.describeSubmission(event.currentTarget as HTMLFormElement)
          void handle.update()
        }),
        on('reset', () => {
          value = example.defaultPrice
          currency = example.defaultCurrency
          submitted = ''
          void handle.update()
        }),
      ]}
    >
      <MoneyField
        name="price"
        currencyName="currency"
        label={`Remix: ${example.price}`}
        description={example.priceHelp}
        locale={example.locale}
        labels={example.labels}
        currencies={example.currencies}
        value={value}
        currency={currency}
        required
        onValueChange={next => { value = next; void handle.update() }}
        onCurrencyChange={next => { currency = next; void handle.update() }}
      />
      <div style={{ display: 'flex', gap: '0.5rem' }}>
        <button type="submit">{example.submit}</button>
        <button type="reset">{example.reset}</button>
      </div>
      <p role="status" style="margin:0">{submitted || example.describe(value, currency)}</p>
    </form>
  )
}

export function mountRemixMoneyField(container: HTMLElement) {
  return mountRemixWithI18n(container, () => <MoneyFieldExample />)
}
