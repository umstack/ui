import { createSignal, flush as flushSolid } from 'solid-js'
import { render, type JSX } from '@solidjs/web'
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

function createHarness<P extends object>(draw: (props: () => P) => JSX.Element) {
  return async (initial: P) => {
    const container = document.createElement('div')
    document.body.append(container)
    let current = initial
    const [version, setVersion] = createSignal(0)
    const destroy = render(() => { version(); return draw(() => current) }, container)
    const flush = async () => { flushSolid(); await Promise.resolve(); await Promise.resolve() }
    await flush()
    return {
      container,
      flush,
      destroy,
      async update(next: Partial<P>) {
        current = { ...current, ...next }
        setVersion(v => v + 1)
        await flush()
      },
    }
  }
}

qrCodeContract('Solid', createHarness(props => <QrCode {...props()} />))
imageGalleryContract('Solid', createHarness(props => <ImageGallery {...props()} />))
imageCompareContract('Solid', createHarness(props => <ImageCompare {...props()} />))
audioPlayerContract('Solid', createHarness(props => <AudioPlayer {...props()} />))
videoPlayerContract('Solid', createHarness(props => <VideoPlayer {...props()} />))
