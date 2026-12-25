import type { ImageGalleryOptions } from '@umstack/core'

export interface ImageGalleryProps extends Omit<ImageGalleryOptions, 'onIndexChange' | 'onOpenChange'> {}
