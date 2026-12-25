import '@umstack/core/css/dropdown'
import '@umstack/core/css/timetable'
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
import { cls, TimetableController } from '@umstack/core'
import { injectI18n } from './i18n.js'
import type {
  TimetableDay,
  TimetableEntry,
  TimetableLabels,
  TimetableMoveEvent,
  TimetableOptions,
  TimetablePeriod,
  TimetableWeek,
} from '@umstack/core'

export { moveTimetableEntry } from '@umstack/core'
export type {
  TimetableDay,
  TimetableEntry,
  TimetableLabels,
  TimetableMoveEvent,
  TimetablePeriod,
  TimetableWeek,
}

@Component({
  selector: 'um-timetable',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `<section #rootEl [class]="cls('timetable', class())" [attr.aria-label]="ariaLabel() ?? label() ?? null"></section>`,
})
export class UmTimetable implements AfterViewInit {
  readonly days = input<readonly TimetableDay[] | undefined>(undefined)
  readonly periods = input<readonly TimetablePeriod[] | undefined>(undefined)
  readonly entries = input<readonly TimetableEntry[] | undefined>(undefined)
  readonly room = input<string | undefined>(undefined)
  readonly defaultRoom = input<string | undefined>(undefined)
  readonly hideRoomFilter = input<boolean | undefined>(undefined)
  readonly week = input<TimetableWeek | '' | undefined>(undefined)
  readonly defaultWeek = input<TimetableWeek | '' | undefined>(undefined)
  readonly hideWeekFilter = input<boolean | undefined>(undefined)
  readonly layout = input<TimetableOptions['layout']>(undefined)
  readonly today = input<string | undefined>(undefined)
  readonly headingLevel = input<number | undefined>(undefined)
  readonly label = input<string | undefined>(undefined)
  readonly ariaLabel = input<string | undefined>(undefined, { alias: 'aria-label' })
  readonly readOnly = input<boolean | undefined>(undefined)
  readonly labels = input<Partial<TimetableLabels> | undefined>(undefined)
  readonly class = input<string | undefined>(undefined)

  readonly roomChange = output<string>()
  readonly weekChange = output<TimetableWeek | ''>()
  readonly selectEntry = output<TimetableEntry>()
  readonly entryMove = output<TimetableMoveEvent>()

  protected readonly cls = cls
  private readonly rootEl = viewChild.required<ElementRef<HTMLElement>>('rootEl')
  private readonly i18n = injectI18n()
  private readonly options = computed<TimetableOptions>(() => ({
    days: this.days(),
    periods: this.periods(),
    entries: this.entries(),
    room: this.room(),
    defaultRoom: this.defaultRoom(),
    hideRoomFilter: this.hideRoomFilter(),
    week: this.week(),
    defaultWeek: this.defaultWeek(),
    hideWeekFilter: this.hideWeekFilter(),
    layout: this.layout(),
    today: this.today(),
    headingLevel: this.headingLevel(),
    label: this.ariaLabel() ?? this.label(),
    readOnly: this.readOnly(),
    labels: this.labels(),
    i18n: this.i18n(),
    onRoomChange: room => this.roomChange.emit(room),
    onWeekChange: week => this.weekChange.emit(week),
    onSelectEntry: entry => this.selectEntry.emit(entry),
    onEntryMove: move => this.entryMove.emit(move),
  }))
  private controller: TimetableController | undefined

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
        this.controller = new TimetableController(root, () => untracked(this.options))
        this.controller.connect()
      })
    })
    inject(DestroyRef).onDestroy(() => this.controller?.disconnect())
  }

  /** The browser gets this content in the page, and its controller takes it over. */
  ngAfterViewInit(): void {
    if (this.server) this.renderer.setProperty(this.rootEl().nativeElement, 'innerHTML', TimetableController.html(this.options()))
  }
}
