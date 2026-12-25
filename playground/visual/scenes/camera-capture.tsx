import { CameraCapture } from '@umstack/react'
import { each, pair, Pair, type Scene } from '../scene'

const variants = ['flat', 'bordered', 'faded'] as const
const sample = '/avatar-demo.svg'

export default {
  react: () => (
    <Pair>
      {variants.map(variant => <CameraCapture key={variant} label={variant} variant={variant} defaultValue={sample} />)}
      <CameraCapture label="Empty" description="Open camera or upload a photo" required />
      <CameraCapture label="Invalid" errorMessage="Photo is required" />
      <CameraCapture label="Read-only" readOnly defaultValue={sample} />
      <CameraCapture label="Disabled" disabled defaultValue={sample} />
    </Pair>
  ),
  web: pair(
    each(variants, variant => `<um-camera-capture label="${variant}" variant="${variant}" default-value="${sample}"></um-camera-capture>`),
    '<um-camera-capture label="Empty" description="Open camera or upload a photo" required></um-camera-capture>',
    '<um-camera-capture label="Invalid" error-message="Photo is required"></um-camera-capture>',
    `<um-camera-capture label="Read-only" readonly default-value="${sample}"></um-camera-capture>`,
    `<um-camera-capture label="Disabled" disabled default-value="${sample}"></um-camera-capture>`,
  ),
} satisfies Scene
