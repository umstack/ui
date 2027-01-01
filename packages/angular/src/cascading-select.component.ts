import '@umstack/core/css/cascading-select'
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
  output,
  signal,
  viewChild,
} from '@angular/core'
import { CascadingSelectState, cls, connectCascadingSelect, syncCascadingSelect } from '@umstack/core'
import type {
  CascadingSelectLabels,
  CascadingSelectLevel,
  CascadingSelectOption,
  CascadingSelectOptions,
  ValidationBehavior,
} from '@umstack/core'
import { injectI18n } from './i18n.js'

export type { CascadingSelectLabels, CascadingSelectLevel, CascadingSelectOption }

let nextCascadingSelectId = 0

@Component({
  selector: 'um-cascading-select',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <fieldset
      #rootEl
      [class]="cls('cascading-select', class())"
      [attr.aria-label]="view().groupLabel ?? null"
      [attr.aria-labelledby]="view().groupLabelledby ?? null"
      [attr.aria-describedby]="view().describedBy ?? null"
      [attr.data-disabled]="disabled() ? 'true' : null"
      [attr.data-readonly]="readOnly() ? 'true' : null"
      [attr.data-required]="required() ? 'true' : null"
      [attr.data-invalid]="view().error ? 'true' : null"
    >
      @if (label()) {
        <legend [id]="id + '-label'" class="cascading-select-label">{{ label() }}</legend>
      }
      @if (description()) {
        <p [id]="id + '-description'" class="cascading-select-description">{{ description() }}</p>
      }
      <div class="cascading-select-levels">
        @for (level of view().levels; track level.id) {
          <div class="cascading-select-level" [attr.data-status]="level.status">
            <label [for]="level.selectId" class="cascading-select-level-label">{{ level.label }}</label>
            <select
              [id]="level.selectId"
              [attr.name]="level.hiddenValue === undefined ? (level.name ?? null) : null"
              class="cascading-select-control"
              [attr.data-level-index]="level.index"
              [disabled]="level.selectDisabled"
              [required]="view().behavior === 'native' && level.required"
              [attr.aria-required]="view().behavior === 'aria' && level.required ? 'true' : null"
              [attr.aria-busy]="level.busy ? 'true' : null"
              [attr.aria-invalid]="level.error ? 'true' : null"
            >
              <option value="" [selected]="level.value === ''">{{ level.placeholder }}</option>
              @for (opt of level.options; track opt.value) {
                <option [value]="opt.value" [disabled]="opt.disabled ?? false" [selected]="opt.value === level.value">{{ opt.label }}</option>
              }
            </select>
            @if (level.error) {
              <div class="cascading-select-level-error">
                <span class="cascading-select-level-error-text">{{ level.error }}</span>
                <button
                  type="button"
                  class="cascading-select-retry"
                  [attr.data-cascade-retry]="level.index"
                  [disabled]="(disabled() ?? false) || (readOnly() ?? false)"
                >
                  {{ level.retryLabel }}
                </button>
              </div>
            }
            @if (level.emptyText) {
              <span class="cascading-select-empty">{{ level.emptyText }}</span>
            }
            @if (level.hiddenValue !== undefined) {
              <input type="hidden" [attr.name]="level.name ?? null" [value]="level.hiddenValue" />
            }
          </div>
        }
      </div>
      <p [id]="id + '-error'" class="cascading-select-error" aria-live="polite" [hidden]="!view().error">{{ view().error }}</p>
      <p class="cascading-select-status" role="status">{{ view().status }}</p>
    </fieldset>
  `,
})
export class UmCascadingSelect {
  readonly levels = input<readonly CascadingSelectLevel[]>([])
  readonly value = input<readonly string[] | undefined>(undefined)
  readonly defaultValue = input<readonly string[] | undefined>(undefined)
  readonly name = input<string | undefined>(undefined)
  readonly loadLevel = input<CascadingSelectOptions['loadLevel']>(undefined)
  readonly labels = input<Partial<CascadingSelectLabels> | undefined>(undefined)
  readonly required = input<boolean | undefined>(undefined)
  readonly disabled = input<boolean | undefined>(undefined)
  readonly readOnly = input<boolean | undefined>(undefined)
  readonly label = input<string | undefined>(undefined)
  readonly ariaLabel = input<string | undefined>(undefined, { alias: 'aria-label' })
  readonly ariaLabelledby = input<string | undefined>(undefined, { alias: 'aria-labelledby' })
  readonly ariaDescribedby = input<string | undefined>(undefined, { alias: 'aria-describedby' })
  readonly description = input<string | undefined>(undefined)
  readonly errorMessage = input<string | undefined>(undefined)
  readonly validationBehavior = input<ValidationBehavior | undefined>(undefined)
  readonly class = input<string | undefined>(undefined)

  readonly valueChange = output<string[]>()

  protected readonly cls = cls
  private readonly i18n = injectI18n()
  protected readonly id = `um-cascading-select-${++nextCascadingSelectId}`
  private readonly rootEl = viewChild.required<ElementRef<HTMLElement>>('rootEl')
  private readonly version = signal(0)
  private state: CascadingSelectState | undefined

  protected readonly view = computed(() => {
    this.version()
    const options: CascadingSelectOptions = {
      levels: this.levels(),
      value: this.value(),
      defaultValue: this.defaultValue(),
      name: this.name(),
      loadLevel: this.loadLevel(),
      labels: this.labels(),
      i18n: this.i18n(),
      required: this.required(),
      disabled: this.disabled(),
      readOnly: this.readOnly(),
      label: this.label(),
      ariaLabel: this.ariaLabel(),
      ariaLabelledby: this.ariaLabelledby(),
      ariaDescribedby: this.ariaDescribedby(),
      description: this.description(),
      errorMessage: this.errorMessage(),
      validationBehavior: this.validationBehavior(),
    }
    this.state ??= new CascadingSelectState(this.id, options)
    this.state.sync(options)
    return this.state.view
  })

  constructor() {
    const destroyRef = inject(DestroyRef)
    afterRenderEffect(() => syncCascadingSelect(this.rootEl().nativeElement, this.view()))
    afterNextRender(() => {
      destroyRef.onDestroy(connectCascadingSelect(this.rootEl().nativeElement, this.state!, {
        onValueChange: value => this.valueChange.emit(value),
        render: () => this.version.update(v => v + 1),
      }))
    })
  }
}
