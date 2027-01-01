import '@umstack/core/css/transfer-list'
import { createEffect, createMemo, createSignal, createUniqueId, For, omit, Show, untrack } from 'solid-js'
import type { JSX } from '@solidjs/web'
import { TransferListController, TransferListState } from '@umstack/core'
import type {
  I18nContextValue,
  TransferListActionView,
  TransferListOptions,
  TransferListPanel,
  TransferListRow,
  TransferListView,
} from '@umstack/core'
import { useI18n } from './i18n.js'
import { onConnected } from './on-connected.js'

export type { TransferListItem, TransferListLabels } from '@umstack/core'

type FieldOptions = Omit<TransferListOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'>

export interface TransferListProps extends FieldOptions, Omit<JSX.HTMLAttributes<HTMLDivElement>, 'children' | 'role' | keyof FieldOptions> {
  /** Submits one field for each chosen value, in order. */
  name?: string
  /** Receives the chosen values in order. */
  onValueChange?: (value: string[]) => void
}

const text = (value: unknown) => typeof value === 'string' ? value : undefined

const fieldOptions = (props: TransferListProps, i18n: I18nContextValue): TransferListOptions => ({
  items: props.items,
  value: props.value,
  defaultValue: props.defaultValue,
  reorderable: props.reorderable,
  searchable: props.searchable,
  locale: props.locale ?? i18n.locale,
  i18n,
  labels: props.labels,
  required: props.required,
  disabled: props.disabled,
  readOnly: props.readOnly,
  label: props.label,
  description: props.description,
  errorMessage: props.errorMessage,
  validationBehavior: props.validationBehavior,
  ariaLabel: text(props['aria-label']),
  ariaLabelledby: text(props['aria-labelledby']),
  ariaDescribedby: text(props['aria-describedby']),
})

export function TransferList(props: TransferListProps) {
  const contextI18n = useI18n()
  const i18n = () => props.i18n ?? contextI18n()
  const rest = omit(
    props,
    'items', 'value', 'defaultValue', 'reorderable', 'searchable', 'locale', 'i18n', 'labels', 'required', 'disabled', 'readOnly', 'label',
    'description', 'errorMessage', 'validationBehavior', 'aria-label', 'aria-labelledby', 'aria-describedby',
    'name', 'onValueChange', 'class', 'ref',
  )
  const id = `${createUniqueId().replace(/[^a-zA-Z0-9_-]/g, '-')}-transfer-list`
  const state = untrack(() => new TransferListState(id, fieldOptions(props, i18n())))
  const [version, setVersion] = createSignal(0)
  let root: HTMLDivElement | undefined
  let controller: TransferListController | undefined

  const view = createMemo(() => {
    version()
    state.sync(fieldOptions(props, i18n()))
    return state.view
  })

  createEffect(() => [view(), props.name], () => { controller?.update() })
  onConnected(flushChanges => {
    controller = new TransferListController(root!, state, {
      name: () => untrack(() => props.name),
      onValueChange: value => props.onValueChange?.(value),
      render: () => {
        setVersion(value => value + 1)
        flushChanges()
      },
    })
    return () => {
      controller?.dispose()
      controller = undefined
    }
  })

  return (
    <div
      {...rest}
      ref={node => {
        root = node
        untrack(() => { if (typeof props.ref === 'function') props.ref(node) })
      }}
      class={['transfer-list', props.class]}
      role="group"
      aria-label={view().groupLabel}
      aria-labelledby={view().groupLabelledby}
      aria-describedby={view().describedBy}
      data-disabled={props.disabled ? 'true' : undefined}
      data-readonly={props.readOnly ? 'true' : undefined}
      data-required={props.required ? 'true' : undefined}
      data-invalid={view().error ? 'true' : undefined}
    >
      <Show when={props.label}>
        <span id={`${id}-label`} class="transfer-list-label">{props.label}</span>
      </Show>
      <Show when={props.description}>
        <p id={`${id}-description`} class="transfer-list-description">{props.description}</p>
      </Show>
      <div class="transfer-list-layout">
        <Panel panel={view().available} view={view()} field={props} />
        <div class="transfer-list-moves"><Actions actions={view().moves} locked={view().locked} /></div>
        <Panel panel={view().chosen} view={view()} field={props} />
      </div>
      <span class="transfer-list-values" hidden />
      <p id={`${id}-error`} class="transfer-list-error" aria-live="polite">{view().error}</p>
    </div>
  )
}

function Actions(props: { actions: TransferListActionView[]; locked: boolean }) {
  const names = createMemo(() => props.actions.map(item => item.action))
  return (
    <For each={names()}>{name => {
      const item = createMemo<TransferListActionView>(previous => props.actions.find(entry => entry.action === name) ?? previous!)
      return (
        <button
          type="button"
          class="transfer-list-button"
          data-transfer-action={name}
          aria-label={item().label}
          title={item().label}
          aria-disabled={item().inactive ? 'true' : undefined}
          disabled={props.locked}
        />
      )
    }}</For>
  )
}

// Inputs have no bound value: the controller owns their live state.
function Panel(props: { panel: TransferListPanel; view: TransferListView; field: TransferListProps }) {
  const values = createMemo(() => props.panel.rows.map(row => row.value))
  const rows = createMemo(() => new Map(props.panel.rows.map(row => [row.value, row])))
  const chosen = () => props.panel.side === 'chosen'
  return (
    <div class="transfer-list-panel" data-side={props.panel.side}>
      <div class="transfer-list-header">
        <span id={props.panel.titleId} class="transfer-list-title">{props.panel.title}</span>
        <span id={props.panel.countId} class="transfer-list-count">{props.panel.count}</span>
      </div>
      <Show when={props.view.searchable}>
        <input
          type="search"
          class="transfer-list-search"
          aria-label={props.panel.searchLabel}
          placeholder={props.panel.searchText}
          autocomplete="off"
          disabled={props.field.disabled}
        />
      </Show>
      <label class="transfer-list-select-all">
        <input type="checkbox" class="transfer-list-select-all-input" aria-label={props.panel.selectAllLabel} disabled={props.view.locked} />
        <span>{props.panel.selectAllText}</span>
      </label>
      <ul
        id={props.panel.listId}
        class="transfer-list-items"
        role="listbox"
        aria-multiselectable="true"
        aria-labelledby={props.panel.titleId}
        aria-describedby={props.panel.describedBy}
        aria-activedescendant={props.panel.activeId}
        aria-keyshortcuts={props.panel.keyShortcuts}
        aria-disabled={props.field.disabled ? 'true' : undefined}
        aria-readonly={props.field.readOnly ? 'true' : undefined}
        aria-required={chosen() && props.field.required ? 'true' : undefined}
        aria-invalid={chosen() && props.view.error ? 'true' : undefined}
        tabindex={props.panel.tabIndex}
        hidden={!props.panel.rows.length}
      >
        <For each={values()}>{value => {
          // Keyed by value, so a row keeps its element when its state changes.
          const row = createMemo<TransferListRow>(previous => rows().get(value) ?? previous!)
          return (
            <li
              id={row().id}
              class="transfer-list-item"
              role="option"
              aria-selected={row().selected ? 'true' : 'false'}
              aria-disabled={row().disabled ? 'true' : undefined}
              data-value={value}
              data-selected={row().selected ? 'true' : undefined}
              data-disabled={row().disabled ? 'true' : undefined}
              data-active={row().active ? 'true' : undefined}
            >
              <span class="transfer-list-mark" aria-hidden="true" />
              <span class="transfer-list-content">
                {row().label}
                <Show when={row().description}>
                  {' '}<span class="transfer-list-item-description">{row().description}</span>
                </Show>
              </span>
            </li>
          )
        }}</For>
      </ul>
      <Show when={props.panel.message}>
        <p class="transfer-list-empty">{props.panel.message}</p>
      </Show>
      <Show when={chosen() && props.view.orders.length > 0}>
        <div class="transfer-list-orders"><Actions actions={props.view.orders} locked={props.view.locked} /></div>
      </Show>
    </div>
  )
}
