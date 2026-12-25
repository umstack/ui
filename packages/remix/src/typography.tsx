import '@umstack/core/css/typography'
import type { Handle, MixValue, RemixNode } from '@remix-run/component'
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

export interface TextProps extends TextOptions {
  id?: string
  /** Id of the field that `as="label"` names. */
  for?: string
  class?: string
  children?: RemixNode
  mix?: MixValue<HTMLElement>
}

export function Text(handle: Handle<TextProps>) {
  return () => {
    const props = handle.props
    const tag = normalizeTextElement(props.as)
    const style = typographyStyle({ clamp: props.clamp })
    const shared = {
      id: props.id,
      class: cls('typography-text', props.class),
      'data-size': props.size ?? 'md',
      'data-weight': props.weight,
      'data-tone': props.tone && props.tone !== 'default' ? props.tone : undefined,
      'data-align': props.align,
      'data-wrap': props.wrap,
      'data-truncate': props.truncate ? '' : undefined,
      'data-clamp': style['--typography-clamp'] ? '' : undefined,
      style,
      mix: props.mix,
    }
    switch (tag) {
      case 'span': return <span {...shared}>{props.children}</span>
      case 'div': return <div {...shared}>{props.children}</div>
      case 'label': return <label {...shared} for={props.for}>{props.children}</label>
      case 'strong': return <strong {...shared}>{props.children}</strong>
      case 'em': return <em {...shared}>{props.children}</em>
      case 'small': return <small {...shared}>{props.children}</small>
      default: return <p {...shared}>{props.children}</p>
    }
  }
}

export interface HeadingProps extends HeadingOptions {
  id?: string
  class?: string
  children?: RemixNode
  mix?: MixValue<HTMLHeadingElement>
}

export function Heading(handle: Handle<HeadingProps>) {
  return () => {
    const props = handle.props
    const level = normalizeHeadingLevel(props.level)
    const style = typographyStyle({ clamp: props.clamp })
    const shared = {
      id: props.id,
      class: cls('typography-heading', props.class),
      'data-size': resolveHeadingSize(level, props.size),
      'data-weight': props.weight,
      'data-tone': props.tone && props.tone !== 'default' ? props.tone : undefined,
      'data-align': props.align,
      'data-wrap': props.wrap,
      'data-truncate': props.truncate ? '' : undefined,
      'data-clamp': style['--typography-clamp'] ? '' : undefined,
      style,
      mix: props.mix,
    }
    switch (level) {
      case 1: return <h1 {...shared}>{props.children}</h1>
      case 3: return <h3 {...shared}>{props.children}</h3>
      case 4: return <h4 {...shared}>{props.children}</h4>
      case 5: return <h5 {...shared}>{props.children}</h5>
      case 6: return <h6 {...shared}>{props.children}</h6>
      default: return <h2 {...shared}>{props.children}</h2>
    }
  }
}
