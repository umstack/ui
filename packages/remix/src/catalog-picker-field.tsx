import { ref } from '@remix-run/component'
import type { Handle, MixValue } from '@remix-run/component'
import { CatalogPickerState, cls, connectCatalogPicker, syncCatalogPicker } from '@umstack/core'
import type {
  AccessibilityProps,
  CatalogPickerConfig,
  CatalogPickerOptions,
  InputVariant,
  Radius,
  Size,
} from '@umstack/core'
import { useI18n } from './i18n.js'

export interface CatalogPickerRemixBaseProps
  extends AccessibilityProps {
  variant?: InputVariant
  size?: Size
  radius?: Radius
  fullWidth?: boolean
  name?: string
  onValueChange?: (value: string) => void
  onOpenChange?: (open: boolean) => void
  class?: string
  mix?: MixValue<HTMLDivElement>
}

export function catalogPickerRender<
  TOptions extends CatalogPickerOptions,
  TProps extends CatalogPickerRemixBaseProps & Omit<TOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'>,
>(handle: Handle<TProps>, config: CatalogPickerConfig<TOptions>) {
  const contextI18n = useI18n(handle)
  const prefix = config.prefix
  const toOptions = (props: TProps): TOptions => ({
    ...props,
    i18n: props.i18n ?? contextI18n(),
    ariaLabel: props['aria-label'],
    ariaLabelledby: props['aria-labelledby'],
    ariaDescribedby: props['aria-describedby'],
  }) as unknown as TOptions

  const id = `${handle.id}-${prefix}`
  const state = new CatalogPickerState(id, config, toOptions(handle.props))
  let root: HTMLDivElement | undefined

  const bind = ref((node: HTMLDivElement, signal: AbortSignal) => {
    root = node
    const disconnect = connectCatalogPicker(node, state, {
      onValueChange: value => handle.props.onValueChange?.(value),
      onOpenChange: open => handle.props.onOpenChange?.(open),
      render: () => { void handle.update() },
    })
    signal.addEventListener('abort', () => {
      disconnect()
      root = undefined
    }, { once: true })
  })

  return () => {
      const props = handle.props
      const { variant = 'flat', size = 'md', radius, fullWidth = true } = props
      state.sync(toOptions(props))
      const view = state.view
      handle.queueTask(() => { if (root) syncCatalogPicker(root, state) })

      return (
        <div
          class={cls('catalog-picker', prefix, props.class)}
          data-variant={variant}
          data-size={size}
          data-radius={radius}
          data-full-width={fullWidth ? 'true' : undefined}
          data-disabled={props.disabled ? 'true' : undefined}
          data-required={props.required ? 'true' : undefined}
          data-invalid={view.error ? 'true' : undefined}
          mix={[bind, ...(Array.isArray(props.mix) ? props.mix : props.mix ? [props.mix] : [])]}
        >
          {props.label && <label id={`${id}-label`} for={`${id}-trigger`} class="catalog-picker-label">{props.label}</label>}
          <div class="catalog-picker-control">
            <button
              type="button"
              id={`${id}-trigger`}
              class="catalog-picker-trigger"
              role="combobox"
              disabled={props.disabled}
              aria-required={props.required ? 'true' : undefined}
              aria-readonly={props.readOnly ? 'true' : undefined}
              aria-invalid={view.error ? 'true' : undefined}
              data-empty={view.empty ? 'true' : undefined}
              aria-haspopup="dialog"
              aria-expanded={view.open ? 'true' : 'false'}
              aria-controls={`${id}-popup`}
              aria-label={view.triggerLabel}
              aria-labelledby={view.triggerLabelledby}
              aria-describedby={view.describedBy}
            >
              <span class="catalog-picker-trigger-main">
                {view.selected?.badge && <span class="catalog-picker-badge" aria-hidden="true">{view.selected.badge}</span>}
                <span>{view.displayText}</span>
              </span>
              {view.selected?.trailing && (
                <span class="catalog-picker-code" dir={view.selected.trailingDir ?? 'ltr'}>{view.selected.trailing}</span>
              )}
              <svg class="catalog-picker-chevron" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="m6 9 6 6 6-6" />
              </svg>
            </button>
            {view.showClear && (
              <button type="button" class="catalog-picker-clear" aria-label={view.labels.clear}>×</button>
            )}
            <input
              type="text"
              class="catalog-picker-value"
              name={props.name}
              defaultValue={view.value}
              disabled={props.disabled}
              required={view.required}
              tabIndex={-1}
              aria-hidden="true"
              autoComplete="off"
            />
          </div>
          <div id={`${id}-popup`} class="catalog-picker-popup" popover="manual" role="dialog" aria-label={view.name} hidden={!view.open}>
            <input
              type="text"
              class="catalog-picker-search"
              role="combobox"
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              aria-autocomplete="list"
              aria-haspopup="listbox"
              aria-expanded={view.entries.length > 0 ? 'true' : 'false'}
              aria-controls={`${id}-list`}
              aria-activedescendant={view.activeId}
              aria-label={view.labels.search}
              placeholder={view.labels.search}
            />
            <div id={`${id}-list`} class="catalog-picker-list" role="listbox" aria-label={view.name} hidden={!view.entries.length}>
              {view.entries.map(entry => (
                <div
                  key={entry.value}
                  id={entry.id}
                  class="catalog-picker-option"
                  role="option"
                  aria-selected={entry.selected ? 'true' : 'false'}
                  aria-disabled={entry.disabled ? 'true' : undefined}
                  data-value={entry.value}
                  data-active={entry.active ? 'true' : undefined}
                >
                  {entry.badge && <span class="catalog-picker-badge" aria-hidden="true">{entry.badge}</span>}
                  {entry.secondary ? (
                    <span class="catalog-picker-option-text">
                      <span class="catalog-picker-option-label">{entry.label}</span>
                      <span class="catalog-picker-secondary" lang={entry.secondaryLang} dir={entry.secondaryLang ? 'auto' : undefined}>{entry.secondary}</span>
                    </span>
                  ) : (
                    <span class="catalog-picker-option-label">{entry.label}</span>
                  )}
                  {entry.trailing && <span class="catalog-picker-code" dir={entry.trailingDir ?? 'ltr'}>{entry.trailing}</span>}
                </div>
              ))}
            </div>
            <p class="catalog-picker-empty" aria-hidden="true" hidden={view.entries.length > 0}>{view.labels.empty}</p>
          </div>
          {props.description && <p id={`${id}-description`} class="catalog-picker-description">{props.description}</p>}
          <p id={`${id}-error`} class="catalog-picker-error" aria-live="polite" hidden={!view.error}>{view.error}</p>
          <p class="catalog-picker-status" role="status">{view.status}</p>
        </div>
      )
    }
}
