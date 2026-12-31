import '@angular/compiler'
import { Component, createComponent, provideZonelessChangeDetection, signal, type Type } from '@angular/core'
import { createApplication } from '@angular/platform-browser'
import {
  accountSwitcherContract,
  helpPanelContract,
  megaMenuContract,
  type AccountSwitcherContractProps,
  type HelpPanelContractProps,
  type MegaMenuContractProps,
} from '../../core/test-support/switcher-megamenu-help-contracts.js'
import { UmAccountSwitcher } from '../dist/account-switcher.js'
import { UmHelpPanel } from '../dist/help-panel.js'
import { UmMegaMenu } from '../dist/mega-menu.js'

class SwitcherHost {
  readonly props = signal<AccountSwitcherContractProps>({ items: [] })
}
Component({
  standalone: true,
  imports: [UmAccountSwitcher],
  template: `
    <um-account-switcher
      [items]="props().items"
      [actions]="props().actions"
      [value]="props().value"
      [defaultValue]="props().defaultValue"
      [label]="props().label"
      [searchable]="props().searchable"
      [labels]="props().labels"
      (select)="props().onSelect?.($event.value, $event.item, $event.event)"
      (action)="props().onAction?.($event.value, $event.action, $event.event)"
    />
  `,
})(SwitcherHost)

class MegaMenuHost {
  readonly props = signal<MegaMenuContractProps>({ items: [] })
}
Component({
  standalone: true,
  imports: [UmMegaMenu],
  template: `
    <um-mega-menu
      [items]="props().items"
      [label]="props().label ?? 'Main navigation'"
      [openValue]="props().openValue"
      [defaultOpenValue]="props().defaultOpenValue ?? null"
      (openValueChange)="props().onOpenValueChange?.($event)"
      (navigate)="props().onNavigate?.($event.href, $event.event)"
    />
  `,
})(MegaMenuHost)

class HelpPanelHost {
  readonly props = signal<HelpPanelContractProps>({ contexts: [], pageKey: '' })
}
Component({
  standalone: true,
  imports: [UmHelpPanel],
  template: `
    <um-help-panel
      [contexts]="props().contexts"
      [pageKey]="props().pageKey"
      [open]="props().open"
      [defaultOpen]="props().defaultOpen ?? true"
      [mode]="props().mode ?? 'inline'"
      [label]="props().label"
      [labels]="props().labels"
      (openChange)="props().onOpenChange?.($event)"
    />
  `,
})(HelpPanelHost)

async function mountHost<Host>(host: Type<Host>, setup: (instance: Host) => void) {
  const app = await createApplication({ providers: [provideZonelessChangeDetection()] })
  const container = document.createElement('div')
  document.body.append(container)
  const ref = createComponent(host, { environmentInjector: app.injector, hostElement: container })
  setup(ref.instance)
  app.attachView(ref.hostView)
  const flush = async () => { for (let i = 0; i < 4; i++) { app.tick(); await Promise.resolve() } }
  await flush()
  return { container, flush, instance: ref.instance, destroy: () => { ref.destroy(); app.destroy() } }
}

accountSwitcherContract('Angular', async initial => {
  const { container, flush, instance, destroy } = await mountHost(SwitcherHost, host => host.props.set(initial))
  return { container, update: async next => { instance.props.update(prev => ({ ...prev, ...next })); await flush() }, flush, destroy }
})

megaMenuContract('Angular', async initial => {
  const { container, flush, instance, destroy } = await mountHost(MegaMenuHost, host => host.props.set(initial))
  return { container, update: async next => { instance.props.update(prev => ({ ...prev, ...next })); await flush() }, flush, destroy }
})

helpPanelContract('Angular', async initial => {
  const { container, flush, instance, destroy } = await mountHost(HelpPanelHost, host => host.props.set(initial))
  return { container, update: async next => { instance.props.update(prev => ({ ...prev, ...next })); await flush() }, flush, destroy }
})
