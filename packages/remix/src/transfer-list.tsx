import '@umstack/core/css/transfer-list'
import { ref } from '@remix-run/component'
import type { Handle, MixValue } from '@remix-run/component'
import { cls, TransferListController, TransferListState } from '@umstack/core'
import type {
  AccessibilityProps,
  I18nContextValue,
  TransferListActionView,
  TransferListOptions,
  TransferListPanel,
  TransferListView,
} from '@umstack/core'
import { useI18n } from './i18n.js'

export type { TransferListItem, TransferListLabels } from '@umstack/core'

export interface TransferListProps
  extends AccessibilityProps, Omit<TransferListOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'> {
  /** Submits one field for each chosen value, in order. */
  name?: string
  /** Receives the chosen values in order. */
  onValueChange?: (value: string[]) => void
  class?: string
  mix?: MixValue<HTMLDivElement>
}

const fieldOptions = (props: TransferListProps, contextI18n: I18nContextValue): TransferListOptions => {
  const i18n = props.i18n ?? contextI18n
  return {
    ...props,
    i18n,
    locale: props.locale ?? i18n.locale,
    ariaLabel: props['aria-label'],
    ariaLabelledby: props['aria-labelledby'],
    ariaDescribedby: props['aria-describedby'],
  }
}

const renderActions = (actions: TransferListActionView[], locked: boolean) =>
  actions.map(({ action, label, inactive }) => (
    <button key={action} type="button" class="transfer-list-button" data-transfer-action={action} aria-label={label} title={label}
      aria-disabled={inactive ? 'true' : undefined} disabled={locked} />
  ))

// Inputs have no bound value: the controller owns their live state.
const renderPanel = (panel: TransferListPanel, view: TransferListView, props: TransferListProps) => {
  const chosen = panel.side === 'chosen'
  return (
    <div class="transfer-list-panel" data-side={panel.side}>
      <div class="transfer-list-header">
        <span id={panel.titleId} class="transfer-list-title">{panel.title}</span>
        <span id={panel.countId} class="transfer-list-count">{panel.count}</span>
      </div>
      {view.searchable && (
        <input type="search" class="transfer-list-search" aria-label={panel.searchLabel} placeholder={panel.searchText}
          autoComplete="off" disabled={props.disabled} />
      )}
      <label class="transfer-list-select-all">
        <input type="checkbox" class="transfer-list-select-all-input" aria-label={panel.selectAllLabel} disabled={view.locked} />
        <span>{panel.selectAllText}</span>
      </label>
      <ul id={panel.listId} class="transfer-list-items" role="listbox" aria-multiselectable="true"
        aria-labelledby={panel.titleId} aria-describedby={panel.describedBy} aria-activedescendant={panel.activeId}
        aria-keyshortcuts={panel.keyShortcuts} aria-disabled={props.disabled ? 'true' : undefined}
        aria-readonly={props.readOnly ? 'true' : undefined} aria-required={chosen && props.required ? 'true' : undefined}
        aria-invalid={chosen && view.error ? 'true' : undefined} tabIndex={panel.tabIndex} hidden={!panel.rows.length}>
        {panel.rows.map(row => (
          <li key={row.value} id={row.id} class="transfer-list-item" role="option" aria-selected={row.selected ? 'true' : 'false'}
            aria-disabled={row.disabled ? 'true' : undefined} data-value={row.value}
            data-selected={row.selected ? 'true' : undefined} data-disabled={row.disabled ? 'true' : undefined}
            data-active={row.active ? 'true' : undefined}>
            <span class="transfer-list-mark" aria-hidden="true" />
            <span class="transfer-list-content">
              {row.label}{row.description ? ' ' : ''}
              {row.description && <span class="transfer-list-item-description">{row.description}</span>}
            </span>
          </li>
        ))}
      </ul>
      {panel.message && <p class="transfer-list-empty">{panel.message}</p>}
      {chosen && view.orders.length > 0 && <div class="transfer-list-orders">{renderActions(view.orders, view.locked)}</div>}
    </div>
  )
}

export function TransferList(handle: Handle<TransferListProps>) {
  const contextI18n = useI18n(handle)
  const id = `${handle.id}-transfer-list`
  const state = new TransferListState(id, fieldOptions(handle.props, contextI18n()))
  let controller: TransferListController | undefined
  const bind = ref((node: HTMLDivElement, signal) => {
    controller = new TransferListController(node, state, {
      name: () => handle.props.name,
      onValueChange: value => handle.props.onValueChange?.(value),
      render: () => { void handle.update() },
    })
    signal.addEventListener('abort', () => {
      controller?.dispose()
      controller = undefined
    }, { once: true })
  })

  return () => {
    const props = handle.props
    state.sync(fieldOptions(props, contextI18n()))
    const view = state.view
    handle.queueTask(() => controller?.update())
    return (
      <div class={cls('transfer-list', props.class)} role="group" aria-label={view.groupLabel} aria-labelledby={view.groupLabelledby}
        aria-describedby={view.describedBy} data-disabled={props.disabled ? 'true' : undefined}
        data-readonly={props.readOnly ? 'true' : undefined} data-required={props.required ? 'true' : undefined}
        data-invalid={view.error ? 'true' : undefined}
        mix={[bind, ...(Array.isArray(props.mix) ? props.mix : props.mix ? [props.mix] : [])]}>
        {props.label && <span id={`${id}-label`} class="transfer-list-label">{props.label}</span>}
        {props.description && <p id={`${id}-description`} class="transfer-list-description">{props.description}</p>}
        <div class="transfer-list-layout">
          {renderPanel(view.available, view, props)}
          <div class="transfer-list-moves">{renderActions(view.moves, view.locked)}</div>
          {renderPanel(view.chosen, view, props)}
        </div>
        <span class="transfer-list-values" hidden />
        <p id={`${id}-error`} class="transfer-list-error" aria-live="polite">{view.error}</p>
      </div>
    )
  }
}
