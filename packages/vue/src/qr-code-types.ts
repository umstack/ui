import type { QrCodeOptions } from '@umstack/core'

export interface QrCodeProps extends Omit<QrCodeOptions, 'onDownload'> {}
