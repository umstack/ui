import { createRoot, on } from '@remix-run/component'
import type { Handle } from '@remix-run/component'
import { AccountSwitcher } from '@umstack/remix/account-switcher'
import { AppFrame } from '@umstack/remix/app-frame'
import { BottomNav } from '@umstack/remix/bottom-nav'
import { BreadcrumbItem, Breadcrumbs } from '@umstack/remix/breadcrumbs'
import { HelpPanel } from '@umstack/remix/help-panel'
import { MegaMenu } from '@umstack/remix/mega-menu'
import { NavigationProgress } from '@umstack/remix/navigation-progress'
import { PageHeader } from '@umstack/remix/page-header'
import { reorderTabBarItems, TabBar } from '@umstack/remix/tab-bar'
import { TableOfContents } from '@umstack/remix/table-of-contents'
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

export type RemixAppNavKind =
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

function AppFrameExample(handle: Handle) {
  let folded = false
  let mobileOpen = false
  let active = 'Courses'
  return () => (
    <div style={{ display: 'grid', gap: '0.5rem', inlineSize: '100%' }}>
      <AppFrame
        collapsible
        sidebarCollapsed={folded}
        mobileMenuOpen={mobileOpen}
        onSidebarCollapsedChange={next => { folded = next; void handle.update() }}
        onMobileMenuOpenChange={next => { mobileOpen = next; void handle.update() }}
        header={
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.75rem', inlineSize: '100%', justifyContent: 'space-between' }}>
            <strong>Remix Portal</strong>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
              <button type="button" mix={on('click', () => { folded = !folded; void handle.update() })}>
                {folded ? 'Expand sidebar' : 'Fold sidebar'}
              </button>
              <button type="button" mix={on('click', () => { mobileOpen = !mobileOpen; void handle.update() })}>
                {mobileOpen ? 'Close phone menu' : 'Open phone menu'}
              </button>
            </div>
          </div>
        }
        sidebar={
          <nav aria-label="Remix frame menu" style={{ display: 'grid', gap: '0.25rem' }}>
            {['Courses', 'Schedule', 'Grades'].map(section => (
              <a
                key={section}
                href={`#remix-${section.toLowerCase()}`}
                aria-current={active === section ? 'page' : undefined}
                style={{ padding: '0.375rem 0.5rem', borderRadius: '0.375rem', textDecoration: 'none', color: 'inherit', fontWeight: active === section ? 600 : 400 }}
                mix={on('click', event => { event.preventDefault(); active = section; mobileOpen = false; void handle.update() })}
              >
                {section}
              </a>
            ))}
          </nav>
        }
        bottomNav={
          <BottomNav
            position="static"
            label="Remix phone tabs"
            items={sampleBottomNavItems}
            value="courses"
            onSelect={(_val, item, event) => { event?.preventDefault(); active = item.label; void handle.update() }}
          />
        }
      >
        <p style={{ margin: 0 }}>Remix active workspace: <strong>{active}</strong></p>
      </AppFrame>
      <output aria-live="polite">Folded: {String(folded)}; Mobile menu: {String(mobileOpen)}; Page: {active}</output>
    </div>
  )
}

function BottomNavExample(handle: Handle) {
  let value = 'courses'
  return () => (
    <div style={{ display: 'grid', gap: '0.5rem', inlineSize: '100%' }}>
      <BottomNav
        position="static"
        label="Remix phone navigation"
        items={sampleBottomNavItems}
        value={value}
        onSelect={(next, _item, event) => { event?.preventDefault(); value = next; void handle.update() }}
      />
      <output aria-live="polite">Selected tab: {value}</output>
    </div>
  )
}

function TabBarExample(handle: Handle) {
  let items = [...sampleTabBarItems]
  let value = 'overview'
  let count = items.length
  return () => (
    <div style={{ display: 'grid', gap: '0.5rem', inlineSize: '100%' }}>
      <TabBar
        label="Remix course tabs"
        items={items}
        value={value}
        addable
        reorderable
        maxVisible={4}
        onSelect={next => { value = next; void handle.update() }}
        onClose={closed => {
          items = items.filter(t => t.value !== closed)
          if (value === closed) value = items[0]?.value ?? ''
          void handle.update()
        }}
        onAdd={() => {
          count += 1
          const next = { value: `tab-${count}`, label: `Module ${count}`, closable: true }
          items = [...items, next]
          value = next.value
          void handle.update()
        }}
        onReorder={event => { items = reorderTabBarItems(items, event.fromIndex, event.toIndex); void handle.update() }}
      />
      <output aria-live="polite">Active: {value} ({items.length} tabs)</output>
    </div>
  )
}

function TocExample(handle: Handle) {
  let active = sampleTocItems[0]!.id
  return () => (
    <div style={{ display: 'grid', gap: '0.5rem', maxInlineSize: '20rem' }}>
      <TableOfContents
        title="On this page"
        label="Remix table of contents"
        items={sampleTocItems}
        activeId={active}
        onActiveChange={next => { active = next; void handle.update() }}
      />
      <output aria-live="polite">Current section: {active}</output>
    </div>
  )
}

function PageHeaderExample(handle: Handle) {
  let tab = 'overview'
  return () => (
    <div style={{ display: 'grid', gap: '0.5rem', inlineSize: '100%' }}>
      <PageHeader
        title="Algorithms & Data Structures"
        subtitle="Fall 2026 syllabus, modules, and student progress."
        breadcrumbs={sampleBreadcrumbTrail}
        actions={<button type="button">Publish course</button>}
        tabs={samplePageHeaderTabs}
        activeTab={tab}
        onTabSelect={(next, _item, event) => { event.preventDefault(); tab = next; void handle.update() }}
      />
      <output aria-live="polite">Active tab: {tab}</output>
    </div>
  )
}

function AccountSwitcherExample(handle: Handle) {
  let value = 'knu'
  let lastAction = 'None'
  return () => (
    <div style={{ display: 'grid', gap: '0.5rem', maxInlineSize: '20rem' }}>
      <AccountSwitcher
        items={sampleAccounts}
        actions={sampleAccountActions}
        value={value}
        searchable
        onSelect={(next, _item, event) => { event?.preventDefault(); value = next; void handle.update() }}
        onAction={(action, _entry, event) => { event?.preventDefault(); lastAction = action; void handle.update() }}
      />
      <output aria-live="polite">Workspace: {value}; Last action: {lastAction}</output>
    </div>
  )
}

function NavigationProgressExample(handle: Handle) {
  let active = false
  let value: number | undefined = 65
  return () => (
    <div style={{ display: 'grid', gap: '0.5rem', inlineSize: '100%' }}>
      <NavigationProgress position="static" useNavigationApi={false} active={active} value={value} delay={0} />
      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
        <button type="button" mix={on('click', () => { active = true; value = undefined; void handle.update() })}>Start loading</button>
        <button type="button" mix={on('click', () => { active = false; value = 100; void handle.update() })}>Finish</button>
        <button type="button" mix={on('click', () => { active = false; value = 40; void handle.update() })}>Set 40%</button>
      </div>
      <output aria-live="polite">Active: {String(active)}; Value: {value ?? 'trickle'}</output>
    </div>
  )
}

function MegaMenuExample(handle: Handle) {
  let openValue: string | null = null
  let lastHref = 'None'
  return () => (
    <div style={{ display: 'grid', gap: '0.5rem', inlineSize: '100%' }}>
      <MegaMenu
        label="Remix university navigation"
        items={sampleMegaMenuItems}
        openValue={openValue}
        onOpenValueChange={next => { openValue = next; void handle.update() }}
        onNavigate={(href, event) => { event.preventDefault(); lastHref = href; void handle.update() }}
      />
      <output aria-live="polite">Open panel: {openValue ?? 'none'}; Last link: {lastHref}</output>
    </div>
  )
}

function HelpPanelExample(handle: Handle) {
  let pageKey = '/courses/algorithms'
  let open = true
  return () => (
    <div style={{ display: 'grid', gap: '0.5rem', inlineSize: '100%', maxInlineSize: '26rem' }}>
      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
        <button type="button" mix={on('click', () => { pageKey = '/courses/algorithms'; open = true; void handle.update() })}>Course page</button>
        <button type="button" mix={on('click', () => { pageKey = '/billing/invoices'; open = true; void handle.update() })}>Billing page</button>
        <button type="button" mix={on('click', () => { pageKey = '/dashboard'; open = true; void handle.update() })}>Dashboard</button>
        <button type="button" mix={on('click', () => { open = !open; void handle.update() })}>{open ? 'Close help' : 'Open help'}</button>
      </div>
      <HelpPanel
        contexts={sampleHelpContexts}
        pageKey={pageKey}
        open={open}
        onOpenChange={next => { open = next; void handle.update() }}
      />
      <output aria-live="polite">Page: {pageKey}; Open: {String(open)}</output>
    </div>
  )
}

function BreadcrumbOverflowExample(handle: Handle) {
  let maxItems = 3
  return () => (
    <div style={{ display: 'grid', gap: '0.5rem', inlineSize: '100%' }}>
      <Breadcrumbs aria-label="Remix: shortened path" maxItems={maxItems}>
        {sampleBreadcrumbTrail.map(crumb => (
          <BreadcrumbItem key={crumb.label} href={crumb.href} isCurrent={crumb.current}>{crumb.label}</BreadcrumbItem>
        ))}
      </Breadcrumbs>
      <div style={{ display: 'flex', gap: '0.5rem' }}>
        <button type="button" mix={on('click', () => { maxItems = maxItems === 3 ? 6 : 3; void handle.update() })}>
          {maxItems === 3 ? 'Show full path' : 'Collapse to 3'}
        </button>
      </div>
    </div>
  )
}

export function mountRemixAppNavigation(container: HTMLElement, kind: RemixAppNavKind): () => void {
  const root = createRoot(container)
  switch (kind) {
    case 'app-frame': root.render(<AppFrameExample />); break
    case 'bottom-nav': root.render(<BottomNavExample />); break
    case 'tab-bar': root.render(<TabBarExample />); break
    case 'table-of-contents': root.render(<TocExample />); break
    case 'page-header': root.render(<PageHeaderExample />); break
    case 'account-switcher': root.render(<AccountSwitcherExample />); break
    case 'navigation-progress': root.render(<NavigationProgressExample />); break
    case 'mega-menu': root.render(<MegaMenuExample />); break
    case 'help-panel': root.render(<HelpPanelExample />); break
    case 'breadcrumb': root.render(<BreadcrumbOverflowExample />); break
  }
  return () => root.dispose()
}
