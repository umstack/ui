import '@umstack/core/css/autocomplete'
import { cls, mergeAriaIds, xIcon } from '@umstack/core'
import type { InputVariant, SemanticColor, Size, Radius, LabelPlacement, AutocompleteItem } from '@umstack/core'
import { useState, useRef, useCallback, useEffect, useId, useLayoutEffect, type Ref, type ReactNode } from 'react'
import { useI18n } from './i18n.js'
import { useMergedRef } from './merge-refs.js'

const useIsomorphicLayoutEffect = typeof document !== 'undefined' ? useLayoutEffect : useEffect

export interface AutocompleteProps {
  'aria-label'?: string
  'aria-labelledby'?: string
  'aria-describedby'?: string
  variant?: InputVariant
  color?: SemanticColor
  size?: Size
  radius?: Radius
  labelPlacement?: LabelPlacement
  name?: string
  label?: string
  placeholder?: string
  description?: string
  errorMessage?: string
  value?: string
  defaultValue?: string
  items?: AutocompleteItem[]
  disabled?: boolean
  readOnly?: boolean
  required?: boolean
  clearable?: boolean
  emptyContent?: string
  startContent?: ReactNode
  endContent?: ReactNode
  className?: string
  ref?: Ref<HTMLElement>
  onSelectionChange?: (value: string, label: string) => void
  onInputChange?: (value: string) => void
}

const CHEVRON_SVG = (
  <svg viewBox="0 0 16 16" fill="currentColor" width="1em" height="1em">
    <path d="M4.22 6.22a.75.75 0 0 1 1.06 0L8 8.94l2.72-2.72a.75.75 0 1 1 1.06 1.06l-3.25 3.25a.75.75 0 0 1-1.06 0L4.22 7.28a.75.75 0 0 1 0-1.06Z" />
  </svg>
)

export function Autocomplete({
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledby,
  'aria-describedby': ariaDescribedby,
  variant,
  color,
  size,
  radius,
  labelPlacement = 'outside',
  name,
  label,
  placeholder,
  description,
  errorMessage,
  value: controlledValue,
  defaultValue,
  items = [],
  disabled,
  readOnly,
  required,
  clearable,
  emptyContent,
  startContent,
  endContent,
  className,
  ref,
  onSelectionChange,
  onInputChange,
}: AutocompleteProps) {
  const i18n = useI18n()
  const autoId = useId()
  const inputId = `autocomplete-input-${autoId}`
  const helperId = `autocomplete-helper-${autoId}`
  const listboxId = `autocomplete-listbox-${autoId}`
  const anchorName = `--autocomplete-anchor-${autoId}`
  const wrapperRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const listboxRef = useRef<HTMLDivElement>(null)
  const itemsRef = useRef<HTMLDivElement>(null)

  const isControlled = controlledValue !== undefined
  const [internalValue, setInternalValue] = useState(defaultValue ?? '')
  const resolvedInputValue = isControlled ? controlledValue : internalValue

  const [selectedValue, setSelectedValue] = useState('')
  const [isOpen, setIsOpen] = useState(false)

  // Filter items
  const lowerQuery = resolvedInputValue.toLowerCase()
  const filteredItems = items.filter(
    (item) => !resolvedInputValue || item.label.toLowerCase().includes(lowerQuery),
  )

  const isInvalid = errorMessage != null && errorMessage !== ''
  const isInside = labelPlacement === 'inside'

  // Arrow keys mark the active option directly, because rendering would go through every option.
  const activeRef = useRef<{ index: number; option: Element | undefined }>({ index: -1, option: undefined })
  const setActiveIndex = useCallback((index: number) => {
    const option = itemsRef.current?.children[index]
    if (option !== activeRef.current.option) {
      activeRef.current.option?.removeAttribute('data-active')
      option?.setAttribute('data-active', 'true')
    }
    const moved = index !== activeRef.current.index
    activeRef.current = { index, option }
    if (!moved) return
    if (index < 0) inputRef.current?.removeAttribute('aria-activedescendant')
    else inputRef.current?.setAttribute('aria-activedescendant', `${listboxId}-option-${index}`)
  }, [listboxId])
  // The place in the list stays active when a render puts another option there.
  useIsomorphicLayoutEffect(() => { setActiveIndex(activeRef.current.index) })

  // Sync popover state
  useEffect(() => {
    const el = listboxRef.current
    if (!el) return
    try {
      if (isOpen && !el.matches(':popover-open')) el.showPopover()
      else if (!isOpen && el.matches(':popover-open')) el.hidePopover()
    } catch {}
  }, [isOpen])

  // Close on outside focus
  useEffect(() => {
    const wrapper = wrapperRef.current
    if (!wrapper) return
    const handleFocusOut = () => {
      requestAnimationFrame(() => {
        if (wrapper && !wrapper.contains(document.activeElement)) {
          setIsOpen(false)
          setActiveIndex(-1)
        }
      })
    }
    wrapper.addEventListener('focusout', handleFocusOut)
    return () => wrapper.removeEventListener('focusout', handleFocusOut)
  }, [setActiveIndex])

  const open = useCallback(() => {
    if (isOpen) return
    setIsOpen(true)
    setActiveIndex(-1)
  }, [isOpen, setActiveIndex])

  const close = useCallback(() => {
    if (!isOpen) return
    setIsOpen(false)
    setActiveIndex(-1)
  }, [isOpen, setActiveIndex])

  const selectItem = useCallback((index: number) => {
    const item = filteredItems[index]
    if (!item || item.disabled) return
    if (!isControlled) setInternalValue(item.label)
    setSelectedValue(item.value)
    setIsOpen(false)
    setActiveIndex(-1)
    onSelectionChange?.(item.value, item.label)
    onInputChange?.(item.label)
  }, [filteredItems, isControlled, onSelectionChange, onInputChange, setActiveIndex])

  const clearInput = useCallback(() => {
    if (!isControlled) setInternalValue('')
    setSelectedValue('')
    onInputChange?.('')
    inputRef.current?.focus()
  }, [isControlled, onInputChange])

  const handleInput = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const query = e.target.value
    if (!isControlled) setInternalValue(query)
    setSelectedValue('')
    setActiveIndex(-1)
    if (!isOpen) setIsOpen(true)
    onInputChange?.(query)
  }, [isControlled, isOpen, onInputChange, setActiveIndex])

  const handleFocus = useCallback(() => {
    if (disabled || readOnly) return
    open()
  }, [disabled, readOnly, open])

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    const activeIndex = activeRef.current.index
    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault()
        if (!isOpen) { open(); return }
        if (filteredItems.length === 0) return
        setActiveIndex(Math.min(activeIndex + 1, filteredItems.length - 1))
        break
      case 'ArrowUp':
        e.preventDefault()
        if (!isOpen || filteredItems.length === 0) return
        setActiveIndex(Math.max(activeIndex - 1, 0))
        break
      case 'Enter':
        if (activeIndex >= 0 && filteredItems[activeIndex]) {
          e.preventDefault()
          selectItem(activeIndex)
        }
        break
      case 'Escape':
        if (isOpen) { e.preventDefault(); close() }
        break
    }
  }, [isOpen, filteredItems, open, close, selectItem, setActiveIndex])

  const labelEl = label ? <label className="autocomplete-label" htmlFor={inputId}>{label}</label> : null

  const setWrapperRef = useMergedRef(wrapperRef, ref)

  return (
    <div
      ref={setWrapperRef}
      className={cls('autocomplete-wrapper', className)}
      data-variant={variant}
      data-color={color}
      data-size={size}
      data-radius={radius}
      data-label-placement={labelPlacement}
      data-disabled={disabled ? 'true' : undefined}
      data-readonly={readOnly ? 'true' : undefined}
      data-required={required ? 'true' : undefined}
      data-invalid={isInvalid ? 'true' : undefined}
      data-has-value={resolvedInputValue ? 'true' : undefined}
    >
      {!isInside && labelEl}
      <div className="autocomplete-main-wrapper">
        <div
          className="autocomplete-input-wrapper"
          style={{ anchorName } as React.CSSProperties}
        >
          {isInside && labelEl}
          <div className="autocomplete-control-row">
            <div className="autocomplete-inner-wrapper">
              {startContent}
              <input
                ref={inputRef}
                id={inputId}
                className="autocomplete-input"
                type="text"
                name={name}
                value={resolvedInputValue}
                placeholder={placeholder}
                disabled={disabled}
                readOnly={readOnly}
                required={required}
                role="combobox"
                aria-label={ariaLabel}
                aria-labelledby={ariaLabelledby}
                aria-describedby={mergeAriaIds(ariaDescribedby, (errorMessage || description) ? helperId : undefined)}
                aria-autocomplete="list"
                aria-expanded={isOpen}
                aria-haspopup="listbox"
                aria-controls={listboxId}
                aria-invalid={isInvalid || undefined}
                autoComplete="off"
                onFocus={handleFocus}
                onChange={handleInput}
                onKeyDown={handleKeyDown}
              />
              {endContent}
            </div>
            {clearable && !disabled && !readOnly && (
              <span
                className="autocomplete-clear"
                onMouseDown={(e) => { e.preventDefault(); e.stopPropagation() }}
                onClick={(e) => { e.stopPropagation(); clearInput() }}
              >
                <button
                  type="button"
                  className="autocomplete-clear-btn"
                  aria-label={i18n.t('autocomplete.clearInput', 'Clear input')}
                  tabIndex={-1}
                >
                  <svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d={xIcon} />
                  </svg>
                </button>
              </span>
            )}
            {!readOnly && (
              <span
                className="autocomplete-icon"
                aria-hidden="true"
                onMouseDown={(e) => {
                  e.preventDefault()
                  if (disabled || readOnly) return
                  if (isOpen) close()
                  else open()
                  inputRef.current?.focus()
                }}
              >
                {CHEVRON_SVG}
              </span>
            )}
          </div>
        </div>
        <div
          ref={listboxRef}
          id={listboxId}
          className="autocomplete-listbox"
          popover="manual"
          role="listbox"
          dir={i18n.hasProvider ? i18n.direction : undefined}
          style={{ positionAnchor: anchorName } as React.CSSProperties}
        >
          {filteredItems.length > 0 ? (
            <div ref={itemsRef} className="autocomplete-items">
              {filteredItems.map((item, index) => (
                <div
                  key={item.value}
                  className="autocomplete-item"
                  role="option"
                  id={`${listboxId}-option-${index}`}
                  data-value={item.value}
                  data-disabled={item.disabled ? 'true' : undefined}
                  data-selected={selectedValue === item.value ? 'true' : undefined}
                  aria-selected={selectedValue === item.value || undefined}
                  aria-disabled={item.disabled || undefined}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => selectItem(index)}
                >
                  <span className="autocomplete-item-content">
                    {item.label}
                    {item.description && (
                      <span className="autocomplete-item-description">{item.description}</span>
                    )}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div className="autocomplete-empty">{emptyContent ?? i18n.t('autocomplete.empty', 'No results found')}</div>
          )}
        </div>
        {(errorMessage || description) && (
          <div className="autocomplete-helper" id={helperId}>
            {errorMessage ? (
              <span className="autocomplete-error">{errorMessage}</span>
            ) : description ? (
              <span className="autocomplete-description">{description}</span>
            ) : null}
          </div>
        )}
      </div>
    </div>
  )
}
