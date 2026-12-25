import '@angular/compiler'
import { Component, createComponent, provideZonelessChangeDetection, signal } from '@angular/core'
import { createApplication } from '@angular/platform-browser'
import { treeSelectContract } from '../../core/test-support/tree-select-contract.js'
import type { TreeSelectContractProps } from '../../core/test-support/tree-select-contract.js'
import { UmTreeSelect } from '../dist/tree-select.js'

class TreeSelectHost {
  readonly props = signal<TreeSelectContractProps>({})
}
Component({
  standalone: true,
  imports: [UmTreeSelect],
  template: `
    <form>
      <um-tree-select
        [items]="props().items ?? []"
        [selectionMode]="props().selectionMode"
        [independentSelection]="props().independentSelection"
        [selectedKeys]="props().selectedKeys"
        [defaultSelectedKeys]="props().defaultSelectedKeys"
        [valueLabels]="props().valueLabels"
        [defaultExpandedKeys]="props().defaultExpandedKeys"
        [disabledKeys]="props().disabledKeys"
        [loadChildren]="props().loadChildren"
        [searchable]="props().searchable"
        [clearable]="props().clearable"
        [labels]="props().labels"
        [required]="props().required"
        [disabled]="props().disabled"
        [readOnly]="props().readOnly"
        [name]="props().name"
        [label]="props().label"
        [placeholder]="props().placeholder"
        [description]="props().description"
        [errorMessage]="props().errorMessage"
        [validationBehavior]="props().validationBehavior"
        (selectedKeysChange)="props().onSelectionChange?.($event)"
      />
    </form>
  `,
})(TreeSelectHost)

treeSelectContract('Angular', async (host, initial) => {
  const app = await createApplication({ providers: [provideZonelessChangeDetection()] })
  const ref = createComponent(TreeSelectHost, { environmentInjector: app.injector, hostElement: host })
  ref.instance.props.set(initial)
  app.attachView(ref.hostView)
  const flush = async () => {
    app.tick()
    await Promise.resolve()
    app.tick()
  }
  return {
    async update(next) {
      ref.instance.props.set(next)
      await flush()
    },
    flush,
    destroy() {
      ref.destroy()
      app.destroy()
    },
  }
})
