<script lang="ts">
  import type { CarouselSlideProps } from './carousel.js'
  import '@umstack/core/css/carousel'

  let { label, class: className, children, ...rest }: CarouselSlideProps = $props()
</script>

<div {...rest} class={['carousel-slide', className]} role="group" data-label={label}>{@render children?.()}</div>
