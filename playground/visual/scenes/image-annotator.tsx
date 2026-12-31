import { ImageAnnotator } from '@umstack/react'
import type { ImageAnnotationDocument } from '@umstack/react'
import { each, pair, Pair, type Scene } from '../scene'

const variants = ['flat', 'bordered', 'faded'] as const
const src = '/photo-demo.svg'
const sample: ImageAnnotationDocument = {
  source: src,
  width: 1000,
  height: 667,
  items: [
    { id: 'v1', kind: 'arrow', x1: 160, y1: 120, x2: 360, y2: 220, color: '#e11d48', strokeWidth: 4 },
    { id: 'v2', kind: 'text', x: 140, y: 100, text: 'Inspect corner', color: '#006fee', fontSize: 22 },
  ],
}
const sampleJson = JSON.stringify(sample)

export default {
  react: () => (
    <Pair>
      {variants.map(variant => <ImageAnnotator key={variant} label={variant} variant={variant} src={src} defaultValue={sample} />)}
      <ImageAnnotator label="Empty" description="Draw or add a text note" src={src} required />
      <ImageAnnotator label="Invalid" src={src} errorMessage="Mark at least one area" />
      <ImageAnnotator label="Read-only" readOnly src={src} defaultValue={sample} />
      <ImageAnnotator label="Disabled" disabled src={src} defaultValue={sample} />
    </Pair>
  ),
  web: pair(
    each(variants, variant => `<um-image-annotator label="${variant}" variant="${variant}" src="${src}" default-value='${sampleJson}'></um-image-annotator>`),
    `<um-image-annotator label="Empty" description="Draw or add a text note" src="${src}" required></um-image-annotator>`,
    `<um-image-annotator label="Invalid" src="${src}" error-message="Mark at least one area"></um-image-annotator>`,
    `<um-image-annotator label="Read-only" readonly src="${src}" default-value='${sampleJson}'></um-image-annotator>`,
    `<um-image-annotator label="Disabled" disabled src="${src}" default-value='${sampleJson}'></um-image-annotator>`,
  ),
} satisfies Scene
