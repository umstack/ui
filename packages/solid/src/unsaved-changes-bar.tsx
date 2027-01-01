import { createEffect, merge, onSettled, untrack } from 'solid-js'
import { cls, UnsavedChangesBarController } from '@umstack/core'
import type { UnsavedChangesBarOptions } from '@umstack/core'
import { useI18n } from './i18n.js'
import '@umstack/core/css/unsaved-changes-bar'

export type { UnsavedChangesBarOptions } from '@umstack/core'

export interface UnsavedChangesBarProps extends UnsavedChangesBarOptions {
  class?: string
  ref?: (el: HTMLDivElement) => void
}

export function UnsavedChangesBar(props: UnsavedChangesBarProps) {
  const contextI18n = useI18n()
  const options = merge(props, { get i18n() { return props.i18n ?? contextI18n() } })
  let root!: HTMLDivElement
  let controller: UnsavedChangesBarController | undefined
  onSettled(() => {
    const current = controller = new UnsavedChangesBarController(root, () => options)
    untrack(() => current.connect())
    return () => current.disconnect()
  })
  createEffect(
    () => [props.dirty, props.saving, props.disabled, props.error, props.placement, props.label, props.message, props.saveLabel, props.savingLabel, props.savedLabel, props.failedLabel, props.discardLabel, props.hideDiscard, props.disableAnimation, options.i18n],
    () => { untrack(() => controller?.sync()) },
  )
  return <div ref={node => { root = node; untrack(() => props.ref?.(node)) }} class={cls('unsaved-changes-bar', props.class)} hidden />
}
