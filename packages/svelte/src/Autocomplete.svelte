<script lang="ts">
  import { untrack } from 'svelte'
  import '@umstack/core/css/autocomplete'
  import { mergeAriaIds, xIcon } from '@umstack/core'
  import type { InputVariant, SemanticColor, Size, Radius, LabelPlacement, AutocompleteItem } from '@umstack/core'

  const fieldId = $props.id()

  interface Props {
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
    onSelectionChange?: (value: string, label: string) => void
    onInputChange?: (value: string) => void
  }

  let {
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
    value = $bindable(''),
    defaultValue,
    items = [],
    disabled = false,
    readOnly = false,
    required = false,
    clearable = false,
    emptyContent = 'No results found',
    onSelectionChange,
    onInputChange,
  }: Props = $props()

  let wrapperRef: HTMLElement | undefined
  let inputRef: HTMLInputElement | undefined
  let listboxRef: HTMLElement | undefined
  let itemsRef: HTMLElement | undefined = $state(undefined)
  let isOpen = $state(false)
  let activeIndex = $state(-1)
  let selectedValue = $state('')
  let activeOptionEl: HTMLElement | null = null

  const listboxId = `${fieldId}-listbox`
  const anchorName = `--autocomplete-anchor-${fieldId}`

  // Initialize from defaultValue
  untrack(() => {
    if (defaultValue && !value) value = defaultValue
  })

  // Lazily normalize labels keyed to the current items array + length so
  // initial mount with an empty query pays zero normalization overhead.
  let cachedItems: AutocompleteItem[] | undefined
  let cachedLength = -1
  let cachedLabels: string[] = []

  function getLowerLabels(raw: AutocompleteItem[]): string[] {
    if (cachedItems === raw && cachedLength === raw.length) return cachedLabels
    const len = raw.length
    const labels = new Array<string>(len)
    for (let i = 0; i < len; i++) {
      labels[i] = raw[i]!.label.toLowerCase()
    }
    cachedItems = raw
    cachedLength = len
    cachedLabels = labels
    return labels
  }

  let filteredItems = $derived.by(() => {
    const raw = items
    if (!value) return raw
    const query = value.toLowerCase()
    const labels = getLowerLabels(raw)
    const result: AutocompleteItem[] = []
    for (let i = 0; i < raw.length; i++) {
      if (labels[i]!.includes(query)) result.push(raw[i]!)
    }
    return result
  })
  let isInvalid = $derived(errorMessage != null && errorMessage !== '')
  let isInside = $derived(labelPlacement === 'inside')
  let describedBy = $derived(
    mergeAriaIds(ariaDescribedby, (errorMessage || description) ? `${fieldId}-helper` : undefined),
  )

  function setActiveIndex(next: number) {
    if (activeIndex === next) return
    if (activeOptionEl) {
      activeOptionEl.removeAttribute('data-active')
      activeOptionEl = null
    }
    activeIndex = next
    if (next >= 0 && itemsRef) {
      const el = itemsRef.children[next] as HTMLElement | undefined
      if (el) {
        el.setAttribute('data-active', 'true')
        activeOptionEl = el
      }
    }
  }

  $effect(() => {
    filteredItems
    untrack(() => {
      if (activeOptionEl) {
        activeOptionEl.removeAttribute('data-active')
        activeOptionEl = null
      }
      activeIndex = -1
    })
  })

  function syncPopover(show: boolean) {
    if (!listboxRef) return
    try {
      if (show && !listboxRef.matches(':popover-open')) listboxRef.showPopover()
      else if (!show && listboxRef.matches(':popover-open')) listboxRef.hidePopover()
    } catch {}
  }

  function open() {
    if (isOpen) return
    isOpen = true
    setActiveIndex(-1)
    syncPopover(true)
  }

  function close() {
    if (!isOpen) return
    isOpen = false
    setActiveIndex(-1)
    syncPopover(false)
  }

  function toggleFromButton() {
    if (disabled || readOnly) return
    const shouldOpen = !isOpen
    inputRef?.focus({ preventScroll: true })
    if (shouldOpen) open()
    else close()
  }

  function selectItem(index: number) {
    if (disabled || readOnly) return
    const item = filteredItems[index]
    if (!item || item.disabled) return
    value = item.label
    selectedValue = item.value
    onSelectionChange?.(item.value, item.label)
    onInputChange?.(item.label)
    inputRef?.focus({ preventScroll: true })
    close()
  }

  function handleItemsMousedown(e: MouseEvent) {
    if ((e.target as Element | null)?.closest('.autocomplete-item')) {
      e.preventDefault()
    }
  }

  function handleItemsClick(e: MouseEvent) {
    const option = (e.target as Element | null)?.closest<HTMLElement>('.autocomplete-item')
    if (!option) return
    const index = Number(option.dataset.index)
    if (!Number.isNaN(index)) selectItem(index)
  }

  function handleItemsKeydown(e: KeyboardEvent) {
    if (e.key !== 'Enter' && e.key !== ' ') return
    const option = (e.target as Element | null)?.closest<HTMLElement>('.autocomplete-item')
    if (!option) return
    e.preventDefault()
    const index = Number(option.dataset.index)
    if (!Number.isNaN(index)) selectItem(index)
  }

  function clearInput() {
    value = ''
    selectedValue = ''
    onInputChange?.('')
    inputRef?.focus()
  }

  function handleFocus() {
    if (disabled || readOnly) return
    open()
  }

  function handleInput(e: Event) {
    const query = (e.target as HTMLInputElement).value
    value = query
    selectedValue = ''
    setActiveIndex(-1)
    if (!isOpen) {
      isOpen = true
      syncPopover(true)
    }
    onInputChange?.(query)
  }

  function handleFocusOut() {
    requestAnimationFrame(() => {
      if (wrapperRef && !wrapperRef.contains(document.activeElement)) {
        close()
      }
    })
  }

  function handleKeyDown(e: KeyboardEvent) {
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
  }
</script>

<div
  bind:this={wrapperRef}
  class="autocomplete-wrapper"
  data-variant={variant}
  data-color={color}
  data-size={size}
  data-radius={radius}
  data-label-placement={labelPlacement}
  data-disabled={disabled ? 'true' : undefined}
  data-readonly={readOnly ? 'true' : undefined}
  data-required={required ? 'true' : undefined}
  data-invalid={isInvalid ? 'true' : undefined}
  data-has-value={value ? 'true' : undefined}
  onfocusout={handleFocusOut}
>
  {#if label && !isInside}
    <label for={fieldId} class="autocomplete-label">{label}</label>
  {/if}
  <div class="autocomplete-main-wrapper">
    <div
      class="autocomplete-input-wrapper"
      style="anchor-name: {anchorName}"
    >
      {#if label && isInside}
        <label for={fieldId} class="autocomplete-label">{label}</label>
      {/if}
      <div class="autocomplete-control-row">
        <div class="autocomplete-inner-wrapper">
          <input
            id={fieldId}
            aria-label={ariaLabel}
            aria-labelledby={ariaLabelledby}
            aria-describedby={describedBy}
            bind:this={inputRef}
            class="autocomplete-input"
            type="text"
            {name}
            {value}
            {placeholder}
            {disabled}
            readonly={readOnly}
            {required}
            role="combobox"
            aria-autocomplete="list"
            aria-expanded={isOpen}
            aria-haspopup="listbox"
            aria-controls={listboxId}
            aria-invalid={isInvalid || undefined}
            aria-activedescendant={activeIndex >= 0 ? `${listboxId}-option-${activeIndex}` : undefined}
            autocomplete="off"
            onfocus={handleFocus}
            oninput={handleInput}
            onkeydown={handleKeyDown}
          />
        </div>
        {#if clearable && !disabled && !readOnly}
          <span class="autocomplete-clear">
            <button type="button" class="autocomplete-clear-btn" aria-label="Clear input"
              onmousedown={(e) => { e.preventDefault(); e.stopPropagation() }}
              onclick={(e) => { e.stopPropagation(); clearInput() }}
            >
              <svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d={xIcon} />
              </svg>
            </button>
          </span>
        {/if}
        {#if !readOnly}
          <button
            type="button"
            class="autocomplete-icon"
            aria-label="Toggle suggestions"
            aria-haspopup="listbox"
            aria-expanded={isOpen}
            aria-controls={listboxId}
            {disabled}
            onmousedown={(e) => e.preventDefault()}
            onclick={toggleFromButton}
          >
            <svg viewBox="0 0 16 16" fill="currentColor" width="1em" height="1em" aria-hidden="true">
              <path d="M4.22 6.22a.75.75 0 0 1 1.06 0L8 8.94l2.72-2.72a.75.75 0 1 1 1.06 1.06l-3.25 3.25a.75.75 0 0 1-1.06 0L4.22 7.28a.75.75 0 0 1 0-1.06Z" />
            </svg>
          </button>
        {/if}
      </div>
    </div>
    <div
      bind:this={listboxRef}
      id={listboxId}
      class="autocomplete-listbox"
      popover="manual"
      role="listbox"
      tabindex={-1}
      style="position-anchor: {anchorName}"
      onmousedown={handleItemsMousedown}
      onclick={handleItemsClick}
      onkeydown={handleItemsKeydown}
    >
      {#if filteredItems.length > 0}
        <div bind:this={itemsRef} class="autocomplete-items">
          {#each filteredItems as item, index (item.value)}
            <div
              class="autocomplete-item"
              role="option"
              tabindex="-1"
              id="{listboxId}-option-{index}"
              data-index={index}
              data-value={item.value}
              data-disabled={item.disabled ? 'true' : undefined}
              data-selected={selectedValue === item.value ? 'true' : undefined}
              aria-selected={selectedValue === item.value || undefined}
            >
              <span class="autocomplete-item-content">
                {item.label}
                {#if item.description}
                  <span class="autocomplete-item-description">{item.description}</span>
                {/if}
              </span>
            </div>
          {/each}
        </div>
      {:else}
        <div class="autocomplete-empty">{emptyContent}</div>
      {/if}
    </div>
    {#if errorMessage || description}
      <div class="autocomplete-helper" id={`${fieldId}-helper`}>
        {#if errorMessage}
          <span class="autocomplete-error">{errorMessage}</span>
        {:else if description}
          <span class="autocomplete-description">{description}</span>
        {/if}
      </div>
    {/if}
  </div>
</div>
