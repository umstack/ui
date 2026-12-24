import '@umstack/core/css/card'
import { cls } from '@umstack/core'
import type { CardRadius, Shadow } from '@umstack/core'
import { omit, type ParentProps } from 'solid-js'

export interface CardProps extends ParentProps {
  radius?: CardRadius
  shadow?: Shadow
  fullWidth?: boolean
  hoverable?: boolean
  pressable?: boolean
  blurred?: boolean
  footerBlurred?: boolean
  disableAnimation?: boolean
  disabled?: boolean
  class?: string
}

export function Card(props: CardProps) {
  const others = omit(props,
    'radius', 'shadow', 'fullWidth', 'hoverable', 'pressable',
    'blurred', 'footerBlurred', 'disableAnimation', 'disabled',
    'class', 'children'
  )

  return (
    <div
      class={cls('card', props.class)}
      data-radius={props.radius}
      data-shadow={props.shadow}
      data-full-width={props.fullWidth ? '' : undefined}
      data-hoverable={props.hoverable ? '' : undefined}
      data-pressable={props.pressable ? '' : undefined}
      data-blurred={props.blurred ? '' : undefined}
      data-footer-blurred={props.footerBlurred ? '' : undefined}
      data-disable-animation={props.disableAnimation ? '' : undefined}
      data-disabled={props.disabled ? 'true' : undefined}
      {...others}
    >
      {props.children}
    </div>
  )
}

export interface CardHeaderProps extends ParentProps {
  class?: string
}

export function CardHeader(props: CardHeaderProps) {
  const others = omit(props, 'class', 'children')
  return (
    <header class={cls('card-header', props.class)} {...others}>
      {props.children}
    </header>
  )
}

export interface CardBodyProps extends ParentProps {
  class?: string
}

export function CardBody(props: CardBodyProps) {
  const others = omit(props, 'class', 'children')
  return (
    <div class={cls('card-body', props.class)} {...others}>
      {props.children}
    </div>
  )
}

export interface CardFooterProps extends ParentProps {
  class?: string
}

export function CardFooter(props: CardFooterProps) {
  const others = omit(props, 'class', 'children')
  return (
    <footer class={cls('card-footer', props.class)} {...others}>
      {props.children}
    </footer>
  )
}
