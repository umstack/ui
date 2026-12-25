import '@angular/compiler'
import { Component, createComponent, provideZonelessChangeDetection, signal } from '@angular/core'
import { createApplication } from '@angular/platform-browser'
import { codeFieldContract, type CodeFieldContractProps } from '../../core/test-support/code-field-contract.js'
import { UmCodeField } from '../dist/code-field.js'

class CodeFieldHost {
  readonly props = signal<CodeFieldContractProps>({})
  onValueChange(value: string): void {
    this.props().onValueChange?.(value)
  }
}
Component({
  standalone: true,
  imports: [UmCodeField],
  template: `
    <form>
      <um-code-field
        [value]="props().value"
        [defaultValue]="props().defaultValue"
        [language]="props().language"
        [diagnostics]="props().diagnostics"
        [rows]="props().rows"
        [tabSize]="props().tabSize"
        [indentWithTab]="props().indentWithTab"
        [placeholder]="props().placeholder"
        [required]="props().required"
        [disabled]="props().disabled"
        [readOnly]="props().readOnly"
        [label]="props().label"
        [description]="props().description"
        [errorMessage]="props().errorMessage"
        [validationBehavior]="props().validationBehavior"
        [labels]="props().labels"
        [name]="props().name"
        (valueChange)="onValueChange($event)"
      />
    </form>
  `,
})(CodeFieldHost)

codeFieldContract('Angular', async (host, initial) => {
  const app = await createApplication({ providers: [provideZonelessChangeDetection()] })
  const ref = createComponent(CodeFieldHost, { environmentInjector: app.injector, hostElement: host })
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
