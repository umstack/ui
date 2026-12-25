import '@umstack/core/css/spinner'
import { cls } from '@umstack/core'
import type { SpinnerVariant, SemanticColor, Size } from '@umstack/core'
import { omit, Show } from 'solid-js'
import { useI18n } from './i18n.js'

export interface SpinnerProps {
  variant?: SpinnerVariant
  color?: SemanticColor
  size?: Size
  label?: string
  disableAnimation?: boolean
  class?: string
}

export function Spinner(props: SpinnerProps) {
  const i18n = useI18n()
  const others = omit(props,
    'variant',
    'color',
    'size',
    'label',
    'disableAnimation',
    'class'
  )

  const variant = () => props.variant || 'default'
  const barClass = () => variant() === 'wave' ? 'spinner-wave-bar' : 'spinner-dot'

  return (
    <div
      class={cls('spinner', props.class)}
      role="status"
      aria-label={props.label || i18n().t('spinner.label', 'Loading')}
      data-variant={variant() !== 'default' ? variant() : undefined}
      data-color={props.color}
      data-size={props.size}
      data-disable-animation={props.disableAnimation ? '' : undefined}
      {...others}
    >
      <Show when={variant() === 'wave' || variant() === 'dots'}>
        <span class={barClass()} />
        <span class={barClass()} />
        <span class={barClass()} />
      </Show>
      <Show when={props.label}>
        <span class="spinner-label">{props.label}</span>
      </Show>
    </div>
  )
}
