import { useState, type FormEvent } from 'react'
import { toMinorUnits } from '@umstack/core'
import { Button } from '@umstack/react/button'
import { MaskedInput } from '@umstack/react/masked-input'
import { MoneyField } from '@umstack/react/money-field'
import { PhoneField } from '@umstack/react/phone-field'
import '@umstack/core/css'

export function InvoicePaymentForm() {
  const [amount, setAmount] = useState('1250.50')
  const [phone, setPhone] = useState('+380501234567')
  const [taxId, setTaxId] = useState('')

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const minor = toMinorUnits(amount, 2)
    void minor
  }

  return (
    <form onSubmit={handleSubmit}>
      <MoneyField name="amount" label="Invoice amount" currency="UAH" value={amount} onValueChange={setAmount} required />
      <PhoneField name="phone" label="Payer phone" value={phone} onValueChange={setPhone} required />
      <MaskedInput name="edrpou" label="ЄДРПОУ" mask="########" value={taxId} onValueChange={setTaxId} required />
      <Button type="submit" color="primary">Pay invoice</Button>
    </form>
  )
}
