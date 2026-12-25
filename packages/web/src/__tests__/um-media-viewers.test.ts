import type { AudioMarker, AudioPlayerOptions, ImageCompareOptions, ImageGalleryOptions, QrCodeOptions, VideoCaptionTrack, VideoPlayerOptions } from '@umstack/core'
import { audioPlayerContract } from '../../../core/test-support/audio-player-contract.js'
import { imageCompareContract } from '../../../core/test-support/image-compare-contract.js'
import { imageGalleryContract } from '../../../core/test-support/image-gallery-contract.js'
import { qrCodeContract } from '../../../core/test-support/qr-code-contract.js'
import { videoPlayerContract } from '../../../core/test-support/video-player-contract.js'
import { UmAudioPlayer } from '../elements/um-audio-player.js'
import { UmImageCompare } from '../elements/um-image-compare.js'
import { UmImageGallery } from '../elements/um-image-gallery.js'
import { UmQrCode } from '../elements/um-qr-code.js'
import { UmVideoPlayer } from '../elements/um-video-player.js'

if (!customElements.get('um-qr-code')) customElements.define('um-qr-code', UmQrCode)
if (!customElements.get('um-image-gallery')) customElements.define('um-image-gallery', UmImageGallery)
if (!customElements.get('um-image-compare')) customElements.define('um-image-compare', UmImageCompare)
if (!customElements.get('um-audio-player')) customElements.define('um-audio-player', UmAudioPlayer)
if (!customElements.get('um-video-player')) customElements.define('um-video-player', UmVideoPlayer)

const setAttr = (el: HTMLElement, name: string, value: string | number | boolean | undefined) => {
  if (value === undefined || value === false) el.removeAttribute(name)
  else if (value === true) el.setAttribute(name, '')
  else el.setAttribute(name, String(value))
}

qrCodeContract('Web', async initial => {
  const container = document.createElement('div')
  const el = document.createElement('um-qr-code') as UmQrCode
  let current: QrCodeOptions = { ...initial }
  const apply = (props: QrCodeOptions) => {
    el.value = props.value
    el.level = props.level
    el.size = props.size
    el.quietZone = props.quietZone
    el.label = props.label
    el.caption = props.caption
    el.showDownload = Boolean(props.showDownload)
    el.downloadName = props.downloadName
    el.labels = props.labels
  }
  el.addEventListener('um-download', e => current.onDownload?.((e as CustomEvent<{ svg: string }>).detail.svg))
  apply(current)
  container.append(el)
  document.body.append(container)
  return {
    container,
    flush: async () => { await Promise.resolve() },
    update: async next => { current = { ...current, ...next }; apply(current) },
    destroy: () => { container.remove() },
  }
})

imageGalleryContract('Web', async initial => {
  const container = document.createElement('div')
  const el = document.createElement('um-image-gallery') as UmImageGallery
  let current: ImageGalleryOptions = { ...initial }
  const apply = (props: ImageGalleryOptions) => {
    el.items = props.items
    setAttr(el, 'label', props.label)
    setAttr(el, 'columns', props.columns)
    el.index = props.index
    setAttr(el, 'default-index', props.defaultIndex)
    el.open = props.open
    setAttr(el, 'default-open', props.defaultOpen)
    if (props.loop === false) el.setAttribute('loop', 'false')
    else el.removeAttribute('loop')
    if (props.zoomable === false) el.setAttribute('zoomable', 'false')
    else el.removeAttribute('zoomable')
    el.labels = props.labels
  }
  el.addEventListener('um-index-change', e => current.onIndexChange?.((e as CustomEvent<{ index: number }>).detail.index))
  el.addEventListener('um-open-change', e => current.onOpenChange?.((e as CustomEvent<{ open: boolean }>).detail.open))
  apply(current)
  container.append(el)
  document.body.append(container)
  return {
    container,
    flush: async () => { await Promise.resolve() },
    update: async next => { current = { ...current, ...next }; apply(current) },
    destroy: () => { container.remove() },
  }
})

imageCompareContract('Web', async initial => {
  const container = document.createElement('div')
  const el = document.createElement('um-image-compare') as UmImageCompare
  let current: ImageCompareOptions = { ...initial }
  const apply = (props: ImageCompareOptions) => {
    setAttr(el, 'before-src', props.beforeSrc)
    setAttr(el, 'before-alt', props.beforeAlt)
    setAttr(el, 'after-src', props.afterSrc)
    setAttr(el, 'after-alt', props.afterAlt)
    if (props.beforeLabel !== undefined) el.setAttribute('before-label', props.beforeLabel)
    else el.removeAttribute('before-label')
    if (props.afterLabel !== undefined) el.setAttribute('after-label', props.afterLabel)
    else el.removeAttribute('after-label')
    setAttr(el, 'label', props.label)
    el.position = props.position
    setAttr(el, 'default-position', props.defaultPosition)
    setAttr(el, 'step', props.step)
    setAttr(el, 'orientation', props.orientation)
    setAttr(el, 'disabled', props.disabled)
    setAttr(el, 'readonly', props.readOnly)
    setAttr(el, 'name', props.name)
    el.labels = props.labels
  }
  el.addEventListener('um-position-change', e => current.onPositionChange?.((e as CustomEvent<{ position: number }>).detail.position))
  apply(current)
  container.append(el)
  document.body.append(container)
  return {
    container,
    flush: async () => { await Promise.resolve() },
    update: async next => { current = { ...current, ...next }; apply(current) },
    destroy: () => { container.remove() },
  }
})

audioPlayerContract('Web', async initial => {
  const container = document.createElement('div')
  const el = document.createElement('um-audio-player') as UmAudioPlayer
  let current: AudioPlayerOptions = { ...initial }
  const apply = (props: AudioPlayerOptions) => {
    setAttr(el, 'src', props.src)
    setAttr(el, 'title', props.title)
    setAttr(el, 'subtitle', props.subtitle)
    setAttr(el, 'label', props.label)
    setAttr(el, 'duration', props.duration)
    el.playbackRate = props.playbackRate
    setAttr(el, 'default-playback-rate', props.defaultPlaybackRate)
    el.playbackRates = props.playbackRates
    el.markers = props.markers ?? []
    el.currentTime = props.currentTime
    setAttr(el, 'preload', props.preload)
    setAttr(el, 'loop', props.loop)
    el.muted = props.muted
    setAttr(el, 'default-muted', props.defaultMuted)
    setAttr(el, 'skip-seconds', props.skipSeconds)
    el.labels = props.labels
  }
  el.addEventListener('um-play-change', e => current.onPlayChange?.((e as CustomEvent<{ playing: boolean }>).detail.playing))
  el.addEventListener('um-time-change', e => current.onTimeChange?.((e as CustomEvent<{ time: number }>).detail.time))
  el.addEventListener('um-playback-rate-change', e => current.onPlaybackRateChange?.((e as CustomEvent<{ rate: number }>).detail.rate))
  el.addEventListener('um-muted-change', e => current.onMutedChange?.((e as CustomEvent<{ muted: boolean }>).detail.muted))
  el.addEventListener('um-marker-select', e => {
    const { marker, index } = (e as CustomEvent<{ marker: AudioMarker; index: number }>).detail
    current.onMarkerSelect?.(marker, index)
  })
  el.addEventListener('um-error', e => current.onError?.((e as CustomEvent<{ message: string }>).detail.message))
  apply(current)
  container.append(el)
  document.body.append(container)
  return {
    container,
    flush: async () => { await Promise.resolve() },
    update: async next => { current = { ...current, ...next }; apply(current) },
    destroy: () => { container.remove() },
  }
})

videoPlayerContract('Web', async initial => {
  const container = document.createElement('div')
  const el = document.createElement('um-video-player') as UmVideoPlayer
  let current: VideoPlayerOptions = { ...initial }
  const apply = (props: VideoPlayerOptions) => {
    setAttr(el, 'src', props.src)
    setAttr(el, 'poster', props.poster)
    setAttr(el, 'title', props.title)
    setAttr(el, 'label', props.label)
    el.tracks = props.tracks ?? []
    el.captionsEnabled = props.captionsEnabled
    if (props.defaultCaptionsEnabled === false) el.setAttribute('default-captions-enabled', 'false')
    else if (props.defaultCaptionsEnabled === true) el.setAttribute('default-captions-enabled', 'true')
    else el.removeAttribute('default-captions-enabled')
    el.activeTrack = props.activeTrack
    setAttr(el, 'default-active-track', props.defaultActiveTrack)
    setAttr(el, 'duration', props.duration)
    el.playbackRate = props.playbackRate
    setAttr(el, 'default-playback-rate', props.defaultPlaybackRate)
    el.playbackRates = props.playbackRates
    setAttr(el, 'preload', props.preload)
    setAttr(el, 'loop', props.loop)
    el.muted = props.muted
    setAttr(el, 'default-muted', props.defaultMuted)
    setAttr(el, 'crossorigin', props.crossOrigin)
    setAttr(el, 'show-transcript', props.showTranscript)
    el.labels = props.labels
  }
  el.addEventListener('um-play-change', e => current.onPlayChange?.((e as CustomEvent<{ playing: boolean }>).detail.playing))
  el.addEventListener('um-time-change', e => current.onTimeChange?.((e as CustomEvent<{ time: number }>).detail.time))
  el.addEventListener('um-captions-change', e => {
    const { enabled, track } = (e as CustomEvent<{ enabled: boolean; track: VideoCaptionTrack | null }>).detail
    current.onCaptionsChange?.(enabled, track)
  })
  el.addEventListener('um-playback-rate-change', e => current.onPlaybackRateChange?.((e as CustomEvent<{ rate: number }>).detail.rate))
  el.addEventListener('um-muted-change', e => current.onMutedChange?.((e as CustomEvent<{ muted: boolean }>).detail.muted))
  el.addEventListener('um-fullscreen-change', e => current.onFullscreenChange?.((e as CustomEvent<{ fullscreen: boolean }>).detail.fullscreen))
  el.addEventListener('um-error', e => current.onError?.((e as CustomEvent<{ message: string }>).detail.message))
  apply(current)
  container.append(el)
  document.body.append(container)
  return {
    container,
    flush: async () => { await Promise.resolve() },
    update: async next => { current = { ...current, ...next }; apply(current) },
    destroy: () => { container.remove() },
  }
})
