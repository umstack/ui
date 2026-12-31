import { BarcodeScanner } from '@umstack/react'
import { each, pair, Pair, type Scene } from '../scene'

const variants = ['flat', 'bordered', 'faded'] as const

export default {
  react: () => (
    <Pair>
      {variants.map(variant => <BarcodeScanner key={variant} label={variant} variant={variant} defaultValue="4820001234567" />)}
      <BarcodeScanner label="Empty" placeholder="Scan or type a code" required />
      <BarcodeScanner label="Invalid" errorMessage="Unknown parcel barcode" />
      <BarcodeScanner label="Read-only" readOnly defaultValue="UA-2026-0042" />
      <BarcodeScanner label="Disabled" disabled defaultValue="UA-2026-0042" />
    </Pair>
  ),
  web: pair(
    each(variants, variant => `<um-barcode-scanner label="${variant}" variant="${variant}" default-value="4820001234567"></um-barcode-scanner>`),
    '<um-barcode-scanner label="Empty" placeholder="Scan or type a code" required></um-barcode-scanner>',
    '<um-barcode-scanner label="Invalid" error-message="Unknown parcel barcode"></um-barcode-scanner>',
    '<um-barcode-scanner label="Read-only" readonly default-value="UA-2026-0042"></um-barcode-scanner>',
    '<um-barcode-scanner label="Disabled" disabled default-value="UA-2026-0042"></um-barcode-scanner>',
  ),
} satisfies Scene
