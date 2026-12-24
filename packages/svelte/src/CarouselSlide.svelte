<script lang="ts">
  import type { CarouselSlideProps } from './carousel.js'
  import '@umstack/core/css/carousel'

  let { label, thumbnail, class: className, children, ...rest }: CarouselSlideProps = $props()
</script>

<div {...rest} class={['carousel-slide', className]} role="group" data-label={label} data-thumbnail={thumbnail}>{@render children?.()}</div>
