import '@umstack/core/css/typography'
import { createElement, type CSSProperties, type HTMLAttributes, type ReactNode, type Ref } from 'react'
import {
  cls,
  normalizeHeadingLevel,
  normalizeTextElement,
  resolveHeadingSize,
  typographyStyle,
  type HeadingOptions,
  type TextOptions,
} from '@umstack/core'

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

function mergeClampStyle(clamp: number | undefined, style?: CSSProperties): CSSProperties | undefined {
  const vars = typographyStyle({ clamp })
  if (!vars['--typography-clamp']) return style
  return { '--typography-clamp': vars['--typography-clamp'], ...style } as CSSProperties
}

export interface TextProps extends TextOptions, HTMLAttributes<HTMLElement> {
  /** Id of the field that `as="label"` names. */
  htmlFor?: string
  children?: ReactNode
  ref?: Ref<HTMLElement>
}

export function Text({
  as = 'p',
  size = 'md',
  weight,
  tone,
  align,
  truncate,
  clamp,
  wrap,
  htmlFor,
  className,
  style,
  children,
  ref,
  ...rest
}: TextProps) {
  const tag = normalizeTextElement(as)
  const clampVar = typographyStyle({ clamp })['--typography-clamp']
  return createElement(
    tag,
    {
      ref,
      ...rest,
      htmlFor: tag === 'label' ? htmlFor : undefined,
      className: cls('typography-text', className),
      'data-size': size,
      'data-weight': weight,
      'data-tone': tone && tone !== 'default' ? tone : undefined,
      'data-align': align,
      'data-wrap': wrap,
      'data-truncate': truncate ? '' : undefined,
      'data-clamp': clampVar ? '' : undefined,
      style: mergeClampStyle(clamp, style),
    },
    children,
  )
}

export interface HeadingProps extends HeadingOptions, HTMLAttributes<HTMLHeadingElement> {
  children?: ReactNode
  ref?: Ref<HTMLHeadingElement>
}

export function Heading({
  level = 2,
  size,
  weight,
  tone,
  align,
  truncate,
  clamp,
  wrap,
  className,
  style,
  children,
  ref,
  ...rest
}: HeadingProps) {
  const safeLevel = normalizeHeadingLevel(level)
  const resolvedSize = resolveHeadingSize(safeLevel, size)
  const clampVar = typographyStyle({ clamp })['--typography-clamp']
  return createElement(
    `h${safeLevel}`,
    {
      ref,
      ...rest,
      className: cls('typography-heading', className),
      'data-size': resolvedSize,
      'data-weight': weight,
      'data-tone': tone && tone !== 'default' ? tone : undefined,
      'data-align': align,
      'data-wrap': wrap,
      'data-truncate': truncate ? '' : undefined,
      'data-clamp': clampVar ? '' : undefined,
      style: mergeClampStyle(clamp, style),
    },
    children,
  )
}
