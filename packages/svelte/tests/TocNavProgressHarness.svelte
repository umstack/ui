<script lang="ts">
  import type { NavProgressContractProps, TocContractProps } from '../../core/test-support/toc-nav-progress-contracts.js'
  import { NavigationProgress } from '../src/navigation-progress.js'
  import { TableOfContents } from '../src/table-of-contents.js'

  let {
    mode,
    tocInitial,
    progressInitial,
  }: {
    mode: 'toc' | 'progress'
    tocInitial?: TocContractProps
    progressInitial?: NavProgressContractProps
  } = $props()

  let tocProps = $state<TocContractProps | undefined>(undefined)
  let progressProps = $state<NavProgressContractProps | undefined>(undefined)

  $effect.pre(() => {
    if (tocProps === undefined && tocInitial) tocProps = { ...tocInitial }
    if (progressProps === undefined && progressInitial) progressProps = { ...progressInitial }
  })

  export function updateToc(next: Partial<TocContractProps>) {
    if (tocProps) tocProps = { ...tocProps, ...next }
  }
  export function updateProgress(next: Partial<NavProgressContractProps>) {
    if (progressProps) progressProps = { ...progressProps, ...next }
  }
</script>

{#if mode === 'toc' && tocProps}
  <TableOfContents {...tocProps} />
{:else if mode === 'progress' && progressProps}
  <NavigationProgress {...progressProps} />
{/if}
