<script lang="ts">
  import { AccountSwitcher } from '@umstack/svelte/account-switcher'
  import { AppFrame } from '@umstack/svelte/app-frame'
  import { BottomNav } from '@umstack/svelte/bottom-nav'
  import { BreadcrumbItem, Breadcrumbs } from '@umstack/svelte/breadcrumbs'
  import { HelpPanel } from '@umstack/svelte/help-panel'
  import { MegaMenu } from '@umstack/svelte/mega-menu'
  import { NavigationProgress } from '@umstack/svelte/navigation-progress'
  import { PageHeader } from '@umstack/svelte/page-header'
  import { reorderTabBarItems, TabBar } from '@umstack/svelte/tab-bar'
  import { TableOfContents } from '@umstack/svelte/table-of-contents'
  import {
    sampleAccountActions,
    sampleAccounts,
    sampleBottomNavItems,
    sampleBreadcrumbTrail,
    sampleHelpContexts,
    sampleMegaMenuItems,
    samplePageHeaderTabs,
    sampleTabBarItems,
    sampleTocItems,
  } from './app-navigation-example-data'

  export type SvelteAppNavKind =
    | 'app-frame'
    | 'bottom-nav'
    | 'tab-bar'
    | 'table-of-contents'
    | 'page-header'
    | 'account-switcher'
    | 'navigation-progress'
    | 'mega-menu'
    | 'help-panel'
    | 'breadcrumb'

  let { kind }: { kind: SvelteAppNavKind } = $props()

  let folded = $state(false)
  let mobileOpen = $state(false)
  let bottomVal = $state('courses')
  let tabItems = $state([...sampleTabBarItems])
  let tabVal = $state('overview')
  let tabCount = $state(sampleTabBarItems.length)
  let tocActive = $state(sampleTocItems[0]!.id)
  let headerTab = $state('overview')
  let accountVal = $state('knu')
  let accountAction = $state('None')
  let progressActive = $state(false)
  let progressValue = $state<number | undefined>(60)
  let megaOpen = $state<string | null>(null)
  let megaHref = $state('None')
  let helpPage = $state('/courses/algorithms')
  let helpOpen = $state(true)
  let maxCrumbs = $state(3)
</script>

{#if kind === 'app-frame'}
  <div style="display:grid;gap:0.5rem;inline-size:100%">
    <AppFrame
      collapsible
      sidebarCollapsed={folded}
      mobileMenuOpen={mobileOpen}
      onSidebarCollapsedChange={(v) => { folded = v }}
      onMobileMenuOpenChange={(v) => { mobileOpen = v }}
    >
      {#snippet header()}
        <div style="display:flex;justify-content:space-between;inline-size:100%;gap:0.5rem">
          <strong>Svelte Portal</strong>
          <div style="display:flex;gap:0.5rem">
            <button type="button" onclick={() => { folded = !folded }}>{folded ? 'Expand' : 'Fold'}</button>
            <button type="button" onclick={() => { mobileOpen = !mobileOpen }}>{mobileOpen ? 'Close menu' : 'Phone menu'}</button>
          </div>
        </div>
      {/snippet}
      {#snippet sidebar()}
        <nav aria-label="Svelte frame nav">
          <a href="#svelte-courses" onclick={(e) => e.preventDefault()}>Courses</a>
        </nav>
      {/snippet}
      <p style="margin:0">Svelte AppFrame workspace content.</p>
    </AppFrame>
    <output aria-live="polite">Folded: {String(folded)}; Mobile menu: {String(mobileOpen)}</output>
  </div>
{:else if kind === 'bottom-nav'}
  <div style="display:grid;gap:0.5rem;max-inline-size:26rem">
    <BottomNav
      position="static"
      label="Svelte phone navigation"
      items={sampleBottomNavItems}
      value={bottomVal}
      onSelect={(next, _item, event) => { event?.preventDefault(); bottomVal = next }}
    />
    <output aria-live="polite">Active tab: {bottomVal}</output>
  </div>
{:else if kind === 'tab-bar'}
  <div style="display:grid;gap:0.5rem;inline-size:100%">
    <TabBar
      label="Svelte course tabs"
      items={tabItems}
      value={tabVal}
      addable
      reorderable
      maxVisible={4}
      onSelect={(v) => { tabVal = v }}
      onClose={(closed) => {
        tabItems = tabItems.filter(t => t.value !== closed)
        if (tabVal === closed) tabVal = tabItems[0]?.value ?? ''
      }}
      onAdd={() => {
        tabCount += 1
        const added = { value: `tab-${tabCount}`, label: `Module ${tabCount}`, closable: true }
        tabItems = [...tabItems, added]
        tabVal = added.value
      }}
      onReorder={(event) => { tabItems = reorderTabBarItems(tabItems, event.fromIndex, event.toIndex) }}
    />
    <output aria-live="polite">Active: {tabVal} ({tabItems.length} tabs)</output>
  </div>
{:else if kind === 'table-of-contents'}
  <div style="display:grid;gap:0.5rem;max-inline-size:18rem">
    <TableOfContents title="On this page" label="Svelte contents" items={sampleTocItems} activeId={tocActive} onActiveChange={(id) => { tocActive = id }} />
    <output aria-live="polite">Current section: {tocActive}</output>
  </div>
{:else if kind === 'page-header'}
  <div style="display:grid;gap:0.5rem;inline-size:100%">
    <PageHeader
      title="Algorithms & Data Structures"
      subtitle="Svelte page header with breadcrumbs, actions, and link tabs."
      breadcrumbs={sampleBreadcrumbTrail}
      tabs={samplePageHeaderTabs}
      activeTab={headerTab}
      onTabSelect={(next, _tab, event) => { event.preventDefault(); headerTab = next }}
    >
      {#snippet actions()}
        <button type="button">Publish</button>
      {/snippet}
    </PageHeader>
    <output aria-live="polite">Active tab: {headerTab}</output>
  </div>
{:else if kind === 'account-switcher'}
  <div style="display:grid;gap:0.5rem;max-inline-size:20rem">
    <AccountSwitcher
      items={sampleAccounts}
      actions={sampleAccountActions}
      value={accountVal}
      searchable
      onSelect={(next, _item, event) => { event?.preventDefault(); accountVal = next }}
      onAction={(next, _act, event) => { event?.preventDefault(); accountAction = next }}
    />
    <output aria-live="polite">Workspace: {accountVal}; Action: {accountAction}</output>
  </div>
{:else if kind === 'navigation-progress'}
  <div style="display:grid;gap:0.5rem;inline-size:100%">
    <NavigationProgress position="static" useNavigationApi={false} active={progressActive} value={progressValue} delay={0} />
    <div style="display:flex;gap:0.5rem">
      <button type="button" onclick={() => { progressValue = undefined; progressActive = true }}>Start</button>
      <button type="button" onclick={() => { progressActive = false; progressValue = 100 }}>Done</button>
    </div>
    <output aria-live="polite">Active: {String(progressActive)}; Value: {progressValue ?? 'trickle'}</output>
  </div>
{:else if kind === 'mega-menu'}
  <div style="display:grid;gap:0.5rem;inline-size:100%">
    <MegaMenu
      label="Svelte site navigation"
      items={sampleMegaMenuItems}
      openValue={megaOpen}
      onOpenValueChange={(next) => { megaOpen = next }}
      onNavigate={(next, event) => { event.preventDefault(); megaHref = next }}
    />
    <output aria-live="polite">Open: {megaOpen ?? 'none'}; Link: {megaHref}</output>
  </div>
{:else if kind === 'help-panel'}
  <div style="display:grid;gap:0.5rem;max-inline-size:26rem">
    <div style="display:flex;gap:0.5rem;flex-wrap:wrap">
      <button type="button" onclick={() => { helpPage = '/courses/algorithms'; helpOpen = true }}>Course</button>
      <button type="button" onclick={() => { helpPage = '/billing/invoices'; helpOpen = true }}>Billing</button>
      <button type="button" onclick={() => { helpOpen = !helpOpen }}>{helpOpen ? 'Hide' : 'Show'}</button>
    </div>
    <HelpPanel contexts={sampleHelpContexts} pageKey={helpPage} open={helpOpen} onOpenChange={(v) => { helpOpen = v }} />
    <output aria-live="polite">Page: {helpPage}; Open: {String(helpOpen)}</output>
  </div>
{:else if kind === 'breadcrumb'}
  <div style="display:grid;gap:0.5rem">
    <Breadcrumbs maxItems={maxCrumbs}>
      {#each sampleBreadcrumbTrail as crumb (crumb.label)}
        <BreadcrumbItem href={crumb.href} isCurrent={crumb.current}>{crumb.label}</BreadcrumbItem>
      {/each}
    </Breadcrumbs>
    <button type="button" style="justify-self:start" onclick={() => { maxCrumbs = maxCrumbs === 3 ? 6 : 3 }}>
      {maxCrumbs === 3 ? 'Show all' : 'Collapse to 3'}
    </button>
  </div>
{/if}
