<script lang="ts">
  import { untrack } from 'svelte'
  import type {
    AudioPlayerOptions,
    ImageCompareOptions,
    ImageGalleryOptions,
    QrCodeOptions,
    VideoPlayerOptions,
  } from '@umstack/core'
  import { AudioPlayer } from '../src/audio-player.js'
  import { ImageCompare } from '../src/image-compare.js'
  import { ImageGallery } from '../src/image-gallery.js'
  import { QrCode } from '../src/qr-code.js'
  import { VideoPlayer } from '../src/video-player.js'

  type Kind = 'qr-code' | 'image-gallery' | 'image-compare' | 'audio-player' | 'video-player'
  let { kind, initial }: { kind: Kind; initial: Record<string, unknown> } = $props()
  let current: Record<string, unknown> = $state.raw(untrack(() => initial))
  export function update(next: Record<string, unknown>) { current = { ...current, ...next } }
</script>

{#if kind === 'qr-code'}
  <QrCode {...(current as unknown as QrCodeOptions)} />
{:else if kind === 'image-gallery'}
  <ImageGallery {...(current as unknown as ImageGalleryOptions)} />
{:else if kind === 'image-compare'}
  <ImageCompare {...(current as unknown as ImageCompareOptions)} />
{:else if kind === 'audio-player'}
  <AudioPlayer {...(current as unknown as AudioPlayerOptions)} />
{:else}
  <VideoPlayer {...(current as unknown as VideoPlayerOptions)} />
{/if}
