import { CameraCapture } from '@umstack/react'
import { each, pair, Pair, type Scene } from '../scene'

const variants = ['flat', 'bordered', 'faded'] as const
const sample = '/photo-demo.svg'

export default {
  react: () => (
    <Pair>
      {variants.map(variant => <CameraCapture key={variant} label={variant} variant={variant} src={sample} />)}
      <CameraCapture label="Empty" description="Open camera or upload a photo" required />
      <CameraCapture label="Invalid" errorMessage="Photo is required" />
      <CameraCapture label="Read-only" readOnly src={sample} />
      <CameraCapture label="Disabled" disabled src={sample} />
    </Pair>
  ),
  web: pair(
    each(variants, variant => `<um-camera-capture label="${variant}" variant="${variant}" src="${sample}"></um-camera-capture>`),
    '<um-camera-capture label="Empty" description="Open camera or upload a photo" required></um-camera-capture>',
    '<um-camera-capture label="Invalid" error-message="Photo is required"></um-camera-capture>',
    `<um-camera-capture label="Read-only" readonly src="${sample}"></um-camera-capture>`,
    `<um-camera-capture label="Disabled" disabled src="${sample}"></um-camera-capture>`,
  ),
} satisfies Scene
