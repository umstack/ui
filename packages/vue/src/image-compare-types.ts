import type { ImageCompareOptions } from '@umstack/core'

export interface ImageCompareProps extends Omit<ImageCompareOptions, 'onPositionChange'> {}
