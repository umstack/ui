import { act, StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import { expect, it } from 'vitest'
import { formatImageAnnotations } from '@umstack/core'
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

const testGlobal = globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }
const runAct = async (fn: () => void | Promise<void>) => {
  testGlobal.IS_REACT_ACT_ENVIRONMENT = true
  try {
    await act(fn)
  } finally {
    delete testGlobal.IS_REACT_ACT_ENVIRONMENT
  }
}

function createHarness<Props>(renderEl: (props: Props) => React.ReactNode) {
  return async (host: HTMLElement, initial: Props) => {
    const root = createRoot(host)
    const update = (props: Props) => runAct(async () => {
      root.render(<StrictMode><form>{renderEl(props)}</form></StrictMode>)
    })
    await update(initial)
    return {
      update,
      flush: () => runAct(async () => { await Promise.resolve() }),
      destroy: () => runAct(async () => { root.unmount() }),
    }
  }
}

imageCropperContract('React', createHarness(props => <ImageCropper {...props} />))
cameraCaptureContract('React', createHarness(props => <CameraCapture {...props} />))
voiceRecorderContract('React', createHarness(props => <VoiceRecorder {...props} />))
barcodeScannerContract('React', createHarness(props => <BarcodeScanner {...props} />))
imageAnnotatorContract('React', createHarness(props => <ImageAnnotator {...props} />))

it('renders all five media fields on the server without requesting devices', () => {
  const sample = 'data:image/png;base64,AA=='
  expect(renderToString(<ImageCropper label="Avatar" name="avatar" src={sample} />)).toContain('class="image-cropper"')
  expect(renderToString(<CameraCapture label="Photo" name="photo" />)).toContain('class="camera-capture"')
  expect(renderToString(<VoiceRecorder label="Voice" name="voice" maxDuration={60} />)).toContain('00:00')
  expect(renderToString(<BarcodeScanner label="Code" name="code" defaultValue="QR-1" />)).toContain('value="QR-1"')
  const doc = formatImageAnnotations({ src: sample, width: 800, height: 500, items: [{ id: '1', kind: 'text', x: 10, y: 20, text: 'Note', color: '#e11d48', fontSize: 22 }] })
  expect(renderToString(<ImageAnnotator label="Markup" name="markup" defaultValue={doc} />)).toContain('Note')
})
