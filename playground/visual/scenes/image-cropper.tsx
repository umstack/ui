import { ImageCropper } from '@umstack/react'
import { each, pair, Pair, type Scene } from '../scene'

const variants = ['flat', 'bordered', 'faded'] as const
const src = '/avatar-demo.svg'

export default {
  react: () => (
    <Pair>
      {variants.map(variant => <ImageCropper key={variant} label={variant} variant={variant} src={src} aspectRatio={1} />)}
      <ImageCropper label="Empty" description="Choose an avatar" required />
      <ImageCropper label="Invalid" errorMessage="Upload a sharper photo" />
      <ImageCropper label="Read-only" readOnly src={src} />
      <ImageCropper label="Disabled" disabled src={src} />
    </Pair>
  ),
  web: pair(
    each(variants, variant => `<um-image-cropper label="${variant}" variant="${variant}" src="${src}" aspect-ratio="1"></um-image-cropper>`),
    '<um-image-cropper label="Empty" description="Choose an avatar" required></um-image-cropper>',
    '<um-image-cropper label="Invalid" error-message="Upload a sharper photo"></um-image-cropper>',
    `<um-image-cropper label="Read-only" readonly src="${src}"></um-image-cropper>`,
    `<um-image-cropper label="Disabled" disabled src="${src}"></um-image-cropper>`,
  ),
} satisfies Scene
