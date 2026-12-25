import type { Snippet } from 'svelte'
import type { HTMLAttributes } from 'svelte/elements'
import type { ErrorPageOptions, ResultPageOptions } from '@umstack/core'

export { default as ResultPage } from './ResultPage.svelte'
export { default as ErrorPage } from './ErrorPage.svelte'
export type {
  ErrorPageCode,
  ErrorPageLabels,
  ErrorPageOptions,
  ErrorPagePreset,
  ResultHeadingLevel,
  ResultPageOptions,
  ResultPageView,
  ResultStatus,
} from '@umstack/core'

export interface ResultPageProps
  extends ResultPageOptions,
    Omit<HTMLAttributes<HTMLElement>, keyof ResultPageOptions | 'children'> {
  icon?: Snippet
  actions?: Snippet
  children?: Snippet
}

export interface ErrorPageProps
  extends ErrorPageOptions,
    Omit<HTMLAttributes<HTMLElement>, keyof ErrorPageOptions | 'children'> {
  icon?: Snippet
  actions?: Snippet
  children?: Snippet
}
