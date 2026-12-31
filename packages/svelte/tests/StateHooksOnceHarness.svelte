<script lang="ts">
  import { useInViewport } from '../src/hooks.js'

  let version = $state(1)
  const seen = useInViewport(undefined, { once: true })
</script>

{#key version}
  <div data-version={version} {@attach seen.attach}>Box</div>
{/key}
<button type="button" onclick={() => { version += 1 }}>Replace</button>
<output>{String($seen.inView)}</output>
