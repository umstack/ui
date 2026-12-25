import '@angular/compiler'
import { Component, createComponent, provideZonelessChangeDetection, signal } from '@angular/core'
import { createApplication } from '@angular/platform-browser'
import type {
  AudioMarker,
  AudioPlayerOptions,
  ImageCompareOptions,
  ImageGalleryOptions,
  QrCodeOptions,
  VideoCaptionTrack,
  VideoPlayerOptions,
} from '@umstack/core'
import { audioPlayerContract } from '../../core/test-support/audio-player-contract.js'
import { imageCompareContract } from '../../core/test-support/image-compare-contract.js'
import { imageGalleryContract } from '../../core/test-support/image-gallery-contract.js'
import { qrCodeContract } from '../../core/test-support/qr-code-contract.js'
import { videoPlayerContract } from '../../core/test-support/video-player-contract.js'
import { UmAudioPlayer } from '../dist/audio-player.js'
import { UmImageCompare } from '../dist/image-compare.js'
import { UmImageGallery } from '../dist/image-gallery.js'
import { UmQrCode } from '../dist/qr-code.js'
import { UmVideoPlayer } from '../dist/video-player.js'

async function mountHost<P extends object>(HostType: new () => { props: ReturnType<typeof signal<P>> }, initial: P) {
  const app = await createApplication({ providers: [provideZonelessChangeDetection()] })
  const container = document.createElement('div')
  document.body.append(container)
  const ref = createComponent(HostType, { environmentInjector: app.injector, hostElement: container })
  ref.instance.props.set(initial)
  app.attachView(ref.hostView)
  const flush = async () => { app.tick(); await Promise.resolve(); app.tick() }
  await flush()
  return {
    container,
    flush,
    async update(next: Partial<P>) {
      ref.instance.props.update(current => ({ ...current, ...next }))
      await flush()
    },
    destroy() {
      ref.destroy()
      app.destroy()
    },
  }
}

class QrHost {
  readonly props = signal<QrCodeOptions>({ value: '' })
  onDownload(svg: string) { this.props().onDownload?.(svg) }
}
Component({
  standalone: true,
  imports: [UmQrCode],
  template: `<um-qr-code [value]="props().value" [level]="props().level" [size]="props().size" [quietZone]="props().quietZone" [label]="props().label" [caption]="props().caption" [showDownload]="props().showDownload" [downloadName]="props().downloadName" [labels]="props().labels" (download)="onDownload($event)" />`,
})(QrHost)

class GalleryHost {
  readonly props = signal<ImageGalleryOptions>({ items: [] })
  onIndexChange(i: number) { this.props().onIndexChange?.(i) }
  onOpenChange(o: boolean) { this.props().onOpenChange?.(o) }
}
Component({
  standalone: true,
  imports: [UmImageGallery],
  template: `<um-image-gallery [items]="props().items" [label]="props().label" [columns]="props().columns" [index]="props().index" [defaultIndex]="props().defaultIndex" [open]="props().open" [defaultOpen]="props().defaultOpen" [loop]="props().loop" [zoomable]="props().zoomable" [labels]="props().labels" (indexChange)="onIndexChange($event)" (openChange)="onOpenChange($event)" />`,
})(GalleryHost)

class CompareHost {
  readonly props = signal<ImageCompareOptions>({ beforeSrc: '', beforeAlt: '', afterSrc: '', afterAlt: '' })
  onPositionChange(p: number) { this.props().onPositionChange?.(p) }
}
Component({
  standalone: true,
  imports: [UmImageCompare],
  template: `<um-image-compare [beforeSrc]="props().beforeSrc" [beforeAlt]="props().beforeAlt" [afterSrc]="props().afterSrc" [afterAlt]="props().afterAlt" [beforeLabel]="props().beforeLabel" [afterLabel]="props().afterLabel" [label]="props().label" [position]="props().position" [defaultPosition]="props().defaultPosition" [step]="props().step" [orientation]="props().orientation" [disabled]="props().disabled" [readOnly]="props().readOnly" [name]="props().name" [labels]="props().labels" (positionChange)="onPositionChange($event)" />`,
})(CompareHost)

class AudioHost {
  readonly props = signal<AudioPlayerOptions>({ src: '' })
  onPlayChange(p: boolean) { this.props().onPlayChange?.(p) }
  onTimeChange(t: number) { this.props().onTimeChange?.(t) }
  onPlaybackRateChange(r: number) { this.props().onPlaybackRateChange?.(r) }
  onMutedChange(m: boolean) { this.props().onMutedChange?.(m) }
  onMarkerSelect(e: { marker: AudioMarker; index: number }) { this.props().onMarkerSelect?.(e.marker, e.index) }
  onError(m: string) { this.props().onError?.(m) }
}
Component({
  standalone: true,
  imports: [UmAudioPlayer],
  template: `<um-audio-player [src]="props().src" [title]="props().title" [subtitle]="props().subtitle" [label]="props().label" [duration]="props().duration" [playbackRate]="props().playbackRate" [defaultPlaybackRate]="props().defaultPlaybackRate" [playbackRates]="props().playbackRates" [markers]="props().markers" [currentTime]="props().currentTime" [preload]="props().preload" [loop]="props().loop" [muted]="props().muted" [defaultMuted]="props().defaultMuted" [skipSeconds]="props().skipSeconds" [labels]="props().labels" (playChange)="onPlayChange($event)" (timeChange)="onTimeChange($event)" (playbackRateChange)="onPlaybackRateChange($event)" (mutedChange)="onMutedChange($event)" (markerSelect)="onMarkerSelect($event)" (mediaError)="onError($event)" />`,
})(AudioHost)

class VideoHost {
  readonly props = signal<VideoPlayerOptions>({ src: '' })
  onPlayChange(p: boolean) { this.props().onPlayChange?.(p) }
  onTimeChange(t: number) { this.props().onTimeChange?.(t) }
  onCaptionsChange(e: { enabled: boolean; track: VideoCaptionTrack | null }) { this.props().onCaptionsChange?.(e.enabled, e.track) }
  onPlaybackRateChange(r: number) { this.props().onPlaybackRateChange?.(r) }
  onMutedChange(m: boolean) { this.props().onMutedChange?.(m) }
  onFullscreenChange(f: boolean) { this.props().onFullscreenChange?.(f) }
  onError(m: string) { this.props().onError?.(m) }
}
Component({
  standalone: true,
  imports: [UmVideoPlayer],
  template: `<um-video-player [src]="props().src" [poster]="props().poster" [title]="props().title" [label]="props().label" [tracks]="props().tracks" [captionsEnabled]="props().captionsEnabled" [defaultCaptionsEnabled]="props().defaultCaptionsEnabled" [activeTrack]="props().activeTrack" [defaultActiveTrack]="props().defaultActiveTrack" [duration]="props().duration" [playbackRate]="props().playbackRate" [defaultPlaybackRate]="props().defaultPlaybackRate" [playbackRates]="props().playbackRates" [preload]="props().preload" [loop]="props().loop" [muted]="props().muted" [defaultMuted]="props().defaultMuted" [crossOrigin]="props().crossOrigin" [playsInline]="props().playsInline" [showTranscript]="props().showTranscript" [labels]="props().labels" (playChange)="onPlayChange($event)" (timeChange)="onTimeChange($event)" (captionsChange)="onCaptionsChange($event)" (playbackRateChange)="onPlaybackRateChange($event)" (mutedChange)="onMutedChange($event)" (fullscreenChange)="onFullscreenChange($event)" (mediaError)="onError($event)" />`,
})(VideoHost)

qrCodeContract('Angular', initial => mountHost(QrHost, initial))
imageGalleryContract('Angular', initial => mountHost(GalleryHost, initial))
imageCompareContract('Angular', initial => mountHost(CompareHost, initial))
audioPlayerContract('Angular', initial => mountHost(AudioHost, initial))
videoPlayerContract('Angular', initial => mountHost(VideoHost, initial))
