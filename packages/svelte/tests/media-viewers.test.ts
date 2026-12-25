import { flushSync, mount, tick, unmount } from 'svelte'
import { audioPlayerContract } from '../../core/test-support/audio-player-contract.js'
import { imageCompareContract } from '../../core/test-support/image-compare-contract.js'
import { imageGalleryContract } from '../../core/test-support/image-gallery-contract.js'
import { qrCodeContract } from '../../core/test-support/qr-code-contract.js'
import { videoPlayerContract } from '../../core/test-support/video-player-contract.js'
import Harness from './MediaViewersHarness.svelte'

type Kind = 'qr-code' | 'image-gallery' | 'image-compare' | 'audio-player' | 'video-player'

function createHarness<P extends object>(kind: Kind) {
  return async (initial: P) => {
    const container = document.createElement('div')
    document.body.append(container)
    const app = mount(Harness, { target: container, props: { kind, initial: initial as Record<string, unknown> } })
    const flush = async () => { flushSync(); await tick(); flushSync() }
    await flush()
    return {
      container,
      flush,
      destroy: () => unmount(app),
      async update(next: Partial<P>) {
        app.update(next as Record<string, unknown>)
        await flush()
      },
    }
  }
}

qrCodeContract('Svelte', createHarness('qr-code'))
imageGalleryContract('Svelte', createHarness('image-gallery'))
imageCompareContract('Svelte', createHarness('image-compare'))
audioPlayerContract('Svelte', createHarness('audio-player'))
videoPlayerContract('Svelte', createHarness('video-player'))
