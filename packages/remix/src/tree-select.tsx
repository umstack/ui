import '@umstack/core/css/tree-view'
import '@umstack/core/css/tree-select'
import { ref } from '@remix-run/component'
import type { Handle, MixValue } from '@remix-run/component'
import { cls, TreeSelectController, TreeSelectState } from '@umstack/core'
import type { AccessibilityProps, I18nContextValue, InputVariant, Radius, Size, TreeSelectOptions } from '@umstack/core'
import { useI18n } from './i18n.js'

export type { TreeSelectLabels } from '@umstack/core'

export interface TreeSelectProps
  extends AccessibilityProps, Omit<TreeSelectOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'> {
  dir?: 'ltr' | 'rtl' | 'auto'
  variant?: InputVariant
  size?: Size
  radius?: Radius
  fullWidth?: boolean
  /** The form receives one entry per selected key. */
  name?: string
  /** With several choices, a fully ticked parent is reported instead of its children. */
  onSelectionChange?: (keys: string[]) => void
  class?: string
  mix?: MixValue<HTMLDivElement>
}

const fieldOptions = (props: TreeSelectProps, contextI18n: I18nContextValue): TreeSelectOptions => {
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

export function TreeSelect(handle: Handle<TreeSelectProps>) {
  const contextI18n = useI18n(handle)
  const id = `${handle.id}-tree-select`
  const state = new TreeSelectState(id, fieldOptions(handle.props, contextI18n()))
  let controller: TreeSelectController | undefined
  const bind = ref((node: HTMLDivElement, signal) => {
    controller = new TreeSelectController(node, state, {
      onSelectionChange: keys => handle.props.onSelectionChange?.(keys),
      render: () => { if (!handle.signal.aborted) void handle.update() },
    })
    controller.connect(signal)
    signal.addEventListener('abort', () => { controller = undefined }, { once: true })
  })

  return () => {
    const props = handle.props
    const resolvedI18n = props.i18n ?? contextI18n()
    const { variant = 'flat', size = 'md', radius, fullWidth = true } = props
    state.sync(fieldOptions(props, resolvedI18n))
    const view = state.view
    handle.queueTask(() => controller?.paint())
    return (
      <div class={cls('tree-select', props.class)} data-variant={variant} data-size={size} data-radius={radius}
        data-full-width={fullWidth ? 'true' : undefined} data-disabled={props.disabled ? 'true' : undefined}
        data-required={props.required ? 'true' : undefined} data-invalid={view.error ? 'true' : undefined}
        mix={[bind, ...(Array.isArray(props.mix) ? props.mix : props.mix ? [props.mix] : [])]}>
        {props.label && <label id={`${id}-label`} for={`${id}-trigger`} class="tree-select-label">{props.label}</label>}
        <div class="tree-select-field">
          <button type="button" id={`${id}-trigger`} class="tree-select-trigger" role="combobox" aria-haspopup="dialog"
            aria-expanded={view.open ? 'true' : 'false'} aria-controls={`${id}-popover`}
            aria-label={view.ariaLabel} aria-labelledby={view.ariaLabelledby} aria-describedby={view.describedBy}
            aria-required={props.required ? 'true' : undefined} aria-readonly={props.readOnly ? 'true' : undefined}
            aria-invalid={view.error ? 'true' : undefined} disabled={props.disabled}
            popovertarget={view.locked ? undefined : `${id}-popover`}>
            <span class="tree-select-value" data-empty={view.empty ? 'true' : undefined}>{view.text}</span>
          </button>
          {view.showClear && <button type="button" class="tree-select-clear" aria-label={view.labels.clear}>×</button>}
          <select class="tree-select-native" name={props.name} disabled={props.disabled} required={view.required} tabIndex={-1} aria-hidden="true" />
        </div>
        <div id={`${id}-popover`} dir={props.dir ?? (resolvedI18n.hasProvider ? resolvedI18n.direction : undefined)} class="tree-select-popover" popover="auto" role="dialog" tabIndex={-1}
          aria-label={view.ariaLabel} aria-labelledby={view.ariaLabelledby}>
          {props.searchable && (
            <input type="search" class="tree-select-search" autoComplete="off" enterKeyHint="search"
              aria-label={view.labels.search} placeholder={view.labels.search} />
          )}
          <div class="tree-view">
            <div class="tree-view-items" role="tree" aria-label={view.ariaLabel} aria-labelledby={view.ariaLabelledby}
              aria-multiselectable={view.multiple || undefined} hidden={!view.rows.length}>
              {view.rows.map(row => (
                <div
                  key={row.key}
                  {...row.attributes}
                  class="tree-view-item"
                  tabIndex={row.kind === 'loading' ? undefined : row.tabIndex}
                  style={{ '--tree-view-level': String(row.level) }}
                >
                  <span {...row.toggleAttributes} class="tree-view-toggle" />
                  <span class="tree-view-content">
                    {row.text}
                    {row.kind === 'item' && row.item.description && <span class="tree-view-description">{row.item.description}</span>}
                  </span>
                </div>
              ))}
            </div>
            <div class="tree-view-empty" hidden={!view.open || view.rows.length > 0}>{view.emptyText}</div>
            <span class="tree-view-announcement" role="status">{view.announcement}</span>
            <span class="tree-view-announcement" role="status">{view.searchStatus}</span>
          </div>
        </div>
        {props.description && <p id={`${id}-description`} class="tree-select-description">{props.description}</p>}
        <p id={`${id}-error`} class="tree-select-error" aria-live="polite" hidden={!view.error}>{view.error}</p>
      </div>
    )
  }
}
