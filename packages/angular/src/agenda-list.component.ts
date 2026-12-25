import '@umstack/core/css/agenda-list'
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
import { AgendaListController, cls } from '@umstack/core'
import { injectI18n } from './i18n.js'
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
export class UmAgendaList implements AfterViewInit {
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
  private readonly i18n = injectI18n()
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
    i18n: this.i18n(),
    onSelectEvent: event => this.selectEvent.emit(event),
    onEventMove: this.allowMove() ? move => this.eventMove.emit(move) : undefined,
  }))
  private controller: AgendaListController | undefined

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
        this.controller = new AgendaListController(root, () => untracked(this.options))
        this.controller.connect()
      })
    })
    inject(DestroyRef).onDestroy(() => this.controller?.disconnect())
  }

  /** The browser gets this content in the page, and its controller takes it over. */
  ngAfterViewInit(): void {
    if (this.server) this.renderer.setProperty(this.rootEl().nativeElement, 'innerHTML', AgendaListController.html(this.options()))
  }
}
