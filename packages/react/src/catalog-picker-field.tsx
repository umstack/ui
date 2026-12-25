import { useEffect, useId, useRef, useState, type Ref } from 'react'
import { CatalogPickerState, cls, connectCatalogPicker, syncCatalogPicker } from '@umstack/core'
import type {
  AccessibilityProps,
  CatalogPickerConfig,
  CatalogPickerOptions,
  InputVariant,
  Radius,
  Size,
} from '@umstack/core'
import { useMergedRef } from './merge-refs.js'

export interface CatalogPickerFieldProps<TOptions extends CatalogPickerOptions>
  extends AccessibilityProps {
  variant?: InputVariant
  size?: Size
  radius?: Radius
  fullWidth?: boolean
  name?: string
  onValueChange?: (value: string) => void
  onOpenChange?: (open: boolean) => void
  className?: string
  ref?: Ref<HTMLDivElement>
  config: CatalogPickerConfig<TOptions>
  options: Omit<TOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'>
}

export function CatalogPickerField<TOptions extends CatalogPickerOptions>({
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledby,
  'aria-describedby': ariaDescribedby,
  variant = 'flat',
  size = 'md',
  radius,
  fullWidth = true,
  name,
  onValueChange,
  onOpenChange,
  className,
  ref,
  config,
  options: rawOptions,
}: CatalogPickerFieldProps<TOptions>) {
  const prefix = config.prefix
  const id = `um-${prefix}-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`
  const options = { ...rawOptions, ariaLabel, ariaLabelledby, ariaDescribedby } as TOptions
  const [state] = useState(() => new CatalogPickerState(id, config, options))
  const [, setVersion] = useState(0)
  const rootRef = useRef<HTMLDivElement | null>(null)
  const callbacks = useRef({ onValueChange, onOpenChange })
  const setRootRef = useMergedRef(rootRef, ref)

  state.sync(options)
  const view = state.view

  useEffect(() => {
    callbacks.current = { onValueChange, onOpenChange }
    if (rootRef.current) syncCatalogPicker(rootRef.current, state)
  })
  useEffect(() => {
    if (!rootRef.current) return
    return connectCatalogPicker(rootRef.current, state, {
      onValueChange: value => callbacks.current.onValueChange?.(value),
      onOpenChange: open => callbacks.current.onOpenChange?.(open),
      render: () => setVersion(version => version + 1),
    })
  }, [state])

  return (
    <div
      ref={setRootRef}
      className={cls(prefix, className)}
      data-variant={variant}
      data-size={size}
      data-radius={radius}
      data-full-width={fullWidth ? 'true' : undefined}
      data-disabled={options.disabled ? 'true' : undefined}
      data-required={options.required ? 'true' : undefined}
      data-invalid={view.error ? 'true' : undefined}
    >
      {options.label && (
        <label id={`${id}-label`} htmlFor={`${id}-trigger`} className={`${prefix}-label`}>{options.label}</label>
      )}
      <div className={`${prefix}-control`}>
        <button
          type="button"
          id={`${id}-trigger`}
          className={`${prefix}-trigger`}
          disabled={view.locked}
          data-empty={view.empty ? 'true' : undefined}
          aria-haspopup="dialog"
          aria-expanded={view.open}
          aria-controls={`${id}-popup`}
          aria-label={view.triggerLabel}
          aria-labelledby={view.triggerLabelledby}
          aria-describedby={view.describedBy}
        >
          <span className={`${prefix}-trigger-main`}>
            {view.selected?.badge && <span className={`${prefix}-badge`} aria-hidden="true">{view.selected.badge}</span>}
            <span>{view.displayText}</span>
          </span>
          {view.selected?.trailing && (
            <span className={`${prefix}-code`} dir={view.selected.trailingDir ?? 'ltr'}>{view.selected.trailing}</span>
          )}
          <svg className={`${prefix}-chevron`} aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="m6 9 6 6 6-6" />
          </svg>
        </button>
        {view.showClear && (
          <button type="button" className={`${prefix}-clear`} aria-label={view.labels.clear}>×</button>
        )}
        <input
          type="text"
          className={`${prefix}-value`}
          name={name}
          defaultValue={view.value}
          disabled={options.disabled}
          required={view.behavior === 'native' && options.required}
          tabIndex={-1}
          aria-hidden="true"
          autoComplete="off"
        />
      </div>
      <div id={`${id}-popup`} className={`${prefix}-popup`} popover="manual" role="dialog" aria-label={view.labels.field} hidden={!view.open}>
        <input
          type="text"
          className={`${prefix}-search`}
          role="combobox"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          aria-autocomplete="list"
          aria-haspopup="listbox"
          aria-expanded={view.entries.length > 0}
          aria-controls={`${id}-list`}
          aria-activedescendant={view.activeId}
          aria-label={view.labels.search}
          placeholder={view.labels.search}
        />
        <div id={`${id}-list`} className={`${prefix}-list`} role="listbox" aria-label={view.labels.field} hidden={!view.entries.length}>
          {view.entries.map(entry => (
            <div
              key={entry.value}
              id={entry.id}
              className={`${prefix}-option`}
              role="option"
              aria-selected={entry.selected}
              aria-disabled={entry.disabled || undefined}
              data-value={entry.value}
              data-active={entry.active ? 'true' : undefined}
            >
              {entry.badge && <span className={`${prefix}-badge`} aria-hidden="true">{entry.badge}</span>}
              {entry.secondary ? (
                <span className={`${prefix}-option-text`}>
                  <span className={`${prefix}-option-label`}>{entry.label}</span>
                  <span className={`${prefix}-secondary`} lang={entry.secondaryLang} dir={entry.secondaryLang ? 'auto' : undefined}>{entry.secondary}</span>
                </span>
              ) : (
                <span className={`${prefix}-option-label`}>{entry.label}</span>
              )}
              {entry.trailing && <span className={`${prefix}-code`} dir={entry.trailingDir ?? 'ltr'}>{entry.trailing}</span>}
            </div>
          ))}
        </div>
        <p className={`${prefix}-empty`} aria-hidden="true" hidden={view.entries.length > 0}>{view.labels.empty}</p>
      </div>
      {options.description && <p id={`${id}-description`} className={`${prefix}-description`}>{options.description}</p>}
      <p id={`${id}-error`} className={`${prefix}-error`} aria-live="polite" hidden={!view.error}>{view.error}</p>
      <p className={`${prefix}-status`} role="status">{view.status}</p>
    </div>
  )
}
