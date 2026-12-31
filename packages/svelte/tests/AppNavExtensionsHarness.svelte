<script lang="ts">
  import type { BreadcrumbsCollapseContractProps, SidebarNavCollapseProps } from '../../core/test-support/app-nav-extensions-contract.js'
  import { BreadcrumbItem, Breadcrumbs } from '../src/breadcrumbs.js'
  import { SidebarNav } from '../src/sidebar-nav.js'

  let {
    mode,
    sidebarInitial,
    breadcrumbsInitial,
  }: {
    mode: 'sidebar' | 'breadcrumbs'
    sidebarInitial?: SidebarNavCollapseProps
    breadcrumbsInitial?: BreadcrumbsCollapseContractProps
  } = $props()

  let sidebarProps = $state<SidebarNavCollapseProps | undefined>(undefined)
  let breadcrumbsProps = $state<BreadcrumbsCollapseContractProps | undefined>(undefined)

  $effect.pre(() => {
    if (sidebarProps === undefined && sidebarInitial) sidebarProps = { ...sidebarInitial }
    if (breadcrumbsProps === undefined && breadcrumbsInitial) breadcrumbsProps = { ...breadcrumbsInitial }
  })

  export function updateSidebar(next: SidebarNavCollapseProps) {
    sidebarProps = { ...next }
  }
  export function updateBreadcrumbs(next: BreadcrumbsCollapseContractProps) {
    breadcrumbsProps = { ...next }
  }
</script>

{#if mode === 'sidebar' && sidebarProps}
  <SidebarNav {...sidebarProps}>
    <a class="nav-link" href="/courses"><span class="nav-link-label">Courses</span></a>
  </SidebarNav>
{:else if mode === 'breadcrumbs' && breadcrumbsProps}
  <Breadcrumbs {...breadcrumbsProps}>
    <BreadcrumbItem href="/university">University</BreadcrumbItem>
    <BreadcrumbItem href="/university/faculty">Faculty</BreadcrumbItem>
    <BreadcrumbItem href="/university/faculty/dept">Department</BreadcrumbItem>
    <BreadcrumbItem href="/university/faculty/dept/courses">Courses</BreadcrumbItem>
    <BreadcrumbItem isCurrent>Algorithms</BreadcrumbItem>
  </Breadcrumbs>
{/if}
