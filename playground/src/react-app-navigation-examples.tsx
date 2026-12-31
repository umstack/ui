/** @jsxImportSource react */
import { useState } from 'react'
import { AccountSwitcher } from '@umstack/react/account-switcher'
import { AppFrame } from '@umstack/react/app-frame'
import { BottomNav } from '@umstack/react/bottom-nav'
import { BreadcrumbItem, Breadcrumbs } from '@umstack/react/breadcrumbs'
import { HelpPanel } from '@umstack/react/help-panel'
import { MegaMenu } from '@umstack/react/mega-menu'
import { NavigationProgress } from '@umstack/react/navigation-progress'
import { PageHeader } from '@umstack/react/page-header'
import { reorderTabBarItems, TabBar } from '@umstack/react/tab-bar'
import { TableOfContents } from '@umstack/react/table-of-contents'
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

export function ReactAppFrameDemo() {
  const [folded, setFolded] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  return (
    <div style={{ display: 'grid', gap: '0.5rem', inlineSize: '100%' }}>
      <AppFrame
        collapsible
        sidebarCollapsed={folded}
        mobileMenuOpen={mobileOpen}
        onSidebarCollapsedChange={setFolded}
        onMobileMenuOpenChange={setMobileOpen}
        header={
          <div style={{ display: 'flex', justifyContent: 'space-between', inlineSize: '100%', gap: '0.5rem' }}>
            <strong>React Portal</strong>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button type="button" onClick={() => setFolded(v => !v)}>{folded ? 'Expand' : 'Fold'}</button>
              <button type="button" onClick={() => setMobileOpen(v => !v)}>{mobileOpen ? 'Close menu' : 'Phone menu'}</button>
            </div>
          </div>
        }
        sidebar={<nav aria-label="React frame nav"><a href="#react-courses" onClick={e => e.preventDefault()}>Courses</a></nav>}
      >
        <p style={{ margin: 0 }}>React AppFrame workspace content.</p>
      </AppFrame>
      <output aria-live="polite">Folded: {String(folded)}; Mobile menu: {String(mobileOpen)}</output>
    </div>
  )
}

export function ReactBottomNavDemo() {
  const [value, setValue] = useState('courses')
  return (
    <div style={{ display: 'grid', gap: '0.5rem', maxInlineSize: '26rem' }}>
      <BottomNav
        position="static"
        label="React phone navigation"
        items={sampleBottomNavItems}
        value={value}
        onSelect={(next, _item, event) => { event?.preventDefault(); setValue(next) }}
      />
      <output aria-live="polite">Active tab: {value}</output>
    </div>
  )
}

export function ReactTabBarDemo() {
  const [items, setItems] = useState(sampleTabBarItems)
  const [value, setValue] = useState('overview')
  const [count, setCount] = useState(sampleTabBarItems.length)
  return (
    <div style={{ display: 'grid', gap: '0.5rem', inlineSize: '100%' }}>
      <TabBar
        label="React course tabs"
        items={items}
        value={value}
        addable
        reorderable
        maxVisible={4}
        onSelect={setValue}
        onClose={closed => {
          const next = items.filter(t => t.value !== closed)
          setItems(next)
          if (value === closed) setValue(next[0]?.value ?? '')
        }}
        onAdd={() => {
          const id = count + 1
          setCount(id)
          const added = { value: `tab-${id}`, label: `Module ${id}`, closable: true }
          setItems(prev => [...prev, added])
          setValue(added.value)
        }}
        onReorder={event => setItems(prev => reorderTabBarItems(prev, event.fromIndex, event.toIndex))}
      />
      <output aria-live="polite">Active: {value} ({items.length} tabs)</output>
    </div>
  )
}

export function ReactTableOfContentsDemo() {
  const [active, setActive] = useState(sampleTocItems[0]!.id)
  return (
    <div style={{ display: 'grid', gap: '0.5rem', maxInlineSize: '18rem' }}>
      <TableOfContents title="On this page" label="React contents" items={sampleTocItems} activeId={active} onActiveChange={setActive} />
      <output aria-live="polite">Current section: {active}</output>
    </div>
  )
}

export function ReactPageHeaderDemo() {
  const [tab, setTab] = useState('overview')
  return (
    <div style={{ display: 'grid', gap: '0.5rem', inlineSize: '100%' }}>
      <PageHeader
        title="Algorithms & Data Structures"
        subtitle="React page header with breadcrumbs, actions, and link tabs."
        breadcrumbs={sampleBreadcrumbTrail}
        actions={<button type="button">Publish</button>}
        tabs={samplePageHeaderTabs}
        activeTab={tab}
        onTabSelect={(next, _item, event) => { event.preventDefault(); setTab(next) }}
      />
      <output aria-live="polite">Active tab: {tab}</output>
    </div>
  )
}

export function ReactAccountSwitcherDemo() {
  const [value, setValue] = useState('knu')
  const [action, setAction] = useState('None')
  return (
    <div style={{ display: 'grid', gap: '0.5rem', maxInlineSize: '20rem' }}>
      <AccountSwitcher
        items={sampleAccounts}
        actions={sampleAccountActions}
        value={value}
        searchable
        onSelect={(next, _item, event) => { event?.preventDefault(); setValue(next) }}
        onAction={(next, _act, event) => { event?.preventDefault(); setAction(next) }}
      />
      <output aria-live="polite">Workspace: {value}; Action: {action}</output>
    </div>
  )
}

export function ReactNavigationProgressDemo() {
  const [active, setActive] = useState(false)
  const [value, setValue] = useState<number | undefined>(60)
  return (
    <div style={{ display: 'grid', gap: '0.5rem', inlineSize: '100%' }}>
      <NavigationProgress position="static" useNavigationApi={false} active={active} value={value} delay={0} />
      <div style={{ display: 'flex', gap: '0.5rem' }}>
        <button type="button" onClick={() => { setValue(undefined); setActive(true) }}>Start</button>
        <button type="button" onClick={() => { setActive(false); setValue(100) }}>Done</button>
      </div>
      <output aria-live="polite">Active: {String(active)}; Value: {value ?? 'trickle'}</output>
    </div>
  )
}

export function ReactMegaMenuDemo() {
  const [openValue, setOpenValue] = useState<string | null>(null)
  const [href, setHref] = useState('None')
  return (
    <div style={{ display: 'grid', gap: '0.5rem', inlineSize: '100%' }}>
      <MegaMenu
        label="React site navigation"
        items={sampleMegaMenuItems}
        openValue={openValue}
        onOpenValueChange={setOpenValue}
        onNavigate={(next, event) => { event.preventDefault(); setHref(next) }}
      />
      <output aria-live="polite">Open: {openValue ?? 'none'}; Link: {href}</output>
    </div>
  )
}

export function ReactHelpPanelDemo() {
  const [pageKey, setPageKey] = useState('/courses/algorithms')
  const [open, setOpen] = useState(true)
  return (
    <div style={{ display: 'grid', gap: '0.5rem', maxInlineSize: '26rem' }}>
      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
        <button type="button" onClick={() => { setPageKey('/courses/algorithms'); setOpen(true) }}>Course</button>
        <button type="button" onClick={() => { setPageKey('/billing/invoices'); setOpen(true) }}>Billing</button>
        <button type="button" onClick={() => setOpen(v => !v)}>{open ? 'Hide' : 'Show'}</button>
      </div>
      <HelpPanel contexts={sampleHelpContexts} pageKey={pageKey} open={open} onOpenChange={setOpen} />
      <output aria-live="polite">Page: {pageKey}; Open: {String(open)}</output>
    </div>
  )
}

export function ReactBreadcrumbOverflowDemo() {
  const [maxItems, setMaxItems] = useState(3)
  return (
    <div style={{ display: 'grid', gap: '0.5rem' }}>
      <Breadcrumbs maxItems={maxItems}>
        {sampleBreadcrumbTrail.map(crumb => (
          <BreadcrumbItem key={crumb.label} href={crumb.href} isCurrent={crumb.current}>{crumb.label}</BreadcrumbItem>
        ))}
      </Breadcrumbs>
      <button type="button" style={{ justifySelf: 'start' }} onClick={() => setMaxItems(n => n === 3 ? 6 : 3)}>
        {maxItems === 3 ? 'Show all' : 'Collapse to 3'}
      </button>
    </div>
  )
}
