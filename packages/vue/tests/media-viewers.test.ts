import { createApp, createSSRApp, h, nextTick, shallowReactive, type Component } from 'vue'
import { renderToString } from 'vue/server-renderer'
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

function createHarness<P extends object>(Comp: Component) {
  return async (initial: P) => {
    const container = document.createElement('div')
    document.body.append(container)
    const state = shallowReactive({ ...initial })
    const app = createApp({ render: () => h(Comp, { ...state }) })
    app.mount(container)
    const flush = async () => { await nextTick(); await nextTick() }
    await flush()
    return {
      container,
      flush,
      destroy: () => app.unmount(),
      async update(next: Partial<P>) {
        Object.assign(state, next)
        await flush()
      },
    }
  }
}

qrCodeContract('Vue', createHarness(QrCode))
imageGalleryContract('Vue', createHarness(ImageGallery))
imageCompareContract('Vue', createHarness(ImageCompare))
audioPlayerContract('Vue', createHarness(AudioPlayer))
videoPlayerContract('Vue', createHarness(VideoPlayer))

afterEach(() => document.body.replaceChildren())

it('renders the viewers on the server and takes the same elements over without a difference', async () => {
  const page = {
    render: () => h('div', [
      h(QrCode, serverViewers.qrCode),
      h(ImageGallery, serverViewers.imageGallery),
      h(ImageCompare, serverViewers.imageCompare),
      h(AudioPlayer, serverViewers.audioPlayer),
      h(VideoPlayer, { ...serverViewers.videoPlayer, 'aria-label': 'Named by the page' }),
    ]),
  }
  const container = document.createElement('div')
  document.body.append(container)
  container.innerHTML = await renderToString(createSSRApp(page))
  expectServerViewers(container)
  const expectSameElements = trackServerViewers(container)
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
  const error = vi.spyOn(console, 'error').mockImplementation(() => {})
  const app = createSSRApp(page)
  app.mount(container)
  await nextTick()
  expect(warn).not.toHaveBeenCalled()
  expect(error).not.toHaveBeenCalled()
  expectSameElements()
  expect(container.querySelector('.video-player')!.getAttribute('aria-label')).toBe('Named by the page')
  app.unmount()
  warn.mockRestore()
  error.mockRestore()
})
