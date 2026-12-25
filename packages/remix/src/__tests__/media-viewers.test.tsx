import { createRoot } from '@remix-run/component'
import type { RemixNode } from '@remix-run/component'
import { audioPlayerContract } from '../../../core/test-support/audio-player-contract.js'
import { imageCompareContract } from '../../../core/test-support/image-compare-contract.js'
import { imageGalleryContract } from '../../../core/test-support/image-gallery-contract.js'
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
