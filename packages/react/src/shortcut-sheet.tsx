import { useLayoutEffect, useRef, type Ref } from 'react'
import { ShortcutSheetController } from '@umstack/core'
import type { ShortcutSheetOptions } from '@umstack/core'
import { useI18n } from './i18n.js'
import { useMergedRef } from './merge-refs.js'
import '@umstack/core/css/modal'
import '@umstack/core/css/kbd'
import '@umstack/core/css/shortcut-sheet'

export type { ShortcutGroup, ShortcutItem, ShortcutSheetOptions } from '@umstack/core'

export interface ShortcutSheetProps extends ShortcutSheetOptions {
  className?: string
  ref?: Ref<HTMLDivElement>
}

export function ShortcutSheet(props: ShortcutSheetProps) {
  const { className, ref } = props
  const root = useRef<HTMLDivElement>(null)
  const contextI18n = useI18n()
  const options = { ...props, i18n: props.i18n ?? contextI18n }
  const latest = useRef(options)
  const controller = useRef<ShortcutSheetController | undefined>(undefined)
  const mergedRef = useMergedRef(root, ref)

  useLayoutEffect(() => {
    latest.current = options
    controller.current?.sync()
  })
  useLayoutEffect(() => {
    const current = controller.current ??= new ShortcutSheetController(root.current!, () => latest.current)
    current.connect()
    return () => current.disconnect()
  }, [])

  return <div ref={mergedRef} className={className} data-shortcut-sheet-root="" />
}
