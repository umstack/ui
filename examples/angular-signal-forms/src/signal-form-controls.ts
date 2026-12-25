import { ChangeDetectionStrategy, Component, input, model } from '@angular/core'
import type { FormCheckboxControl, FormValueControl } from '@angular/forms/signals'
import { UmCheckbox } from '@umstack/angular/checkbox'
import { UmInput } from '@umstack/angular/input'

/**
 * Thin Angular 22 Signal Forms bridge for `UmInput`.
 * Implements `FormValueControl<string>` so callers can bind `[formField]="profileForm.email"`.
 */
@Component({
  selector: 'app-signal-input',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [UmInput],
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
  readonly value = model<string>('')
  readonly disabled = input(false)
  readonly readonly = input(false)
  readonly required = input(false)
  readonly name = input<string | undefined>(undefined)
  readonly type = input<string>('text')
  readonly label = input<string | undefined>(undefined)
  readonly placeholder = input<string | undefined>(undefined)
  readonly errorMessage = input<string | undefined>(undefined)
}

/**
 * Thin Angular 22 Signal Forms bridge for `UmCheckbox`.
 * Implements `FormCheckboxControl` (`checked` model without a `value` property).
 */
@Component({
  selector: 'app-signal-checkbox',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [UmCheckbox],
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
  readonly checked = model<boolean>(false)
  readonly disabled = input(false)
  readonly readonly = input(false)
  readonly required = input(false)
  readonly name = input<string | undefined>(undefined)
}
