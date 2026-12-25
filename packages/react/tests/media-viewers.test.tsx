import { act, StrictMode } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import { afterEach, expect, it, vi } from 'vitest'
import { audioPlayerContract } from '../../core/test-support/audio-player-contract.js'
import { imageCompareContract } from '../../core/test-support/image-compare-contract.js'
import { imageGalleryContract } from '../../core/test-support/image-gallery-contract.js'
import { qrCodeContract } from '../../core/test-support/qr-code-contract.js'
import { videoPlayerContract } from '../../core/test-support/video-player-contract.js'
import { AudioPlayer } from '../src/audio-player.js'
import { ImageCompare } from '../src/image-compare.js'
import { ImageGallery } from '../src/image-gallery.js'
import { QrCode } from '../src/qr-code.js'
import { VideoPlayer } from '../src/video-player.js'

const testGlobal = globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }
const runAct = async (fn: () => void | Promise<void>) => {
  testGlobal.IS_REACT_ACT_ENVIRONMENT = true
  try {
    await act(fn)
  } finally {
    delete testGlobal.IS_REACT_ACT_ENVIRONMENT
  }
}

function createHarness<P extends object>(Component: (props: P) => React.ReactElement) {
  return async (initial: P) => {
    const container = document.createElement('div')
    document.body.append(container)
    const root = createRoot(container)
    let current = initial
    const draw = () => runAct(async () => { root.render(<StrictMode><Component {...current} /></StrictMode>) })
    await draw()
    return {
      container,
      flush: () => runAct(async () => { await Promise.resolve() }),
      update: async (next: Partial<P>) => { current = { ...current, ...next }; await draw() },
      destroy: () => runAct(async () => { root.unmount() }),
    }
  }
}

qrCodeContract('React', createHarness(QrCode))
imageGalleryContract('React', createHarness(ImageGallery))
imageCompareContract('React', createHarness(ImageCompare))
audioPlayerContract('React', createHarness(AudioPlayer))
videoPlayerContract('React', createHarness(VideoPlayer))

afterEach(() => document.body.replaceChildren())

it('hydrates media viewer containers cleanly from SSR without console errors', async () => {
  const ref = vi.fn()
  const tree = (
    <div>
      <QrCode value="https://umstack.dev" label="Site QR" ref={ref} />
      <ImageGallery items={[{ src: '/a.svg', alt: 'A' }]} label="Photos" />
      <ImageCompare beforeSrc="/a.svg" beforeAlt="Before" afterSrc="/b.svg" afterAlt="After" label="Compare" />
      <AudioPlayer src="/a.wav" title="Audio" />
      <VideoPlayer src="/a.mp4" title="Video" />
    </div>
  )
  const container = document.createElement('div')
  container.innerHTML = renderToString(tree)
  document.body.append(container)
  const error = vi.spyOn(console, 'error').mockImplementation(() => {})
  let root!: ReturnType<typeof hydrateRoot>
  await runAct(async () => { root = hydrateRoot(container, tree) })
  expect(error).not.toHaveBeenCalled()
  expect(ref).toHaveBeenCalled()
  expect(container.querySelector('svg.qr-code-svg')).not.toBeNull()
  expect(container.querySelector('input.image-compare-range')).not.toBeNull()
  expect(container.querySelector('audio.audio-player-media')).not.toBeNull()
  expect(container.querySelector('video.video-player-media')).not.toBeNull()
  error.mockRestore()
  await runAct(async () => { root.unmount() })
})
