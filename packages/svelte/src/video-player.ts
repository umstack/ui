import type { HTMLAttributes } from 'svelte/elements'
import type { VideoPlayerOptions } from '@umstack/core'

export interface VideoPlayerProps
  extends VideoPlayerOptions, Omit<HTMLAttributes<HTMLElement>, 'children' | keyof VideoPlayerOptions> {}

export { default as VideoPlayer } from './VideoPlayer.svelte'
export type { VideoCaptionTrack, VideoPlayerLabels } from '@umstack/core'
