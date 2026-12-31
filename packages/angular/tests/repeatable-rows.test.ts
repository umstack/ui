import '@angular/compiler'
import { Component, createComponent, provideZonelessChangeDetection, signal } from '@angular/core'
import { createApplication } from '@angular/platform-browser'
import { repeatableControl } from '@umstack/core'
import { repeatableRowContentContract, repeatableRowsContract } from '../../core/test-support/repeatable-rows-contract.js'
import type { RepeatableRowsContractProps } from '../../core/test-support/repeatable-rows-contract.js'
import type { RepeatableRowValues, RepeatableRowView } from '@umstack/core'
import { UmRepeatableRows } from '../dist/repeatable-rows.js'

class RepeatableRowsHost {
  readonly control = (row: RepeatableRowView, name: string) => repeatableControl(row, name)
  readonly props = signal<RepeatableRowsContractProps>({ fields: [] })
  onValueChange(value: RepeatableRowValues[]): void {
    this.props().onValueChange?.(value)
  }
}
const host = (rowContent: string) => Component({
  standalone: true,
  imports: [UmRepeatableRows],
  template: `
    <form>
      <um-repeatable-rows
        [fields]="props().fields"
        [value]="props().value"
        [defaultValue]="props().defaultValue"
        [name]="props().name"
        [minRows]="props().minRows"
        [maxRows]="props().maxRows"
        [allowDuplicate]="props().allowDuplicate"
        [allowReorder]="props().allowReorder"
        [labels]="props().labels"
        [required]="props().required"
        [disabled]="props().disabled"
        [readOnly]="props().readOnly"
        [label]="props().label"
        [description]="props().description"
        [errorMessage]="props().errorMessage"
        [validationBehavior]="props().validationBehavior"
        (valueChange)="onValueChange($event)"
      >${rowContent}</um-repeatable-rows>
    </form>
  `,
})(class extends RepeatableRowsHost {})

const plainHost = host('')
const contentHost = host(`
  <ng-template #row let-row>
    @let bio = control(row, 'bio');
    @let lead = control(row, 'lead');
    <textarea [id]="bio.id" [name]="bio.name" [attr.data-row-index]="bio['data-row-index']" [attr.data-field-name]="bio['data-field-name']" aria-label="Biography"></textarea>
    <input type="checkbox" value="yes" [id]="lead.id" [name]="lead.name" [attr.data-row-index]="lead['data-row-index']" [attr.data-field-name]="lead['data-field-name']" aria-label="Leads the team" />
    <output>{{ row.values.bio }}</output>
  </ng-template>
`)

const mount = (component: typeof plainHost) => async (host: HTMLElement, initial: RepeatableRowsContractProps) => {
  const app = await createApplication({ providers: [provideZonelessChangeDetection()] })
  const ref = createComponent(component, { environmentInjector: app.injector, hostElement: host })
  ref.instance.props.set(initial)
  app.attachView(ref.hostView)
  const flush = async () => {
    app.tick()
    await Promise.resolve()
    app.tick()
  }
  return {
    async update(next: RepeatableRowsContractProps) {
      ref.instance.props.set(next)
      await flush()
    },
    flush,
    destroy() {
      ref.destroy()
      app.destroy()
    },
  }
}

repeatableRowsContract('Angular', mount(plainHost))
repeatableRowContentContract('Angular', mount(contentHost))
