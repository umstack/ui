import '@umstack/core/css/typography'
import { createMemo, omit } from 'solid-js'
import type { JSX } from '@solidjs/web'
import {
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

function mergeClamp(
  clamp: number | undefined,
  userStyle: JSX.HTMLAttributes<HTMLElement>['style'],
): JSX.CSSProperties | string | undefined {
  const vars = typographyStyle({ clamp })
  const val = vars['--typography-clamp']
  const safeUser = typeof userStyle === 'boolean' ? undefined : userStyle
  if (!val) return safeUser
  if (typeof safeUser === 'string') return `--typography-clamp:${val};${safeUser}`
  return safeUser && typeof safeUser === 'object' ? { '--typography-clamp': val, ...safeUser } : { '--typography-clamp': val }
}

export interface TextProps extends TextOptions, Omit<JSX.HTMLAttributes<HTMLElement>, keyof TextOptions | 'children' | 'ref'> {
  /** Id of the field that `as="label"` names. */
  for?: string
  children?: JSX.Element
}

export function Text(props: TextProps) {
  const rest = omit(props, 'as', 'for', 'size', 'weight', 'tone', 'align', 'truncate', 'clamp', 'wrap', 'class', 'style', 'children')
  const tag = createMemo(() => normalizeTextElement(props.as))
  const hasClamp = createMemo(() => typographyStyle({ clamp: props.clamp })['--typography-clamp'] !== undefined)
  const style = createMemo(() => mergeClamp(props.clamp, props.style))

  const shared = () => ({
    ...rest,
    class: ['typography-text', props.class] as [string, string | undefined],
    'data-size': props.size ?? 'md',
    'data-weight': props.weight,
    'data-tone': props.tone && props.tone !== 'default' ? props.tone : undefined,
    'data-align': props.align,
    'data-wrap': props.wrap,
    'data-truncate': props.truncate ? '' : undefined,
    'data-clamp': hasClamp() ? '' : undefined,
    style: style(),
  })

  return (
    <>
      {(() => {
        switch (tag()) {
          case 'span': return <span {...shared()}>{props.children}</span>
          case 'div': return <div {...shared()}>{props.children}</div>
          case 'label': return <label {...shared()} for={props.for}>{props.children}</label>
          case 'strong': return <strong {...shared()}>{props.children}</strong>
          case 'em': return <em {...shared()}>{props.children}</em>
          case 'small': return <small {...shared()}>{props.children}</small>
          default: return <p {...shared()}>{props.children}</p>
        }
      })()}
    </>
  )
}

export interface HeadingProps extends HeadingOptions, Omit<JSX.HTMLAttributes<HTMLHeadingElement>, keyof HeadingOptions | 'children'> {
  children?: JSX.Element
}

export function Heading(props: HeadingProps) {
  const rest = omit(props, 'level', 'size', 'weight', 'tone', 'align', 'truncate', 'clamp', 'wrap', 'class', 'style', 'children')
  const level = createMemo(() => normalizeHeadingLevel(props.level))
  const resolvedSize = createMemo(() => resolveHeadingSize(level(), props.size))
  const hasClamp = createMemo(() => typographyStyle({ clamp: props.clamp })['--typography-clamp'] !== undefined)
  const style = createMemo(() => mergeClamp(props.clamp, props.style))

  const shared = () => ({
    ...rest,
    class: ['typography-heading', props.class] as [string, string | undefined],
    'data-size': resolvedSize(),
    'data-weight': props.weight,
    'data-tone': props.tone && props.tone !== 'default' ? props.tone : undefined,
    'data-align': props.align,
    'data-wrap': props.wrap,
    'data-truncate': props.truncate ? '' : undefined,
    'data-clamp': hasClamp() ? '' : undefined,
    style: style(),
  })

  return (
    <>
      {(() => {
        switch (level()) {
          case 1: return <h1 {...shared()}>{props.children}</h1>
          case 3: return <h3 {...shared()}>{props.children}</h3>
          case 4: return <h4 {...shared()}>{props.children}</h4>
          case 5: return <h5 {...shared()}>{props.children}</h5>
          case 6: return <h6 {...shared()}>{props.children}</h6>
          default: return <h2 {...shared()}>{props.children}</h2>
        }
      })()}
    </>
  )
}
