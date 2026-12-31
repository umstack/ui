import type { HTMLAttributes } from 'svelte/elements'
import type { RichSelectOptions } from '@umstack/core'

export interface RichSelectProps extends RichSelectOptions, Omit<HTMLAttributes<HTMLDivElement>, 'children' | keyof RichSelectOptions> {}

export { default as RichSelect } from './RichSelect.svelte'
export type { RichSelectLabels, RichSelectOption, RichSelectOptions } from '@umstack/core'
