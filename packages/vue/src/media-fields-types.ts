import type {
  BarcodeScannerOptions,
  BarcodeScannerVariant,
  CameraCaptureOptions,
  CameraCaptureVariant,
  ImageAnnotatorOptions,
  ImageAnnotatorVariant,
  ImageCropperOptions,
  ImageCropperVariant,
  Radius,
  VoiceRecorderOptions,
  VoiceRecorderVariant,
} from '@umstack/core'

export interface ImageCropperProps extends ImageCropperOptions {
  variant?: ImageCropperVariant
  radius?: Radius
  name?: string
}

export interface CameraCaptureProps extends CameraCaptureOptions {
  variant?: CameraCaptureVariant
  radius?: Radius
  name?: string
}

export interface VoiceRecorderProps extends VoiceRecorderOptions {
  variant?: VoiceRecorderVariant
  radius?: Radius
  name?: string
}

export interface BarcodeScannerProps extends BarcodeScannerOptions {
  variant?: BarcodeScannerVariant
  radius?: Radius
  name?: string
}

export interface ImageAnnotatorProps extends ImageAnnotatorOptions {
  variant?: ImageAnnotatorVariant
  radius?: Radius
  name?: string
}
