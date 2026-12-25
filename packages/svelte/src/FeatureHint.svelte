<script lang="ts">
  import '@umstack/core/css/button'
  import '@umstack/core/css/product-tour'
  import { onMount, untrack } from 'svelte'
  import { ProductTourController, ProductTourState, cls, featureHintTour, featureHintView } from '@umstack/core'
  import type { FeatureHintOptions } from '@umstack/core'
  import type { FeatureHintProps } from './product-tour.js'
  import { useI18n } from './i18n.svelte.js'

  const id = $props.id()
  let { open = $bindable(), onOpenChange, class: className, ...rest }: FeatureHintProps = $props()

  const tour = new ProductTourState(`${id}-tour`)
  let version = $state(0)
  let root: HTMLDivElement
  let controller: ProductTourController | undefined
  const contextI18n = useI18n(() => root)
  const resolvedI18n = $derived(rest.i18n ?? contextI18n.current)

  const current = $derived.by(() => {
    version
    const options: FeatureHintOptions = {
      ...rest,
      i18n: resolvedI18n,
      open,
      onOpenChange: next => {
        open = next
        onOpenChange?.(next)
      },
    }
    return { options: featureHintTour(options), view: featureHintView(tour, options) }
  })
  const view = $derived(current.view)

  onMount(() => {
    const lifecycle = new AbortController()
    controller = new ProductTourController(tour, root, () => { version++ }, true)
    controller.connect(lifecycle.signal)
    return () => {
      controller = undefined
      lifecycle.abort()
    }
  })
  // The first commit also belongs here: an update made in onMount would reach this effect before the DOM.
  $effect(() => {
    const { options } = current
    untrack(() => controller?.commit(options))
  })
</script>

<div bind:this={root} class={cls('product-tour', className)} popover="manual" dir={resolvedI18n.hasProvider ? resolvedI18n.direction : undefined} hidden={!view.open} data-disable-animation={rest.disableAnimation ? '' : undefined}>
  <div class="product-tour-card" role="group" aria-labelledby={view.labelledBy} aria-describedby={view.describedBy}>
    <div>
      <div id={view.titleId} class="product-tour-title" hidden={!view.title}>{view.title}</div>
      <div id={view.contentId} class="product-tour-content" hidden={!view.content}>{view.content}</div>
    </div>
    <div class="product-tour-actions">
      <button type="button" class="btn" data-size="sm" data-variant="solid" data-color="primary" data-tour-action="next">{view.nextLabel}</button>
    </div>
  </div>
</div>
