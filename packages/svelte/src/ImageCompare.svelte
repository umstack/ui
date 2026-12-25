<script lang="ts">
  import { onMount, untrack } from 'svelte'
  import { ImageCompareController, imageCompareView } from '@umstack/core'
  import type { ImageCompareOptions } from '@umstack/core'
  import type { ImageCompareProps } from './image-compare.js'
  import { useI18n } from './i18n.svelte.js'
  import '@umstack/core/css/image-compare'

  let {
    beforeSrc, beforeAlt, afterSrc, afterAlt, beforeLabel, afterLabel, label, position, defaultPosition, step,
    orientation, disabled, readOnly, name, onPositionChange, labels, i18n, class: className, ...rest
  }: ImageCompareProps = $props()

  let root: HTMLElement | undefined = $state()
  const contextI18n = useI18n(() => root)
  let controller: ImageCompareController | undefined
  const options: ImageCompareOptions = $derived({
    beforeSrc, beforeAlt, afterSrc, afterAlt, beforeLabel, afterLabel, label, position, defaultPosition, step,
    orientation, disabled, readOnly, name, onPositionChange, labels,
    i18n: i18n ?? contextI18n.current,
  })
  const view = $derived(imageCompareView(options))
  // The first render only, also on the server. After that the controller owns everything inside the root.
  const initial = untrack(() => ({ ...view, name, disabled, readOnly }))

  onMount(() => {
    controller = new ImageCompareController(root!, () => options)
    controller.connect()
    return () => controller?.disconnect()
  })
  $effect(() => {
    options
    untrack(() => controller?.sync())
  })
</script>

<section
  aria-label={view.label}
  data-orientation={view.orientation}
  data-disabled={disabled ? 'true' : undefined}
  data-readonly={readOnly ? 'true' : undefined}
  {...rest}
  bind:this={root}
  class={['image-compare', className]}
>
  <div class="image-compare-stage" style:--image-compare-position={`${initial.position}%`}>
    <img class="image-compare-after" src={initial.after.src} alt={initial.after.alt} />
    <div class="image-compare-before-layer">
      <img class="image-compare-before" src={initial.before.src} alt={initial.before.alt} />
    </div>
    {#if initial.before.badge}<span class="image-compare-badge image-compare-badge-before" aria-hidden="true">{initial.before.badge}</span>{/if}
    {#if initial.after.badge}<span class="image-compare-badge image-compare-badge-after" aria-hidden="true">{initial.after.badge}</span>{/if}
    <div class="image-compare-divider" aria-hidden="true"><span class="image-compare-handle"></span></div>
    <input
      class="image-compare-range"
      type="range"
      min="0"
      max="100"
      step={initial.step}
      value={initial.position}
      name={initial.name}
      disabled={initial.disabled}
      aria-readonly={initial.readOnly ? 'true' : undefined}
      aria-orientation={initial.orientation}
      aria-label={initial.sliderLabel}
      aria-valuetext={initial.valueText}
    />
  </div>
</section>
