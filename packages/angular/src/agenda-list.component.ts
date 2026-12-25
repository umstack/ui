import '@umstack/core/css/agenda-list'
import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  input,
  output,
  untracked,
  viewChild,
} from '@angular/core'
import { AgendaListController, cls } from '@umstack/core'
import type {
  AgendaListLabels,
  AgendaListMoveEvent,
  AgendaListOptions,
  ScheduleEvent,
} from '@umstack/core'

export type {
  AgendaListLabels,
  AgendaListMoveEvent,
  ScheduleEvent,
}

@Component({
  selector: 'um-agenda-list',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `<section #rootEl [class]="cls('agenda-list', class())" [attr.aria-label]="ariaLabel() ?? label() ?? null"></section>`,
})
export class UmAgendaList {
  readonly events = input<readonly ScheduleEvent[] | undefined>(undefined)
  readonly startDate = input<string | undefined>(undefined)
  readonly endDate = input<string | undefined>(undefined)
  readonly showEmptyDays = input<boolean | undefined>(undefined)
  readonly today = input<string | undefined>(undefined)
  readonly locale = input<string | undefined>(undefined)
  readonly timeZone = input<string | undefined>(undefined)
  readonly headingLevel = input<number | undefined>(undefined)
  readonly label = input<string | undefined>(undefined)
  readonly ariaLabel = input<string | undefined>(undefined, { alias: 'aria-label' })
  readonly readOnly = input<boolean | undefined>(undefined)
  readonly allowMove = input<boolean | undefined>(undefined)
  readonly labels = input<Partial<AgendaListLabels> | undefined>(undefined)
  readonly class = input<string | undefined>(undefined)

  readonly selectEvent = output<ScheduleEvent>()
  readonly eventMove = output<AgendaListMoveEvent>()

  protected readonly cls = cls
  private readonly rootEl = viewChild.required<ElementRef<HTMLElement>>('rootEl')
  private readonly options = computed<AgendaListOptions>(() => ({
    events: this.events(),
    startDate: this.startDate(),
    endDate: this.endDate(),
    showEmptyDays: this.showEmptyDays(),
    today: this.today(),
    locale: this.locale(),
    timeZone: this.timeZone(),
    headingLevel: this.headingLevel(),
    label: this.ariaLabel() ?? this.label(),
    readOnly: this.readOnly(),
    labels: this.labels(),
    onSelectEvent: event => this.selectEvent.emit(event),
    onEventMove: this.allowMove() ? move => this.eventMove.emit(move) : undefined,
  }))
  private controller: AgendaListController | undefined

  constructor() {
    afterRenderEffect(() => {
      this.options()
      const root = this.rootEl().nativeElement
      untracked(() => {
        if (this.controller) {
          this.controller.sync()
          return
        }
        this.controller = new AgendaListController(root, () => untracked(this.options))
        this.controller.connect()
      })
    })
    inject(DestroyRef).onDestroy(() => this.controller?.disconnect())
  }
}
