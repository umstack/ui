import { createEffect, createMemo, createSignal, createUniqueId, flush, For, onSettled, Show, untrack } from 'solid-js'
import type { JSX } from '@solidjs/web'
import { CatalogPickerState, connectCatalogPicker, syncCatalogPicker } from '@umstack/core'
import type {
  CatalogPickerConfig,
  CatalogPickerEntry,
  CatalogPickerOptions,
  InputVariant,
  Radius,
  Size,
} from '@umstack/core'

export interface CatalogPickerSolidBaseProps {
  variant?: InputVariant
  size?: Size
  radius?: Radius
  fullWidth?: boolean
  name?: string
  onValueChange?: (value: string) => void
  onOpenChange?: (open: boolean) => void
  class?: JSX.HTMLAttributes<HTMLDivElement>['class']
  ref?: (el: HTMLDivElement) => void
  'aria-label'?: string
  'aria-labelledby'?: string
  'aria-describedby'?: string
}

export function CatalogPickerField<TOptions extends CatalogPickerOptions>(props: {
  config: CatalogPickerConfig<TOptions>
  pickerProps: CatalogPickerSolidBaseProps & Partial<CatalogPickerOptions>
  readOptions: () => TOptions
}) {
  const prefix = props.config.prefix
  const id = `${createUniqueId().replace(/[^a-zA-Z0-9_-]/g, '-')}-${prefix}`
  const state = untrack(() => new CatalogPickerState(id, props.config, props.readOptions()))
  const [version, setVersion] = createSignal(0)
  let root: HTMLDivElement | undefined

  const view = createMemo(() => {
    version()
    state.sync(props.readOptions())
    return state.view
  })
  const values = createMemo(() => view().entries.map(entry => entry.value))
  const entryMap = createMemo(() => new Map(view().entries.map(entry => [entry.value, entry])))

  createEffect(view, () => { if (root) syncCatalogPicker(root, state) })
  onSettled(() => connectCatalogPicker(root!, state, {
    onValueChange: value => props.pickerProps.onValueChange?.(value),
    onOpenChange: open => props.pickerProps.onOpenChange?.(open),
    render: () => {
      setVersion(v => v + 1)
      flush()
    },
  }))

  return (
    <div
      ref={node => {
        root = node
        untrack(() => props.pickerProps.ref?.(node))
      }}
      class={[prefix, props.pickerProps.class]}
      data-variant={props.pickerProps.variant ?? 'flat'}
      data-size={props.pickerProps.size ?? 'md'}
      data-radius={props.pickerProps.radius}
      data-full-width={props.pickerProps.fullWidth === false ? undefined : 'true'}
      data-disabled={props.pickerProps.disabled ? 'true' : undefined}
      data-required={props.pickerProps.required ? 'true' : undefined}
      data-invalid={view().error ? 'true' : undefined}
    >
      <Show when={props.pickerProps.label}>
        <label id={`${id}-label`} for={`${id}-trigger`} class={`${prefix}-label`}>{props.pickerProps.label}</label>
      </Show>
      <div class={`${prefix}-control`}>
        <button
          type="button"
          id={`${id}-trigger`}
          class={`${prefix}-trigger`}
          disabled={view().locked}
          data-empty={view().empty ? 'true' : undefined}
          aria-haspopup="dialog"
          aria-expanded={view().open ? 'true' : 'false'}
          aria-controls={`${id}-popup`}
          aria-label={view().triggerLabel}
          aria-labelledby={view().triggerLabelledby}
          aria-describedby={view().describedBy}
        >
          <span class={`${prefix}-trigger-main`}>
            <Show when={view().selected?.badge}>
              <span class={`${prefix}-badge`} aria-hidden="true">{view().selected?.badge}</span>
            </Show>
            <span>{view().displayText}</span>
          </span>
          <Show when={view().selected?.trailing}>
            <span class={`${prefix}-code`} dir={view().selected?.trailingDir ?? 'ltr'}>{view().selected?.trailing}</span>
          </Show>
          <svg class={`${prefix}-chevron`} aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="m6 9 6 6 6-6" />
          </svg>
        </button>
        <Show when={view().showClear}>
          <button type="button" class={`${prefix}-clear`} aria-label={view().labels.clear}>×</button>
        </Show>
        <input
          type="text"
          class={`${prefix}-value`}
          name={props.pickerProps.name}
          value={view().value}
          disabled={props.pickerProps.disabled}
          required={view().behavior === 'native' && props.pickerProps.required}
          tabindex={-1}
          aria-hidden="true"
          autocomplete="off"
        />
      </div>
      <div id={`${id}-popup`} class={`${prefix}-popup`} popover="manual" role="dialog" aria-label={view().labels.field} hidden={!view().open}>
        <input
          type="text"
          class={`${prefix}-search`}
          role="combobox"
          autocomplete="off"
          autocapitalize="none"
          spellcheck={false}
          aria-autocomplete="list"
          aria-haspopup="listbox"
          aria-expanded={view().entries.length > 0 ? 'true' : 'false'}
          aria-controls={`${id}-list`}
          aria-activedescendant={view().activeId}
          aria-label={view().labels.search}
          placeholder={view().labels.search}
        />
        <div id={`${id}-list`} class={`${prefix}-list`} role="listbox" aria-label={view().labels.field} hidden={!view().entries.length}>
          <For each={values()}>{val => {
            const entry = createMemo<CatalogPickerEntry>(previous => entryMap().get(val) ?? previous!)
            return (
              <div
                id={entry().id}
                class={`${prefix}-option`}
                role="option"
                aria-selected={entry().selected ? 'true' : 'false'}
                aria-disabled={entry().disabled ? 'true' : undefined}
                data-value={val}
                data-active={entry().active ? 'true' : undefined}
              >
                <Show when={entry().badge}>
                  <span class={`${prefix}-badge`} aria-hidden="true">{entry().badge}</span>
                </Show>
                <Show
                  when={entry().secondary}
                  fallback={<span class={`${prefix}-option-label`}>{entry().label}</span>}
                >
                  <span class={`${prefix}-option-text`}>
                    <span class={`${prefix}-option-label`}>{entry().label}</span>
                    <span class={`${prefix}-secondary`} lang={entry().secondaryLang} dir={entry().secondaryLang ? 'auto' : undefined}>{entry().secondary}</span>
                  </span>
                </Show>
                <Show when={entry().trailing}>
                  <span class={`${prefix}-code`} dir={entry().trailingDir ?? 'ltr'}>{entry().trailing}</span>
                </Show>
              </div>
            )
          }}</For>
        </div>
        <p class={`${prefix}-empty`} aria-hidden="true" hidden={view().entries.length > 0}>{view().labels.empty}</p>
      </div>
      <Show when={props.pickerProps.description}>
        <p id={`${id}-description`} class={`${prefix}-description`}>{props.pickerProps.description}</p>
      </Show>
      <p id={`${id}-error`} class={`${prefix}-error`} aria-live="polite" hidden={!view().error}>{view().error}</p>
      <p class={`${prefix}-status`} role="status">{view().status}</p>
    </div>
  )
}
