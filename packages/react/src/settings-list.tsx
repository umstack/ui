import '@umstack/core/css/settings-list'
import { useLayoutEffect, useRef, type HTMLAttributes, type Ref } from 'react'
import { SettingsListController, cls, type SettingsListOptions } from '@umstack/core'
import { useMergedRef } from './merge-refs.js'

export type { SettingsListItem, SettingsListOptions } from '@umstack/core'

export interface SettingsListProps
  extends SettingsListOptions,
    Omit<HTMLAttributes<HTMLElement>, keyof SettingsListOptions | 'children'> {
  ref?: Ref<HTMLElement>
}

export function SettingsList(props: SettingsListProps) {
  const {
    items, values, defaultValues, title, description, ariaLabel, divided, variant, size,
    disabled, readOnly, disableAnimation, onItemChange, onValuesChange, className, ref, ...rest
  } = props
  const rootRef = useRef<HTMLElement>(null)
  const latest = useRef(props)
  const controller = useRef<SettingsListController | undefined>(undefined)
  const mergedRef = useMergedRef(rootRef, ref)

  useLayoutEffect(() => {
    latest.current = props
    controller.current?.sync()
  })
  useLayoutEffect(() => {
    const current = controller.current ??= new SettingsListController(rootRef.current!, () => latest.current)
    current.connect()
    return () => current.disconnect()
  }, [])

  return (
    <section
      {...rest}
      ref={mergedRef}
      aria-label={ariaLabel}
      className={cls('settings-list', className)}
    />
  )
}
