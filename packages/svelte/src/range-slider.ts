import type { HTMLAttributes } from 'svelte/elements'
import type { RangeSliderOptions } from '@umstack/core'

export interface RangeSliderProps extends RangeSliderOptions, Omit<HTMLAttributes<HTMLDivElement>, keyof RangeSliderOptions | 'children'> {}

export { default as RangeSlider } from './RangeSlider.svelte'
export type { RangeSliderLabels, RangeSliderOptions, RangeSliderValue } from '@umstack/core'
