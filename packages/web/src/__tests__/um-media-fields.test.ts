import { afterEach, beforeAll } from 'vitest'
import { imageCropperContract } from '../../../core/test-support/image-cropper-contract.js'
import type { ImageCropperContractProps } from '../../../core/test-support/image-cropper-contract.js'
import { cameraCaptureContract } from '../../../core/test-support/camera-capture-contract.js'
import type { CameraCaptureContractProps } from '../../../core/test-support/camera-capture-contract.js'
import { voiceRecorderContract } from '../../../core/test-support/voice-recorder-contract.js'
import type { VoiceRecorderContractProps } from '../../../core/test-support/voice-recorder-contract.js'
import { barcodeScannerContract } from '../../../core/test-support/barcode-scanner-contract.js'
import type { BarcodeScannerContractProps } from '../../../core/test-support/barcode-scanner-contract.js'
import { imageAnnotatorContract } from '../../../core/test-support/image-annotator-contract.js'
import type { ImageAnnotatorContractProps } from '../../../core/test-support/image-annotator-contract.js'
import type { BarcodeScanResult, ImageAnnotationDocument, ImageCropValue } from '@umstack/core'
import { UmImageCropper } from '../elements/um-image-cropper.js'
import { UmCameraCapture } from '../elements/um-camera-capture.js'
import { UmVoiceRecorder } from '../elements/um-voice-recorder.js'
import { UmBarcodeScanner } from '../elements/um-barcode-scanner.js'
import { UmImageAnnotator } from '../elements/um-image-annotator.js'

beforeAll(() => {
  if (!customElements.get('um-image-cropper')) customElements.define('um-image-cropper', UmImageCropper)
  if (!customElements.get('um-camera-capture')) customElements.define('um-camera-capture', UmCameraCapture)
  if (!customElements.get('um-voice-recorder')) customElements.define('um-voice-recorder', UmVoiceRecorder)
  if (!customElements.get('um-barcode-scanner')) customElements.define('um-barcode-scanner', UmBarcodeScanner)
  if (!customElements.get('um-image-annotator')) customElements.define('um-image-annotator', UmImageAnnotator)
})
afterEach(() => document.body.replaceChildren())

const attrMap: Record<string, string> = {
  defaultValue: 'default-value',
  aspectRatio: 'aspect-ratio',
  maxDimension: 'max-dimension',
  maxSize: 'max-size',
  outputType: 'output-type',
  facingMode: 'facing-mode',
  maxDuration: 'max-duration',
  mimeType: 'mime-type',
  scanInterval: 'scan-interval',
  strokeWidth: 'stroke-width',
  readOnly: 'readonly',
  errorMessage: 'error-message',
  validationBehavior: 'validation-behavior',
}

const propOnlyKeys = new Set([
  'labels', 'mediaProvider', 'captureFrame', 'recorderFactory', 'detect', 'formats', 'colors', 'onValueChange', 'onScan',
])

function applyAttrs<T extends object>(el: HTMLElement, next: T, prev: Partial<T> = {}) {
  const keys = new Set([...Object.keys(prev), ...Object.keys(next)])
  for (const key of keys) {
    if (propOnlyKeys.has(key)) continue
    const value = (next as Record<string, unknown>)[key]
    // Files and objects do not fit into an attribute.
    if (key === 'defaultValue' && typeof value !== 'string') {
      (el as HTMLElement & { defaultValue: unknown }).defaultValue = value ?? null
      continue
    }
    const attr = attrMap[key] ?? key
    if (value === undefined || value === false) el.removeAttribute(attr)
    else el.setAttribute(attr, value === true ? '' : String(value))
  }
}

imageCropperContract('Web', (host, initial) => {
  let current: ImageCropperContractProps = initial
  const el = document.createElement('um-image-cropper') as UmImageCropper
  el.addEventListener('um-value-change', e => current.onValueChange?.((e as CustomEvent<{ value: ImageCropValue | null }>).detail.value))
  el.labels = initial.labels
  applyAttrs(el, initial)
  const form = document.createElement('form')
  form.append(el)
  host.append(form)
  return {
    update(next) {
      el.labels = next.labels
      applyAttrs(el, next, current)
      current = next
    },
    flush: () => Promise.resolve(),
    destroy: () => host.replaceChildren(),
  }
}, { controlled: false })

cameraCaptureContract('Web', (host, initial) => {
  let current: CameraCaptureContractProps = initial
  const el = document.createElement('um-camera-capture') as UmCameraCapture
  el.addEventListener('um-value-change', e => current.onValueChange?.((e as CustomEvent<{ value: File | null }>).detail.value))
  el.labels = initial.labels
  el.mediaProvider = initial.mediaProvider
  el.captureFrame = initial.captureFrame
  applyAttrs(el, initial)
  const form = document.createElement('form')
  form.append(el)
  host.append(form)
  return {
    update(next) {
      el.labels = next.labels
      el.mediaProvider = next.mediaProvider
      el.captureFrame = next.captureFrame
      applyAttrs(el, next, current)
      current = next
    },
    flush: () => Promise.resolve(),
    destroy: () => host.replaceChildren(),
  }
}, { controlled: false })

voiceRecorderContract('Web', (host, initial) => {
  let current: VoiceRecorderContractProps = initial
  const el = document.createElement('um-voice-recorder') as UmVoiceRecorder
  el.addEventListener('um-value-change', e => current.onValueChange?.((e as CustomEvent<{ value: File | null }>).detail.value))
  el.labels = initial.labels
  el.mediaProvider = initial.mediaProvider
  el.recorderFactory = initial.recorderFactory
  applyAttrs(el, initial)
  const form = document.createElement('form')
  form.append(el)
  host.append(form)
  return {
    update(next) {
      el.labels = next.labels
      el.mediaProvider = next.mediaProvider
      el.recorderFactory = next.recorderFactory
      applyAttrs(el, next, current)
      current = next
    },
    flush: () => Promise.resolve(),
    destroy: () => host.replaceChildren(),
  }
}, { controlled: false })

barcodeScannerContract('Web', (host, initial) => {
  let current: BarcodeScannerContractProps = initial
  const el = document.createElement('um-barcode-scanner') as UmBarcodeScanner
  el.addEventListener('um-value-change', e => current.onValueChange?.((e as CustomEvent<{ value: string }>).detail.value))
  el.addEventListener('um-scan', e => current.onScan?.((e as CustomEvent<BarcodeScanResult>).detail))
  el.labels = initial.labels
  el.formats = initial.formats
  el.mediaProvider = initial.mediaProvider
  el.detect = initial.detect
  applyAttrs(el, initial)
  const form = document.createElement('form')
  form.append(el)
  host.append(form)
  return {
    update(next) {
      el.labels = next.labels
      el.formats = next.formats
      el.mediaProvider = next.mediaProvider
      el.detect = next.detect
      applyAttrs(el, next, current)
      current = next
    },
    flush: () => Promise.resolve(),
    destroy: () => host.replaceChildren(),
  }
}, { controlled: false })

imageAnnotatorContract('Web', (host, initial) => {
  let current: ImageAnnotatorContractProps = initial
  const el = document.createElement('um-image-annotator') as UmImageAnnotator
  el.addEventListener('um-value-change', e => current.onValueChange?.((e as CustomEvent<{ value: ImageAnnotationDocument | null }>).detail.value))
  el.labels = initial.labels
  el.colors = initial.colors
  applyAttrs(el, initial)
  const form = document.createElement('form')
  form.append(el)
  host.append(form)
  return {
    update(next) {
      el.labels = next.labels
      el.colors = next.colors
      applyAttrs(el, next, current)
      current = next
    },
    flush: () => Promise.resolve(),
    destroy: () => host.replaceChildren(),
  }
}, { controlled: false })
