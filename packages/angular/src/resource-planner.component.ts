import '@umstack/core/css/dropdown'
import '@umstack/core/css/resource-planner'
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
import { cls, ResourcePlannerController } from '@umstack/core'
import { injectI18n } from './i18n.js'
import type {
  DayOfWeek,
  PlannerResource,
  ResourceAllocation,
  ResourceAllocationMoveEvent,
  ResourcePlannerLabels,
  ResourcePlannerOptions,
  ResourcePlannerView,
} from '@umstack/core'

export { moveResourceAllocation } from '@umstack/core'
export type {
  PlannerResource,
  ResourceAllocation,
  ResourceAllocationMoveEvent,
  ResourcePlannerLabels,
  ResourcePlannerView,
}

@Component({
  selector: 'um-resource-planner',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `<section #rootEl [class]="cls('resource-planner', class())" [attr.aria-label]="ariaLabel() ?? label() ?? null"></section>`,
})
export class UmResourcePlanner implements AfterViewInit {
  readonly resources = input<readonly PlannerResource[] | undefined>(undefined)
  readonly allocations = input<readonly ResourceAllocation[] | undefined>(undefined)
  readonly view = input<ResourcePlannerView | undefined>(undefined)
  readonly defaultView = input<ResourcePlannerView | undefined>(undefined)
  readonly date = input<string | undefined>(undefined)
  readonly defaultDate = input<string | undefined>(undefined)
  readonly group = input<string | undefined>(undefined)
  readonly defaultGroup = input<string | undefined>(undefined)
  readonly today = input<string | undefined>(undefined)
  readonly locale = input<string | undefined>(undefined)
  readonly timeZone = input<string | undefined>(undefined)
  readonly firstDayOfWeek = input<DayOfWeek | undefined>(undefined)
  readonly startHour = input<number | undefined>(undefined)
  readonly endHour = input<number | undefined>(undefined)
  readonly stepMinutes = input<number | undefined>(undefined)
  readonly label = input<string | undefined>(undefined)
  readonly ariaLabel = input<string | undefined>(undefined, { alias: 'aria-label' })
  readonly readOnly = input<boolean | undefined>(undefined)
  readonly labels = input<Partial<ResourcePlannerLabels> | undefined>(undefined)
  readonly class = input<string | undefined>(undefined)

  readonly viewChange = output<ResourcePlannerView>()
  readonly dateChange = output<string>()
  readonly groupChange = output<string>()
  readonly selectAllocation = output<ResourceAllocation>()
  readonly allocationMove = output<ResourceAllocationMoveEvent>()

  protected readonly cls = cls
  private readonly rootEl = viewChild.required<ElementRef<HTMLElement>>('rootEl')
  private readonly i18n = injectI18n()
  private readonly options = computed<ResourcePlannerOptions>(() => ({
    resources: this.resources(),
    allocations: this.allocations(),
    view: this.view(),
    defaultView: this.defaultView(),
    date: this.date(),
    defaultDate: this.defaultDate(),
    group: this.group(),
    defaultGroup: this.defaultGroup(),
    today: this.today(),
    locale: this.locale(),
    timeZone: this.timeZone(),
    firstDayOfWeek: this.firstDayOfWeek(),
    startHour: this.startHour(),
    endHour: this.endHour(),
    stepMinutes: this.stepMinutes(),
    label: this.ariaLabel() ?? this.label(),
    readOnly: this.readOnly(),
    labels: this.labels(),
    i18n: this.i18n(),
    onViewChange: view => this.viewChange.emit(view),
    onDateChange: date => this.dateChange.emit(date),
    onGroupChange: group => this.groupChange.emit(group),
    onSelectAllocation: allocation => this.selectAllocation.emit(allocation),
    onAllocationMove: move => this.allocationMove.emit(move),
  }))
  private controller: ResourcePlannerController | undefined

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
        this.controller = new ResourcePlannerController(root, () => untracked(this.options))
        this.controller.connect()
      })
    })
    inject(DestroyRef).onDestroy(() => this.controller?.disconnect())
  }

  /** The browser gets this content in the page, and its controller takes it over. */
  ngAfterViewInit(): void {
    if (this.server) this.renderer.setProperty(this.rootEl().nativeElement, 'innerHTML', ResourcePlannerController.html(this.options()))
  }
}
