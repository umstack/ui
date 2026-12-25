import type { VideoPlayerOptions } from '@umstack/core'

export interface VideoPlayerProps extends Omit<VideoPlayerOptions, 'onPlayChange' | 'onTimeChange' | 'onCaptionsChange' | 'onPlaybackRateChange' | 'onFullscreenChange' | 'onError'> {}
