import '@umstack/core/css/settings-list'
import { ref } from '@remix-run/component'
import type { Handle, MixValue } from '@remix-run/component'
import { SettingsListController, cls, type SettingsListOptions } from '@umstack/core'

export type { SettingsListItem, SettingsListOptions } from '@umstack/core'

export interface SettingsListProps extends SettingsListOptions {
  id?: string
  class?: string
  mix?: MixValue<HTMLElement>
}

export function SettingsList(handle: Handle<SettingsListProps>) {
  let controller: SettingsListController | undefined
  const bind = ref((node: HTMLElement, signal: AbortSignal) => {
    const current = controller = new SettingsListController(node, () => handle.props)
    current.connect()
    signal.addEventListener('abort', () => {
      current.disconnect()
      controller = undefined
    }, { once: true })
  })

  return () => {
    const { id, ariaLabel, class: className, mix } = handle.props
    handle.queueTask(() => controller?.sync())
    return (
      <section
        id={id}
        class={cls('settings-list', className)}
        aria-label={ariaLabel}
        mix={[bind, mix]}
      />
    )
  }
}
