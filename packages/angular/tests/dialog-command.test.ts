import '@angular/compiler'
import { createComponent, inputBinding, provideZonelessChangeDetection, signal, twoWayBinding } from '@angular/core'
import type { Type } from '@angular/core'
import { createApplication } from '@angular/platform-browser'
import { dialogCommandContract } from '../../core/test-support/dialog-command-contract.js'
import { UmAlertDialog } from '../dist/alert-dialog.js'
import { UmDrawer } from '../dist/drawer.js'
import { UmModal } from '../dist/modal.js'

const components: Record<string, Type<unknown>> = { modal: UmModal, drawer: UmDrawer, 'alert-dialog': UmAlertDialog }

// The two-way `open` model of Angular has no way to refuse a change.
dialogCommandContract('Angular', async ({ kind, id, extra }) => {
  const app = await createApplication({ providers: [provideZonelessChangeDetection()] })
  const container = document.createElement('div')
  document.body.append(container)
  const open = signal(false)
  const ref = createComponent(components[kind]!, {
    environmentInjector: app.injector,
    hostElement: container,
    bindings: [twoWayBinding('open', open), inputBinding('dialogId', () => id),
      ...Object.entries(extra ?? {}).map(([name, value]) => inputBinding(name, () => value))],
  })
  app.attachView(ref.hostView)
  app.tick()
  return {
    container,
    isOpen: open,
    flush: async () => {
      app.tick()
      await Promise.resolve()
      app.tick()
    },
    destroy: () => app.destroy(),
  }
}, { canRefuse: false })
