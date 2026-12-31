import '@umstack/core/css/tree-view'
import '@umstack/core/css/tree-select'
import { TreeSelectController, TreeSelectState } from '@umstack/core'
import type { I18nContextValue, InputVariant, Radius, Size, TreeRow, TreeSelectOptions } from '@umstack/core'
import { createEffect, createMemo, createSignal, createUniqueId, flush, For, omit, onSettled, Show, untrack } from 'solid-js'
import type { JSX } from '@solidjs/web'
import { useI18n } from './i18n.js'

export type { TreeSelectLabels } from '@umstack/core'

type FieldOptions = Omit<TreeSelectOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'>

export interface TreeSelectProps extends FieldOptions, Omit<JSX.HTMLAttributes<HTMLDivElement>, 'children' | 'role' | 'onSelectionChange' | keyof FieldOptions> {
  variant?: InputVariant
  size?: Size
  radius?: Radius
  fullWidth?: boolean
  /** The form receives one entry per selected key. */
  name?: string
  /** With several choices, a fully ticked parent is reported instead of its children. */
  onSelectionChange?: (keys: string[]) => void
}

const text = (value: unknown) => typeof value === 'string' ? value : undefined

const fieldOptions = (props: TreeSelectProps, i18n: I18nContextValue): TreeSelectOptions => ({
  items: props.items,
  selectionMode: props.selectionMode,
  independentSelection: props.independentSelection,
  selectedKeys: props.selectedKeys,
  defaultSelectedKeys: props.defaultSelectedKeys,
  valueLabels: props.valueLabels,
  defaultExpandedKeys: props.defaultExpandedKeys,
  disabledKeys: props.disabledKeys,
  loadChildren: props.loadChildren,
  searchable: props.searchable,
  clearable: props.clearable,
  locale: props.locale ?? i18n.locale,
  i18n,
  labels: props.labels,
  required: props.required,
  disabled: props.disabled,
  readOnly: props.readOnly,
  label: props.label,
  placeholder: props.placeholder,
  description: props.description,
  errorMessage: props.errorMessage,
  validationBehavior: props.validationBehavior,
  ariaLabel: text(props['aria-label']),
  ariaLabelledby: text(props['aria-labelledby']),
  ariaDescribedby: text(props['aria-describedby']),
})

export function TreeSelect(props: TreeSelectProps) {
  const contextI18n = useI18n()
  const i18n = () => props.i18n ?? contextI18n()
  const rest = omit(
    props,
    'items', 'selectionMode', 'independentSelection', 'selectedKeys', 'defaultSelectedKeys', 'valueLabels', 'defaultExpandedKeys',
    'disabledKeys', 'loadChildren', 'searchable', 'clearable', 'locale', 'i18n', 'labels', 'required', 'disabled', 'readOnly', 'label', 'placeholder',
    'description', 'errorMessage', 'validationBehavior', 'aria-label', 'aria-labelledby', 'aria-describedby',
    'variant', 'size', 'radius', 'fullWidth', 'name', 'onSelectionChange', 'class', 'ref',
  )
  const id = `${createUniqueId().replace(/[^a-zA-Z0-9_-]/g, '-')}-tree-select`
  const state = untrack(() => new TreeSelectState(id, fieldOptions(props, i18n())))
  const [version, setVersion] = createSignal(0)
  let root: HTMLDivElement | undefined
  let controller: TreeSelectController | undefined
  let painting = false
  // Solid forbids flush() inside effects, where painting happens. It renders those changes by itself.
  const paint = () => {
    painting = true
    try { controller?.paint() } finally { painting = false }
  }

  // Indexing reads every item, so it follows the props and not each key press.
  const synced = createMemo(() => { state.sync(fieldOptions(props, i18n())); return {} })
  const view = createMemo(() => {
    synced()
    version()
    const current = state.view
    return { ...current, keys: current.rows.map(row => row.key), byKey: new Map(current.rows.map(row => [row.key, row])) }
  })

  createEffect(view, () => untrack(paint))
  onSettled(() => {
    const abort = new AbortController()
    controller = new TreeSelectController(root!, state, {
      onSelectionChange: keys => props.onSelectionChange?.(keys),
      render: () => {
        setVersion(value => value + 1)
        if (!painting) flush()
      },
    })
    painting = true
    try { controller.connect(abort.signal) } finally { painting = false }
    paint()
    return () => { controller = undefined; abort.abort() }
  })

  return (
    <div
      {...rest}
      ref={node => {
        root = node
        untrack(() => { if (typeof props.ref === 'function') props.ref(node) })
      }}
      class={['tree-select', props.class]}
      data-variant={props.variant ?? 'flat'}
      data-size={props.size ?? 'md'}
      data-radius={props.radius}
      data-full-width={props.fullWidth ?? true ? 'true' : undefined}
      data-disabled={props.disabled ? 'true' : undefined}
      data-required={props.required ? 'true' : undefined}
      data-invalid={view().error ? 'true' : undefined}
    >
      <Show when={props.label}>
        <label id={`${id}-label`} for={`${id}-trigger`} class="tree-select-label">{props.label}</label>
      </Show>
      <div class="tree-select-field">
        <button
          type="button"
          id={`${id}-trigger`}
          class="tree-select-trigger"
          role="combobox"
          aria-haspopup="dialog"
          aria-expanded={view().open ? 'true' : 'false'}
          aria-controls={`${id}-popover`}
          aria-label={view().ariaLabel}
          aria-labelledby={view().ariaLabelledby}
          aria-describedby={view().describedBy}
          aria-required={props.required ? 'true' : undefined}
          aria-readonly={props.readOnly ? 'true' : undefined}
          aria-invalid={view().error ? 'true' : undefined}
          disabled={props.disabled}
          popovertarget={view().locked ? undefined : `${id}-popover`}
        >
          <span class="tree-select-value" data-empty={view().empty ? 'true' : undefined}>{view().text}</span>
        </button>
        <Show when={view().showClear}>
          <button type="button" class="tree-select-clear" aria-label={view().labels.clear}>×</button>
        </Show>
        <select class="tree-select-native" name={props.name} disabled={props.disabled} required={view().required} tabindex={-1} aria-hidden="true" />
      </div>
      <div
        id={`${id}-popover`}
        class="tree-select-popover"
        popover="auto"
        role="dialog"
        dir={i18n().hasProvider ? i18n().direction : undefined}
        tabindex={-1}
        aria-label={view().ariaLabel}
        aria-labelledby={view().ariaLabelledby}
      >
        <Show when={props.searchable}>
          <input
            type="search"
            class="tree-select-search"
            autocomplete="off"
            enterkeyhint="search"
            aria-label={view().labels.search}
            placeholder={view().labels.search}
          />
        </Show>
        <div class="tree-view">
          <div
            class="tree-view-items"
            role="tree"
            aria-label={view().ariaLabel}
            aria-labelledby={view().ariaLabelledby}
            aria-multiselectable={view().multiple ? 'true' : undefined}
            hidden={!view().rows.length}
          >
            <For each={view().keys}>{key => {
              const row = createMemo<TreeRow>(previous => view().byKey.get(key) ?? previous!)
              return (
                <div
                  {...row().attributes}
                  class="tree-view-item"
                  tabindex={row().kind === 'loading' ? undefined : row().tabIndex}
                  style={{ '--tree-view-level': String(row().level) } as JSX.CSSProperties}
                >
                  <span {...row().toggleAttributes} class="tree-view-toggle" />
                  <span class="tree-view-content">
                    {row().text}
                    <Show when={row().kind === 'item' && row().item.description}>
                      <span class="tree-view-description">{row().item.description}</span>
                    </Show>
                  </span>
                </div>
              )
            }}</For>
          </div>
          <div class="tree-view-empty" hidden={!view().open || view().rows.length > 0}>{view().emptyText}</div>
          <span class="tree-view-announcement" role="status">{view().announcement}</span>
          <span class="tree-view-announcement" role="status">{view().searchStatus}</span>
        </div>
      </div>
      <Show when={props.description}>
        <p id={`${id}-description`} class="tree-select-description">{props.description}</p>
      </Show>
      <p id={`${id}-error`} class="tree-select-error" aria-live="polite" hidden={!view().error}>{view().error}</p>
    </div>
  )
}
