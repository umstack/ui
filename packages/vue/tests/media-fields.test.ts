import { createApp, createSSRApp, h, nextTick, ref, type Component } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { expect, it } from 'vitest'
import { imageCropperContract } from '../../core/test-support/image-cropper-contract.js'
import { cameraCaptureContract } from '../../core/test-support/camera-capture-contract.js'
import { voiceRecorderContract } from '../../core/test-support/voice-recorder-contract.js'
import { barcodeScannerContract } from '../../core/test-support/barcode-scanner-contract.js'
import { imageAnnotatorContract } from '../../core/test-support/image-annotator-contract.js'
import { ImageCropper } from '../src/image-cropper.js'
import { CameraCapture } from '../src/camera-capture.js'
import { VoiceRecorder } from '../src/voice-recorder.js'
import { BarcodeScanner } from '../src/barcode-scanner.js'
import { ImageAnnotator } from '../src/image-annotator.js'

function createHarness<Props extends object>(component: Component) {
  return (host: HTMLElement, initial: Props) => {
    const current = ref({ ...initial })
    const app = createApp({ render: () => h('form', [h(component, current.value)]) })
    app.mount(host)
    return {
      async update(next: Props) {
        current.value = { ...next }
        await nextTick()
      },
      flush: async () => {
        await nextTick()
        await nextTick()
      },
      destroy: () => app.unmount(),
    }
  }
}

imageCropperContract('Vue', createHarness(ImageCropper))
cameraCaptureContract('Vue', createHarness(CameraCapture))
voiceRecorderContract('Vue', createHarness(VoiceRecorder))
barcodeScannerContract('Vue', createHarness(BarcodeScanner))
imageAnnotatorContract('Vue', createHarness(ImageAnnotator))

it('renders media fields on the server in Vue', async () => {
  const html = await renderToString(createSSRApp({
    render: () => h('div', [
      h(ImageCropper, { label: 'Avatar', name: 'avatar' }),
      h(CameraCapture, { label: 'Photo', name: 'photo' }),
      h(VoiceRecorder, { label: 'Voice', name: 'voice' }),
      h(BarcodeScanner, { label: 'Code', name: 'code', defaultValue: 'QR-9' }),
      h(ImageAnnotator, { label: 'Markup', name: 'markup' }),
    ]),
  }))
  expect(html).toContain('class="image-cropper"')
  expect(html).toContain('class="camera-capture"')
  expect(html).toContain('class="voice-recorder"')
  expect(html).toContain('value="QR-9"')
  expect(html).toContain('class="image-annotator"')
})
