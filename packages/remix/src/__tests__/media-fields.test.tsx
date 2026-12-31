import { createRoot } from '@remix-run/component'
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
import { ImageCropper } from '../image-cropper.js'
import { CameraCapture } from '../camera-capture.js'
import { VoiceRecorder } from '../voice-recorder.js'
import { BarcodeScanner } from '../barcode-scanner.js'
import { ImageAnnotator } from '../image-annotator.js'

function createHarness<Props>(renderEl: (props: Props) => JSX.Element) {
  return (host: HTMLElement, initial: Props) => {
    const root = createRoot(host)
    const update = (props: Props) => {
      root.render(<form>{renderEl(props)}</form>)
      root.flush()
    }
    update(initial)
    return {
      update,
      flush: async () => { await Promise.resolve(); root.flush() },
      destroy: () => root.dispose(),
    }
  }
}

imageCropperContract('Remix', createHarness<ImageCropperContractProps>(props => <ImageCropper {...props} />))
cameraCaptureContract('Remix', createHarness<CameraCaptureContractProps>(props => <CameraCapture {...props} />))
voiceRecorderContract('Remix', createHarness<VoiceRecorderContractProps>(props => <VoiceRecorder {...props} />))
barcodeScannerContract('Remix', createHarness<BarcodeScannerContractProps>(props => <BarcodeScanner {...props} />))
imageAnnotatorContract('Remix', createHarness<ImageAnnotatorContractProps>(props => <ImageAnnotator {...props} />))
