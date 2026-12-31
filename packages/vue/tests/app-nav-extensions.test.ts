import { createApp, h, nextTick, shallowReactive } from 'vue'
import {
  breadcrumbsCollapseContract,
  sidebarNavCollapseContract,
  type BreadcrumbsCollapseContractProps,
  type SidebarNavCollapseProps,
} from '../../core/test-support/app-nav-extensions-contract.js'
import { BreadcrumbItem, Breadcrumbs } from '../src/breadcrumbs.js'
import { SidebarNav } from '../src/sidebar-nav.js'

const flush = async () => { for (let i = 0; i < 4; i++) await nextTick() }

sidebarNavCollapseContract('Vue', async initial => {
  const container = document.createElement('div')
  document.body.append(container)
  const state = shallowReactive<SidebarNavCollapseProps>({ ...initial })
  const app = createApp({
    render: () => h(SidebarNav, { ...state }, () => [
      h('a', { class: 'nav-link', href: '/courses' }, [h('span', { class: 'nav-link-label' }, 'Courses')]),
    ]),
  })
  app.mount(container)
  await flush()
  return {
    container,
    update: async next => { Object.assign(state, next); await flush() },
    flush,
    destroy: () => app.unmount(),
  }
})

breadcrumbsCollapseContract('Vue', async initial => {
  const container = document.createElement('div')
  document.body.append(container)
  const state = shallowReactive<BreadcrumbsCollapseContractProps>({ ...initial })
  const app = createApp({
    render: () => h(Breadcrumbs, { ...state }, () => [
      h(BreadcrumbItem, { href: '/university' }, () => 'University'),
      h(BreadcrumbItem, { href: '/university/faculty' }, () => 'Faculty'),
      h(BreadcrumbItem, { href: '/university/faculty/dept' }, () => 'Department'),
      h(BreadcrumbItem, { href: '/university/faculty/dept/courses' }, () => 'Courses'),
      h(BreadcrumbItem, { isCurrent: true }, () => 'Algorithms'),
    ]),
  })
  app.mount(container)
  await flush()
  return {
    container,
    update: async next => {
      state.maxItems = next.maxItems
      state.itemsBeforeCollapse = next.itemsBeforeCollapse
      state.itemsAfterCollapse = next.itemsAfterCollapse
      state.expandLabel = next.expandLabel
      state.collapsedMenuLabel = next.collapsedMenuLabel
      await flush()
    },
    flush,
    destroy: () => app.unmount(),
  }
})
