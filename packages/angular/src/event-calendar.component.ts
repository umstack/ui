import '@umstack/core/css/dropdown'
import '@umstack/core/css/event-calendar'
import { isPlatformServer } from '@angular/common'
import {
  afterRenderEffect,
  type AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  input,
  output,
  PLATFORM_ID,
  Renderer2,
  untracked,
  viewChild,
} from '@angular/core'
import { cls, EventCalendarController } from '@umstack/core'
import { injectI18n } from './i18n.js'
import type {
  DayOfWeek,
  EventCalendarLabels,
  EventCalendarMoveEvent,
  EventCalendarOptions,
  EventCalendarView,
  ScheduleEvent,
} from '@umstack/core'

export { moveScheduleEvent } from '@umstack/core'
export type {
  EventCalendarLabels,
  EventCalendarMoveEvent,
  EventCalendarView,
  ScheduleEvent,
}

@Component({
  selector: 'um-event-calendar',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `<section #rootEl [class]="cls('event-calendar', class())" [attr.aria-label]="ariaLabel() ?? label() ?? null"></section>`,
})
export class UmEventCalendar implements AfterViewInit {
  readonly events = input<readonly ScheduleEvent[] | undefined>(undefined)
  readonly view = input<EventCalendarView | undefined>(undefined)
  readonly defaultView = input<EventCalendarView | undefined>(undefined)
  readonly date = input<string | undefined>(undefined)
  readonly defaultDate = input<string | undefined>(undefined)
  readonly today = input<string | undefined>(undefined)
  readonly locale = input<string | undefined>(undefined)
  readonly timeZone = input<string | undefined>(undefined)
  readonly firstDayOfWeek = input<DayOfWeek | undefined>(undefined)
  readonly showWeekNumbers = input<boolean | undefined>(undefined)
  readonly startHour = input<number | undefined>(undefined)
  readonly endHour = input<number | undefined>(undefined)
  readonly stepMinutes = input<number | undefined>(undefined)
  readonly label = input<string | undefined>(undefined)
  readonly ariaLabel = input<string | undefined>(undefined, { alias: 'aria-label' })
  readonly readOnly = input<boolean | undefined>(undefined)
  readonly labels = input<Partial<EventCalendarLabels> | undefined>(undefined)
  readonly class = input<string | undefined>(undefined)

  readonly viewChange = output<EventCalendarView>()
  readonly dateChange = output<string>()
  readonly selectEvent = output<ScheduleEvent>()
  readonly eventMove = output<EventCalendarMoveEvent>()

  protected readonly cls = cls
  private readonly rootEl = viewChild.required<ElementRef<HTMLElement>>('rootEl')
  private readonly i18n = injectI18n()
  private readonly options = computed<EventCalendarOptions>(() => ({
    events: this.events(),
    view: this.view(),
    defaultView: this.defaultView(),
    date: this.date(),
    defaultDate: this.defaultDate(),
    today: this.today(),
    locale: this.locale(),
    timeZone: this.timeZone(),
    firstDayOfWeek: this.firstDayOfWeek(),
    showWeekNumbers: this.showWeekNumbers(),
    startHour: this.startHour(),
    endHour: this.endHour(),
    stepMinutes: this.stepMinutes(),
    label: this.ariaLabel() ?? this.label(),
    readOnly: this.readOnly(),
    labels: this.labels(),
    i18n: this.i18n(),
    onViewChange: view => this.viewChange.emit(view),
    onDateChange: date => this.dateChange.emit(date),
    onSelectEvent: event => this.selectEvent.emit(event),
    onEventMove: move => this.eventMove.emit(move),
  }))
  private controller: EventCalendarController | undefined

  private readonly server = isPlatformServer(inject(PLATFORM_ID))
  private readonly renderer = inject(Renderer2)

  constructor() {
    afterRenderEffect(() => {
      this.options()
      const root = this.rootEl().nativeElement
      untracked(() => {
        if (this.controller) {
          this.controller.sync()
          return
        }
        this.controller = new EventCalendarController(root, () => untracked(this.options))
        this.controller.connect()
      })
    })
    inject(DestroyRef).onDestroy(() => this.controller?.disconnect())
  }

  /** The browser gets this content in the page, and its controller takes it over. */
  ngAfterViewInit(): void {
    if (this.server) this.renderer.setProperty(this.rootEl().nativeElement, 'innerHTML', EventCalendarController.html(this.options()))
  }
}
