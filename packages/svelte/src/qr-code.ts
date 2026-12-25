import type { HTMLAttributes } from 'svelte/elements'
import type { QrCodeOptions } from '@umstack/core'

export interface QrCodeProps
  extends QrCodeOptions, Omit<HTMLAttributes<HTMLElement>, 'children' | keyof QrCodeOptions> {}

export { default as QrCode } from './QrCode.svelte'
export type { QrCodeEncoded, QrCodeError, QrCodeLabels, QrCodeLevel, QrCodeResult } from '@umstack/core'
