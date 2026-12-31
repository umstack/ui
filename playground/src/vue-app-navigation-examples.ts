import { defineComponent, h, ref } from 'vue'
import { AccountSwitcher } from '@umstack/vue/account-switcher'
import { AppFrame } from '@umstack/vue/app-frame'
import { BottomNav } from '@umstack/vue/bottom-nav'
import { BreadcrumbItem, Breadcrumbs } from '@umstack/vue/breadcrumbs'
import { HelpPanel } from '@umstack/vue/help-panel'
import { MegaMenu } from '@umstack/vue/mega-menu'
import { NavigationProgress } from '@umstack/vue/navigation-progress'
import { PageHeader } from '@umstack/vue/page-header'
import { reorderTabBarItems, TabBar, type TabBarReorderEvent } from '@umstack/vue/tab-bar'
import { TableOfContents } from '@umstack/vue/table-of-contents'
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

export type VueAppNavKind =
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

export const VueAppNavigationDemo = defineComponent({
  props: { kind: { type: String as () => VueAppNavKind, required: true } },
  setup(props) {
    const folded = ref(false)
    const mobileOpen = ref(false)
    const bottomVal = ref('courses')
    const tabItems = ref([...sampleTabBarItems])
    const tabVal = ref('overview')
    let tabCounter = sampleTabBarItems.length
    const tocActive = ref(sampleTocItems[0]!.id)
    const headerTab = ref('overview')
    const accountVal = ref('knu')
    const accountAction = ref('None')
    const progressActive = ref(false)
    const progressValue = ref<number | undefined>(60)
    const megaOpen = ref<string | null>(null)
    const megaHref = ref('None')
    const helpPage = ref('/courses/algorithms')
    const helpOpen = ref(true)
    const maxCrumbs = ref(3)

    return () => {
      switch (props.kind) {
        case 'app-frame':
          return h('div', { style: 'display:grid;gap:0.5rem;inline-size:100%' }, [
            h(AppFrame, {
              collapsible: true,
              sidebarCollapsed: folded.value,
              mobileMenuOpen: mobileOpen.value,
              onSidebarCollapsedChange: (v: boolean) => { folded.value = v },
              onMobileMenuOpenChange: (v: boolean) => { mobileOpen.value = v },
            }, {
              header: () => h('div', { style: 'display:flex;justify-content:space-between;inline-size:100%;gap:0.5rem' }, [
                h('strong', 'Vue Portal'),
                h('div', { style: 'display:flex;gap:0.5rem' }, [
                  h('button', { type: 'button', onClick: () => { folded.value = !folded.value } }, folded.value ? 'Expand' : 'Fold'),
                  h('button', { type: 'button', onClick: () => { mobileOpen.value = !mobileOpen.value } }, mobileOpen.value ? 'Close menu' : 'Phone menu'),
                ]),
              ]),
              sidebar: () => h('nav', { 'aria-label': 'Vue frame nav' }, [
                h('a', { href: '#vue-courses', onClick: (e: MouseEvent) => e.preventDefault() }, 'Courses'),
              ]),
              default: () => h('p', { style: 'margin:0' }, 'Vue AppFrame workspace content.'),
            }),
            h('output', { 'aria-live': 'polite' }, `Folded: ${folded.value}; Mobile menu: ${mobileOpen.value}`),
          ])
        case 'bottom-nav':
          return h('div', { style: 'display:grid;gap:0.5rem;max-inline-size:26rem' }, [
            h(BottomNav, {
              position: 'static',
              label: 'Vue phone navigation',
              items: sampleBottomNavItems,
              value: bottomVal.value,
              onSelect: (next: string, _item: unknown, event?: Event) => { event?.preventDefault(); bottomVal.value = next },
            }),
            h('output', { 'aria-live': 'polite' }, `Active tab: ${bottomVal.value}`),
          ])
        case 'tab-bar':
          return h('div', { style: 'display:grid;gap:0.5rem;inline-size:100%' }, [
            h(TabBar, {
              label: 'Vue course tabs',
              items: tabItems.value,
              value: tabVal.value,
              addable: true,
              reorderable: true,
              maxVisible: 4,
              onSelect: (v: string) => { tabVal.value = v },
              onClose: (closed: string) => {
                tabItems.value = tabItems.value.filter(t => t.value !== closed)
                if (tabVal.value === closed) tabVal.value = tabItems.value[0]?.value ?? ''
              },
              onAdd: () => {
                tabCounter += 1
                const added = { value: `tab-${tabCounter}`, label: `Module ${tabCounter}`, closable: true }
                tabItems.value = [...tabItems.value, added]
                tabVal.value = added.value
              },
              onReorder: (event: TabBarReorderEvent) => {
                tabItems.value = reorderTabBarItems(tabItems.value, event.fromIndex, event.toIndex)
              },
            }),
            h('output', { 'aria-live': 'polite' }, `Active: ${tabVal.value} (${tabItems.value.length} tabs)`),
          ])
        case 'table-of-contents':
          return h('div', { style: 'display:grid;gap:0.5rem;max-inline-size:18rem' }, [
            h(TableOfContents, {
              title: 'On this page',
              label: 'Vue contents',
              items: sampleTocItems,
              activeId: tocActive.value,
              onActiveChange: (id: string) => { tocActive.value = id },
            }),
            h('output', { 'aria-live': 'polite' }, `Current section: ${tocActive.value}`),
          ])
        case 'page-header':
          return h('div', { style: 'display:grid;gap:0.5rem;inline-size:100%' }, [
            h(PageHeader, {
              title: 'Algorithms & Data Structures',
              subtitle: 'Vue page header with breadcrumbs, actions, and link tabs.',
              breadcrumbs: sampleBreadcrumbTrail,
              tabs: samplePageHeaderTabs,
              activeTab: headerTab.value,
              onTabSelect: (next: string, _tab: unknown, event: Event) => { event.preventDefault(); headerTab.value = next },
            }, {
              actions: () => h('button', { type: 'button' }, 'Publish'),
            }),
            h('output', { 'aria-live': 'polite' }, `Active tab: ${headerTab.value}`),
          ])
        case 'account-switcher':
          return h('div', { style: 'display:grid;gap:0.5rem;max-inline-size:20rem' }, [
            h(AccountSwitcher, {
              items: sampleAccounts,
              actions: sampleAccountActions,
              value: accountVal.value,
              searchable: true,
              onSelect: (next: string, _item: unknown, event?: Event) => { event?.preventDefault(); accountVal.value = next },
              onAction: (next: string, _act: unknown, event?: Event) => { event?.preventDefault(); accountAction.value = next },
            }),
            h('output', { 'aria-live': 'polite' }, `Workspace: ${accountVal.value}; Action: ${accountAction.value}`),
          ])
        case 'navigation-progress':
          return h('div', { style: 'display:grid;gap:0.5rem;inline-size:100%' }, [
            h(NavigationProgress, { position: 'static', useNavigationApi: false, active: progressActive.value, value: progressValue.value, delay: 0 }),
            h('div', { style: 'display:flex;gap:0.5rem' }, [
              h('button', { type: 'button', onClick: () => { progressValue.value = undefined; progressActive.value = true } }, 'Start'),
              h('button', { type: 'button', onClick: () => { progressActive.value = false; progressValue.value = 100 } }, 'Done'),
            ]),
            h('output', { 'aria-live': 'polite' }, `Active: ${progressActive.value}; Value: ${progressValue.value ?? 'trickle'}`),
          ])
        case 'mega-menu':
          return h('div', { style: 'display:grid;gap:0.5rem;inline-size:100%' }, [
            h(MegaMenu, {
              label: 'Vue site navigation',
              items: sampleMegaMenuItems,
              openValue: megaOpen.value,
              onOpenValueChange: (next: string | null) => { megaOpen.value = next },
              onNavigate: (next: string, event: Event) => { event.preventDefault(); megaHref.value = next },
            }),
            h('output', { 'aria-live': 'polite' }, `Open: ${megaOpen.value ?? 'none'}; Link: ${megaHref.value}`),
          ])
        case 'help-panel':
          return h('div', { style: 'display:grid;gap:0.5rem;max-inline-size:26rem' }, [
            h('div', { style: 'display:flex;gap:0.5rem;flex-wrap:wrap' }, [
              h('button', { type: 'button', onClick: () => { helpPage.value = '/courses/algorithms'; helpOpen.value = true } }, 'Course'),
              h('button', { type: 'button', onClick: () => { helpPage.value = '/billing/invoices'; helpOpen.value = true } }, 'Billing'),
              h('button', { type: 'button', onClick: () => { helpOpen.value = !helpOpen.value } }, helpOpen.value ? 'Hide' : 'Show'),
            ]),
            h(HelpPanel, {
              contexts: sampleHelpContexts,
              pageKey: helpPage.value,
              open: helpOpen.value,
              onOpenChange: (next: boolean) => { helpOpen.value = next },
            }),
            h('output', { 'aria-live': 'polite' }, `Page: ${helpPage.value}; Open: ${helpOpen.value}`),
          ])
        case 'breadcrumb':
          return h('div', { style: 'display:grid;gap:0.5rem' }, [
            h(Breadcrumbs, { maxItems: maxCrumbs.value }, () =>
              sampleBreadcrumbTrail.map(crumb => h(BreadcrumbItem, { key: crumb.label, href: crumb.href, isCurrent: crumb.current }, () => crumb.label)),
            ),
            h('button', { type: 'button', style: 'justify-self:start', onClick: () => { maxCrumbs.value = maxCrumbs.value === 3 ? 6 : 3 } }, maxCrumbs.value === 3 ? 'Show all' : 'Collapse to 3'),
          ])
      }
    }
  },
})
