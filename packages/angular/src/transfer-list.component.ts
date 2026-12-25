import '@umstack/core/css/transfer-list'
import { NgTemplateOutlet } from '@angular/common'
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
import { cls, TransferListController, TransferListState } from '@umstack/core'
import type { TransferListItem, TransferListLabels, TransferListOptions, ValidationBehavior } from '@umstack/core'
import { injectI18n } from './i18n.js'

export type { TransferListItem, TransferListLabels }

let nextTransferListId = 0

@Component({
  selector: 'um-transfer-list',
  standalone: true,
  imports: [NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `
    <ng-template #buttons let-actions>
      @for (item of actions; track item.action) {
        <button
          type="button"
          class="transfer-list-button"
          [attr.data-transfer-action]="item.action"
          [attr.aria-label]="item.label"
          [attr.title]="item.label"
          [attr.aria-disabled]="item.inactive ? 'true' : null"
          [disabled]="view().locked"
        ></button>
      }
    </ng-template>
    <div
      #rootEl
      [class]="cls('transfer-list', class())"
      role="group"
      [attr.aria-label]="view().groupLabel ?? null"
      [attr.aria-labelledby]="view().groupLabelledby ?? null"
      [attr.aria-describedby]="view().describedBy ?? null"
      [attr.data-disabled]="disabled() ? 'true' : null"
      [attr.data-readonly]="readOnly() ? 'true' : null"
      [attr.data-required]="required() ? 'true' : null"
      [attr.data-invalid]="view().error ? 'true' : null"
    >
      @if (label()) {
        <span [id]="id + '-label'" class="transfer-list-label">{{ label() }}</span>
      }
      @if (description()) {
        <p [id]="id + '-description'" class="transfer-list-description">{{ description() }}</p>
      }
      <div class="transfer-list-layout">
        @for (panel of panels(); track panel.side) {
          @if (panel.side === 'chosen') {
            <div class="transfer-list-moves">
              <ng-container [ngTemplateOutlet]="buttons" [ngTemplateOutletContext]="{ $implicit: view().moves }" />
            </div>
          }
          <!-- Inputs have no bound value: the controller owns their live state. -->
          <div class="transfer-list-panel" [attr.data-side]="panel.side">
            <div class="transfer-list-header">
              <span [id]="panel.titleId" class="transfer-list-title">{{ panel.title }}</span>
              <span [id]="panel.countId" class="transfer-list-count">{{ panel.count }}</span>
            </div>
            @if (view().searchable) {
              <input
                type="search"
                class="transfer-list-search"
                [attr.aria-label]="panel.searchLabel"
                [attr.placeholder]="panel.searchText"
                autocomplete="off"
                [disabled]="disabled() ?? false"
              />
            }
            <label class="transfer-list-select-all">
              <input
                type="checkbox"
                class="transfer-list-select-all-input"
                [attr.aria-label]="panel.selectAllLabel"
                [disabled]="view().locked"
              />
              <span>{{ panel.selectAllText }}</span>
            </label>
            <ul
              [id]="panel.listId"
              class="transfer-list-items"
              role="listbox"
              aria-multiselectable="true"
              [attr.aria-labelledby]="panel.titleId"
              [attr.aria-describedby]="panel.describedBy"
              [attr.aria-activedescendant]="panel.activeId ?? null"
              [attr.aria-keyshortcuts]="panel.keyShortcuts ?? null"
              [attr.aria-disabled]="disabled() ? 'true' : null"
              [attr.aria-readonly]="readOnly() ? 'true' : null"
              [attr.aria-required]="panel.side === 'chosen' && required() ? 'true' : null"
              [attr.aria-invalid]="panel.side === 'chosen' && view().error ? 'true' : null"
              [attr.tabindex]="panel.tabIndex"
              [hidden]="!panel.rows.length"
            >
              @for (row of panel.rows; track row.value) {
                <li
                  [id]="row.id"
                  class="transfer-list-item"
                  role="option"
                  [attr.aria-selected]="row.selected"
                  [attr.aria-disabled]="row.disabled ? 'true' : null"
                  [attr.data-value]="row.value"
                  [attr.data-selected]="row.selected ? 'true' : null"
                  [attr.data-disabled]="row.disabled ? 'true' : null"
                  [attr.data-active]="row.active ? 'true' : null"
                >
                  <span class="transfer-list-mark" aria-hidden="true"></span>
                  <span class="transfer-list-content">
                    {{ row.label }}
                    @if (row.description) {
                      <span class="transfer-list-item-description">{{ row.description }}</span>
                    }
                  </span>
                </li>
              }
            </ul>
            @if (panel.message) {
              <p class="transfer-list-empty">{{ panel.message }}</p>
            }
            @if (panel.side === 'chosen' && view().orders.length) {
              <div class="transfer-list-orders">
                <ng-container [ngTemplateOutlet]="buttons" [ngTemplateOutletContext]="{ $implicit: view().orders }" />
              </div>
            }
          </div>
        }
      </div>
      <span class="transfer-list-values" hidden></span>
      <p [id]="id + '-error'" class="transfer-list-error" aria-live="polite">{{ view().error }}</p>
    </div>
  `,
})
export class UmTransferList {
  readonly items = input.required<readonly TransferListItem[]>()
  readonly value = input<readonly string[] | undefined>(undefined)
  readonly defaultValue = input<readonly string[] | undefined>(undefined)
  readonly reorderable = input<boolean | undefined>(undefined)
  readonly searchable = input<boolean | undefined>(undefined)
  readonly labels = input<Partial<TransferListLabels> | undefined>(undefined)
  readonly required = input<boolean | undefined>(undefined)
  readonly disabled = input<boolean | undefined>(undefined)
  readonly readOnly = input<boolean | undefined>(undefined)
  /** Submits one field for each chosen value, in order. */
  readonly name = input<string | undefined>(undefined)
  readonly label = input<string | undefined>(undefined)
  readonly ariaLabel = input<string | undefined>(undefined, { alias: 'aria-label' })
  readonly ariaLabelledby = input<string | undefined>(undefined, { alias: 'aria-labelledby' })
  readonly ariaDescribedby = input<string | undefined>(undefined, { alias: 'aria-describedby' })
  readonly description = input<string | undefined>(undefined)
  readonly errorMessage = input<string | undefined>(undefined)
  readonly validationBehavior = input<ValidationBehavior | undefined>(undefined)
  readonly class = input<string | undefined>(undefined)

  /** Emits the chosen values in order. */
  readonly valueChange = output<string[]>()

  protected readonly cls = cls
  protected readonly id = `um-transfer-list-${++nextTransferListId}`
  private readonly i18n = injectI18n()
  private readonly rootEl = viewChild.required<ElementRef<HTMLElement>>('rootEl')
  private readonly version = signal(0)
  private state: TransferListState | undefined
  private controller: TransferListController | undefined

  protected readonly view = computed(() => {
    this.version()
    const options: TransferListOptions = {
      items: this.items(),
      value: this.value(),
      defaultValue: this.defaultValue(),
      reorderable: this.reorderable(),
      searchable: this.searchable(),
      labels: this.labels(),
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
      i18n: this.i18n(),
    }
    // Inputs are not readable in the constructor, so the state starts with the first render.
    this.state ??= new TransferListState(this.id, options)
    this.state.sync(options)
    return this.state.view
  })
  protected readonly panels = computed(() => [this.view().available, this.view().chosen])

  constructor() {
    const destroyRef = inject(DestroyRef)
    afterRenderEffect(() => {
      this.view()
      this.name()
      this.controller?.update()
    })
    afterNextRender(() => {
      const controller = new TransferListController(this.rootEl().nativeElement, this.state!, {
        name: () => this.name(),
        onValueChange: value => this.valueChange.emit(value),
        render: () => this.version.update(version => version + 1),
      })
      this.controller = controller
      destroyRef.onDestroy(() => controller.dispose())
    })
  }
}
