import { createSignal, flush } from 'solid-js'
import { render, type JSX } from '@solidjs/web'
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

function createHarness<Props extends object>(renderEl: (props: () => Props) => JSX.Element) {
  return (host: HTMLElement, initial: Props) => {
    const [box, setBox] = createSignal<{ props: Props }>({ props: { ...initial } })
    const destroy = render(() => <form>{renderEl(() => box().props)}</form>, host)
    const settle = async () => {
      flush()
      await Promise.resolve()
      flush()
    }
    return {
      update: async (next: Props) => {
        setBox({ props: { ...next } })
        await settle()
      },
      flush: settle,
      destroy,
    }
  }
}

imageCropperContract('Solid', createHarness(props => <ImageCropper {...props()} />))
cameraCaptureContract('Solid', createHarness(props => <CameraCapture {...props()} />))
voiceRecorderContract('Solid', createHarness(props => <VoiceRecorder {...props()} />))
barcodeScannerContract('Solid', createHarness(props => <BarcodeScanner {...props()} />))
imageAnnotatorContract('Solid', createHarness(props => <ImageAnnotator {...props()} />))
