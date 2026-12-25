<script lang="ts">
  import '@umstack/core/css/tree-view'
  import '@umstack/core/css/tree-select'
  import { cls, TreeSelectController, TreeSelectState } from '@umstack/core'
  import type { TreeSelectOptions } from '@umstack/core'
  import { onMount, untrack } from 'svelte'
  import type { TreeSelectProps } from './tree-select.js'
  import { useI18n } from './i18n.svelte.js'

  let {
    items,
    selectionMode,
    independentSelection,
    selectedKeys = $bindable<string[] | undefined>(undefined),
    defaultSelectedKeys,
    valueLabels,
    defaultExpandedKeys,
    disabledKeys,
    loadChildren,
    searchable,
    clearable,
    labels,
    locale,
    i18n: propsI18n,
    required,
    disabled,
    readOnly,
    label,
    placeholder,
    description,
    errorMessage,
    validationBehavior,
    variant = 'flat',
    size = 'md',
    radius,
    fullWidth = true,
    name,
    onSelectionChange,
    class: className,
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledby,
    'aria-describedby': ariaDescribedby,
    ...rest
  }: TreeSelectProps = $props()

  const componentId = $props.id()
  const id = `${componentId}-tree-select`
  let root: HTMLDivElement
  const contextI18n = useI18n(() => root)
  const resolvedI18n = $derived(propsI18n ?? contextI18n.current)
  const readOptions = (): TreeSelectOptions => ({
    items,
    selectionMode,
    independentSelection,
    selectedKeys,
    defaultSelectedKeys,
    valueLabels,
    defaultExpandedKeys,
    disabledKeys,
    loadChildren,
    searchable,
    clearable,
    labels,
    locale: locale ?? resolvedI18n.locale,
    i18n: resolvedI18n,
    required,
    disabled,
    readOnly,
    label,
    placeholder,
    description,
    errorMessage,
    validationBehavior,
    ariaLabel: ariaLabel ?? undefined,
    ariaLabelledby: ariaLabelledby ?? undefined,
    ariaDescribedby: ariaDescribedby ?? undefined,
  })

  // Assigning a bindable prop overrides its missing value, so a reset has to give that up again.
  const hasOwner = untrack(() => selectedKeys !== undefined)
  const field = new TreeSelectState(id, untrack(readOptions))
  let version = $state(0)
  let controller: TreeSelectController | undefined

  // Indexing reads every item, so in-place edits of a reactive list are tracked here, not on each key press.
  const synced = $derived.by(() => {
    field.sync(readOptions())
    return {}
  })
  const view = $derived.by(() => {
    synced
    version
    return field.view
  })

  onMount(() => {
    const abort = new AbortController()
    controller = new TreeSelectController(root, field, {
      onSelectionChange: (keys) => {
        selectedKeys = keys
        onSelectionChange?.(keys)
      },
      render: () => { version++ },
      onReset: () => { if (!hasOwner) selectedKeys = undefined },
    })
    controller.connect(abort.signal)
    controller.paint()
    return () => abort.abort()
  })
  $effect(() => {
    view
    untrack(() => controller?.paint())
  })
</script>

<div
  {...rest}
  bind:this={root}
  class={cls('tree-select', className as string | undefined)}
  data-variant={variant}
  data-size={size}
  data-radius={radius}
  data-full-width={fullWidth ? 'true' : undefined}
  data-disabled={disabled ? 'true' : undefined}
  data-required={required ? 'true' : undefined}
  data-invalid={view.error ? 'true' : undefined}
>
  {#if label}
    <label id={`${id}-label`} for={`${id}-trigger`} class="tree-select-label">{label}</label>
  {/if}
  <div class="tree-select-field">
    <button
      type="button"
      id={`${id}-trigger`}
      class="tree-select-trigger"
      role="combobox"
      aria-haspopup="dialog"
      aria-expanded={view.open}
      aria-controls={`${id}-popover`}
      aria-label={view.ariaLabel}
      aria-labelledby={view.ariaLabelledby}
      aria-describedby={view.describedBy}
      aria-required={required ? 'true' : undefined}
      aria-readonly={readOnly ? 'true' : undefined}
      aria-invalid={view.error ? 'true' : undefined}
      {disabled}
      popovertarget={view.locked ? undefined : `${id}-popover`}
    >
      <span class="tree-select-value" data-empty={view.empty ? 'true' : undefined}>{view.text}</span>
    </button>
    {#if view.showClear}
      <button type="button" class="tree-select-clear" aria-label={view.labels.clear}>×</button>
    {/if}
    <select class="tree-select-native" {name} {disabled} required={view.required} tabindex="-1" aria-hidden="true"></select>
  </div>
  <div
    id={`${id}-popover`}
    class="tree-select-popover"
    popover="auto"
    role="dialog"
    dir={rest.dir ?? (resolvedI18n.hasProvider ? resolvedI18n.direction : undefined)}
    tabindex="-1"
    aria-label={view.ariaLabel}
    aria-labelledby={view.ariaLabelledby}
  >
    {#if searchable}
      <input
        type="search"
        class="tree-select-search"
        autocomplete="off"
        enterkeyhint="search"
        aria-label={view.labels.search}
        placeholder={view.labels.search}
      />
    {/if}
    <div class="tree-view">
      <!-- svelte-ignore a11y_interactive_supports_focus -- the tree items take focus -->
      <div
        class="tree-view-items"
        role="tree"
        aria-label={view.ariaLabel}
        aria-labelledby={view.ariaLabelledby}
        aria-multiselectable={view.multiple || undefined}
        hidden={!view.rows.length}
      >
        {#each view.rows as row (row.key)}
          <!-- svelte-ignore a11y_no_noninteractive_tabindex -- the treeitem role comes from row.attributes -->
          <div
            {...row.attributes}
            class="tree-view-item"
            tabindex={row.kind === 'loading' ? undefined : row.tabIndex}
            style:--tree-view-level={row.level}
          >
            <span {...row.toggleAttributes} class="tree-view-toggle"></span>
            <span class="tree-view-content">
              {row.text}{#if row.kind === 'item' && row.item.description}<span class="tree-view-description">{row.item.description}</span>{/if}
            </span>
          </div>
        {/each}
      </div>
      <div class="tree-view-empty" hidden={!view.open || view.rows.length > 0}>{view.emptyText}</div>
      <span class="tree-view-announcement" role="status">{view.announcement}</span>
      <span class="tree-view-announcement" role="status">{view.searchStatus}</span>
    </div>
  </div>
  {#if description}
    <p id={`${id}-description`} class="tree-select-description">{description}</p>
  {/if}
  <p id={`${id}-error`} class="tree-select-error" aria-live="polite" hidden={!view.error}>{view.error}</p>
</div>
