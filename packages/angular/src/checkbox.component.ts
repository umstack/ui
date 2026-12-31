import '@umstack/core/css/checkbox'
import {
  afterNextRender,
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  input,
  model,
  output,
  type OutputRef,
  untracked,
  viewChild,
} from '@angular/core'
import { mergeAriaIds } from '@umstack/core'
import type { Radius, SemanticColor, Size } from '@umstack/core'
import { CHECKBOX_GROUP_BINDING } from './checkbox-group-context.js'

function write(input: HTMLInputElement, name: 'defaultChecked' | 'checked' | 'indeterminate' | 'disabled' | 'required', value: boolean): void {
  if (input[name] !== value) input[name] = value
}

@Component({
  selector: 'um-checkbox',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    style: 'display: contents',
  },
  template: `
    <label
      class="checkbox"
      [attr.data-color]="resolvedColor() ?? null"
      [attr.data-size]="resolvedSize() ?? null"
      [attr.data-radius]="resolvedRadius() ?? null"
      [attr.data-line-through]="resolvedLineThrough() ? '' : null"
      [attr.data-disable-animation]="resolvedDisableAnimation() ? '' : null"
    >
      <span class="checkbox-icon-wrapper">
        <input
          #inputEl
          class="checkbox-input"
          type="checkbox"
          [attr.aria-label]="ariaLabel() ?? null"
          [attr.aria-labelledby]="ariaLabelledby() ?? null"
          [attr.aria-describedby]="resolvedDescribedby() ?? null"
          [attr.name]="resolvedName() ?? null"
          [attr.value]="value() ?? null"
          [checked]="resolvedChecked()"
          [indeterminate]="indeterminate()"
          [disabled]="resolvedDisabled()"
          [readOnly]="resolvedReadOnly()"
          [required]="resolvedRequired()"
          [attr.aria-checked]="indeterminate() ? 'mixed' : null"
          [attr.aria-readonly]="resolvedReadOnly() ? 'true' : null"
          [attr.aria-required]="ariaRequired() ? 'true' : null"
          [attr.aria-invalid]="groupSnapshot()?.invalid ? 'true' : null"
          (click)="onClick($event)"
          (invalid)="onInvalid()"
          (change)="onChange($event)"
        />
        <span class="checkbox-icon" aria-hidden="true">
          <ng-content select="[icon]">
            <svg
              viewBox="0 0 24 24"
              width="1em"
              height="1em"
              fill="none"
              stroke="currentColor"
              stroke-width="3"
            >
              <polyline points="4 12 10 18 20 6" />
            </svg>
          </ng-content>
        </span>
      </span>
      <span class="checkbox-label"><ng-content /></span>
    </label>
  `,
})
export class UmCheckbox {
  readonly ariaLabel = input<string | undefined>(undefined, { alias: 'aria-label' })
  readonly ariaLabelledby = input<string | undefined>(undefined, { alias: 'aria-labelledby' })
  readonly ariaDescribedby = input<string | undefined>(undefined, { alias: 'aria-describedby' })
  readonly color = input<SemanticColor | undefined>(undefined)
  readonly size = input<Size | undefined>(undefined)
  readonly radius = input<Radius | undefined>(undefined)
  readonly lineThrough = input<boolean | undefined>(undefined)
  readonly disableAnimation = input<boolean | undefined>(undefined)
  readonly name = input<string | undefined>(undefined)
  readonly value = input<string | undefined>(undefined)
  readonly checked = model(false)
  readonly indeterminate = input(false)
  readonly disabled = input(false)
  readonly readOnly = input(false)
  readonly required = input(false)

  readonly checkedChange: OutputRef<boolean> = this.checked
  readonly valueChange = output<boolean>()

  readonly inputEl = viewChild.required<ElementRef<HTMLInputElement>>('inputEl')

  private readonly group = inject(CHECKBOX_GROUP_BINDING, { optional: true })
  private initialChecked = false

  protected readonly groupSnapshot = computed(() => this.group?.snapshot)
  protected readonly resolvedColor = () => this.color() ?? this.group?.snapshot.options.color
  protected readonly resolvedSize = () => this.size() ?? this.group?.snapshot.options.size
  protected readonly resolvedRadius = () => this.radius() ?? this.group?.snapshot.options.radius
  protected readonly resolvedLineThrough = () => Boolean(this.lineThrough() ?? this.group?.snapshot.options.lineThrough)
  protected readonly resolvedDisableAnimation = () => Boolean(this.disableAnimation() ?? this.group?.snapshot.options.disableAnimation)
  protected readonly resolvedName = () => this.group?.snapshot.options.name ?? this.name()
  protected readonly resolvedDisabled = () => Boolean(this.disabled() || this.group?.snapshot.options.disabled)
  protected readonly resolvedReadOnly = () => Boolean(this.readOnly() || this.group?.snapshot.options.readOnly)
  protected readonly resolvedChecked = () => {
    const snap = this.group?.snapshot
    if (snap) return snap.value.includes(this.value() ?? 'on')
    return this.checked()
  }
  protected readonly resolvedRequired = () => {
    if (this.resolvedReadOnly()) return false
    const snap = this.group?.snapshot
    const opts = snap?.options
    return Boolean(
      this.required() ||
        (opts?.required && opts.validationBehavior === 'native' && !snap?.value.length),
    )
  }
  protected readonly ariaRequired = () => {
    const opts = this.group?.snapshot.options
    return Boolean(opts?.required && opts.validationBehavior === 'aria')
  }
  protected readonly resolvedDescribedby = () =>
    mergeAriaIds(this.ariaDescribedby(), this.group?.snapshot.helperId)

  constructor() {
    const destroyRef = inject(DestroyRef)

    if (this.group) {
      afterRenderEffect(() => {
        this.resolvedChecked()
        this.resolvedDisabled()
        this.resolvedReadOnly()
        this.resolvedRequired()
        this.indeterminate()
        this.value()
        this.groupSnapshot()
        untracked(() => this.sync())
      })
    }

    afterNextRender(() => {
      this.initialChecked = this.checked()
      if (this.group) {
        destroyRef.onDestroy(this.group.register(() => this.sync()))
        return
      }
      const input = this.inputEl().nativeElement
      input.defaultChecked = this.initialChecked
      const form = input.form
      if (!form) return
      let active = true
      const onReset = (event: Event) => {
        queueMicrotask(() => {
          if (!active || event.defaultPrevented) return
          this.checked.set(this.initialChecked)
          this.sync()
        })
      }
      form.addEventListener('reset', onReset)
      destroyRef.onDestroy(() => {
        active = false
        form.removeEventListener('reset', onReset)
      })
    })
  }

  private sync(): void {
    const input = this.inputEl()?.nativeElement
    if (!input) return
    const snap = this.group?.snapshot
    const itemValue = this.value() ?? 'on'
    // Every box of a group is checked after each change, and most of them already show the right state.
    write(input, 'defaultChecked', snap ? snap.defaultValue.includes(itemValue) : this.initialChecked)
    write(input, 'checked', this.resolvedChecked())
    write(input, 'indeterminate', this.indeterminate())
    write(input, 'disabled', this.resolvedDisabled())
    write(input, 'required', this.resolvedRequired())
    const message = this.resolvedReadOnly() ? '' : (snap?.nativeError ?? '')
    if (message || input.validity.customError) input.setCustomValidity(message)
  }

  protected onClick(event: Event): void {
    if (this.resolvedReadOnly()) event.preventDefault()
  }

  protected onInvalid(): void {
    this.group?.reportInvalid()
  }

  onChange(event: Event): void {
    const input = event.target as HTMLInputElement
    if (this.resolvedDisabled() || this.resolvedReadOnly()) {
      this.sync()
      return
    }
    const next = input.checked
    if (this.group) {
      this.group.select(input.value, next)
    } else {
      this.checked.set(next)
    }
    this.valueChange.emit(next)
    this.sync()
  }
}
