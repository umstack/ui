import '@angular/compiler'
import { Component, createComponent, provideZonelessChangeDetection, signal } from '@angular/core'
import { createApplication } from '@angular/platform-browser'
import { tagInputContract } from '../../core/test-support/tag-input-contract.js'
import type { TagInputContractProps } from '../../core/test-support/tag-input-contract.js'
import type { TagInputRejection } from '@umstack/core'
import { UmTagInput } from '../dist/tag-input.js'

class TagInputHost {
  readonly props = signal<TagInputContractProps>({})
  onValueChange(value: string[]): void {
    this.props().onValueChange?.(value)
  }
  onReject(rejected: TagInputRejection[]): void {
    this.props().onReject?.(rejected)
  }
}
Component({
  standalone: true,
  imports: [UmTagInput],
  template: `
    <form>
      <um-tag-input
        [value]="props().value"
        [defaultValue]="props().defaultValue"
        [type]="props().type"
        [validate]="props().validate"
        [normalize]="props().normalize"
        [separators]="props().separators"
        [caseSensitive]="props().caseSensitive"
        [maxTags]="props().maxTags"
        [addOnBlur]="props().addOnBlur"
        [labels]="props().labels"
        [required]="props().required"
        [disabled]="props().disabled"
        [readOnly]="props().readOnly"
        [name]="props().name"
        [placeholder]="props().placeholder"
        [label]="props().label"
        [description]="props().description"
        [errorMessage]="props().errorMessage"
        [validationBehavior]="props().validationBehavior"
        (valueChange)="onValueChange($event)"
        (reject)="onReject($event)"
      />
    </form>
  `,
})(TagInputHost)

tagInputContract('Angular', async (host, initial) => {
  const app = await createApplication({ providers: [provideZonelessChangeDetection()] })
  const ref = createComponent(TagInputHost, { environmentInjector: app.injector, hostElement: host })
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
