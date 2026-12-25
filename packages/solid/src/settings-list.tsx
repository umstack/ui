import '@umstack/core/css/settings-list'
import { createEffect, createMemo, createSignal, createUniqueId, flush, For, omit, onSettled, Show, untrack } from 'solid-js'
import { dynamic, type JSX } from '@solidjs/web'
import { SettingsListController, SettingsListState, type SettingsListOptions, type SettingsListRow } from '@umstack/core'

export type { SettingsListItem, SettingsListOptions } from '@umstack/core'

export interface SettingsListProps
  extends SettingsListOptions,
    Omit<JSX.HTMLAttributes<HTMLElement>, keyof SettingsListOptions | 'children' | 'ref'> {
  ref?: (element: HTMLElement) => void
}

const listOptions = (props: SettingsListProps): SettingsListOptions => ({
  items: props.items,
  values: props.values,
  defaultValues: props.defaultValues,
  title: props.title,
  headingLevel: props.headingLevel,
  description: props.description,
  ariaLabel: props.ariaLabel,
  divided: props.divided,
  variant: props.variant,
  size: props.size,
  disabled: props.disabled,
  readOnly: props.readOnly,
})

export function SettingsList(props: SettingsListProps) {
  const rest = omit(
    props,
    'items', 'values', 'defaultValues', 'title', 'headingLevel', 'description', 'ariaLabel', 'divided', 'variant',
    'size', 'disabled', 'readOnly', 'disableAnimation', 'onItemChange', 'onValuesChange', 'class', 'ref',
  )
  const id = `${createUniqueId().replace(/[^a-zA-Z0-9_-]/g, '-')}-settings`
  const state = untrack(() => new SettingsListState(id, listOptions(props)))
  const [version, setVersion] = createSignal(0)
  let root!: HTMLElement
  let controller: SettingsListController | undefined

  const view = createMemo(() => {
    version()
    state.sync(listOptions(props))
    return state.view
  })
  const rowIds = createMemo(() => view().rows.map(row => row.id))
  const Heading = dynamic(() => `h${view().headingLevel}` as const)

  createEffect(view, () => { controller?.update() })
  onSettled(() => {
    const current = controller = new SettingsListController(root, state, {
      handlers: () => props,
      render: () => {
        setVersion(value => value + 1)
        flush()
      },
    })
    return () => {
      current.dispose()
      controller = undefined
    }
  })

  return (
    <section
      aria-label={view().ariaLabel}
      aria-labelledby={view().labelledBy}
      aria-describedby={view().describedBy}
      {...rest}
      ref={node => { root = node; untrack(() => props.ref?.(node)) }}
      class={['settings-list', props.class]}
      data-variant={view().variant}
      data-size={view().size}
      data-divided={view().divided ? '' : undefined}
      data-disabled={props.disabled ? '' : undefined}
      data-disable-animation={props.disableAnimation ? '' : undefined}
    >
      <Show when={view().title || view().description}>
        <div class="settings-list-header">
          <Show when={view().title}>
            <Heading id={view().titleId} class="settings-list-title">{view().title}</Heading>
          </Show>
          <Show when={view().description}>
            <p id={view().descriptionId} class="settings-list-description">{view().description}</p>
          </Show>
        </div>
      </Show>
      <ul class="settings-list-items" role="list">
        <For each={rowIds()}>{rowId => {
          // Keyed by id, so a row keeps its element, and the focus, when its state changes.
          const row = createMemo<SettingsListRow>(previous => view().rows.find(entry => entry.id === rowId) ?? previous!)
          return (
            <li
              class="settings-list-row"
              data-item-id={rowId}
              data-disabled={row().disabled ? '' : undefined}
              data-readonly={row().readOnly ? '' : undefined}
            >
              <div class="settings-list-info">
                <Show when={row().isSwitch} fallback={<span class="settings-list-label">{row().label}</span>}>
                  <label for={row().inputId} class="settings-list-label">{row().label}</label>
                </Show>
                <Show when={row().description}>
                  <span id={row().descriptionId} class="settings-list-item-description">{row().description}</span>
                </Show>
              </div>
              <div class="settings-list-trailing">
                <Show when={row().value}>
                  <span id={row().valueId} class="settings-list-value">{row().value}</span>
                </Show>
                <Show when={row().isSwitch}>
                  <span class="settings-list-switch">
                    {/* The controller owns the live value. */}
                    <input
                      id={row().inputId}
                      type="checkbox"
                      role="switch"
                      class="settings-list-switch-input"
                      name={row().name}
                      value={row().formValue}
                      checked={row().checked}
                      disabled={row().disabled}
                      aria-readonly={row().readOnly ? 'true' : undefined}
                      aria-describedby={row().describedBy}
                    />
                    <span class="settings-list-switch-track" aria-hidden="true">
                      <span class="settings-list-switch-thumb" />
                    </span>
                  </span>
                </Show>
              </div>
            </li>
          )
        }}</For>
      </ul>
    </section>
  )
}
