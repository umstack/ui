import type { HTMLAttributes } from 'svelte/elements'
import type { AudioPlayerOptions } from '@umstack/core'

export interface AudioPlayerProps
  extends AudioPlayerOptions, Omit<HTMLAttributes<HTMLElement>, 'children' | keyof AudioPlayerOptions> {}

export { default as AudioPlayer } from './AudioPlayer.svelte'
export type { AudioMarker, AudioPlayerLabels } from '@umstack/core'
