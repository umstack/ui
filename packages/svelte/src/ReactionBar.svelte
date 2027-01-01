<script lang="ts">
  import { onMount, untrack } from 'svelte'
  import { ReactionBarController, ReactionBarState, type ReactionBarOptions } from '@umstack/core'
  import type { ReactionBarProps } from './reaction-bar.js'
  import { useI18n } from './i18n.svelte.js'
  import '@umstack/core/css/reaction-bar'

  let {
    reactions, defaultReactions, availableReactions, allowAdd, disabled, size, locale,
    labels, i18n: propsI18n, onToggle, onAdd, onReactionsChange, class: className, ...rest
  }: ReactionBarProps = $props()

  const id = $props.id()
  const contextI18n = useI18n()
  const i18n = $derived(propsI18n ?? contextI18n.current)
  const options: ReactionBarOptions = $derived({
    reactions, defaultReactions, availableReactions, allowAdd, disabled, size, locale, labels, i18n,
  })
  const barState = new ReactionBarState(`${id}-reactions`, untrack(() => options))
  let version = $state(0)
  let root: HTMLDivElement
  let controller: ReactionBarController | undefined

  const view = $derived.by(() => {
    version
    barState.sync(options)
    return barState.view
  })

  $effect(() => {
    view
    untrack(() => controller?.update())
  })

  onMount(() => {
    controller = new ReactionBarController(root, barState, {
      handlers: () => ({ onToggle, onAdd, onReactionsChange }),
      render: () => { version++ },
    })
    return () => controller?.dispose()
  })
</script>

<div
  aria-label={view.groupLabel}
  {...rest}
  bind:this={root}
  class={['reaction-bar', className]}
  role="group"
  data-size={view.size}
  data-disabled={view.disabled ? '' : undefined}
>
  {#each view.chips as chip (chip.id)}
    <span class="reaction-chip-wrapper">
      <button
        type="button"
        class="reaction-chip"
        data-reaction-id={chip.id}
        aria-pressed={chip.pressed}
        aria-label={chip.label}
        aria-describedby={chip.people ? chip.tooltipId : undefined}
        disabled={chip.disabled}
      >
        <span class="reaction-chip-emoji" aria-hidden="true">{chip.emoji}</span>
        <span class="reaction-chip-count" aria-hidden="true">{chip.count}</span>
      </button>
      {#if chip.people}
        <span id={chip.tooltipId} role="tooltip" class="reaction-chip-tooltip">{chip.people}</span>
      {/if}
    </span>
  {/each}
  {#if view.canAdd}
    <span class="reaction-bar-add-wrapper">
      <button
        type="button"
        class="reaction-bar-add"
        aria-label={view.addLabel}
        aria-expanded={view.pickerOpen}
        aria-controls={view.pickerId}
        disabled={view.disabled}
      >
        <span aria-hidden="true">+</span>
      </button>
      <span id={view.pickerId} role="group" class="reaction-bar-picker" aria-label={view.pickerLabel} hidden={!view.pickerOpen}>
        {#each view.options as option (option.id)}
          <button
            type="button"
            class="reaction-picker-option"
            data-reaction-id={option.id}
            aria-label={option.label}
            aria-pressed={option.pressed}
            title={option.label}
            disabled={option.disabled}
          >{option.emoji}</button>
        {/each}
      </span>
    </span>
  {/if}
</div>
