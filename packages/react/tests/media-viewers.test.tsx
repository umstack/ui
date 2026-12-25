import { act, StrictMode } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import { afterEach, expect, it, vi } from 'vitest'
import { audioPlayerContract } from '../../core/test-support/audio-player-contract.js'
import { imageCompareContract } from '../../core/test-support/image-compare-contract.js'
import { imageGalleryContract } from '../../core/test-support/image-gallery-contract.js'
import { expectServerViewers, serverViewers, trackServerViewers } from '../../core/test-support/media-server-contract.js'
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

it('renders the viewers on the server and takes the same elements over without a difference', async () => {
  const ref = vi.fn()
  const tree = (
    <div>
      <QrCode {...serverViewers.qrCode} ref={ref} />
      <ImageGallery {...serverViewers.imageGallery} />
      <ImageCompare {...serverViewers.imageCompare} />
      <AudioPlayer {...serverViewers.audioPlayer} />
      <VideoPlayer {...serverViewers.videoPlayer} aria-label="Named by the page" />
    </div>
  )
  const container = document.createElement('div')
  container.innerHTML = renderToString(tree)
  document.body.append(container)
  expectServerViewers(container)
  const expectSameElements = trackServerViewers(container)
  const error = vi.spyOn(console, 'error').mockImplementation(() => {})
  let root!: ReturnType<typeof hydrateRoot>
  await runAct(async () => { root = hydrateRoot(container, tree) })
  expect(error).not.toHaveBeenCalled()
  expect(ref).toHaveBeenCalled()
  expectSameElements()
  expect(container.querySelector('.video-player')!.getAttribute('aria-label')).toBe('Named by the page')
  error.mockRestore()
  await runAct(async () => { root.unmount() })
})
