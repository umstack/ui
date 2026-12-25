import { createApp, h, nextTick, shallowReactive, type Component } from 'vue'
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
