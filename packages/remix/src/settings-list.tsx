import '@umstack/core/css/settings-list'
import { ref } from '@remix-run/component'
import type { Handle, MixValue } from '@remix-run/component'
import { SettingsListController, SettingsListState, cls, type SettingsListOptions } from '@umstack/core'

export type { SettingsListItem, SettingsListOptions } from '@umstack/core'

export interface SettingsListProps extends SettingsListOptions {
  id?: string
  class?: string
  mix?: MixValue<HTMLElement>
}

export function SettingsList(handle: Handle<SettingsListProps>) {
  const state = new SettingsListState(`${handle.id}-settings-list`, handle.props)
  let controller: SettingsListController | undefined
  const bind = ref((node: HTMLElement, signal: AbortSignal) => {
    const current = controller = new SettingsListController(node, state, {
      handlers: () => handle.props,
      render: () => { void handle.update() },
    })
    signal.addEventListener('abort', () => {
      current.dispose()
      controller = undefined
    }, { once: true })
  })

  return () => {
    const { id, disabled, disableAnimation, class: className, mix } = handle.props
    state.sync(handle.props)
    const view = state.view
    const Heading = `h${view.headingLevel}` as 'h3'
    handle.queueTask(() => controller?.update())
    return (
      <section
        aria-label={view.ariaLabel}
        aria-labelledby={view.labelledBy}
        aria-describedby={view.describedBy}
        id={id}
        class={cls('settings-list', className)}
        data-variant={view.variant}
        data-size={view.size}
        data-divided={view.divided ? '' : undefined}
        data-disabled={disabled ? '' : undefined}
        data-disable-animation={disableAnimation ? '' : undefined}
        mix={[bind, mix]}
      >
        {(view.title || view.description) && (
          <div class="settings-list-header">
            {view.title && <Heading id={view.titleId} class="settings-list-title">{view.title}</Heading>}
            {view.description && <p id={view.descriptionId} class="settings-list-description">{view.description}</p>}
          </div>
        )}
        <ul class="settings-list-items" role="list">
          {view.rows.map(row => (
            <li
              key={row.id}
              class="settings-list-row"
              data-item-id={row.id}
              data-disabled={row.disabled ? '' : undefined}
              data-readonly={row.readOnly ? '' : undefined}
            >
              <div class="settings-list-info">
                {row.isSwitch
                  ? <label for={row.inputId} class="settings-list-label">{row.label}</label>
                  : <span class="settings-list-label">{row.label}</span>}
                {row.description && (
                  <span id={row.descriptionId} class="settings-list-item-description">{row.description}</span>
                )}
              </div>
              <div class="settings-list-trailing">
                {row.value && <span id={row.valueId} class="settings-list-value">{row.value}</span>}
                {row.isSwitch && (
                  <span class="settings-list-switch">
                    {/* The controller owns the live value. */}
                    <input
                      id={row.inputId}
                      type="checkbox"
                      role="switch"
                      class="settings-list-switch-input"
                      name={row.name}
                      value={row.formValue}
                      checked={row.checked}
                      disabled={row.disabled}
                      aria-readonly={row.readOnly ? 'true' : undefined}
                      aria-describedby={row.describedBy}
                    />
                    <span class="settings-list-switch-track" aria-hidden="true">
                      <span class="settings-list-switch-thumb" />
                    </span>
                  </span>
                )}
              </div>
            </li>
          ))}
        </ul>
      </section>
    )
  }
}
