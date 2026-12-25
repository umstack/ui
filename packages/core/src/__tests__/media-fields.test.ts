import { describe, expect, it, vi } from 'vitest'
import {
  clampCrop,
  defaultCropForImage,
  formatImageCropValue,
  ImageCropperState,
  moveCrop,
  normalizeRotation,
  parseImageCropValue,
  rotateCrop,
} from '../image-cropper.js'
import { CameraCaptureState } from '../camera-capture.js'
import { formatRecordingDuration, VoiceRecorderState } from '../voice-recorder.js'
import { BarcodeScannerState } from '../barcode-scanner.js'
import {
  arrowHeadPoints,
  formatImageAnnotations,
  ImageAnnotatorState,
  parseImageAnnotations,
} from '../image-annotator.js'
import type { MediaDeviceProvider } from '../media-device.js'

const sampleImage = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+X2dIAAAAASUVORK5CYII='
const sampleAudio = 'data:audio/webm;base64,GkXfo59ChoEBQveBAULygQRC84EIQoKEd2VibUKHgQRChYECGFOAZwH/////////'

function fakeStream() {
  const stop = vi.fn()
  const stream = { getTracks: () => [{ stop }] } as unknown as MediaStream
  return { stream, stop }
}

describe('ImageCropper core state and math', () => {
  it('clamps bounds, aspect ratios, zoom, and rotation cleanly', () => {
    expect(normalizeRotation(-90)).toBe(270)
    expect(normalizeRotation(450)).toBe(90)
    const square = clampCrop({ src: sampleImage, x: 0.9, y: 0.9, width: 0.6, height: 0.2, zoom: 9, rotation: 90 }, { aspectRatio: 1, maxZoom: 3 })
    expect(square).toEqual({ src: sampleImage, x: 0.4, y: 0.4, width: 0.6, height: 0.6, rotation: 90, zoom: 3, flipX: false })
    const moved = moveCrop(square, -2, 0.2)
    expect([moved.x, moved.y]).toEqual([0, 0.4])
    expect(rotateCrop(square, 90).rotation).toBe(180)
  })

  it('rejects scriptable URLs and malformed JSON when parsing', () => {
    expect(parseImageCropValue('not json')).toBeNull()
    expect(parseImageCropValue(JSON.stringify({ src: 'javascript:alert(1)' }))).toBeNull()
    const valid = formatImageCropValue(defaultCropForImage(sampleImage))
    expect(parseImageCropValue(valid)?.src).toBe(sampleImage)
  })

  it('supports rotate, flip, zoom, reset, and Ukrainian labels', () => {
    const state = new ImageCropperState('crop-1', {
      src: sampleImage,
      labels: { rotated: deg => `Повернуто на ${deg}°`, cropReset: 'Обрізку скинуто' },
    })
    expect(state.view.hasImage).toBe(true)
    const rotated = state.rotate(90)
    expect(rotated).toBeTruthy()
    expect(state.view.rotation).toBe(90)
    expect(state.view.status).toBe('Повернуто на 90°')
    state.toggleFlipX()
    expect(state.view.flipX).toBe(true)
    state.setZoom(2.5)
    expect(state.view.zoomPercent).toBe(250)
    state.resetCrop()
    expect([state.view.rotation, state.view.flipX, state.view.zoom, state.view.status]).toEqual([0, false, 1, 'Обрізку скинуто'])
  })
})

describe('CameraCapture core state', () => {
  it('never asks for camera access until openCamera is called, handles denial/no-device/insecure, and stops tracks on close', async () => {
    const { stream, stop } = fakeStream()
    const getUserMedia = vi.fn().mockResolvedValue(stream)
    const provider: MediaDeviceProvider = { isSecureContext: true, getUserMedia }
    const state = new CameraCaptureState('cam-1', { mediaProvider: provider })
    expect(getUserMedia).not.toHaveBeenCalled()

    const err = await state.openCamera()
    expect(err).toBeNull()
    expect(getUserMedia).toHaveBeenCalledOnce()
    expect(state.view.cameraActive).toBe(true)

    state.closeCamera()
    expect(stop).toHaveBeenCalledOnce()
    expect(state.view.cameraActive).toBe(false)

    // Insecure context never calls getUserMedia
    const insecureGetUserMedia = vi.fn()
    const insecureState = new CameraCaptureState('cam-2', {
      mediaProvider: { isSecureContext: false, getUserMedia: insecureGetUserMedia },
    })
    const insecureErr = await insecureState.openCamera()
    expect(insecureErr?.reason).toBe('insecure')
    expect(insecureGetUserMedia).not.toHaveBeenCalled()
    expect(insecureState.view.deviceError).toContain('HTTPS')

    // Refusal and no-device
    const deniedState = new CameraCaptureState('cam-3', {
      mediaProvider: {
        isSecureContext: true,
        getUserMedia: vi.fn().mockRejectedValue(Object.assign(new Error('no'), { name: 'NotAllowedError' })),
      },
    })
    expect((await deniedState.openCamera())?.reason).toBe('denied')
    expect(deniedState.view.deviceError).toContain('denied')

    const missingState = new CameraCaptureState('cam-4', {
      mediaProvider: {
        isSecureContext: true,
        getUserMedia: vi.fn().mockRejectedValue(Object.assign(new Error('none'), { name: 'NotFoundError' })),
      },
    })
    expect((await missingState.openCamera())?.reason).toBe('not-found')
    expect(missingState.view.deviceError).toContain('No camera')
  })

  it('rejects unsafe photo URLs and stops tracks on photo acceptance', async () => {
    const { stream, stop } = fakeStream()
    const state = new CameraCaptureState('cam-5', {
      mediaProvider: { isSecureContext: true, getUserMedia: vi.fn().mockResolvedValue(stream) },
    })
    await state.openCamera()
    expect(state.acceptPhoto('javascript:alert(1)', 'upload')).toBeUndefined()
    expect(state.acceptPhoto(sampleImage, 'camera')).toBe(sampleImage)
    expect(stop).toHaveBeenCalledOnce()
    expect(state.view.phase).toBe('captured')
  })
})

describe('VoiceRecorder core state', () => {
  it('formats durations cleanly and records/pauses/stops while releasing microphone tracks', async () => {
    expect(formatRecordingDuration(0)).toBe('00:00')
    expect(formatRecordingDuration(65)).toBe('01:05')
    expect(formatRecordingDuration(-5)).toBe('00:00')

    const { stream, stop } = fakeStream()
    let engineState: 'inactive' | 'recording' | 'paused' = 'inactive'
    const state = new VoiceRecorderState('voice-1', {
      maxDuration: 2,
      mediaProvider: { isSecureContext: true, getUserMedia: vi.fn().mockResolvedValue(stream) },
      recorderFactory: () => ({
        get state() { return engineState },
        start() { engineState = 'recording' },
        pause() { engineState = 'paused' },
        resume() { engineState = 'recording' },
        async stop() {
          engineState = 'inactive'
          return new Blob(['audio'], { type: 'audio/webm' })
        },
      }),
    })

    expect(await state.startRecording()).toBeNull()
    expect(state.view.phase).toBe('recording')
    expect(state.pauseRecording()).toBe(true)
    expect(state.view.phase).toBe('paused')
    expect(state.resumeRecording()).toBe(true)
    expect(state.tickSecond()).toBe(false)
    expect(state.view.formattedDuration).toBe('00:01')
    expect(state.tickSecond()).toBe(true)
    const recorded = await state.stopRecording()
    expect(recorded).toMatch(/^data:audio\/webm;base64,/)
    expect(stop).toHaveBeenCalledOnce()
    expect(state.view.phase).toBe('recorded')
  })

  it('allows audio upload fallback without a microphone and handles denial', async () => {
    const state = new VoiceRecorderState('voice-2', {
      mediaProvider: {
        isSecureContext: true,
        getUserMedia: vi.fn().mockRejectedValue(Object.assign(new Error('denied'), { name: 'NotAllowedError' })),
      },
    })
    expect((await state.startRecording())?.reason).toBe('denied')
    expect(state.view.deviceError).toContain('denied')
    expect(state.acceptAudio(sampleAudio, 'upload')).toBe(sampleAudio)
    expect(state.view.hasAudio).toBe(true)
  })
})

describe('BarcodeScanner core state', () => {
  it('supports manual typing without a camera and stops camera on non-continuous scan', async () => {
    const { stream, stop } = fakeStream()
    const state = new BarcodeScannerState('scan-1', {
      mediaProvider: { isSecureContext: true, getUserMedia: vi.fn().mockResolvedValue(stream) },
      detect: async () => [{ rawValue: 'UA-2026-001', format: 'qr_code' }],
    })
    expect(state.input('MANUAL-42')).toBe('MANUAL-42')
    expect(state.value).toBe('MANUAL-42')

    expect(await state.startScan()).toBeNull()
    expect(state.view.scanning).toBe(true)
    expect(state.acceptScan({ rawValue: 'UA-2026-001', format: 'qr_code' })).toBe('UA-2026-001')
    expect(state.view.scanning).toBe(false)
    expect(stop).toHaveBeenCalledOnce()
    expect(state.view.lastFormat).toBe('qr_code')
  })

  it('reports unsupported detector without opening the camera', async () => {
    const getUserMedia = vi.fn()
    const state = new BarcodeScannerState('scan-2', {
      mediaProvider: { isSecureContext: true, getUserMedia },
    })
    const err = await state.startScan()
    expect(err?.reason).toBe('unsupported')
    expect(getUserMedia).not.toHaveBeenCalled()
  })
})

describe('ImageAnnotator core state', () => {
  it('draws strokes, arrows, rectangles, adds Ukrainian text notes, and supports undo/redo/remove', () => {
    const state = new ImageAnnotatorState('ann-1', { src: sampleImage })
    state.startPointer(10, 20)
    state.movePointer(40, 50)
    const first = state.endPointer()
    expect(first).toBeTruthy()
    expect(state.view.items).toHaveLength(1)

    state.setTool('arrow')
    state.startPointer(20, 20)
    state.movePointer(120, 80)
    state.endPointer()
    expect(state.view.items[1]?.kind).toBe('arrow')
    expect(arrowHeadPoints(20, 20, 120, 80)).toContain('120,80')

    state.setTool('rect')
    state.startPointer(200, 100)
    state.movePointer(300, 180)
    state.endPointer()
    expect(state.view.items[2]?.kind).toBe('rect')

    state.addTextNote('Пошкодження тут')
    expect(state.view.items[3]).toMatchObject({ kind: 'text', text: 'Пошкодження тут' })

    state.undo()
    expect(state.view.items).toHaveLength(3)
    state.redo()
    expect(state.view.items).toHaveLength(4)

    const textId = state.view.items[3]!.id
    state.removeItem(textId)
    expect(state.view.items).toHaveLength(3)
    state.clear()
    expect(state.value).toBe('')
  })

  it('sanitizes foreign or unsafe JSON payloads', () => {
    expect(parseImageAnnotations('invalid')).toBeNull()
    expect(parseImageAnnotations(JSON.stringify({
      src: 'javascript:alert(1)',
      items: [{ id: '1', kind: 'path', path: 'M0 0; alert(1)', color: 'red', strokeWidth: 3 }],
    }))).toBeNull()
    const clean = parseImageAnnotations(formatImageAnnotations({
      src: sampleImage,
      width: 800,
      height: 500,
      items: [{ id: 't1', kind: 'text', x: 50, y: 60, text: 'Привіт', color: '#006fee', fontSize: 22 }],
    }))
    expect(clean?.items).toHaveLength(1)
  })
})
