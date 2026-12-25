<script lang="ts">
  import { onMount, untrack } from 'svelte'
  import { cls, TransferListController, TransferListState } from '@umstack/core'
  import type { TransferListActionView, TransferListOptions, TransferListPanel } from '@umstack/core'
  import type { TransferListProps } from './transfer-list.js'
  import { useI18n } from './i18n.svelte.js'
  import '@umstack/core/css/transfer-list'

  let {
    items,
    value,
    defaultValue,
    reorderable,
    searchable,
    labels,
    locale,
    i18n: propsI18n,
    required,
    disabled,
    readOnly,
    label,
    description,
    errorMessage,
    validationBehavior,
    name,
    onValueChange,
    class: className,
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledby,
    'aria-describedby': ariaDescribedby,
    ...rest
  }: TransferListProps = $props()

  const componentId = $props.id()
  const id = `${componentId}-transfer-list`
  let root: HTMLDivElement
  const contextI18n = useI18n(() => root)
  const resolvedI18n = $derived(propsI18n ?? contextI18n.current)
  function fieldOptions(): TransferListOptions {
    return {
      items,
      value,
      defaultValue,
      reorderable,
      searchable,
      labels,
      locale: locale ?? resolvedI18n.locale,
      i18n: resolvedI18n,
      required,
      disabled,
      readOnly,
      label,
      description,
      errorMessage,
      validationBehavior,
      ariaLabel: ariaLabel ?? undefined,
      ariaLabelledby: ariaLabelledby ?? undefined,
      ariaDescribedby: ariaDescribedby ?? undefined,
    }
  }

  const fieldState = new TransferListState(id, untrack(fieldOptions))
  let version = $state(0)
  let controller: TransferListController | undefined

  const view = $derived.by(() => {
    version
    fieldState.sync(fieldOptions())
    return fieldState.view
  })

  $effect(() => {
    view
    name
    untrack(() => controller?.update())
  })

  onMount(() => {
    controller = new TransferListController(root, fieldState, {
      name: () => name,
      onValueChange: (next) => onValueChange?.(next),
      render: () => { version++ },
    })
    return () => controller?.dispose()
  })
</script>

{#snippet buttons(actions: TransferListActionView[])}
  {#each actions as item (item.action)}
    <button
      type="button"
      class="transfer-list-button"
      data-transfer-action={item.action}
      aria-label={item.label}
      title={item.label}
      aria-disabled={item.inactive ? 'true' : undefined}
      disabled={view.locked}
    ></button>
  {/each}
{/snippet}

<!-- Inputs have no bound value: the controller owns their live state. -->
{#snippet list(panel: TransferListPanel)}
  {const chosen = $derived(panel.side === 'chosen')}
  <div class="transfer-list-panel" data-side={panel.side}>
    <div class="transfer-list-header">
      <span id={panel.titleId} class="transfer-list-title">{panel.title}</span>
      <span id={panel.countId} class="transfer-list-count">{panel.count}</span>
    </div>
    {#if view.searchable}
      <input
        type="search"
        class="transfer-list-search"
        aria-label={panel.searchLabel}
        placeholder={panel.searchText}
        autocomplete="off"
        {disabled}
      />
    {/if}
    <label class="transfer-list-select-all">
      <input type="checkbox" class="transfer-list-select-all-input" aria-label={panel.selectAllLabel} disabled={view.locked} />
      <span>{panel.selectAllText}</span>
    </label>
    <ul
      id={panel.listId}
      class="transfer-list-items"
      role="listbox"
      aria-multiselectable="true"
      aria-labelledby={panel.titleId}
      aria-describedby={panel.describedBy}
      aria-activedescendant={panel.activeId}
      aria-keyshortcuts={panel.keyShortcuts}
      aria-disabled={disabled ? 'true' : undefined}
      aria-readonly={readOnly ? 'true' : undefined}
      aria-required={chosen && required ? 'true' : undefined}
      aria-invalid={chosen && view.error ? 'true' : undefined}
      tabindex={panel.tabIndex}
      hidden={!panel.rows.length}
    >
      {#each panel.rows as row (row.value)}
        <li
          id={row.id}
          class="transfer-list-item"
          role="option"
          aria-selected={row.selected}
          aria-disabled={row.disabled ? 'true' : undefined}
          data-value={row.value}
          data-selected={row.selected ? 'true' : undefined}
          data-disabled={row.disabled ? 'true' : undefined}
          data-active={row.active ? 'true' : undefined}
        >
          <span class="transfer-list-mark" aria-hidden="true"></span>
          <span class="transfer-list-content">
            {row.label}
            {#if row.description}
              <span class="transfer-list-item-description">{row.description}</span>
            {/if}
          </span>
        </li>
      {/each}
    </ul>
    {#if panel.message}
      <p class="transfer-list-empty">{panel.message}</p>
    {/if}
    {#if chosen && view.orders.length}
      <div class="transfer-list-orders">{@render buttons(view.orders)}</div>
    {/if}
  </div>
{/snippet}

<div
  {...rest}
  bind:this={root}
  class={cls('transfer-list', className as string | undefined)}
  role="group"
  aria-label={view.groupLabel}
  aria-labelledby={view.groupLabelledby}
  aria-describedby={view.describedBy}
  data-disabled={disabled ? 'true' : undefined}
  data-readonly={readOnly ? 'true' : undefined}
  data-required={required ? 'true' : undefined}
  data-invalid={view.error ? 'true' : undefined}
>
  {#if label}
    <span id={`${id}-label`} class="transfer-list-label">{label}</span>
  {/if}
  {#if description}
    <p id={`${id}-description`} class="transfer-list-description">{description}</p>
  {/if}
  <div class="transfer-list-layout">
    {@render list(view.available)}
    <div class="transfer-list-moves">{@render buttons(view.moves)}</div>
    {@render list(view.chosen)}
  </div>
  <span class="transfer-list-values" hidden></span>
  <p id={`${id}-error`} class="transfer-list-error" aria-live="polite">{view.error}</p>
</div>
