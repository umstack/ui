import { createEffect, onSettled, untrack } from 'solid-js'
import { cls, UnsavedChangesBarController } from '@umstack/core'
import type { UnsavedChangesBarOptions } from '@umstack/core'
import '@umstack/core/css/unsaved-changes-bar'

export type { UnsavedChangesBarOptions } from '@umstack/core'

export interface UnsavedChangesBarProps extends UnsavedChangesBarOptions {
  class?: string
  ref?: (el: HTMLDivElement) => void
}

export function UnsavedChangesBar(props: UnsavedChangesBarProps) {
  let root!: HTMLDivElement
  let controller: UnsavedChangesBarController | undefined
  onSettled(() => {
    const current = controller = new UnsavedChangesBarController(root, () => props)
    untrack(() => current.connect())
    return () => current.disconnect()
  })
  createEffect(
    () => [props.dirty, props.saving, props.disabled, props.error, props.placement, props.label, props.message, props.saveLabel, props.savingLabel, props.savedLabel, props.failedLabel, props.discardLabel, props.hideDiscard, props.disableAnimation],
    () => { untrack(() => controller?.sync()) },
  )
  return <div ref={node => { root = node; untrack(() => props.ref?.(node)) }} class={cls('unsaved-changes-bar', props.class)} hidden />
}
