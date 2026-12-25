import '@umstack/core/css/timetable'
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
import { cls, TimetableController } from '@umstack/core'
import type {
  TimetableDay,
  TimetableEntry,
  TimetableLabels,
  TimetableMoveEvent,
  TimetableOptions,
  TimetablePeriod,
} from '@umstack/core'

export { moveTimetableEntry } from '@umstack/core'
export type {
  TimetableDay,
  TimetableEntry,
  TimetableLabels,
  TimetableMoveEvent,
  TimetablePeriod,
}

@Component({
  selector: 'um-timetable',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `<section #rootEl [class]="cls('timetable', class())" [attr.aria-label]="ariaLabel() ?? label() ?? null"></section>`,
})
export class UmTimetable {
  readonly days = input<readonly TimetableDay[] | undefined>(undefined)
  readonly periods = input<readonly TimetablePeriod[] | undefined>(undefined)
  readonly entries = input<readonly TimetableEntry[] | undefined>(undefined)
  readonly room = input<string | undefined>(undefined)
  readonly defaultRoom = input<string | undefined>(undefined)
  readonly hideRoomFilter = input<boolean | undefined>(undefined)
  readonly label = input<string | undefined>(undefined)
  readonly ariaLabel = input<string | undefined>(undefined, { alias: 'aria-label' })
  readonly readOnly = input<boolean | undefined>(undefined)
  readonly labels = input<Partial<TimetableLabels> | undefined>(undefined)
  readonly class = input<string | undefined>(undefined)

  readonly roomChange = output<string>()
  readonly selectEntry = output<TimetableEntry>()
  readonly entryMove = output<TimetableMoveEvent>()

  protected readonly cls = cls
  private readonly rootEl = viewChild.required<ElementRef<HTMLElement>>('rootEl')
  private readonly options = computed<TimetableOptions>(() => ({
    days: this.days(),
    periods: this.periods(),
    entries: this.entries(),
    room: this.room(),
    defaultRoom: this.defaultRoom(),
    hideRoomFilter: this.hideRoomFilter(),
    label: this.ariaLabel() ?? this.label(),
    readOnly: this.readOnly(),
    labels: this.labels(),
    onRoomChange: room => this.roomChange.emit(room),
    onSelectEntry: entry => this.selectEntry.emit(entry),
    onEntryMove: move => this.entryMove.emit(move),
  }))
  private controller: TimetableController | undefined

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
}
