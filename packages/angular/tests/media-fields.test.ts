import '@angular/compiler'
import { Component, createComponent, provideZonelessChangeDetection, signal, type Type } from '@angular/core'
import { createApplication } from '@angular/platform-browser'
import type { BarcodeScanResult, ImageAnnotationDocument, ImageCropValue } from '@umstack/core'
import { imageCropperContract } from '../../core/test-support/image-cropper-contract.js'
import type { ImageCropperContractProps } from '../../core/test-support/image-cropper-contract.js'
import { cameraCaptureContract } from '../../core/test-support/camera-capture-contract.js'
import type { CameraCaptureContractProps } from '../../core/test-support/camera-capture-contract.js'
import { voiceRecorderContract } from '../../core/test-support/voice-recorder-contract.js'
import type { VoiceRecorderContractProps } from '../../core/test-support/voice-recorder-contract.js'
import { barcodeScannerContract } from '../../core/test-support/barcode-scanner-contract.js'
import type { BarcodeScannerContractProps } from '../../core/test-support/barcode-scanner-contract.js'
import { imageAnnotatorContract } from '../../core/test-support/image-annotator-contract.js'
import type { ImageAnnotatorContractProps } from '../../core/test-support/image-annotator-contract.js'
import { UmImageCropper } from '../dist/image-cropper.js'
import { UmCameraCapture } from '../dist/camera-capture.js'
import { UmVoiceRecorder } from '../dist/voice-recorder.js'
import { UmBarcodeScanner } from '../dist/barcode-scanner.js'
import { UmImageAnnotator } from '../dist/image-annotator.js'

function createHarness<Props extends object>(HostComponent: Type<{ props: ReturnType<typeof signal<Props>> }>) {
  return async (host: HTMLElement, initial: Props) => {
    const app = await createApplication({ providers: [provideZonelessChangeDetection()] })
    // Angular removes the element of a destroyed component from the page.
    const hostElement = host.appendChild(document.createElement('div'))
    const ref = createComponent(HostComponent, { environmentInjector: app.injector, hostElement })
    ref.instance.props.set(initial)
    app.attachView(ref.hostView)
    const flush = async () => {
      app.tick()
      await Promise.resolve()
      app.tick()
    }
    return {
      async update(next: Props) {
        ref.instance.props.set(next)
        await flush()
      },
      flush,
      destroy() {
        ref.destroy()
        app.destroy()
      },
    }
  }
}

class ImageCropperHost {
  readonly props = signal<ImageCropperContractProps>({})
  onValueChange(value: ImageCropValue | null) { this.props().onValueChange?.(value) }
}
Component({
  standalone: true,
  imports: [UmImageCropper],
  template: `<form><um-image-cropper [value]="props().value" [defaultValue]="props().defaultValue" [src]="props().src" [aspectRatio]="props().aspectRatio" [maxDimension]="props().maxDimension" [outputType]="props().outputType" [maxSize]="props().maxSize" [accept]="props().accept" [labels]="props().labels" [required]="props().required" [disabled]="props().disabled" [readOnly]="props().readOnly" [name]="props().name" [label]="props().label" [description]="props().description" [errorMessage]="props().errorMessage" [validationBehavior]="props().validationBehavior" (valueChange)="onValueChange($event)" /></form>`,
})(ImageCropperHost)

class CameraCaptureHost {
  readonly props = signal<CameraCaptureContractProps>({})
  onValueChange(value: File | null) { this.props().onValueChange?.(value) }
}
Component({
  standalone: true,
  imports: [UmCameraCapture],
  template: `<form><um-camera-capture [value]="props().value" [defaultValue]="props().defaultValue" [src]="props().src" [maxSize]="props().maxSize" [maxDimension]="props().maxDimension" [facingMode]="props().facingMode" [accept]="props().accept" [mediaProvider]="props().mediaProvider" [captureFrame]="props().captureFrame" [labels]="props().labels" [required]="props().required" [disabled]="props().disabled" [readOnly]="props().readOnly" [name]="props().name" [label]="props().label" [description]="props().description" [errorMessage]="props().errorMessage" [validationBehavior]="props().validationBehavior" (valueChange)="onValueChange($event)" /></form>`,
})(CameraCaptureHost)

class VoiceRecorderHost {
  readonly props = signal<VoiceRecorderContractProps>({})
  onValueChange(value: File | null) { this.props().onValueChange?.(value) }
}
Component({
  standalone: true,
  imports: [UmVoiceRecorder],
  template: `<form><um-voice-recorder [value]="props().value" [defaultValue]="props().defaultValue" [src]="props().src" [maxSize]="props().maxSize" [maxDuration]="props().maxDuration" [mimeType]="props().mimeType" [accept]="props().accept" [mediaProvider]="props().mediaProvider" [recorderFactory]="props().recorderFactory" [labels]="props().labels" [required]="props().required" [disabled]="props().disabled" [readOnly]="props().readOnly" [name]="props().name" [label]="props().label" [description]="props().description" [errorMessage]="props().errorMessage" [validationBehavior]="props().validationBehavior" (valueChange)="onValueChange($event)" /></form>`,
})(VoiceRecorderHost)

class BarcodeScannerHost {
  readonly props = signal<BarcodeScannerContractProps>({})
  onValueChange(value: string) { this.props().onValueChange?.(value) }
  onScan(result: BarcodeScanResult) { this.props().onScan?.(result) }
}
Component({
  standalone: true,
  imports: [UmBarcodeScanner],
  template: `<form><um-barcode-scanner [value]="props().value" [defaultValue]="props().defaultValue" [formats]="props().formats" [continuous]="props().continuous" [scanInterval]="props().scanInterval" [placeholder]="props().placeholder" [pattern]="props().pattern" [mediaProvider]="props().mediaProvider" [detect]="props().detect" [labels]="props().labels" [required]="props().required" [disabled]="props().disabled" [readOnly]="props().readOnly" [name]="props().name" [label]="props().label" [description]="props().description" [errorMessage]="props().errorMessage" [validationBehavior]="props().validationBehavior" (valueChange)="onValueChange($event)" (scan)="onScan($event)" /></form>`,
})(BarcodeScannerHost)

class ImageAnnotatorHost {
  readonly props = signal<ImageAnnotatorContractProps>({})
  onValueChange(value: ImageAnnotationDocument | null) { this.props().onValueChange?.(value) }
}
Component({
  standalone: true,
  imports: [UmImageAnnotator],
  template: `<form><um-image-annotator [value]="props().value" [defaultValue]="props().defaultValue" [src]="props().src" [alt]="props().alt" [accept]="props().accept" [colors]="props().colors" [strokeWidth]="props().strokeWidth" [maxDimension]="props().maxDimension" [outputType]="props().outputType" [maxSize]="props().maxSize" [labels]="props().labels" [required]="props().required" [disabled]="props().disabled" [readOnly]="props().readOnly" [name]="props().name" [label]="props().label" [description]="props().description" [errorMessage]="props().errorMessage" [validationBehavior]="props().validationBehavior" (valueChange)="onValueChange($event)" /></form>`,
})(ImageAnnotatorHost)

imageCropperContract('Angular', createHarness(ImageCropperHost))
cameraCaptureContract('Angular', createHarness(CameraCaptureHost))
voiceRecorderContract('Angular', createHarness(VoiceRecorderHost))
barcodeScannerContract('Angular', createHarness(BarcodeScannerHost))
imageAnnotatorContract('Angular', createHarness(ImageAnnotatorHost))
