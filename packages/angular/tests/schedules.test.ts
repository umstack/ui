import '@angular/compiler'
import { Component, createComponent, PLATFORM_ID, provideZonelessChangeDetection, signal, type Type } from '@angular/core'
import { createApplication } from '@angular/platform-browser'
import type {
  AgendaListMoveEvent,
  AgendaListOptions,
  EventCalendarMoveEvent,
  EventCalendarOptions,
  EventCalendarView,
  GanttChartOptions,
  GanttScale,
  GanttTask,
  GanttTaskChangeEvent,
  ResourceAllocation,
  ResourceAllocationMoveEvent,
  ResourcePlannerOptions,
  ResourcePlannerView,
  ScheduleEvent,
  TimetableEntry,
  TimetableMoveEvent,
  TimetableOptions,
  TimetableWeek,
} from '@umstack/core'
import { agendaListContract } from '../../core/test-support/agenda-list-contract.js'
import { eventCalendarContract } from '../../core/test-support/event-calendar-contract.js'
import { ganttChartContract } from '../../core/test-support/gantt-chart-contract.js'
import { resourcePlannerContract } from '../../core/test-support/resource-planner-contract.js'
import { scheduleServerContract } from '../../core/test-support/schedule-server-contract.js'
import { timetableContract } from '../../core/test-support/timetable-contract.js'
import { UmAgendaList } from '../dist/agenda-list.js'
import { UmEventCalendar } from '../dist/event-calendar.js'
import { UmGanttChart } from '../dist/gantt-chart.js'
import { UmResourcePlanner } from '../dist/resource-planner.js'
import { UmTimetable } from '../dist/timetable.js'

class EventCalendarHost {
  readonly props = signal<EventCalendarOptions>({})
  onViewChange(v: EventCalendarView) { this.props().onViewChange?.(v) }
  onDateChange(d: string) { this.props().onDateChange?.(d) }
  onSelectEvent(e: ScheduleEvent) { this.props().onSelectEvent?.(e) }
  onEventMove(m: EventCalendarMoveEvent) { this.props().onEventMove?.(m) }
}
Component({
  standalone: true,
  imports: [UmEventCalendar],
  template: `
    <um-event-calendar
      [events]="props().events" [view]="props().view" [defaultView]="props().defaultView"
      [date]="props().date" [defaultDate]="props().defaultDate" [today]="props().today"
      [locale]="props().locale" [timeZone]="props().timeZone" [firstDayOfWeek]="props().firstDayOfWeek"
      [showWeekNumbers]="props().showWeekNumbers" [startHour]="props().startHour" [endHour]="props().endHour" [stepMinutes]="props().stepMinutes"
      [label]="props().label" [readOnly]="props().readOnly" [labels]="props().labels"
      (viewChange)="onViewChange($event)" (dateChange)="onDateChange($event)"
      (selectEvent)="onSelectEvent($event)" (eventMove)="onEventMove($event)"
    />
  `,
})(EventCalendarHost)

class TimetableHost {
  readonly props = signal<TimetableOptions>({})
  onRoomChange(r: string) { this.props().onRoomChange?.(r) }
  onWeekChange(w: TimetableWeek | '') { this.props().onWeekChange?.(w) }
  onSelectEntry(e: TimetableEntry) { this.props().onSelectEntry?.(e) }
  onEntryMove(m: TimetableMoveEvent) { this.props().onEntryMove?.(m) }
}
Component({
  standalone: true,
  imports: [UmTimetable],
  template: `
    <um-timetable
      [days]="props().days" [periods]="props().periods" [entries]="props().entries"
      [room]="props().room" [defaultRoom]="props().defaultRoom" [hideRoomFilter]="props().hideRoomFilter"
      [week]="props().week" [defaultWeek]="props().defaultWeek" [hideWeekFilter]="props().hideWeekFilter"
      [layout]="props().layout" [today]="props().today" [headingLevel]="props().headingLevel"
      (weekChange)="onWeekChange($event)"
      [label]="props().label" [readOnly]="props().readOnly" [labels]="props().labels"
      (roomChange)="onRoomChange($event)" (selectEntry)="onSelectEntry($event)" (entryMove)="onEntryMove($event)"
    />
  `,
})(TimetableHost)

class AgendaListHost {
  readonly props = signal<AgendaListOptions>({})
  onSelectEvent(e: ScheduleEvent) { this.props().onSelectEvent?.(e) }
  onEventMove(m: AgendaListMoveEvent) { this.props().onEventMove?.(m) }
}
Component({
  standalone: true,
  imports: [UmAgendaList],
  template: `
    <um-agenda-list
      [events]="props().events" [startDate]="props().startDate" [endDate]="props().endDate"
      [showEmptyDays]="props().showEmptyDays" [today]="props().today" [locale]="props().locale"
      [timeZone]="props().timeZone" [headingLevel]="props().headingLevel" [label]="props().label"
      [readOnly]="props().readOnly" [allowMove]="!!props().onEventMove" [labels]="props().labels"
      (selectEvent)="onSelectEvent($event)" (eventMove)="onEventMove($event)"
    />
  `,
})(AgendaListHost)

class GanttChartHost {
  readonly props = signal<GanttChartOptions>({})
  onScaleChange(s: GanttScale) { this.props().onScaleChange?.(s) }
  onSelectTask(t: GanttTask) { this.props().onSelectTask?.(t) }
  onTaskChange(c: GanttTaskChangeEvent) { this.props().onTaskChange?.(c) }
}
Component({
  standalone: true,
  imports: [UmGanttChart],
  template: `
    <um-gantt-chart
      [tasks]="props().tasks" [links]="props().links" [scale]="props().scale"
      [defaultScale]="props().defaultScale" [today]="props().today" [locale]="props().locale"
      [firstDayOfWeek]="props().firstDayOfWeek" [label]="props().label"
      [readOnly]="props().readOnly" [labels]="props().labels"
      (scaleChange)="onScaleChange($event)" (selectTask)="onSelectTask($event)" (taskChange)="onTaskChange($event)"
    />
  `,
})(GanttChartHost)

class ResourcePlannerHost {
  readonly props = signal<ResourcePlannerOptions>({})
  onViewChange(v: ResourcePlannerView) { this.props().onViewChange?.(v) }
  onDateChange(d: string) { this.props().onDateChange?.(d) }
  onGroupChange(g: string) { this.props().onGroupChange?.(g) }
  onSelectAllocation(a: ResourceAllocation) { this.props().onSelectAllocation?.(a) }
  onAllocationMove(m: ResourceAllocationMoveEvent) { this.props().onAllocationMove?.(m) }
}
Component({
  standalone: true,
  imports: [UmResourcePlanner],
  template: `
    <um-resource-planner
      [resources]="props().resources" [allocations]="props().allocations"
      [view]="props().view" [defaultView]="props().defaultView" [date]="props().date"
      [defaultDate]="props().defaultDate" [group]="props().group" [defaultGroup]="props().defaultGroup"
      [today]="props().today" [locale]="props().locale" [timeZone]="props().timeZone"
      [firstDayOfWeek]="props().firstDayOfWeek" [startHour]="props().startHour" [endHour]="props().endHour"
      [stepMinutes]="props().stepMinutes" [label]="props().label" [readOnly]="props().readOnly"
      [labels]="props().labels"
      (viewChange)="onViewChange($event)" (dateChange)="onDateChange($event)" (groupChange)="onGroupChange($event)"
      (selectAllocation)="onSelectAllocation($event)" (allocationMove)="onAllocationMove($event)"
    />
  `,
})(ResourcePlannerHost)

function makeHarness<P extends object>(Host: Type<{ props: ReturnType<typeof signal<P>> }>) {
  return async (initial: P) => {
    const app = await createApplication({ providers: [provideZonelessChangeDetection()] })
    const container = document.createElement('div')
    document.body.append(container)
    const ref = createComponent(Host, { environmentInjector: app.injector, hostElement: container })
    ref.instance.props.set(initial)
    app.attachView(ref.hostView)
    const flush = async () => {
      app.tick()
      await Promise.resolve()
      app.tick()
    }
    await flush()
    let destroyed = false
    return {
      container,
      flush,
      async update(next: Partial<P>) {
        ref.instance.props.update(current => ({ ...current, ...next }))
        await flush()
      },
      destroy() {
        if (destroyed) return
        destroyed = true
        ref.destroy()
        app.destroy()
      },
    }
  }
}

eventCalendarContract('Angular', makeHarness(EventCalendarHost))
timetableContract('Angular', makeHarness(TimetableHost))
agendaListContract('Angular', makeHarness(AgendaListHost))
ganttChartContract('Angular', makeHarness(GanttChartHost))
resourcePlannerContract('Angular', makeHarness(ResourcePlannerHost))

const hosts = {
  AgendaList: AgendaListHost, EventCalendar: EventCalendarHost, GanttChart: GanttChartHost, ResourcePlanner: ResourcePlannerHost, Timetable: TimetableHost,
}
scheduleServerContract('Angular', async (name, props) => {
  // What @angular/platform-server does to a component: it renders once, without the browser's render hooks.
  const app = await createApplication({ providers: [provideZonelessChangeDetection(), { provide: PLATFORM_ID, useValue: 'server' }] })
  const container = document.createElement('div')
  const ref = createComponent(hosts[name] as Type<{ props: { set: (props: object) => void } }>, { environmentInjector: app.injector, hostElement: container })
  ref.instance.props.set(props)
  app.attachView(ref.hostView)
  app.tick()
  const html = container.innerHTML
  ref.destroy()
  app.destroy()
  return html
}, undefined, true)
