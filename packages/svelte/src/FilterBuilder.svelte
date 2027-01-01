<script lang="ts">
  import { onMount, untrack } from 'svelte'
  import { cls, FilterBuilderController, FilterBuilderState } from '@umstack/core'
  import type { FilterBuilderOptions } from '@umstack/core'
  import type { FilterBuilderProps } from './filter-builder.js'
  import { useI18n } from './i18n.svelte.js'
  import '@umstack/core/css/filter-builder'

  let {
    fields, value, defaultValue, maxDepth, allowGroups = true,
    required, disabled, readOnly, label, description, errorMessage,
    validationBehavior, labels, i18n: propsI18n, name, onValueChange, class: className,
    'aria-label': ariaLabel, 'aria-labelledby': ariaLabelledby, 'aria-describedby': ariaDescribedby,
  }: FilterBuilderProps = $props()

  const componentId = $props.id()
  const id = `${componentId}-filter-builder`
  const contextI18n = useI18n()
  const i18n = $derived(propsI18n ?? contextI18n.current)
  const options = $derived<FilterBuilderOptions>({
    fields, value, defaultValue, maxDepth, allowGroups,
    required, disabled, readOnly, label, description, errorMessage,
    validationBehavior, labels, i18n, ariaLabel: ariaLabel ?? undefined, ariaLabelledby: ariaLabelledby ?? undefined,
    ariaDescribedby: ariaDescribedby ?? undefined,
  })

  const fieldState = new FilterBuilderState(id, untrack(() => options))
  let version = $state(0)
  let root: HTMLDivElement | undefined = $state()
  let controller: FilterBuilderController | undefined

  const view = $derived.by(() => {
    version
    fieldState.sync(options)
    return fieldState.view
  })

  $effect(() => {
    view
    untrack(() => controller?.sync())
  })

  onMount(() => {
    controller = new FilterBuilderController(root!, fieldState, {
      onValueChange: group => onValueChange?.(group),
      render: () => { version++ },
    })
    controller.connect()
    return () => {
      controller?.disconnect()
      controller = undefined
    }
  })
</script>

<div
  bind:this={root}
  class={cls('filter-builder', className as string | undefined)}
  role="group"
  aria-label={view.groupLabel}
  aria-labelledby={view.groupLabelledby}
  aria-describedby={view.describedBy}
  data-disabled={disabled ? 'true' : undefined}
  data-required={required ? 'true' : undefined}
  data-invalid={view.error ? 'true' : undefined}
>
  {#if label}
    <span id={`${id}-label`} class="filter-builder-label">{label}</span>
  {/if}
  <div class="filter-builder-body"></div>
  <input
    type="text"
    class="filter-builder-value"
    {name}
    value={view.serialized}
    {disabled}
    required={view.behavior === 'native' && required}
    tabindex={-1}
    aria-hidden="true"
    autocomplete="off"
  />
  {#if description}
    <p id={`${id}-description`} class="filter-builder-description">{description}</p>
  {/if}
  <p id={`${id}-error`} class="filter-builder-error" aria-live="polite" hidden={!view.error}>{view.error}</p>
  <p class="filter-builder-status" role="status">{view.status}</p>
</div>
