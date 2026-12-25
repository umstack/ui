import { formatSignature } from '@umstack/core'
import { SignaturePad } from '@umstack/react'
import { each, pair, Pair, type Scene } from '../scene'

const variants = ['flat', 'bordered', 'faded'] as const
const radii = ['none', 'sm', 'lg'] as const
// Drawn, not typed: a typed name uses a script font of the device.
const drawn = formatSignature({ kind: 'drawn', path: 'M90 100Q130 20 150 70L160 110Q200 60 220 100Q250 130 290 80L380 90' })

export default {
  react: () => (
    <Pair>
      {variants.map(variant => <SignaturePad key={variant} label={variant} variant={variant} defaultValue={drawn} />)}
      {radii.map(radius => <SignaturePad key={radius} label={radius} radius={radius} />)}
      <SignaturePad label="Empty" description="Used on the certificate" required />
      <SignaturePad label="Invalid" errorMessage="Sign before you continue" />
      <SignaturePad label="Read-only" readOnly defaultValue={drawn} />
      <SignaturePad label="Disabled" disabled defaultValue={drawn} />
    </Pair>
  ),
  web: pair(
    each(variants, variant => `<um-signature-pad label="${variant}" variant="${variant}" default-value='${drawn}'></um-signature-pad>`),
    each(radii, radius => `<um-signature-pad label="${radius}" radius="${radius}"></um-signature-pad>`),
    '<um-signature-pad label="Empty" description="Used on the certificate" required></um-signature-pad>',
    '<um-signature-pad label="Invalid" error-message="Sign before you continue"></um-signature-pad>',
    `<um-signature-pad label="Read-only" readonly default-value='${drawn}'></um-signature-pad>`,
    `<um-signature-pad label="Disabled" disabled default-value='${drawn}'></um-signature-pad>`,
  ),
} satisfies Scene
