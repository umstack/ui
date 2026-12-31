/** @jsxImportSource @solidjs/web */
import { createSignal, For } from 'solid-js'
import { AccountSwitcher } from '@umstack/solid/account-switcher'
import { AppFrame } from '@umstack/solid/app-frame'
import { BottomNav } from '@umstack/solid/bottom-nav'
import { BreadcrumbItem, Breadcrumbs } from '@umstack/solid/breadcrumbs'
import { HelpPanel } from '@umstack/solid/help-panel'
import { MegaMenu } from '@umstack/solid/mega-menu'
import { NavigationProgress } from '@umstack/solid/navigation-progress'
import { PageHeader } from '@umstack/solid/page-header'
import { reorderTabBarItems, TabBar } from '@umstack/solid/tab-bar'
import { TableOfContents } from '@umstack/solid/table-of-contents'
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

export function SolidAppFrameDemo() {
  const [folded, setFolded] = createSignal(false)
  const [mobileOpen, setMobileOpen] = createSignal(false)
  return (
    <div style={{ display: 'grid', gap: '0.5rem', 'inline-size': '100%' }}>
      <AppFrame
        collapsible
        sidebarCollapsed={folded()}
        mobileMenuOpen={mobileOpen()}
        onSidebarCollapsedChange={setFolded}
        onMobileMenuOpenChange={setMobileOpen}
        header={
          <div style={{ display: 'flex', 'justify-content': 'space-between', 'inline-size': '100%', gap: '0.5rem' }}>
            <strong>Solid Portal</strong>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button type="button" onClick={() => setFolded(v => !v)}>{folded() ? 'Expand' : 'Fold'}</button>
              <button type="button" onClick={() => setMobileOpen(v => !v)}>{mobileOpen() ? 'Close menu' : 'Phone menu'}</button>
            </div>
          </div>
        }
        sidebar={<nav aria-label="Solid frame nav"><a href="#solid-courses" onClick={e => e.preventDefault()}>Courses</a></nav>}
      >
        <p style={{ margin: 0 }}>Solid AppFrame workspace content.</p>
      </AppFrame>
      <output aria-live="polite">Folded: {String(folded())}; Mobile menu: {String(mobileOpen())}</output>
    </div>
  )
}

export function SolidBottomNavDemo() {
  const [value, setValue] = createSignal('courses')
  return (
    <div style={{ display: 'grid', gap: '0.5rem', 'max-inline-size': '26rem' }}>
      <BottomNav
        position="static"
        label="Solid phone navigation"
        items={sampleBottomNavItems}
        value={value()}
        onSelect={(next, _item, event) => { event?.preventDefault(); setValue(next) }}
      />
      <output aria-live="polite">Active tab: {value()}</output>
    </div>
  )
}

export function SolidTabBarDemo() {
  const [items, setItems] = createSignal(sampleTabBarItems)
  const [value, setValue] = createSignal('overview')
  const [count, setCount] = createSignal(sampleTabBarItems.length)
  return (
    <div style={{ display: 'grid', gap: '0.5rem', 'inline-size': '100%' }}>
      <TabBar
        label="Solid course tabs"
        items={items()}
        value={value()}
        addable
        reorderable
        maxVisible={4}
        onSelect={setValue}
        onClose={closed => {
          const next = items().filter(t => t.value !== closed)
          setItems(next)
          if (value() === closed) setValue(next[0]?.value ?? '')
        }}
        onAdd={() => {
          const id = count() + 1
          setCount(id)
          const added = { value: `tab-${id}`, label: `Module ${id}`, closable: true }
          setItems(prev => [...prev, added])
          setValue(added.value)
        }}
        onReorder={event => setItems(prev => reorderTabBarItems(prev, event.fromIndex, event.toIndex))}
      />
      <output aria-live="polite">Active: {value()} ({items().length} tabs)</output>
    </div>
  )
}

export function SolidTableOfContentsDemo() {
  const [active, setActive] = createSignal(sampleTocItems[0]!.id)
  return (
    <div style={{ display: 'grid', gap: '0.5rem', 'max-inline-size': '18rem' }}>
      <TableOfContents title="On this page" label="Solid contents" items={sampleTocItems} activeId={active()} onActiveChange={setActive} />
      <output aria-live="polite">Current section: {active()}</output>
    </div>
  )
}

export function SolidPageHeaderDemo() {
  const [tab, setTab] = createSignal('overview')
  return (
    <div style={{ display: 'grid', gap: '0.5rem', 'inline-size': '100%' }}>
      <PageHeader
        title="Algorithms & Data Structures"
        subtitle="Solid page header with breadcrumbs, actions, and link tabs."
        breadcrumbs={sampleBreadcrumbTrail}
        actions={<button type="button">Publish</button>}
        tabs={samplePageHeaderTabs}
        activeTab={tab()}
        onTabSelect={(next, _item, event) => { event.preventDefault(); setTab(next) }}
      />
      <output aria-live="polite">Active tab: {tab()}</output>
    </div>
  )
}

export function SolidAccountSwitcherDemo() {
  const [value, setValue] = createSignal('knu')
  const [action, setAction] = createSignal('None')
  return (
    <div style={{ display: 'grid', gap: '0.5rem', 'max-inline-size': '20rem' }}>
      <AccountSwitcher
        items={sampleAccounts}
        actions={sampleAccountActions}
        value={value()}
        searchable
        onSelect={(next, _item, event) => { event?.preventDefault(); setValue(next) }}
        onAction={(next, _act, event) => { event?.preventDefault(); setAction(next) }}
      />
      <output aria-live="polite">Workspace: {value()}; Action: {action()}</output>
    </div>
  )
}

export function SolidNavigationProgressDemo() {
  const [active, setActive] = createSignal(false)
  const [value, setValue] = createSignal<number | undefined>(60)
  return (
    <div style={{ display: 'grid', gap: '0.5rem', 'inline-size': '100%' }}>
      <NavigationProgress position="static" useNavigationApi={false} active={active()} value={value()} delay={0} />
      <div style={{ display: 'flex', gap: '0.5rem' }}>
        <button type="button" onClick={() => { setValue(undefined); setActive(true) }}>Start</button>
        <button type="button" onClick={() => { setActive(false); setValue(100) }}>Done</button>
      </div>
      <output aria-live="polite">Active: {String(active())}; Value: {value() ?? 'trickle'}</output>
    </div>
  )
}

export function SolidMegaMenuDemo() {
  const [openValue, setOpenValue] = createSignal<string | null>(null)
  const [href, setHref] = createSignal('None')
  return (
    <div style={{ display: 'grid', gap: '0.5rem', 'inline-size': '100%' }}>
      <MegaMenu
        label="Solid site navigation"
        items={sampleMegaMenuItems}
        openValue={openValue()}
        onOpenValueChange={setOpenValue}
        onNavigate={(next, event) => { event.preventDefault(); setHref(next) }}
      />
      <output aria-live="polite">Open: {openValue() ?? 'none'}; Link: {href()}</output>
    </div>
  )
}

export function SolidHelpPanelDemo() {
  const [pageKey, setPageKey] = createSignal('/courses/algorithms')
  const [open, setOpen] = createSignal(true)
  return (
    <div style={{ display: 'grid', gap: '0.5rem', 'max-inline-size': '26rem' }}>
      <div style={{ display: 'flex', gap: '0.5rem', 'flex-wrap': 'wrap' }}>
        <button type="button" onClick={() => { setPageKey('/courses/algorithms'); setOpen(true) }}>Course</button>
        <button type="button" onClick={() => { setPageKey('/billing/invoices'); setOpen(true) }}>Billing</button>
        <button type="button" onClick={() => setOpen(v => !v)}>{open() ? 'Hide' : 'Show'}</button>
      </div>
      <HelpPanel contexts={sampleHelpContexts} pageKey={pageKey()} open={open()} onOpenChange={setOpen} />
      <output aria-live="polite">Page: {pageKey()}; Open: {String(open())}</output>
    </div>
  )
}

export function SolidBreadcrumbOverflowDemo() {
  const [maxItems, setMaxItems] = createSignal(3)
  return (
    <div style={{ display: 'grid', gap: '0.5rem' }}>
      <Breadcrumbs maxItems={maxItems()}>
        <For each={sampleBreadcrumbTrail}>{crumb => (
          <BreadcrumbItem href={crumb.href} isCurrent={crumb.current}>{crumb.label}</BreadcrumbItem>
        )}</For>
      </Breadcrumbs>
      <button type="button" style={{ 'justify-self': 'start' }} onClick={() => setMaxItems(n => n === 3 ? 6 : 3)}>
        {maxItems() === 3 ? 'Show all' : 'Collapse to 3'}
      </button>
    </div>
  )
}
