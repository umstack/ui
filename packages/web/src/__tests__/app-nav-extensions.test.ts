import '../register.js'
import {
  breadcrumbsCollapseContract,
  sidebarNavCollapseContract,
  type BreadcrumbsCollapseContractProps,
  type SidebarNavCollapseProps,
} from '../../../core/test-support/app-nav-extensions-contract.js'
import type { UmBreadcrumbs } from '../elements/um-breadcrumbs.js'
import type { UmSidebarNav } from '../elements/um-sidebar-nav.js'

const flush = async () => { for (let i = 0; i < 4; i++) await Promise.resolve() }

sidebarNavCollapseContract('Web', async initial => {
  const container = document.createElement('div')
  document.body.append(container)
  const el = document.createElement('um-sidebar-nav') as UmSidebarNav
  let latestOnChange = initial.onCollapsedChange
  el.addEventListener('um-collapsed-change', event => {
    latestOnChange?.((event as CustomEvent<{ collapsed: boolean }>).detail.collapsed)
  })
  const apply = (props: SidebarNavCollapseProps) => {
    latestOnChange = props.onCollapsedChange
    el.setAttribute('label', props.label)
    if (props.collapsible) el.setAttribute('collapsible', '')
    else el.removeAttribute('collapsible')
    if (props.collapsed !== undefined) el.setAttribute('collapsed', String(props.collapsed))
    else el.removeAttribute('collapsed')
    if (props.defaultCollapsed) el.setAttribute('default-collapsed', '')
    else el.removeAttribute('default-collapsed')
    if (props.collapseLabel) el.setAttribute('collapse-label', props.collapseLabel)
    else el.removeAttribute('collapse-label')
    if (props.expandLabel) el.setAttribute('expand-label', props.expandLabel)
    else el.removeAttribute('expand-label')
  }
  el.innerHTML = `<a class="nav-link" href="/courses"><span class="nav-link-label">Courses</span></a>`
  apply(initial)
  container.append(el)
  return {
    container,
    update: next => apply(next),
    flush,
    destroy: () => container.remove(),
  }
})

breadcrumbsCollapseContract('Web', async initial => {
  const container = document.createElement('div')
  document.body.append(container)
  const el = document.createElement('um-breadcrumbs') as UmBreadcrumbs
  el.innerHTML = `
    <um-breadcrumb-item href="/university">University</um-breadcrumb-item>
    <um-breadcrumb-item href="/university/faculty">Faculty</um-breadcrumb-item>
    <um-breadcrumb-item href="/university/faculty/dept">Department</um-breadcrumb-item>
    <um-breadcrumb-item href="/university/faculty/dept/courses">Courses</um-breadcrumb-item>
    <um-breadcrumb-item current>Algorithms</um-breadcrumb-item>
  `
  const apply = (props: BreadcrumbsCollapseContractProps) => {
    if (props['aria-label']) el.setAttribute('aria-label', props['aria-label'])
    else el.removeAttribute('aria-label')
    if (props.maxItems !== undefined) el.setAttribute('max-items', String(props.maxItems))
    else el.removeAttribute('max-items')
    if (props.itemsBeforeCollapse !== undefined) el.setAttribute('items-before-collapse', String(props.itemsBeforeCollapse))
    else el.removeAttribute('items-before-collapse')
    if (props.itemsAfterCollapse !== undefined) el.setAttribute('items-after-collapse', String(props.itemsAfterCollapse))
    else el.removeAttribute('items-after-collapse')
    if (props.expandLabel) el.setAttribute('expand-label', props.expandLabel)
    else el.removeAttribute('expand-label')
    if (props.collapsedMenuLabel) el.setAttribute('collapsed-menu-label', props.collapsedMenuLabel)
    else el.removeAttribute('collapsed-menu-label')
  }
  apply(initial)
  container.append(el)
  return {
    container,
    update: next => apply(next),
    flush,
    destroy: () => container.remove(),
  }
})
