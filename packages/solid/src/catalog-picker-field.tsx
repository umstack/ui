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
import { useI18n } from './i18n.js'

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
  const contextI18n = useI18n()
  const readOptions = () => {
    const options = props.readOptions()
    return { ...options, i18n: options.i18n ?? contextI18n() }
  }
  const prefix = props.config.prefix
  const id = `${createUniqueId().replace(/[^a-zA-Z0-9_-]/g, '-')}-${prefix}`
  const state = untrack(() => new CatalogPickerState(id, props.config, readOptions()))
  const [version, setVersion] = createSignal(0)
  let root: HTMLDivElement | undefined

  const view = createMemo(() => {
    version()
    state.sync(readOptions())
    return state.view
  })
  const values = createMemo(() => view().entries.map(entry => entry.value))
  const entryMap = createMemo(() => new Map(view().entries.map(entry => [entry.value, entry])))

  createEffect(view, () => { if (root) syncCatalogPicker(root, state) })
  // Solid forbids flush() inside effects, where the picker connects. It renders those changes by itself.
  let connecting = true
  onSettled(() => {
    const disconnect = connectCatalogPicker(root!, state, {
      onValueChange: value => props.pickerProps.onValueChange?.(value),
      onOpenChange: open => props.pickerProps.onOpenChange?.(open),
      render: () => {
        setVersion(v => v + 1)
        if (!connecting) flush()
      },
    })
    connecting = false
    return disconnect
  })

  return (
    <div
      ref={node => {
        root = node
        untrack(() => props.pickerProps.ref?.(node))
      }}
      class={['catalog-picker', prefix, props.pickerProps.class]}
      data-variant={props.pickerProps.variant ?? 'flat'}
      data-size={props.pickerProps.size ?? 'md'}
      data-radius={props.pickerProps.radius}
      data-full-width={props.pickerProps.fullWidth === false ? undefined : 'true'}
      data-disabled={props.pickerProps.disabled ? 'true' : undefined}
      data-required={props.pickerProps.required ? 'true' : undefined}
      data-invalid={view().error ? 'true' : undefined}
    >
      <Show when={props.pickerProps.label}>
        <label id={`${id}-label`} for={`${id}-trigger`} class="catalog-picker-label">{props.pickerProps.label}</label>
      </Show>
      <div class="catalog-picker-control">
        <button
          type="button"
          id={`${id}-trigger`}
          class="catalog-picker-trigger"
          role="combobox"
          disabled={props.pickerProps.disabled}
          aria-required={props.pickerProps.required ? 'true' : undefined}
          aria-readonly={props.pickerProps.readOnly ? 'true' : undefined}
          aria-invalid={view().error ? 'true' : undefined}
          data-empty={view().empty ? 'true' : undefined}
          aria-haspopup="dialog"
          aria-expanded={view().open ? 'true' : 'false'}
          aria-controls={`${id}-popup`}
          aria-label={view().triggerLabel}
          aria-labelledby={view().triggerLabelledby}
          aria-describedby={view().describedBy}
        >
          <span class="catalog-picker-trigger-main">
            <Show when={view().selected?.badge}>
              <span class="catalog-picker-badge" aria-hidden="true">{view().selected?.badge}</span>
            </Show>
            <span>{view().displayText}</span>
          </span>
          <Show when={view().selected?.trailing}>
            <span class="catalog-picker-code" dir={view().selected?.trailingDir ?? 'ltr'}>{view().selected?.trailing}</span>
          </Show>
          <svg class="catalog-picker-chevron" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="m6 9 6 6 6-6" />
          </svg>
        </button>
        <Show when={view().showClear}>
          <button type="button" class="catalog-picker-clear" aria-label={view().labels.clear}>×</button>
        </Show>
        <input
          type="text"
          class="catalog-picker-value"
          name={props.pickerProps.name}
          value={view().value}
          disabled={props.pickerProps.disabled}
          required={view().required}
          tabindex={-1}
          aria-hidden="true"
          autocomplete="off"
        />
      </div>
      <div id={`${id}-popup`} class="catalog-picker-popup" popover="manual" role="dialog" aria-label={view().name} hidden={!view().open}>
        <input
          type="text"
          class="catalog-picker-search"
          role="combobox"
          autocomplete="off"
          autocapitalize="none"
          spellcheck="false"
          aria-autocomplete="list"
          aria-haspopup="listbox"
          aria-expanded={view().entries.length > 0 ? 'true' : 'false'}
          aria-controls={`${id}-list`}
          aria-activedescendant={view().activeId}
          aria-label={view().labels.search}
          placeholder={view().labels.search}
        />
        <div id={`${id}-list`} class="catalog-picker-list" role="listbox" aria-label={view().name} hidden={!view().entries.length}>
          <For each={values()}>{val => {
            const entry = createMemo<CatalogPickerEntry>(previous => entryMap().get(val) ?? previous!)
            return (
              <div
                id={entry().id}
                class="catalog-picker-option"
                role="option"
                aria-selected={entry().selected ? 'true' : 'false'}
                aria-disabled={entry().disabled ? 'true' : undefined}
                data-value={val}
                data-active={entry().active ? 'true' : undefined}
              >
                <Show when={entry().badge}>
                  <span class="catalog-picker-badge" aria-hidden="true">{entry().badge}</span>
                </Show>
                <Show
                  when={entry().secondary}
                  fallback={<span class="catalog-picker-option-label">{entry().label}</span>}
                >
                  <span class="catalog-picker-option-text">
                    <span class="catalog-picker-option-label">{entry().label}</span>
                    <span class="catalog-picker-secondary" lang={entry().secondaryLang} dir={entry().secondaryLang ? 'auto' : undefined}>{entry().secondary}</span>
                  </span>
                </Show>
                <Show when={entry().trailing}>
                  <span class="catalog-picker-code" dir={entry().trailingDir ?? 'ltr'}>{entry().trailing}</span>
                </Show>
              </div>
            )
          }}</For>
        </div>
        <p class="catalog-picker-empty" aria-hidden="true" hidden={view().entries.length > 0}>{view().labels.empty}</p>
      </div>
      <Show when={props.pickerProps.description}>
        <p id={`${id}-description`} class="catalog-picker-description">{props.pickerProps.description}</p>
      </Show>
      <p id={`${id}-error`} class="catalog-picker-error" aria-live="polite" hidden={!view().error}>{view().error}</p>
      <p class="catalog-picker-status" role="status">{view().status}</p>
    </div>
  )
}
