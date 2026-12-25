import type { Snippet } from 'svelte'
import type { HTMLAttributes } from 'svelte/elements'
import type { HeadingOptions, TextOptions } from '@umstack/core'

export interface TextProps
  extends TextOptions, Omit<HTMLAttributes<HTMLElement>, 'children' | keyof TextOptions> {
  /** Id of the field that `as="label"` names. */
  for?: string
  children?: Snippet
}

export interface HeadingProps
  extends HeadingOptions, Omit<HTMLAttributes<HTMLHeadingElement>, 'children' | keyof HeadingOptions> {
  children?: Snippet
}

export { default as Text } from './Text.svelte'
export { default as Heading } from './Heading.svelte'
export type {
  HeadingLevel,
  HeadingOptions,
  TextElement,
  TextOptions,
  TypographyAlign,
  TypographySize,
  TypographyTone,
  TypographyWeight,
  TypographyWrap,
} from '@umstack/core'
