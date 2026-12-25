import type { VideoPlayerOptions } from '@umstack/core'

export interface VideoPlayerProps extends Omit<VideoPlayerOptions, 'onPlayChange' | 'onTimeChange' | 'onCaptionsChange' | 'onPlaybackRateChange' | 'onMutedChange' | 'onFullscreenChange' | 'onError'> {}
