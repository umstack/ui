import '@umstack/core/css/settings-list'
import { createEffect, omit, onSettled, untrack } from 'solid-js'
import type { JSX } from '@solidjs/web'
import { SettingsListController, type SettingsListOptions } from '@umstack/core'

export type { SettingsListItem, SettingsListOptions } from '@umstack/core'

export interface SettingsListProps
  extends SettingsListOptions,
    Omit<JSX.HTMLAttributes<HTMLElement>, keyof SettingsListOptions | 'children' | 'ref'> {
  ref?: (element: HTMLElement) => void
}

export function SettingsList(props: SettingsListProps) {
  const rest = omit(
    props,
    'items', 'values', 'defaultValues', 'title', 'description', 'ariaLabel', 'divided', 'variant',
    'size', 'disabled', 'readOnly', 'disableAnimation', 'onItemChange', 'onValuesChange', 'class', 'ref',
  )
  let root!: HTMLElement
  let controller: SettingsListController | undefined

  onSettled(() => {
    const current = controller = new SettingsListController(root, () => props)
    untrack(() => current.connect())
    return () => current.disconnect()
  })

  createEffect(
    () => [props.items, props.values, props.defaultValues, props.title, props.description, props.ariaLabel, props.divided, props.variant, props.size, props.disabled, props.readOnly, props.disableAnimation],
    () => { untrack(() => controller?.sync()) },
  )

  return (
    <section
      {...rest}
      ref={node => { root = node; untrack(() => props.ref?.(node)) }}
      aria-label={props.ariaLabel}
      class={['settings-list', props.class]}
    />
  )
}
