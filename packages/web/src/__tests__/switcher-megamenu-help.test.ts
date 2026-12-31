import '../register.js'
import {
  accountSwitcherContract,
  helpPanelContract,
  megaMenuContract,
  type AccountSwitcherContractProps,
  type HelpPanelContractProps,
  type MegaMenuContractProps,
} from '../../../core/test-support/switcher-megamenu-help-contracts.js'
import type { AccountSwitcherAction, AccountSwitcherItem } from '@umstack/core'
import type { UmAccountSwitcher } from '../elements/um-account-switcher.js'
import type { UmHelpPanel } from '../elements/um-help-panel.js'
import type { UmMegaMenu } from '../elements/um-mega-menu.js'

const flush = async () => { for (let i = 0; i < 4; i++) await Promise.resolve() }

accountSwitcherContract('Web', async initial => {
  const container = document.createElement('div')
  document.body.append(container)
  const el = document.createElement('um-account-switcher') as UmAccountSwitcher
  let state = { ...initial }
  el.addEventListener('um-select', e => {
    const detail = (e as CustomEvent<{ value: string; item: AccountSwitcherItem; originalEvent: Event }>).detail
    state.onSelect?.(detail.value, detail.item, detail.originalEvent)
  })
  el.addEventListener('um-action', e => {
    const detail = (e as CustomEvent<{ value: string; action: AccountSwitcherAction; originalEvent: Event }>).detail
    state.onAction?.(detail.value, detail.action, detail.originalEvent)
  })
  const apply = (props: AccountSwitcherContractProps) => {
    el.items = props.items
    if (props.actions) el.actions = props.actions
    if (props.labels) el.labels = props.labels
    if (props.value !== undefined) el.setAttribute('value', props.value)
    else el.removeAttribute('value')
    if (props.defaultValue !== undefined) el.setAttribute('default-value', props.defaultValue)
    if (props.label !== undefined) el.setAttribute('label', props.label)
    if (props.searchable !== undefined) el.setAttribute('searchable', String(props.searchable))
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

megaMenuContract('Web', async initial => {
  const container = document.createElement('div')
  document.body.append(container)
  const el = document.createElement('um-mega-menu') as UmMegaMenu
  let state = { ...initial }
  el.addEventListener('um-open-value-change', e => {
    state.onOpenValueChange?.((e as CustomEvent<{ value: string | null }>).detail.value)
  })
  el.addEventListener('um-navigate', e => {
    const detail = (e as CustomEvent<{ href: string; originalEvent: Event }>).detail
    state.onNavigate?.(detail.href, detail.originalEvent)
  })
  const apply = (props: MegaMenuContractProps) => {
    el.items = props.items
    if (props.label !== undefined) el.setAttribute('label', props.label)
    if (props.openValue !== undefined) el.setAttribute('open-value', props.openValue ?? '')
    else el.removeAttribute('open-value')
    if (props.defaultOpenValue !== undefined) el.setAttribute('default-open-value', props.defaultOpenValue ?? '')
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

helpPanelContract('Web', async initial => {
  const container = document.createElement('div')
  document.body.append(container)
  const el = document.createElement('um-help-panel') as UmHelpPanel
  let state = { ...initial }
  el.addEventListener('um-open-change', e => {
    state.onOpenChange?.((e as CustomEvent<{ open: boolean }>).detail.open)
  })
  const apply = (props: HelpPanelContractProps) => {
    el.contexts = props.contexts
    el.setAttribute('page-key', props.pageKey)
    if (props.labels) el.labels = props.labels
    if (props.open !== undefined) el.setAttribute('open', String(props.open))
    else el.removeAttribute('open')
    if (props.defaultOpen !== undefined) el.setAttribute('default-open', String(props.defaultOpen))
    if (props.mode !== undefined) el.setAttribute('mode', props.mode)
    if (props.label !== undefined) el.setAttribute('label', props.label)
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
