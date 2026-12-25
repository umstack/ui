import type {
  UmBarcodeScanner,
  UmCameraCapture,
  UmImageAnnotator,
  UmImageCropper,
  UmVoiceRecorder,
} from '@umstack/web'
import { grid, section, showcase } from './showcase'
import { demoDetect, mediaFieldsTexts, sampleAnnotations, samplePhotoUrl } from './media-fields-texts'
import type { MediaFieldSlug } from './remix-media-fields'

function mountRemixSection(container: HTMLElement, selector: string, slug: MediaFieldSlug): () => void {
  let disposed = false
  let dispose: (() => void) | undefined
  void import('./remix-media-fields').then(({ mountRemixMediaField }) => {
    const target = container.querySelector<HTMLElement>(selector)
    if (!disposed && target) dispose = mountRemixMediaField(target, slug)
  })
  return () => {
    disposed = true
    dispose?.()
  }
}

export function imageCropperPreview(c: HTMLElement) {
  const texts = mediaFieldsTexts()
  const copy = texts.imageCropper
  c.innerHTML = showcase(
    section(copy.heading, `<um-form style="display:grid;gap:1rem;inline-size:100%;max-inline-size:36rem">
      <um-image-cropper id="demo-cropper" name="avatar" label="${copy.label}" description="${copy.description}" src="${samplePhotoUrl}" aspect-ratio="1" required></um-image-cropper>
      <div style="display:flex;flex-wrap:wrap;gap:0.5rem">
        <um-button type="submit" color="primary">${texts.submit}</um-button>
        <um-button type="reset">${texts.reset}</um-button>
      </div>
    </um-form><output aria-live="polite">${texts.notSubmitted}</output>`),
    section(texts.variants, grid(['flat', 'bordered', 'faded'].map(variant =>
      `<um-image-cropper label="${variant}" variant="${variant}" src="${samplePhotoUrl}"></um-image-cropper>`,
    ).join(''))),
    section(texts.states, grid([
      `<um-image-cropper label="${texts.disabled}" src="${samplePhotoUrl}" disabled></um-image-cropper>`,
      `<um-image-cropper label="${texts.readOnly}" src="${samplePhotoUrl}" readonly></um-image-cropper>`,
    ].join(''))),
    section('Remix', '<div id="remix-image-cropper-demo" style="inline-size:100%"></div>'),
  )
  if (copy.labels) {
    for (const el of c.querySelectorAll<UmImageCropper>('um-image-cropper')) el.labels = copy.labels
  }
  const output = c.querySelector('output')!
  const form = c.querySelector('um-form')!
  form.addEventListener('um-submit', event => {
    event.preventDefault()
    const data = (event as CustomEvent<{ data: FormData }>).detail.data
    output.textContent = copy.describe(data.get('avatar'))
  })
  form.addEventListener('reset', () => { output.textContent = texts.notSubmitted })
  return mountRemixSection(c, '#remix-image-cropper-demo', 'image-cropper')
}

export function cameraCapturePreview(c: HTMLElement) {
  const texts = mediaFieldsTexts()
  const copy = texts.cameraCapture
  c.innerHTML = showcase(
    section(copy.heading, `<um-form style="display:grid;gap:1rem;inline-size:100%;max-inline-size:36rem">
      <um-camera-capture id="demo-camera" name="photo" label="${copy.label}" description="${copy.description}" required></um-camera-capture>
      <div style="display:flex;flex-wrap:wrap;gap:0.5rem">
        <um-button type="submit" color="primary">${texts.submit}</um-button>
        <um-button type="reset">${texts.reset}</um-button>
      </div>
    </um-form><output aria-live="polite">${texts.notSubmitted}</output>`),
    section(texts.variants, grid(['flat', 'bordered', 'faded'].map(variant =>
      `<um-camera-capture label="${variant}" variant="${variant}" src="${samplePhotoUrl}"></um-camera-capture>`,
    ).join(''))),
    section(texts.states, grid([
      `<um-camera-capture label="${texts.disabled}" src="${samplePhotoUrl}" disabled></um-camera-capture>`,
      `<um-camera-capture label="${texts.readOnly}" src="${samplePhotoUrl}" readonly></um-camera-capture>`,
    ].join(''))),
    section('Remix', '<div id="remix-camera-capture-demo" style="inline-size:100%"></div>'),
  )
  if (copy.labels) {
    for (const el of c.querySelectorAll<UmCameraCapture>('um-camera-capture')) el.labels = copy.labels
  }
  const output = c.querySelector('output')!
  const form = c.querySelector('um-form')!
  form.addEventListener('um-submit', event => {
    event.preventDefault()
    const data = (event as CustomEvent<{ data: FormData }>).detail.data
    output.textContent = copy.describe(data.get('photo'))
  })
  form.addEventListener('reset', () => { output.textContent = texts.notSubmitted })
  return mountRemixSection(c, '#remix-camera-capture-demo', 'camera-capture')
}

export function voiceRecorderPreview(c: HTMLElement) {
  const texts = mediaFieldsTexts()
  const copy = texts.voiceRecorder
  c.innerHTML = showcase(
    section(copy.heading, `<um-form style="display:grid;gap:1rem;inline-size:100%;max-inline-size:36rem">
      <um-voice-recorder id="demo-voice" name="voice" label="${copy.label}" description="${copy.description}" max-duration="120" required></um-voice-recorder>
      <div style="display:flex;flex-wrap:wrap;gap:0.5rem">
        <um-button type="submit" color="primary">${texts.submit}</um-button>
        <um-button type="reset">${texts.reset}</um-button>
      </div>
    </um-form><output aria-live="polite">${texts.notSubmitted}</output>`),
    section(texts.variants, grid(['flat', 'bordered', 'faded'].map(variant =>
      `<um-voice-recorder label="${variant}" variant="${variant}" max-duration="60"></um-voice-recorder>`,
    ).join(''))),
    section(texts.states, grid([
      `<um-voice-recorder label="${texts.disabled}" disabled></um-voice-recorder>`,
      `<um-voice-recorder label="${texts.readOnly}" readonly></um-voice-recorder>`,
    ].join(''))),
    section('Remix', '<div id="remix-voice-recorder-demo" style="inline-size:100%"></div>'),
  )
  if (copy.labels) {
    for (const el of c.querySelectorAll<UmVoiceRecorder>('um-voice-recorder')) el.labels = copy.labels
  }
  const output = c.querySelector('output')!
  const form = c.querySelector('um-form')!
  form.addEventListener('um-submit', event => {
    event.preventDefault()
    const data = (event as CustomEvent<{ data: FormData }>).detail.data
    output.textContent = copy.describe(data.get('voice'))
  })
  form.addEventListener('reset', () => { output.textContent = texts.notSubmitted })
  return mountRemixSection(c, '#remix-voice-recorder-demo', 'voice-recorder')
}

export function barcodeScannerPreview(c: HTMLElement) {
  const texts = mediaFieldsTexts()
  const copy = texts.barcodeScanner
  c.innerHTML = showcase(
    section(copy.heading, `<um-form style="display:grid;gap:1rem;inline-size:100%;max-inline-size:36rem">
      <um-barcode-scanner id="demo-scanner" name="code" label="${copy.label}" placeholder="${copy.placeholder}" description="${copy.description}" default-value="UA-2026-0042" required></um-barcode-scanner>
      <div style="display:flex;flex-wrap:wrap;gap:0.5rem">
        <um-button type="submit" color="primary">${texts.submit}</um-button>
        <um-button type="reset">${texts.reset}</um-button>
      </div>
    </um-form><output aria-live="polite">${texts.notSubmitted}</output>`),
    section(copy.ownHeading, `<um-barcode-scanner id="demo-own-decoder" label="${copy.label}" placeholder="${copy.placeholder}" description="${copy.ownDescription}"></um-barcode-scanner>`),
    section(texts.variants, grid(['flat', 'bordered', 'faded'].map(variant =>
      `<um-barcode-scanner label="${variant}" variant="${variant}" default-value="4820001234567"></um-barcode-scanner>`,
    ).join(''))),
    section(texts.states, grid([
      `<um-barcode-scanner label="${texts.disabled}" default-value="4820001234567" disabled></um-barcode-scanner>`,
      `<um-barcode-scanner label="${texts.readOnly}" default-value="4820001234567" readonly></um-barcode-scanner>`,
    ].join(''))),
    section('Remix', '<div id="remix-barcode-scanner-demo" style="inline-size:100%"></div>'),
  )
  if (copy.labels) {
    for (const el of c.querySelectorAll<UmBarcodeScanner>('um-barcode-scanner')) el.labels = copy.labels
  }
  c.querySelector<UmBarcodeScanner>('#demo-own-decoder')!.detect = demoDetect
  const output = c.querySelector('output')!
  const form = c.querySelector('um-form')!
  form.addEventListener('um-submit', event => {
    event.preventDefault()
    const data = (event as CustomEvent<{ data: FormData }>).detail.data
    output.textContent = copy.describe(data.get('code'))
  })
  form.addEventListener('reset', () => { output.textContent = texts.notSubmitted })
  return mountRemixSection(c, '#remix-barcode-scanner-demo', 'barcode-scanner')
}

export function imageAnnotatorPreview(c: HTMLElement) {
  const texts = mediaFieldsTexts()
  const copy = texts.imageAnnotator
  c.innerHTML = showcase(
    section(copy.heading, `<um-form style="display:grid;gap:1rem;inline-size:100%;max-inline-size:40rem">
      <um-image-annotator id="demo-annotator" name="markup" label="${copy.label}" description="${copy.description}" src="${samplePhotoUrl}" default-value='${JSON.stringify(sampleAnnotations)}' required></um-image-annotator>
      <div style="display:flex;flex-wrap:wrap;gap:0.5rem">
        <um-button type="submit" color="primary">${texts.submit}</um-button>
        <um-button type="reset">${texts.reset}</um-button>
      </div>
    </um-form><output aria-live="polite">${texts.notSubmitted}</output>`),
    section(texts.variants, grid(['flat', 'bordered', 'faded'].map(variant =>
      `<um-image-annotator label="${variant}" variant="${variant}" src="${samplePhotoUrl}" default-value='${JSON.stringify(sampleAnnotations)}'></um-image-annotator>`,
    ).join(''))),
    section(texts.states, grid([
      `<um-image-annotator label="${texts.disabled}" src="${samplePhotoUrl}" default-value='${JSON.stringify(sampleAnnotations)}' disabled></um-image-annotator>`,
      `<um-image-annotator label="${texts.readOnly}" src="${samplePhotoUrl}" default-value='${JSON.stringify(sampleAnnotations)}' readonly></um-image-annotator>`,
    ].join(''))),
    section('Remix', '<div id="remix-image-annotator-demo" style="inline-size:100%"></div>'),
  )
  if (copy.labels) {
    for (const el of c.querySelectorAll<UmImageAnnotator>('um-image-annotator')) el.labels = copy.labels
  }
  const output = c.querySelector('output')!
  const form = c.querySelector('um-form')!
  form.addEventListener('um-submit', event => {
    event.preventDefault()
    const data = (event as CustomEvent<{ data: FormData }>).detail.data
    output.textContent = copy.describe(data.get('markup'))
  })
  form.addEventListener('reset', () => { output.textContent = texts.notSubmitted })
  return mountRemixSection(c, '#remix-image-annotator-demo', 'image-annotator')
}
