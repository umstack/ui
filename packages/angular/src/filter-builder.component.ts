import '@umstack/core/css/filter-builder'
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
  untracked,
  viewChild,
} from '@angular/core'
import { cls, FilterBuilderController, FilterBuilderState } from '@umstack/core'
import type { FilterBuilderOptions, FilterFieldDefinition, FilterGroup, ValidationBehavior } from '@umstack/core'
import { injectI18n } from './i18n.js'

export {
  addFilterGroup,
  addFilterRule,
  countFilterRules,
  createFilterGroup,
  createFilterPredicate,
  createFilterRule,
  evaluateFilterGroup,
  formatFilterSummary,
  parseFilterGroup,
  removeFilterNode,
  serializeFilterGroup,
  updateFilterCombinator,
  updateFilterRule,
  validateFilterGroup,
} from '@umstack/core'
export type {
  FilterBuilderLabels,
  FilterCombinator,
  FilterFieldDefinition,
  FilterFieldOption,
  FilterFieldType,
  FilterGroup,
  FilterNode,
  FilterOperator,
  FilterRule,
} from '@umstack/core'

let nextFilterBuilderId = 0

@Component({
  selector: 'um-filter-builder',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      #rootEl
      [class]="cls('filter-builder', class())"
      role="group"
      [attr.aria-label]="view().groupLabel ?? null"
      [attr.aria-labelledby]="view().groupLabelledby ?? null"
      [attr.aria-describedby]="view().describedBy ?? null"
      [attr.data-disabled]="disabled() ? 'true' : null"
      [attr.data-required]="required() ? 'true' : null"
      [attr.data-invalid]="view().error ? 'true' : null"
    >
      @if (label()) {
        <span [id]="id + '-label'" class="filter-builder-label">{{ label() }}</span>
      }
      <div class="filter-builder-body"></div>
      <input
        type="text"
        class="filter-builder-value"
        [attr.name]="name() ?? null"
        [value]="view().serialized"
        [disabled]="!!disabled()"
        [required]="view().behavior === 'native' && !!required()"
        tabindex="-1"
        aria-hidden="true"
        autocomplete="off"
      />
      @if (description()) {
        <p [id]="id + '-description'" class="filter-builder-description">{{ description() }}</p>
      }
      <p [id]="id + '-error'" class="filter-builder-error" aria-live="polite" [hidden]="!view().error">{{ view().error }}</p>
      <p class="filter-builder-status" role="status">{{ view().status }}</p>
    </div>
  `,
})
export class UmFilterBuilder {
  readonly fields = input.required<readonly FilterFieldDefinition[]>()
  readonly value = input<FilterGroup | undefined>(undefined)
  readonly defaultValue = input<FilterGroup | undefined>(undefined)
  readonly maxDepth = input<number | undefined>(undefined)
  readonly allowGroups = input<boolean | undefined>(undefined)
  readonly required = input<boolean | undefined>(undefined)
  readonly disabled = input<boolean | undefined>(undefined)
  readonly readOnly = input<boolean | undefined>(undefined)
  readonly label = input<string | undefined>(undefined)
  readonly description = input<string | undefined>(undefined)
  readonly errorMessage = input<string | undefined>(undefined)
  readonly validationBehavior = input<ValidationBehavior | undefined>(undefined)
  readonly labels = input<FilterBuilderOptions['labels'] | undefined>(undefined)
  readonly ariaLabel = input<string | undefined>(undefined)
  readonly ariaLabelledby = input<string | undefined>(undefined)
  readonly ariaDescribedby = input<string | undefined>(undefined)
  readonly name = input<string | undefined>(undefined)
  readonly class = input<string | undefined>(undefined)

  readonly valueChange = output<FilterGroup>()

  protected readonly cls = cls
  private readonly i18n = injectI18n()
  protected readonly id = `um-fb-${++nextFilterBuilderId}`
  private readonly rootEl = viewChild.required<ElementRef<HTMLDivElement>>('rootEl')
  private readonly version = signal(0)
  private state: FilterBuilderState | undefined
  private controller: FilterBuilderController | undefined

  private options(): FilterBuilderOptions {
    return {
      fields: this.fields(),
      value: this.value(),
      defaultValue: this.defaultValue(),
      maxDepth: this.maxDepth(),
      allowGroups: this.allowGroups(),
      required: this.required(),
      disabled: this.disabled(),
      readOnly: this.readOnly(),
      label: this.label(),
      description: this.description(),
      errorMessage: this.errorMessage(),
      validationBehavior: this.validationBehavior(),
      labels: this.labels(),
      i18n: this.i18n(),
      ariaLabel: this.ariaLabel(),
      ariaLabelledby: this.ariaLabelledby(),
      ariaDescribedby: this.ariaDescribedby(),
    }
  }

  private ensureState(): FilterBuilderState {
    if (!this.state) this.state = new FilterBuilderState(this.id, this.options())
    return this.state
  }

  protected readonly view = computed(() => {
    this.version()
    const current = this.ensureState()
    current.sync(this.options())
    return current.view
  })

  constructor() {
    afterNextRender(() => {
      const current = this.ensureState()
      this.controller = new FilterBuilderController(this.rootEl().nativeElement, current, {
        onValueChange: group => this.valueChange.emit(group),
        render: () => this.version.update(v => v + 1),
      })
      this.controller.connect()
    })
    afterRenderEffect(() => {
      this.view()
      untracked(() => this.controller?.sync())
    })
    inject(DestroyRef).onDestroy(() => this.controller?.disconnect())
  }
}
