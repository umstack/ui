import {
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
  type Ref,
} from 'react'
import { AutocompleteController, AutocompleteState, cls, mergeAriaIds, xIcon } from '@umstack/core'
import type {
  AutocompleteItem,
  AutocompleteOptions,
  AutocompleteRow,
  InputVariant,
  LabelPlacement,
  Radius,
  SemanticColor,
  Size,
} from '@umstack/core'
import { useI18n } from './i18n.js'
import { useMergedRef } from './merge-refs.js'
import '@umstack/core/css/autocomplete'

export interface MultiAutocompleteProps
  extends Omit<
    AutocompleteOptions,
    'selectionMode' | 'selectedKeys' | 'defaultSelectedKeys' | 'onSelectionChange'
  > {
  variant?: InputVariant
  color?: SemanticColor
  size?: Size
  radius?: Radius
  labelPlacement?: LabelPlacement
  clearable?: boolean
  'aria-label'?: string
  'aria-describedby'?: string
  placeholder?: string
  description?: string
  emptyContent?: string
  loadingContent?: string
  startContent?: ReactNode
  endContent?: ReactNode
  selectorIcon?: ReactNode
  clearIcon?: ReactNode
  renderItem?: (item: AutocompleteItem, selected: boolean) => ReactNode
  renderTag?: (item: AutocompleteItem) => ReactNode
  value?: readonly string[]
  defaultValue?: readonly string[]
  onSelectionChange?: (keys: string[]) => void
  className?: string
  ref?: Ref<HTMLDivElement>
}

export function MultiAutocomplete(props: MultiAutocompleteProps) {
  const {
    variant,
    color,
    size,
    radius,
    labelPlacement = 'outside',
    clearable,
    'aria-label': ariaLabel,
    'aria-describedby': ariaDescribedby,
    placeholder,
    description,
    emptyContent,
    loadingContent,
    startContent,
    endContent,
    selectorIcon,
    clearIcon,
    renderItem,
    renderTag,
    value,
    defaultValue,
    onSelectionChange,
    onInputChange,
    onOpenChange,
    className,
    ref,
    ...restOptions
  } = props

  const contextI18n = useI18n()
  const resolvedI18n = restOptions.i18n ?? contextI18n
  const rawId = useId()
  const id = `um-mac-${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`
  const accessibleLabel = ariaLabel || restOptions.label || resolvedI18n.t('autocomplete.suggestions', 'Suggestions')

  const callbacksRef = useRef({ onSelectionChange, onInputChange, onOpenChange })
  callbacksRef.current = { onSelectionChange, onInputChange, onOpenChange }

  const buildOptions = (): AutocompleteOptions => ({
    ...restOptions,
    i18n: resolvedI18n,
    selectionMode: 'multiple',
    selectedKeys: value,
    defaultSelectedKeys: defaultValue,
    label: accessibleLabel,
    onSelectionChange: keys => callbacksRef.current.onSelectionChange?.(keys),
    onInputChange: next => callbacksRef.current.onInputChange?.(next),
    onOpenChange: next => callbacksRef.current.onOpenChange?.(next),
  })

  const [state] = useState(() => new AutocompleteState(buildOptions()))
  const [, setTick] = useState(0)
  const rerender = () => setTick(t => t + 1)

  const rootRef = useRef<HTMLDivElement | null>(null)
  const inputRef = useRef<HTMLInputElement | null>(null)
  const popupRef = useRef<HTMLDivElement | null>(null)
  const listboxRef = useRef<HTMLDivElement | null>(null)
  const valuesRef = useRef<HTMLSpanElement | null>(null)
  const controllerRef = useRef<AutocompleteController | undefined>(undefined)
  const syncedPropsRef = useRef<MultiAutocompleteProps>(props)
  const syncedI18nRef = useRef(resolvedI18n)

  useEffect(() => {
    const root = rootRef.current
    const input = inputRef.current
    const popup = popupRef.current
    const listbox = listboxRef.current
    const values = valuesRef.current
    if (!root || !input || !popup || !listbox || !values) return

    const abortController = new AbortController()
    const controller = new AutocompleteController(
      state,
      { root, input, popup, listbox, values },
      rerender,
    )
    controllerRef.current = controller
    controller.connect(abortController.signal)
    controller.paint()
    if (restOptions.validationBehavior === undefined && controller.validationBehavior === 'aria') {
      rerender()
    }
    return () => {
      abortController.abort()
      values.replaceChildren()
      controllerRef.current = undefined
    }
  }, [state])

  useEffect(() => {
    const options = buildOptions()
    if (syncedPropsRef.current !== props || syncedI18nRef.current !== resolvedI18n) {
      syncedPropsRef.current = props
      syncedI18nRef.current = resolvedI18n
      state.sync(options)
      controllerRef.current?.paint()
      rerender()
      return
    }
    controllerRef.current?.paint()
  })

  const controller = controllerRef.current
  const error =
    controller?.error ??
    (restOptions.errorMessage ||
      (restOptions.validationBehavior === 'aria' ? state.validationMessage : ''))
  const described = mergeAriaIds(
    ariaDescribedby,
    description ? `${id}-description` : undefined,
    error ? `${id}-error` : undefined,
  )
  const view = state.window(controller?.scrollTop ?? 0)
  const groups = new Map<string | undefined, AutocompleteRow[]>()
  for (const row of view.rows) {
    let rows = groups.get(row.section)
    if (!rows) {
      rows = []
      groups.set(row.section, rows)
    }
    rows.push(row)
  }
  const status = restOptions.loading
    ? loadingContent || resolvedI18n.t('autocomplete.loading', 'Loading suggestions…')
    : !view.total
      ? emptyContent || resolvedI18n.t('autocomplete.empty', 'No results found')
      : resolvedI18n.t('autocomplete.results', { one: '{count} suggestion available.', other: '{count} suggestions available.' }, { count: view.total })

  const labelEl = restOptions.label ? (
    <label className="autocomplete-label" htmlFor={`${id}-input`}>
      {restOptions.label}
    </label>
  ) : null

  const setRootRef = useMergedRef(rootRef, ref)

  return (
    <div
      ref={setRootRef}
      className={cls('autocomplete-wrapper', className)}
      data-variant={variant}
      data-color={color}
      data-size={size}
      data-radius={radius}
      data-label-placement={labelPlacement}
      data-disabled={restOptions.disabled ? 'true' : undefined}
      data-readonly={restOptions.readOnly ? 'true' : undefined}
      data-required={restOptions.required ? 'true' : undefined}
      data-invalid={error ? 'true' : undefined}
      data-multiple="true"
      data-has-value={state.inputValue || state.selectedKeys.length ? 'true' : undefined}
    >
      {labelPlacement !== 'inside' && labelEl}
      <div className="autocomplete-main-wrapper">
        <div
          className="autocomplete-input-wrapper"
          style={{ anchorName: `--${id}` } as CSSProperties}
        >
          {labelPlacement === 'inside' && labelEl}
          <div className="autocomplete-control-row">
            <div className="autocomplete-inner-wrapper">
              <span className="autocomplete-start">{startContent}</span>
              <div
                className="autocomplete-tags"
                role="group"
                aria-label={resolvedI18n.t('autocomplete.selectedValues', '{label} selected values', { label: accessibleLabel })}
                hidden={!state.selectedKeys.length}
              >
                {state.selectedItems.map(item => (
                  <span key={item.value} className="autocomplete-tag">
                    <span>{renderTag?.(item) ?? item.label}</span>
                    <button
                      type="button"
                      data-remove-key={item.value}
                      aria-label={resolvedI18n.t('autocomplete.removeItem', 'Remove {label}', { label: item.label })}
                      disabled={!state.editable || state.isDisabled(item.value)}
                    >
                      <svg
                        aria-hidden="true"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                      >
                        <path d={xIcon} />
                      </svg>
                    </button>
                  </span>
                ))}
              </div>
              <input
                ref={inputRef}
                id={`${id}-input`}
                className="autocomplete-input"
                type="text"
                defaultValue={state.inputValue}
                placeholder={placeholder}
                disabled={restOptions.disabled}
                readOnly={restOptions.readOnly}
                autoComplete="off"
                role="combobox"
                aria-autocomplete="list"
                aria-haspopup="listbox"
                aria-label={accessibleLabel}
                aria-describedby={described}
                aria-controls={`${id}-listbox`}
                aria-expanded={state.isOpen}
                aria-invalid={error ? 'true' : undefined}
              />
              <span className="autocomplete-end">{endContent}</span>
            </div>
            <span className="autocomplete-clear" hidden={!clearable || !state.editable}>
              <button
                type="button"
                className="autocomplete-clear-btn"
                data-autocomplete-action="clear"
                aria-label={resolvedI18n.t('autocomplete.clearSelection', 'Clear selection')}
              >
                {clearIcon ?? (
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <path d={xIcon} />
                  </svg>
                )}
              </button>
            </span>
            <button
              type="button"
              className="autocomplete-icon"
              data-autocomplete-action="toggle"
              aria-label={resolvedI18n.t('autocomplete.showSuggestions', 'Show suggestions')}
              aria-haspopup="listbox"
              aria-controls={`${id}-listbox`}
              aria-expanded={state.isOpen}
              disabled={restOptions.disabled}
              hidden={restOptions.readOnly}
            >
              {selectorIcon ?? <span aria-hidden="true">⌄</span>}
            </button>
          </div>
        </div>
        <div
          ref={popupRef}
          className="autocomplete-listbox"
          popover="auto"
          dir={resolvedI18n.hasProvider ? resolvedI18n.direction : undefined}
          style={
            {
              positionAnchor: `--${id}`,
              maxHeight: `min(${state.maxListboxHeight}px, 50dvb)`,
              '--autocomplete-item-height': `${state.itemHeight}px`,
            } as CSSProperties
          }
          data-virtualized={state.virtualized ? '' : undefined}
        >
          <div
            ref={listboxRef}
            id={`${id}-listbox`}
            className="autocomplete-items"
            role="listbox"
            aria-label={accessibleLabel}
            aria-multiselectable="true"
            style={{
              paddingBlockStart: `${view.before}px`,
              paddingBlockEnd: `${view.after}px`,
            }}
          >
            {[...groups].map(([section, rows]) => (
              <div key={section ?? ''} role={section ? 'group' : undefined} aria-label={section}>
                {rows.map(row =>
                  row.heading ? (
                    <div key={row.key} className="autocomplete-section-title" aria-hidden="true">
                      {row.heading}
                    </div>
                  ) : (
                    <div
                      key={row.key}
                      id={`${id}-option-${encodeURIComponent(row.item!.value)}`}
                      className="autocomplete-item"
                      role="option"
                      data-option-key={row.item!.value}
                      aria-label={row.item!.label}
                      aria-selected={state.selectedKeys.includes(row.item!.value)}
                      aria-disabled={state.isDisabled(row.item!.value)}
                      aria-posinset={row.position}
                      aria-setsize={view.total}
                      data-active={state.activeKey === row.item!.value ? 'true' : undefined}
                      data-selected={
                        state.selectedKeys.includes(row.item!.value) ? 'true' : undefined
                      }
                      data-disabled={state.isDisabled(row.item!.value) ? 'true' : undefined}
                    >
                      {renderItem ? (
                        renderItem(row.item!, state.selectedKeys.includes(row.item!.value))
                      ) : (
                        <span className="autocomplete-item-content">
                          {row.item!.label}
                          {row.item!.description && (
                            <span className="autocomplete-item-description">
                              {row.item!.description}
                            </span>
                          )}
                        </span>
                      )}
                    </div>
                  ),
                )}
              </div>
            ))}
          </div>
          <div
            className="autocomplete-empty"
            aria-hidden="true"
            hidden={!restOptions.loading && !!view.total}
          >
            {status}
          </div>
        </div>
        <div className="autocomplete-helper">
          {description && (
            <span id={`${id}-description`} className="autocomplete-description">
              {description}
            </span>
          )}
          <span id={`${id}-error`} className="autocomplete-error" aria-live="polite" hidden={!error}>
            {error}
          </span>
        </div>
      </div>
      <span ref={valuesRef} className="autocomplete-values" hidden />
      <span className="autocomplete-announcement" role="status">
        {state.isOpen ? status : ''}
      </span>
    </div>
  )
}
