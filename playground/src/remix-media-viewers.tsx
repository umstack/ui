import { createRoot } from '@remix-run/component'
import type { Handle } from '@remix-run/component'
import { QrCode } from '@umstack/remix/qr-code'
import { ImageGallery } from '@umstack/remix/image-gallery'
import { ImageCompare } from '@umstack/remix/image-compare'
import { AudioPlayer } from '@umstack/remix/audio-player'
import { VideoPlayer } from '@umstack/remix/video-player'
import {
  campusGalleryItems,
  compareDemo,
  lectureMarkers,
  qrSampleUrl,
  videoCaptionTracks,
} from './media-viewers-example-data'

function RemixQrCodeExample(handle: Handle) {
  let downloaded = 0
  return () => (
    <div style={{ display: 'grid', gap: '0.75rem', justifyItems: 'start' }}>
      <QrCode
        value={qrSampleUrl}
        label="Remix course invite QR"
        caption="Course enrollment link"
        showDownload
        onDownload={() => { downloaded++; void handle.update() }}
      />
      <output>Downloads triggered: {downloaded}</output>
    </div>
  )
}

function RemixImageGalleryExample(handle: Handle) {
  let index = 0
  let open = false
  return () => (
    <div style={{ display: 'grid', gap: '0.75rem', inlineSize: '100%' }}>
      <ImageGallery
        label="Remix campus photos"
        items={campusGalleryItems}
        index={index}
        open={open}
        onIndexChange={next => { index = next; void handle.update() }}
        onOpenChange={next => { open = next; void handle.update() }}
      />
      <output>Active image: {index + 1} ({open ? 'open' : 'closed'})</output>
    </div>
  )
}

function RemixImageCompareExample(handle: Handle) {
  let position = 50
  return () => (
    <div style={{ display: 'grid', gap: '0.75rem', inlineSize: '100%', maxInlineSize: '36rem' }}>
      <ImageCompare
        {...compareDemo}
        label="Remix room comparison"
        position={position}
        onPositionChange={next => { position = next; void handle.update() }}
      />
      <output>Split position: {position}%</output>
    </div>
  )
}

function RemixAudioPlayerExample(handle: Handle) {
  let rate = 1
  let selected = 'Introduction'
  return () => (
    <div style={{ display: 'grid', gap: '0.75rem', inlineSize: '100%', maxInlineSize: '38rem' }}>
      <AudioPlayer
        src="/media/demo-lecture.wav"
        title="Remix: Linear Algebra — Audio Notes"
        subtitle="Prof. Olena Koval"
        duration={9}
        playbackRate={rate}
        markers={lectureMarkers}
        onPlaybackRateChange={next => { rate = next; void handle.update() }}
        onMarkerSelect={marker => { selected = marker.label; void handle.update() }}
      />
      <output>Speed: {rate}× · Section: {selected}</output>
    </div>
  )
}

function RemixVideoPlayerExample(handle: Handle) {
  let captionStatus = 'English'
  return () => (
    <div style={{ display: 'grid', gap: '0.75rem', inlineSize: '100%', maxInlineSize: '40rem' }}>
      <VideoPlayer
        src="/media/demo-video.mp4"
        poster="/media/video-poster.svg"
        title="Remix: Linear Algebra — Week 1"
        duration={9}
        tracks={videoCaptionTracks}
        showTranscript
        onCaptionsChange={(enabled, track) => {
          captionStatus = enabled && track ? track.label : 'Off'
          void handle.update()
        }}
      />
      <output>Captions: {captionStatus}</output>
    </div>
  )
}

export function mountRemixQrCode(container: HTMLElement) {
  const root = createRoot(container)
  root.render(<RemixQrCodeExample />)
  return () => root.dispose()
}

export function mountRemixImageGallery(container: HTMLElement) {
  const root = createRoot(container)
  root.render(<RemixImageGalleryExample />)
  return () => root.dispose()
}

export function mountRemixImageCompare(container: HTMLElement) {
  const root = createRoot(container)
  root.render(<RemixImageCompareExample />)
  return () => root.dispose()
}

export function mountRemixAudioPlayer(container: HTMLElement) {
  const root = createRoot(container)
  root.render(<RemixAudioPlayerExample />)
  return () => root.dispose()
}

export function mountRemixVideoPlayer(container: HTMLElement) {
  const root = createRoot(container)
  root.render(<RemixVideoPlayerExample />)
  return () => root.dispose()
}
