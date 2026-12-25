<script lang="ts">
  import '@umstack/core/css/snap-row'
  import { useI18n } from './i18n.svelte.js'
  import { untrack } from 'svelte'
  import {
    SnapRowController,
    cls,
    snapRowItemLabel,
    snapRowLabels,
    snapRowPositionText,
    snapRowStyle,
  } from '@umstack/core'
  import type { SnapRowProps } from './snap-row.js'

  let {
    label,
    itemWidth,
    gap,
    snapAlign = 'start',
    index,
    defaultIndex = 0,
    hideControls,
    labels,
    onIndexChange,
    children,
    class: className,
    ...rest
  }: SnapRowProps = $props()

  let trackEl: HTMLDivElement | undefined = $state()
  let currentIndex = $state(untrack(() => index ?? defaultIndex))
  let total = $state(0)
  let controller: SnapRowController | undefined

  const i18n = useI18n(() => trackEl)
  const copy = $derived(snapRowLabels(labels, label, i18n.current))
  const activeIndex = $derived(index !== undefined ? index : currentIndex)
  const indices = $derived(Array.from({ length: total }, (_, i) => i))
  const trackStyle = $derived.by(() => {
    const vars = snapRowStyle({ itemWidth, gap })
    const parts: string[] = []
    if (vars['--snap-item-width']) parts.push(`--snap-item-width: ${vars['--snap-item-width']}`)
    if (vars['--snap-gap']) parts.push(`--snap-gap: ${vars['--snap-gap']}`)
    return parts.length ? parts.join('; ') : undefined
  })

  $effect(() => {
    const el = trackEl
    if (!el) return
    // Reading a prop here would start over with every change.
    const next = untrack(() => new SnapRowController({
      getOptions: () => ({
        label,
        itemWidth,
        gap,
        snapAlign,
        index,
        defaultIndex,
        hideControls,
        labels,
        onIndexChange,
      }),
      onUpdate: state => {
        currentIndex = state.index
        total = state.total
      },
    }))
    controller = next
    untrack(() => next.connect(el))
    return () => {
      next.disconnect()
      controller = undefined
    }
  })

  $effect(() => {
    void index
    untrack(() => controller?.syncControlled())
  })
</script>

<section
  {...rest}
  class={cls('snap-row', className as string | undefined)}
  aria-label={copy.label}
>
  <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
  <div
    bind:this={trackEl}
    class="snap-row-track"
    role="group"
    aria-label={copy.label}
    tabindex="0"
    data-snap-align={snapAlign}
    style={trackStyle}
  >
    {@render children?.()}
  </div>
  <div class="snap-row-footer">
    {#if !hideControls}
      <div class="snap-row-controls">
        <button
          type="button"
          class="snap-row-button"
          aria-label={copy.previous}
          aria-disabled={activeIndex <= 0 || total <= 1}
          onclick={() => controller?.step(-1)}
        >
          <span aria-hidden="true" class="um-mirror-rtl">&#8592;</span>
        </button>
        <button
          type="button"
          class="snap-row-button"
          aria-label={copy.next}
          aria-disabled={activeIndex >= total - 1 || total <= 1}
          onclick={() => controller?.step(1)}
        >
          <span aria-hidden="true" class="um-mirror-rtl">&#8594;</span>
        </button>
      </div>
    {/if}
    <div class="snap-row-indicators">
      {#each indices as i (i)}
        <button
          type="button"
          class="snap-row-dot"
          aria-label={snapRowItemLabel(i, total, copy.item)}
          aria-current={i === activeIndex ? 'true' : undefined}
          onclick={() => controller?.goTo(i)}
        ></button>
      {/each}
    </div>
    <output class="snap-row-position" aria-live="polite">
      {snapRowPositionText(activeIndex, total, copy.position)}
    </output>
  </div>
</section>
