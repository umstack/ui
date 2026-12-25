import type { AudioPlayerOptions } from '@umstack/core'

export interface AudioPlayerProps extends Omit<AudioPlayerOptions, 'onPlayChange' | 'onTimeChange' | 'onPlaybackRateChange' | 'onMarkerSelect' | 'onError'> {}
