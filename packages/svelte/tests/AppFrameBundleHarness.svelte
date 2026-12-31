<script lang="ts">
  import type {
    AppFrameContractProps,
    BottomNavContractProps,
    PageHeaderContractProps,
  } from '../../core/test-support/app-frame-contracts.js'
  import { AppFrame } from '../src/app-frame.js'
  import { BottomNav } from '../src/bottom-nav.js'
  import { PageHeader } from '../src/page-header.js'

  let {
    mode,
    appFrameInitial,
    bottomNavInitial,
    pageHeaderInitial,
  }: {
    mode: 'app-frame' | 'bottom-nav' | 'page-header'
    appFrameInitial?: AppFrameContractProps
    bottomNavInitial?: BottomNavContractProps
    pageHeaderInitial?: PageHeaderContractProps
  } = $props()

  let appFrameProps = $state<AppFrameContractProps | undefined>(undefined)
  let bottomNavProps = $state<BottomNavContractProps | undefined>(undefined)
  let pageHeaderProps = $state<PageHeaderContractProps | undefined>(undefined)

  $effect.pre(() => {
    if (appFrameProps === undefined && appFrameInitial) appFrameProps = { ...appFrameInitial }
    if (bottomNavProps === undefined && bottomNavInitial) bottomNavProps = { ...bottomNavInitial }
    if (pageHeaderProps === undefined && pageHeaderInitial) pageHeaderProps = { ...pageHeaderInitial }
  })

  export function updateAppFrame(next: Partial<AppFrameContractProps>) {
    appFrameProps = { ...appFrameProps, ...next }
  }
  export function updateBottomNav(next: Partial<BottomNavContractProps>) {
    if (bottomNavProps) bottomNavProps = { ...bottomNavProps, ...next }
  }
  export function updatePageHeader(next: Partial<PageHeaderContractProps>) {
    if (pageHeaderProps) pageHeaderProps = { ...pageHeaderProps, ...next }
  }
</script>

{#if mode === 'app-frame' && appFrameProps}
  <AppFrame {...appFrameProps}>
    {#snippet header()}<span>Portal</span>{/snippet}
    {#snippet sidebar()}<nav><a class="nav-link" href="/courses"><span class="nav-link-label">Courses</span></a></nav>{/snippet}
    <p>Main content</p>
  </AppFrame>
{:else if mode === 'bottom-nav' && bottomNavProps}
  <BottomNav {...bottomNavProps} />
{:else if mode === 'page-header' && pageHeaderProps}
  <PageHeader {...pageHeaderProps} />
{/if}
