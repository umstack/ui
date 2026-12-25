import { ChangeDetectionStrategy, Component, computed, input, model, output } from '@angular/core'
import type { FormCheckboxControl, FormValueControl, ValidationError } from '@angular/forms/signals'
import { UmCheckbox } from '@umstack/angular/checkbox'
import { UmInput } from '@umstack/angular/input'

/**
 * Lets `UmInput` take a `[formField]`. The directive fills `name`, `disabled`, `readonly`, `required`,
 * `touched` and `errors` from the field, and `touch` marks the field as touched when focus leaves it.
 */
@Component({
  selector: 'app-signal-input',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [UmInput],
  host: { '(focusout)': 'touch.emit()' },
  template: `
    <um-inp
      [name]="name()"
      [type]="type()"
      [label]="label()"
      [placeholder]="placeholder()"
      [value]="value()"
      [disabled]="disabled()"
      [readonly]="readonly()"
      [required]="required()"
      [errorMessage]="errorMessage()"
      (valueChange)="value.set($event)"
    />
  `,
})
export class SignalUmInput implements FormValueControl<string> {
  readonly value = model('')
  readonly name = input('')
  readonly disabled = input(false)
  readonly readonly = input(false)
  readonly required = input(false)
  readonly touched = input(false)
  readonly errors = input<readonly ValidationError.WithOptionalFieldTree[]>([])
  readonly touch = output<void>()

  readonly type = input('text')
  readonly label = input<string>()
  readonly placeholder = input<string>()

  protected readonly errorMessage = computed(() => (this.touched() ? this.errors()[0]?.message : undefined))
}

/** Lets `UmCheckbox` take a `[formField]`. A `FormCheckboxControl` must not have a `value` input. */
@Component({
  selector: 'app-signal-checkbox',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [UmCheckbox],
  host: { '(focusout)': 'touch.emit()' },
  template: `
    <um-checkbox
      [name]="name()"
      [checked]="checked()"
      [disabled]="disabled()"
      [readOnly]="readonly()"
      [required]="required()"
      (checkedChange)="checked.set($event)"
    >
      <ng-content />
    </um-checkbox>
  `,
})
export class SignalUmCheckbox implements FormCheckboxControl {
  readonly checked = model(false)
  readonly name = input('')
  readonly disabled = input(false)
  readonly readonly = input(false)
  readonly required = input(false)
  readonly touch = output<void>()
}
