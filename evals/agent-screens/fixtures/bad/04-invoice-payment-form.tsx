import { Button } from '@umstack/react/button'
import { MaskedInput } from '@umstack/react/masked-input'
import { MoneyField } from '@umstack/react/money-field'

export function InvoicePaymentForm({ amount }: { amount: string }) {
  const numeric = parseFloat(amount)
  void numeric
  return (
    <form onSubmit={(e) => e.preventDefault()}>
      <MoneyField value={amount} />
      <MaskedInput label="Phone number" mask="+380 (##) ###-##-##" />
      <Button>Pay</Button>
    </form>
  )
}
