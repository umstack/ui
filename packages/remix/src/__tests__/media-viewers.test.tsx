import { createRangeRoot, createRoot } from '@remix-run/component'
import type { RemixNode } from '@remix-run/component'
import { renderToString } from '@remix-run/component/server'
import { afterEach, expect, it, vi } from 'vitest'
import { audioPlayerContract } from '../../../core/test-support/audio-player-contract.js'
import { imageCompareContract } from '../../../core/test-support/image-compare-contract.js'
import { imageGalleryContract } from '../../../core/test-support/image-gallery-contract.js'
import { expectServerViewers, serverViewers, trackServerViewers } from '../../../core/test-support/media-server-contract.js'
import { qrCodeContract } from '../../../core/test-support/qr-code-contract.js'
import { videoPlayerContract } from '../../../core/test-support/video-player-contract.js'
import { AudioPlayer } from '../audio-player.js'
import { ImageCompare } from '../image-compare.js'
import { ImageGallery } from '../image-gallery.js'
import { QrCode } from '../qr-code.js'
import { VideoPlayer } from '../video-player.js'

function createHarness<P extends object>(render: (props: P) => RemixNode) {
  return async (initial: P) => {
    const container = document.createElement('div')
    document.body.append(container)
    const root = createRoot(container)
    let current = initial
    const draw = () => {
      root.render(render(current))
      root.flush()
    }
    draw()
    return {
      container,
      flush: async () => { root.flush(); await Promise.resolve() },
      update: async (next: Partial<P>) => { current = { ...current, ...next }; draw() },
      destroy: () => { root.dispose(); container.remove() },
    }
  }
}

qrCodeContract('Remix', createHarness(props => <QrCode {...props} />))
imageGalleryContract('Remix', createHarness(props => <ImageGallery {...props} />))
imageCompareContract('Remix', createHarness(props => <ImageCompare {...props} />))
audioPlayerContract('Remix', createHarness(props => <AudioPlayer {...props} />))
videoPlayerContract('Remix', createHarness(props => <VideoPlayer {...props} />))

afterEach(() => document.body.replaceChildren())

it('renders the viewers on the server and takes the same elements over without a difference', async () => {
  const page = () => (
    <div>
      <QrCode {...serverViewers.qrCode} />
      <ImageGallery {...serverViewers.imageGallery} />
      <ImageCompare {...serverViewers.imageCompare} />
      <AudioPlayer {...serverViewers.audioPlayer} />
      <VideoPlayer {...serverViewers.videoPlayer} />
    </div>
  )
  const container = document.createElement('div')
  container.innerHTML = `<!--start-->${await renderToString(page())}<!--end-->`
  document.body.append(container)
  expectServerViewers(container)
  const expectSameElements = trackServerViewers(container)
  const error = vi.spyOn(console, 'error').mockImplementation(() => {})
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
  const root = createRangeRoot([container.firstChild!, container.lastChild!])
  root.render(page())
  root.flush()
  expect(error).not.toHaveBeenCalled()
  expect(warn).not.toHaveBeenCalled()
  expectSameElements()
  root.render(page())
  root.flush()
  expectSameElements()
  root.dispose()
  error.mockRestore()
  warn.mockRestore()
})
