import '@angular/compiler'
import { Component, createComponent, provideZonelessChangeDetection, signal, type Type } from '@angular/core'
import { createApplication } from '@angular/platform-browser'
import { afterEach, expect, it } from 'vitest'
import { controlledTreeViewContract, treeItems, treeViewContract } from '../../core/test-support/tree-view-contract.js'
import type { TreeViewTestProps } from '../../core/test-support/tree-view-contract.js'
import { UmTreeView } from '../dist/tree-view.js'

class TreeViewHost {
  readonly props = signal<TreeViewTestProps>({})
}
Component({
  standalone: true,
  imports: [UmTreeView],
  template: `
    <um-tree-view
      [label]="props().label"
      [items]="props().items ?? []"
      [expandedKeys]="props().expandedKeys"
      [defaultExpandedKeys]="props().defaultExpandedKeys"
      [selectionMode]="props().selectionMode"
      [selectedKeys]="props().selectedKeys"
      [defaultSelectedKeys]="props().defaultSelectedKeys"
      [disabledKeys]="props().disabledKeys"
      [disabled]="props().disabled"
      [loadChildren]="props().loadChildren"
      [errorContent]="props().errorContent"
      [emptyContent]="props().emptyContent"
      (expandedKeysChange)="props().onExpandedChange?.($event)"
      (selectedKeysChange)="props().onSelectionChange?.($event)"
      (action)="props().onAction?.($event)"
    />
  `,
})(TreeViewHost)

class TemplateHost {
  readonly items = treeItems
  readonly expanded = signal<string[]>([])
}
Component({
  standalone: true,
  imports: [UmTreeView],
  template: `
    <um-tree-view label="Files" class="wide" [items]="items" [(expandedKeys)]="expanded">
      <ng-template #item let-item let-row="row"><strong>{{ item.label }} {{ row.level }}</strong></ng-template>
    </um-tree-view>
  `,
})(TemplateHost)

async function mountHost<Host>(host: Type<Host>, setup?: (instance: Host) => void) {
  const app = await createApplication({ providers: [provideZonelessChangeDetection()] })
  const container = document.createElement('div')
  document.body.append(container)
  const ref = createComponent(host, { environmentInjector: app.injector, hostElement: container })
  setup?.(ref.instance)
  app.attachView(ref.hostView)
  const flush = async () => { for (let i = 0; i < 3; i++) { app.tick(); await Promise.resolve() } }
  await flush()
  let mounted = true
  const destroy = () => { if (mounted) { mounted = false; ref.destroy(); app.destroy() } }
  return { container, flush, destroy, instance: ref.instance }
}

const mount = async (initial: TreeViewTestProps) => {
  const { instance, ...view } = await mountHost(TreeViewHost, host => host.props.set(initial))
  return { ...view, update: async (next: Partial<TreeViewTestProps>) => { instance.props.update(current => ({ ...current, ...next })); await view.flush() } }
}
treeViewContract('Angular', mount)
controlledTreeViewContract('Angular', mount)

afterEach(() => document.body.replaceChildren())
it('supports two-way expansion and an item template', async () => {
  const { container, instance, flush, destroy } = await mountHost(TemplateHost)
  container.querySelector<HTMLElement>('.wide [data-tree-toggle]')!.click()
  await flush()
  expect(instance.expanded()).toEqual(['docs'])
  expect(container.querySelector('[data-tree-key="item:notes"] strong')!.textContent).toBe('Notes 2')
  destroy()
})
