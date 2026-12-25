import '@umstack/core/css/working-hours'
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
import { cls, connectWorkingHours, syncWorkingHours, WorkingHoursState } from '@umstack/core'
import type { DayOfWeek, ValidationBehavior, WorkingHoursLabels, WorkingHoursOptions, WorkingHoursSchedule } from '@umstack/core'

export type { WorkingHoursLabels, WorkingHoursSchedule }

let nextWorkingHoursId = 0

@Component({
  selector: 'um-working-hours',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `
    <div
      #rootEl
      [class]="cls('working-hours', class())"
      role="group"
      [attr.aria-label]="view().groupLabel ?? null"
      [attr.aria-labelledby]="ariaLabelledby() ?? null"
      [attr.aria-describedby]="view().describedBy ?? null"
      [attr.aria-disabled]="disabled() ? 'true' : null"
      [attr.data-disabled]="disabled() ? 'true' : null"
      [attr.data-invalid]="view().error ? 'true' : null"
    >
      @if (label()) { <span class="working-hours-label">{{ label() }}</span> }
      <div class="working-hours-days">
        @for (day of view().days; track day.day) {
          <div class="working-hours-day" [attr.data-day]="day.day" [attr.data-invalid]="day.error ? 'true' : null">
            <div class="working-hours-day-head">
              <span class="working-hours-day-name">{{ day.label }}</span>
              <label class="working-hours-closed-toggle">
                <input type="checkbox" [attr.data-wh-closed]="day.day" [checked]="day.closed" [disabled]="view().locked" [attr.aria-label]="day.closedLabel" />
                <span>{{ labels()?.closed ?? 'Closed' }}</span>
              </label>
              <div class="working-hours-actions">
                @if (day.canAddBreak) {
                  <button type="button" class="working-hours-btn" [attr.data-wh-add-break]="day.day" [attr.aria-label]="day.addBreakLabel">{{ labels()?.addBreak ?? 'Add break' }}</button>
                }
                @if (!view().locked) {
                  <button type="button" class="working-hours-btn" [attr.data-wh-copy-open]="day.day" [attr.aria-label]="day.copyLabel" [attr.aria-expanded]="day.copyOpen ? 'true' : 'false'">{{ labels()?.copy ?? 'Copy to other days' }}</button>
                }
              </div>
            </div>
            @if (!day.closed) {
              <div class="working-hours-shifts">
                @for (shift of day.shifts; track shift.index) {
                  <div>
                    <div class="working-hours-shift-row">
                      <input type="time" class="working-hours-time" data-wh-time="start" [attr.data-wh-day]="day.day" [attr.data-wh-shift]="shift.index" [value]="shift.start" [disabled]="disabled() ?? false" [readOnly]="readOnly() ?? false" [attr.aria-label]="shift.startLabel" [attr.aria-invalid]="shift.error ? 'true' : null" />
                      <span class="working-hours-dash" aria-hidden="true">–</span>
                      <input type="time" class="working-hours-time" data-wh-time="end" [attr.data-wh-day]="day.day" [attr.data-wh-shift]="shift.index" [value]="shift.end" [disabled]="disabled() ?? false" [readOnly]="readOnly() ?? false" [attr.aria-label]="shift.endLabel" [attr.aria-invalid]="shift.error ? 'true' : null" />
                      @if (shift.overnight) { <span class="working-hours-badge" data-overnight="true">{{ shift.overnightBadge }}</span> }
                      @if (shift.canRemove) {
                        <button type="button" class="working-hours-btn" [attr.data-wh-day]="day.day" [attr.data-wh-remove-shift]="shift.index" [attr.aria-label]="shift.removeLabel">×</button>
                      }
                    </div>
                    @if (shift.breakAfter) { <div class="working-hours-break">{{ shift.breakAfter }}</div> }
                  </div>
                }
              </div>
            }
            @if (day.copyOpen) {
              <div class="working-hours-copy-panel">
                <p class="working-hours-copy-title">{{ day.copyHeading }}</p>
                <div class="working-hours-copy-presets">
                  <button type="button" class="working-hours-btn" data-wh-copy-preset="weekdays">{{ view().copyWeekdaysLabel }}</button>
                  <button type="button" class="working-hours-btn" data-wh-copy-preset="weekend">{{ view().copyWeekendLabel }}</button>
                  <button type="button" class="working-hours-btn" data-wh-copy-preset="all">{{ view().copyAllLabel }}</button>
                </div>
                <div class="working-hours-copy-targets">
                  @for (target of day.copyTargets; track target.day) {
                    <label class="working-hours-copy-option">
                      <input type="checkbox" [attr.data-wh-copy-target]="target.day" [checked]="target.checked" />
                      <span>{{ target.shortLabel }}</span>
                    </label>
                  }
                </div>
                <div class="working-hours-copy-footer">
                  <button type="button" class="working-hours-btn" data-wh-copy-preset="apply">{{ view().copyApplyLabel }}</button>
                  <button type="button" class="working-hours-btn" data-wh-copy-preset="cancel">{{ view().copyCancelLabel }}</button>
                </div>
              </div>
            }
            @if (day.error) { <p class="working-hours-day-error">{{ day.error }}</p> }
          </div>
        }
      </div>
      <div class="working-hours-helper">
        @if (description()) { <p [id]="id + '-description'" class="working-hours-description">{{ description() }}</p> }
        <p [id]="id + '-error'" class="working-hours-error" aria-live="polite" [hidden]="!view().error">{{ view().error }}</p>
      </div>
      <p class="working-hours-status" role="status">{{ view().status }}</p>
      <input type="hidden" class="working-hours-value" [attr.name]="name() ?? null" [value]="view().serialized" [disabled]="disabled() ?? false" />
      <input type="text" class="working-hours-proxy" tabindex="-1" aria-hidden="true" [value]="view().serialized" [disabled]="disabled() ?? false" />
    </div>
  `,
})
export class UmWorkingHours {
  readonly value = input<WorkingHoursSchedule | undefined>(undefined)
  readonly defaultValue = input<WorkingHoursSchedule | undefined>(undefined)
  readonly locale = input<string | undefined>(undefined)
  readonly firstDayOfWeek = input<DayOfWeek | undefined>(undefined)
  readonly allowOvernight = input<boolean | undefined>(undefined)
  readonly maxShiftsPerDay = input<number | undefined>(undefined)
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
  readonly labels = input<Partial<WorkingHoursLabels> | undefined>(undefined)
  readonly class = input<string | undefined>(undefined)

  readonly valueChange = output<WorkingHoursSchedule>()

  protected readonly cls = cls
  protected readonly id = `um-working-hours-${++nextWorkingHoursId}`
  private readonly rootEl = viewChild.required<ElementRef<HTMLElement>>('rootEl')
  private readonly version = signal(0)
  private state: WorkingHoursState | undefined

  protected readonly view = computed(() => {
    this.version()
    const options: WorkingHoursOptions = {
      value: this.value(),
      defaultValue: this.defaultValue(),
      locale: this.locale(),
      firstDayOfWeek: this.firstDayOfWeek(),
      allowOvernight: this.allowOvernight(),
      maxShiftsPerDay: this.maxShiftsPerDay(),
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
    }
    this.state ??= new WorkingHoursState(this.id, options)
    this.state.sync(options)
    return this.state.view
  })

  constructor() {
    const destroyRef = inject(DestroyRef)
    afterRenderEffect(() => syncWorkingHours(this.rootEl().nativeElement, this.view()))
    afterNextRender(() => {
      destroyRef.onDestroy(connectWorkingHours(this.rootEl().nativeElement, this.state!, {
        onValueChange: value => this.valueChange.emit(value),
        render: () => this.version.update(v => v + 1),
      }))
    })
  }
}
