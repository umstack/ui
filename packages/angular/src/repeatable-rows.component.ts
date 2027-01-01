import '@umstack/core/css/repeatable-rows'
import { NgTemplateOutlet } from '@angular/common'
import {
  afterNextRender,
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChild,
  DestroyRef,
  ElementRef,
  inject,
  input,
  output,
  signal,
  TemplateRef,
  viewChild,
} from '@angular/core'
import { cls, connectRepeatableRows, RepeatableRowsState, syncRepeatableRows } from '@umstack/core'
import type {
  RepeatableField,
  RepeatableRowsLabels,
  RepeatableRowsOptions,
  RepeatableRowValues,
  RepeatableRowView,
  ValidationBehavior,
} from '@umstack/core'
import { injectI18n } from './i18n.js'

export type { RepeatableField, RepeatableRowsLabels, RepeatableRowValues, RepeatableRowView }

let nextRepeatableRowsId = 0

@Component({
  selector: 'um-repeatable-rows',
  standalone: true,
  imports: [NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <fieldset
      #rootEl
      [class]="cls('repeatable-rows', class())"
      [attr.aria-label]="view().groupLabel ?? null"
      [attr.aria-labelledby]="view().groupLabelledby ?? null"
      [attr.aria-describedby]="view().describedBy ?? null"
      [attr.data-disabled]="disabled() ? 'true' : null"
      [attr.data-readonly]="readOnly() ? 'true' : null"
      [attr.data-required]="required() ? 'true' : null"
      [attr.data-invalid]="view().error ? 'true' : null"
    >
      @if (label()) {
        <legend [id]="id + '-label'" class="repeatable-rows-label">{{ label() }}</legend>
      }
      @if (description()) {
        <p [id]="id + '-description'" class="repeatable-rows-description">{{ description() }}</p>
      }
      <div class="repeatable-rows-list">
        @if (view().rows.length === 0) {
          <p class="repeatable-rows-empty">{{ view().emptyText }}</p>
        } @else {
          @for (row of view().rows; track row.key) {
            <div class="repeatable-row" role="group" [attr.aria-labelledby]="row.labelId" [attr.data-row-key]="row.key" [attr.data-row-index]="row.index">
              <div class="repeatable-row-header">
                <span [id]="row.labelId" class="repeatable-row-title">{{ row.label }}</span>
                @if (!readOnly()) {
                  <div class="repeatable-row-actions">
                    @if (allowReorder() !== false) {
                      <button type="button" class="repeatable-row-btn" data-repeatable-action="up" [attr.data-row-index]="row.index" [attr.aria-label]="row.moveUpLabel" [disabled]="!row.canMoveUp">↑</button>
                      <button type="button" class="repeatable-row-btn" data-repeatable-action="down" [attr.data-row-index]="row.index" [attr.aria-label]="row.moveDownLabel" [disabled]="!row.canMoveDown">↓</button>
                    }
                    @if (allowDuplicate() !== false) {
                      <button type="button" class="repeatable-row-btn" data-repeatable-action="duplicate" [attr.data-row-index]="row.index" [attr.aria-label]="row.duplicateLabel" [disabled]="!row.canDuplicate">{{ row.duplicateText }}</button>
                    }
                    <button type="button" class="repeatable-row-btn" data-repeatable-action="remove" [attr.data-row-index]="row.index" [attr.aria-label]="row.removeLabel" [disabled]="!row.canRemove">{{ row.removeText }}</button>
                  </div>
                }
              </div>
              <div class="repeatable-row-fields">
                @if (rowTemplate(); as template) {
                  <ng-container [ngTemplateOutlet]="template" [ngTemplateOutletContext]="{ $implicit: row }" />
                } @else {
                  @for (item of row.fields; track item.fieldName) {
                    <div class="repeatable-field">
                      <label [for]="item.id" class="repeatable-field-label">{{ item.label }}</label>
                      @if (item.type === 'select') {
                        <select
                          [id]="item.id"
                          [attr.name]="item.name"
                          class="repeatable-field-control"
                          [attr.data-row-index]="row.index"
                          [attr.data-field-name]="item.fieldName"
                          [disabled]="(disabled() ?? false) || (readOnly() ?? false)"
                          [required]="item.required"
                          [attr.aria-required]="item.ariaRequired ? 'true' : null"
                          [attr.aria-invalid]="item.error ? 'true' : null"
                          [attr.aria-describedby]="item.describedBy ?? null"
                        >
                          @for (opt of item.options; track opt.value) {
                            <option [value]="opt.value" [selected]="opt.value === item.value">{{ opt.label }}</option>
                          }
                        </select>
                      } @else {
                        <input
                          [id]="item.id"
                          [attr.type]="item.type"
                          [attr.name]="item.name"
                          class="repeatable-field-control"
                          [attr.data-row-index]="row.index"
                          [attr.data-field-name]="item.fieldName"
                          [value]="item.value"
                          [attr.placeholder]="item.placeholder ?? null"
                          [attr.autocomplete]="item.autocomplete ?? null"
                          [attr.min]="item.min ?? null"
                          [attr.max]="item.max ?? null"
                          [attr.step]="item.step ?? null"
                          [disabled]="disabled() ?? false"
                          [readOnly]="readOnly() ?? false"
                          [required]="item.required"
                          [attr.aria-required]="item.ariaRequired ? 'true' : null"
                          [attr.aria-invalid]="item.error ? 'true' : null"
                          [attr.aria-describedby]="item.describedBy ?? null"
                        />
                      }
                      @if (item.type === 'select' && readOnly() && !disabled()) {
                        <input type="hidden" [attr.name]="item.name" [value]="item.value" />
                      }
                      @if (item.error) {
                        <span [id]="item.id + '-error'" class="repeatable-field-error">{{ item.error }}</span>
                      }
                    </div>
                  }
                }
              </div>
            </div>
          }
        }
      </div>
      @if (view().limitText) {
        <p class="repeatable-rows-limit">{{ view().limitText }}</p>
      }
      @if (!readOnly()) {
        <button type="button" class="repeatable-rows-add" data-repeatable-action="add" [disabled]="!view().canAdd">
          {{ view().addLabel }}
        </button>
      }
      <p [id]="id + '-error'" class="repeatable-rows-error" aria-live="polite" [hidden]="!view().error">{{ view().error }}</p>
      <p class="repeatable-rows-status" role="status">{{ view().status }}</p>
      <input type="text" class="repeatable-rows-sentinel" tabindex="-1" aria-hidden="true" [disabled]="disabled() ?? false" />
    </fieldset>
  `,
})
export class UmRepeatableRows {
  readonly fields = input<readonly RepeatableField[]>([])
  readonly value = input<readonly RepeatableRowValues[] | undefined>(undefined)
  readonly defaultValue = input<readonly RepeatableRowValues[] | undefined>(undefined)
  readonly name = input<string | undefined>(undefined)
  readonly minRows = input<number | undefined>(undefined)
  readonly maxRows = input<number | undefined>(undefined)
  readonly allowDuplicate = input<boolean | undefined>(undefined)
  readonly allowReorder = input<boolean | undefined>(undefined)
  readonly labels = input<Partial<RepeatableRowsLabels> | undefined>(undefined)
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

  readonly valueChange = output<RepeatableRowValues[]>()

  /**
   * `<ng-template #row let-row>` with the content of each row, instead of the controls made from `fields`.
   * Bind the attributes of `repeatableControl(row, name)` to its controls.
   */
  private readonly i18n = injectI18n()
  protected readonly rowTemplate = contentChild<TemplateRef<{ $implicit: RepeatableRowView }>>('row')
  protected readonly cls = cls
  protected readonly id = `um-repeatable-rows-${++nextRepeatableRowsId}`
  private readonly rootEl = viewChild.required<ElementRef<HTMLElement>>('rootEl')
  private readonly version = signal(0)
  private state: RepeatableRowsState | undefined

  protected readonly view = computed(() => {
    this.version()
    const options: RepeatableRowsOptions = {
      fields: this.fields(),
      value: this.value(),
      defaultValue: this.defaultValue(),
      name: this.name(),
      minRows: this.minRows(),
      maxRows: this.maxRows(),
      allowDuplicate: this.allowDuplicate(),
      allowReorder: this.allowReorder(),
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
    this.state ??= new RepeatableRowsState(this.id, options)
    this.state.sync(options)
    return this.state.view
  })

  constructor() {
    const destroyRef = inject(DestroyRef)
    afterRenderEffect(() => syncRepeatableRows(this.rootEl().nativeElement, this.view()))
    afterNextRender(() => {
      destroyRef.onDestroy(connectRepeatableRows(this.rootEl().nativeElement, this.state!, {
        onValueChange: value => this.valueChange.emit(value),
        render: () => this.version.update(v => v + 1),
      }))
    })
  }
}
