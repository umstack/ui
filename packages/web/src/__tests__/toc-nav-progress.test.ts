import '../register.js'
import {
  navigationProgressContract,
  tableOfContentsContract,
  type NavProgressContractProps,
  type TocContractProps,
} from '../../../core/test-support/toc-nav-progress-contracts.js'
import type { UmNavigationProgress } from '../elements/um-navigation-progress.js'
import type { UmTableOfContents } from '../elements/um-table-of-contents.js'

const flush = async () => { for (let i = 0; i < 4; i++) await Promise.resolve() }

tableOfContentsContract('Web', async initial => {
  const container = document.createElement('div')
  document.body.append(container)
  const el = document.createElement('um-table-of-contents') as UmTableOfContents
  let state = { ...initial }
  el.addEventListener('um-active-change', e => state.onActiveChange?.((e as CustomEvent<{ id: string }>).detail.id))
  const apply = (props: TocContractProps) => {
    el.items = props.items
    if (props.label) el.setAttribute('label', props.label)
    if (props.title) el.setAttribute('title', props.title)
    if (props.activeId !== undefined) el.setAttribute('active-id', props.activeId)
    else el.removeAttribute('active-id')
    if (props.defaultActiveId !== undefined) el.setAttribute('default-active-id', props.defaultActiveId)
    if (props.offset !== undefined) el.setAttribute('offset', String(props.offset))
  }
  apply(state)
  container.append(el)
  return {
    container,
    update: next => { state = { ...state, ...next }; apply(state) },
    flush,
    destroy: () => container.remove(),
  }
})

navigationProgressContract('Web', async initial => {
  const container = document.createElement('div')
  document.body.append(container)
  const el = document.createElement('um-navigation-progress') as UmNavigationProgress
  let state = { ...initial }
  const apply = (props: NavProgressContractProps) => {
    if (props.active !== undefined) el.setAttribute('active', String(props.active))
    else el.removeAttribute('active')
    if (props.value !== undefined) el.setAttribute('value', String(props.value))
    else el.removeAttribute('value')
    if (props.useNavigationApi !== undefined) el.setAttribute('use-navigation-api', String(props.useNavigationApi))
    if (props.delay !== undefined) el.setAttribute('delay', String(props.delay))
    if (props.position) el.setAttribute('position', props.position)
    if (props.color) el.setAttribute('color', props.color)
    if (props.label) el.setAttribute('label', props.label)
    if (props.navigation !== undefined) el.navigation = props.navigation
  }
  apply(state)
  container.append(el)
  return {
    container,
    update: next => { state = { ...state, ...next }; apply(state) },
    flush,
    destroy: () => container.remove(),
  }
})
