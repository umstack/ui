import type { Snippet } from 'svelte'
import type { HTMLAttributes } from 'svelte/elements'
import type { WatermarkOptions } from '@umstack/core'

export { default as Watermark } from './Watermark.svelte'
export type { WatermarkOptions, WatermarkTile } from '@umstack/core'

export interface WatermarkProps
  extends WatermarkOptions,
    Omit<HTMLAttributes<HTMLDivElement>, keyof WatermarkOptions | 'children'> {
  children?: Snippet
}
