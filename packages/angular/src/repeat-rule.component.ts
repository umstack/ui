import '@umstack/core/css/repeat-rule'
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
import { cls, connectRepeatRule, RepeatRuleState, syncRepeatRule } from '@umstack/core'
import type { DayOfWeek, RepeatRuleLabels, RepeatRuleOptions, SemanticColor, ValidationBehavior } from '@umstack/core'
import { injectI18n } from './i18n.js'

export type { RepeatRuleLabels }

let nextRepeatRuleId = 0

@Component({
  selector: 'um-repeat-rule',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `
    <div
      #rootEl
      [class]="cls('repeat-rule', class())"
      role="group"
      [attr.aria-label]="view().groupLabel ?? null"
      [attr.aria-labelledby]="ariaLabelledby() ?? null"
      [attr.aria-describedby]="view().describedBy ?? null"
      [attr.aria-disabled]="disabled() ? 'true' : null"
      [attr.data-color]="color() ?? 'primary'"
      [attr.data-disabled]="disabled() ? 'true' : null"
      [attr.data-invalid]="view().error ? 'true' : null"
    >
      @if (label()) { <span class="repeat-rule-label">{{ label() }}</span> }
      <div class="repeat-rule-row">
        <label class="repeat-rule-field">
          <span class="repeat-rule-field-label">{{ view().captions.frequency }}</span>
          <select class="repeat-rule-select" data-rr-field="freq" [attr.aria-label]="view().frequencyLabel" [disabled]="view().locked">
            @for (item of view().frequencies; track item.value) {
              <option [value]="item.value" [selected]="item.value === view().frequency">{{ item.label }}</option>
            }
          </select>
        </label>
        @if (view().editable) {
          <label class="repeat-rule-field">
            <span class="repeat-rule-field-label">{{ view().captions.interval }}</span>
            <input type="number" class="repeat-rule-input" data-rr-field="interval" [attr.aria-label]="view().intervalLabel" min="1" max="999" [value]="view().intervalText" [disabled]="disabled() ?? false" [readOnly]="readOnly() ?? false" />
          </label>
        }
      </div>

      @if (view().frequency === 'WEEKLY') {
        <div class="repeat-rule-weekdays" role="group" [attr.aria-label]="view().weekdaysLabel">
          @for (wd of view().weekdays; track wd.code) {
            <button type="button" class="repeat-rule-weekday" [attr.data-rr-weekday]="wd.code" [attr.aria-label]="wd.long" [attr.aria-pressed]="wd.selected ? 'true' : 'false'" [disabled]="view().locked">
              {{ wd.short }}
            </button>
          }
        </div>
      }

      @if (view().frequency === 'MONTHLY') {
        <div class="repeat-rule-row">
          <label class="repeat-rule-field">
            <span class="repeat-rule-field-label">{{ view().captions.monthlyMode }}</span>
            <select class="repeat-rule-select" data-rr-field="monthlyMode" [attr.aria-label]="view().monthlyModeLabel" [disabled]="view().locked">
              @for (item of view().monthlyModes; track item.value) {
                <option [value]="item.value" [selected]="item.value === (view().spec.monthlyMode ?? 'monthday')">{{ item.label }}</option>
              }
            </select>
          </label>
          @if (view().spec.monthlyMode !== 'weekday') {
            <label class="repeat-rule-field">
              <span class="repeat-rule-field-label">{{ view().captions.dayOfMonth }}</span>
              <select class="repeat-rule-select" data-rr-field="byMonthDay" [attr.aria-label]="view().dayOfMonthLabel" [disabled]="view().locked">
                @for (item of view().monthDays; track item.value) {
                  <option [value]="item.value" [selected]="item.value === (view().spec.byMonthDay ?? 1)">{{ item.label }}</option>
                }
              </select>
            </label>
          } @else {
            <label class="repeat-rule-field">
              <span class="repeat-rule-field-label">{{ view().captions.ordinal }}</span>
              <select class="repeat-rule-select" data-rr-field="monthlyOrdinal" [attr.aria-label]="view().ordinalLabel" [disabled]="view().locked">
                @for (item of view().ordinals; track item.value) {
                  <option [value]="item.value" [selected]="item.value === (view().spec.monthlyOrdinal ?? 1)">{{ item.label }}</option>
                }
              </select>
            </label>
            <label class="repeat-rule-field">
              <span class="repeat-rule-field-label">{{ view().captions.weekday }}</span>
              <select class="repeat-rule-select" data-rr-field="monthlyWeekday" [attr.aria-label]="view().weekdayLabel" [disabled]="view().locked">
                @for (wd of view().weekdays; track wd.code) {
                  <option [value]="wd.code" [selected]="wd.code === (view().spec.monthlyWeekday ?? 'MO')">{{ wd.long }}</option>
                }
              </select>
            </label>
          }
        </div>
      }

      @if (view().frequency === 'YEARLY') {
        <div class="repeat-rule-row">
          <label class="repeat-rule-field">
            <span class="repeat-rule-field-label">{{ view().captions.month }}</span>
            <select class="repeat-rule-select" data-rr-field="byMonth" [attr.aria-label]="view().monthLabel" [disabled]="view().locked">
              @for (item of view().months; track item.value) {
                <option [value]="item.value" [selected]="item.value === (view().spec.byMonth ?? 1)">{{ item.label }}</option>
              }
            </select>
          </label>
          <label class="repeat-rule-field">
            <span class="repeat-rule-field-label">{{ view().captions.dayOfMonth }}</span>
            <select class="repeat-rule-select" data-rr-field="byMonthDay" [attr.aria-label]="view().dayOfMonthLabel" [disabled]="view().locked">
              @for (item of view().monthDays; track item.value) {
                <option [value]="item.value" [selected]="item.value === (view().spec.byMonthDay ?? 1)">{{ item.label }}</option>
              }
            </select>
          </label>
        </div>
      }

      @if (view().editable) {
        <div class="repeat-rule-row">
          <label class="repeat-rule-field">
            <span class="repeat-rule-field-label">{{ view().captions.ends }}</span>
            <select class="repeat-rule-select" data-rr-field="endMode" [attr.aria-label]="view().endsLabel" [disabled]="view().locked">
              @for (item of view().endModes; track item.value) {
                <option [value]="item.value" [selected]="item.value === view().spec.endMode">{{ item.label }}</option>
              }
            </select>
          </label>
          @if (view().spec.endMode === 'until') {
            <label class="repeat-rule-field">
              <span class="repeat-rule-field-label">{{ view().captions.untilDate }}</span>
              <input type="date" class="repeat-rule-input" data-rr-field="until" [attr.aria-label]="view().untilDateLabel" [attr.min]="view().minUntil ?? null" [attr.max]="view().maxUntil ?? null" [value]="view().untilText" [disabled]="disabled() ?? false" [readOnly]="readOnly() ?? false" />
            </label>
          }
          @if (view().spec.endMode === 'count') {
            <label class="repeat-rule-field">
              <span class="repeat-rule-field-label">{{ view().captions.occurrences }}</span>
              <input type="number" class="repeat-rule-input" data-rr-field="count" [attr.aria-label]="view().occurrencesLabel" min="1" max="9999" [value]="view().countText" [disabled]="disabled() ?? false" [readOnly]="readOnly() ?? false" />
            </label>
          }
        </div>
      }

      @if (view().sentence) { <p class="repeat-rule-summary">{{ view().sentence }}</p> }

      @if (view().editable) {
        <div class="repeat-rule-preview-box">
          <p class="repeat-rule-preview-heading">{{ view().previewHeading }}</p>
          @if (view().preview.length) {
            <ol class="repeat-rule-preview">
              @for (item of view().preview; track item.value) {
                <li class="repeat-rule-preview-item" [attr.data-unavailable]="item.unavailable ? 'true' : null">
                  <time [attr.datetime]="item.value">{{ item.text }}</time>
                  @if (item.unavailable) { <span class="repeat-rule-preview-badge">{{ view().unavailableBadge }}</span> }
                </li>
              }
            </ol>
          } @else {
            <p class="repeat-rule-preview-empty">{{ view().previewEmpty }}</p>
          }
        </div>
      }

      <div class="repeat-rule-helper">
        @if (description()) { <p [id]="id + '-description'" class="repeat-rule-description">{{ description() }}</p> }
        <p [id]="id + '-error'" class="repeat-rule-error" aria-live="polite" [hidden]="!view().error">{{ view().error }}</p>
      </div>
      <p class="repeat-rule-status" role="status">{{ view().status }}</p>
      <input type="hidden" class="repeat-rule-value" [attr.name]="name() ?? null" [value]="view().value" [disabled]="disabled() ?? false" />
      <input type="text" class="repeat-rule-proxy" tabindex="-1" aria-hidden="true" [value]="view().value" [disabled]="disabled() ?? false" [required]="view().behavior === 'native' && !!required() && !readOnly()" />
    </div>
  `,
})
export class UmRepeatRule {
  readonly value = input<string | undefined>(undefined)
  readonly defaultValue = input<string | undefined>(undefined)
  readonly startDate = input<string | undefined>(undefined)
  readonly min = input<string | undefined>(undefined)
  readonly max = input<string | undefined>(undefined)
  readonly unavailableDates = input<readonly string[] | undefined>(undefined)
  readonly isDateUnavailable = input<((date: string) => boolean) | undefined>(undefined)
  readonly previewCount = input<number | undefined>(undefined)
  readonly locale = input<string | undefined>(undefined)
  readonly firstDayOfWeek = input<DayOfWeek | undefined>(undefined)
  readonly required = input<boolean | undefined>(undefined)
  readonly disabled = input<boolean | undefined>(undefined)
  readonly readOnly = input<boolean | undefined>(undefined)
  readonly name = input<string | undefined>(undefined)
  readonly label = input<string | undefined>(undefined)
  readonly ariaLabel = input<string | undefined>(undefined, { alias: 'aria-label' })
  readonly ariaLabelledby = input<string | undefined>(undefined, { alias: 'aria-labelledby' })
  readonly ariaDescribedby = input<string | undefined>(undefined, { alias: 'aria-describedby' })
  readonly description = input<string | undefined>(undefined)
  readonly errorMessage = input<string | undefined>(undefined)
  readonly validationBehavior = input<ValidationBehavior | undefined>(undefined)
  readonly labels = input<Partial<RepeatRuleLabels> | undefined>(undefined)
  readonly formatSentence = input<RepeatRuleOptions['formatSentence']>(undefined)
  readonly color = input<SemanticColor | undefined>(undefined)
  readonly class = input<string | undefined>(undefined)

  readonly valueChange = output<string>()

  protected readonly cls = cls
  protected readonly id = `um-repeat-rule-${++nextRepeatRuleId}`
  private readonly i18n = injectI18n()
  private readonly rootEl = viewChild.required<ElementRef<HTMLElement>>('rootEl')
  private readonly version = signal(0)
  private state: RepeatRuleState | undefined

  protected readonly view = computed(() => {
    this.version()
    const options: RepeatRuleOptions = {
      value: this.value(),
      defaultValue: this.defaultValue(),
      startDate: this.startDate(),
      min: this.min(),
      max: this.max(),
      unavailableDates: this.unavailableDates(),
      isDateUnavailable: this.isDateUnavailable(),
      previewCount: this.previewCount(),
      locale: this.locale(),
      firstDayOfWeek: this.firstDayOfWeek(),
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
      labels: this.labels(),
      i18n: this.i18n(),
      formatSentence: this.formatSentence(),
    }
    this.state ??= new RepeatRuleState(this.id, options)
    this.state.sync(options)
    return this.state.view
  })

  constructor() {
    const destroyRef = inject(DestroyRef)
    afterRenderEffect(() => syncRepeatRule(this.rootEl().nativeElement, this.view()))
    afterNextRender(() => {
      destroyRef.onDestroy(connectRepeatRule(this.rootEl().nativeElement, this.state!, {
        onValueChange: value => this.valueChange.emit(value),
        render: () => this.version.update(v => v + 1),
      }))
    })
  }
}
