import { MaskedInput } from '@umstack/react'
import { each, pair, Pair, type Scene } from '../scene'

// The Input scene covers variants, colors, and sizes. This one covers what MaskedInput adds and combines.
const values = [['edrpou', '12345678'], ['rnokpp', '1234567890'], ['iban', 'UA213223130000026007233566001'], ['date', '15092026']] as const

export default {
  react: () => (
    <Pair>
      {values.map(([mask, value]) => <MaskedInput key={mask} mask={mask} label={mask} variant="bordered" defaultValue={value} />)}
      <MaskedInput mask="date" label="Empty" placeholder="DD.MM.YYYY" description="Day, month, year" required />
      <MaskedInput mask="@@ ####" label="With a gap" defaultValue="A_1234" />
      <MaskedInput mask="date" label="Inside" labelPlacement="inside" defaultValue="1509" />
      <MaskedInput mask="edrpou" label="Invalid" defaultValue="12345678" errorMessage="No company has this code" />
      <MaskedInput mask="edrpou" label="Disabled" defaultValue="12345678" disabled />
      <div dir="rtl"><MaskedInput mask="date" label="Right to left" defaultValue="15092026" /></div>
    </Pair>
  ),
  web: pair(
    each(values, ([mask, value]) => `<um-masked-input mask="${mask}" label="${mask}" variant="bordered" default-value="${value}"></um-masked-input>`),
    '<um-masked-input mask="date" label="Empty" placeholder="DD.MM.YYYY" description="Day, month, year" required></um-masked-input>',
    '<um-masked-input mask="@@ ####" label="With a gap" default-value="A_1234"></um-masked-input>',
    '<um-masked-input mask="date" label="Inside" label-placement="inside" default-value="1509"></um-masked-input>',
    '<um-masked-input mask="edrpou" label="Invalid" default-value="12345678" error-message="No company has this code"></um-masked-input>',
    '<um-masked-input mask="edrpou" label="Disabled" default-value="12345678" disabled></um-masked-input>',
    '<div dir="rtl"><um-masked-input mask="date" label="Right to left" default-value="15092026"></um-masked-input></div>',
  ),
} satisfies Scene
