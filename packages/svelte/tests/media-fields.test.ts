import { flushSync, mount, tick, unmount } from 'svelte'
import { imageCropperContract } from '../../core/test-support/image-cropper-contract.js'
import { cameraCaptureContract } from '../../core/test-support/camera-capture-contract.js'
import { voiceRecorderContract } from '../../core/test-support/voice-recorder-contract.js'
import { barcodeScannerContract } from '../../core/test-support/barcode-scanner-contract.js'
import { imageAnnotatorContract } from '../../core/test-support/image-annotator-contract.js'
import Harness from './MediaFieldsHarness.svelte'

type Kind = 'image-cropper' | 'camera-capture' | 'voice-recorder' | 'barcode-scanner' | 'image-annotator'

function createHarness<Props extends object>(kind: Kind) {
  return (host: HTMLElement, initial: Props) => {
    const app = mount(Harness, { target: host, props: { kind, initial: initial as Record<string, unknown> } })
    const flush = async () => {
      flushSync()
      await tick()
      flushSync()
    }
    return {
      update: async (next: Props) => {
        app.update(next as Record<string, unknown>)
        await flush()
      },
      flush,
      destroy: () => unmount(app),
    }
  }
}

imageCropperContract('Svelte', createHarness('image-cropper'))
cameraCaptureContract('Svelte', createHarness('camera-capture'))
voiceRecorderContract('Svelte', createHarness('voice-recorder'))
barcodeScannerContract('Svelte', createHarness('barcode-scanner'))
imageAnnotatorContract('Svelte', createHarness('image-annotator'))
