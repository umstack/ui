import type {
  AgendaListLabels,
  EventCalendarLabels,
  GanttChartLabels,
  GanttTask,
  PlannerResource,
  ResourceAllocation,
  ResourcePlannerLabels,
  ScheduleEvent,
  TimetableDay,
  TimetableEntry,
  TimetableLabels,
  TimetablePeriod,
} from '@umstack/core'
import { getContentLocale } from './i18n'

export const scheduleAnchorDate = '2026-09-15'

const ukPlural = new Intl.PluralRules('uk')
/** 1 подія, 2 події, 5 подій. */
const ukEvents = (count: number) => `${count} ${{ one: 'подія', few: 'події' }[ukPlural.select(count) as string] ?? 'подій'}`

/** Messages about a move, which the calendar, the planner and the timetable word in the same way. */
const ukMove = {
  lifted: (title: string, place: string) => `Взято «${title}»: ${place}. Стрілки змінюють місце, Enter відпускає, Escape скасовує.`,
  target: (place: string) => `Нове місце: ${place}`,
  moving: (title: string, place: string) => `«${title}» переноситься: ${place}…`,
  movedTo: (title: string, place: string) => `«${title}» перенесено: ${place}.`,
  returned: (title: string, place: string) => `«${title}» не перенесено. Місце лишилося те саме: ${place}.`,
  cancelled: (title: string) => `Перенесення «${title}» скасовано.`,
}

export function sampleScheduleEvents(locale = getContentLocale()): ScheduleEvent[] {
  if (locale === 'uk') {
    return [
      { id: 'conf', title: 'Осіння конференція факультету', start: '2026-09-14', end: '2026-09-16', allDay: true, color: 'secondary', location: 'Головний корпус' },
      { id: 'algebra', title: 'Лекція: Лінійна алгебра', start: '2026-09-15T09:00', end: '2026-09-15T10:30', color: 'primary', location: 'Ауд. 204' },
      { id: 'seminar', title: 'Семінар: Дискретна математика', start: '2026-09-15T09:30', end: '2026-09-15T11:00', color: 'success', location: 'Ауд. 312' },
      { id: 'consult', title: 'Консультація з курсової', start: '2026-09-16T14:00', end: '2026-09-16T15:30', color: 'default', location: 'Каб. 108' },
      { id: 'hackathon', title: 'Нічний хакатон ІТ-кафедри', start: '2026-09-15T22:00', end: '2026-09-16T02:00', color: 'warning', location: 'Коворкінг' },
    ]
  }
  return [
    { id: 'conf', title: 'Autumn Faculty Conference', start: '2026-09-14', end: '2026-09-16', allDay: true, color: 'secondary', location: 'Main Hall' },
    { id: 'algebra', title: 'Lecture: Linear Algebra', start: '2026-09-15T09:00', end: '2026-09-15T10:30', color: 'primary', location: 'Room 204' },
    { id: 'seminar', title: 'Seminar: Discrete Math', start: '2026-09-15T09:30', end: '2026-09-15T11:00', color: 'success', location: 'Room 312' },
    { id: 'consult', title: 'Thesis office hours', start: '2026-09-16T14:00', end: '2026-09-16T15:30', color: 'default', location: 'Room 108' },
    { id: 'hackathon', title: 'Overnight Coding Sprint', start: '2026-09-15T22:00', end: '2026-09-16T02:00', color: 'warning', location: 'Innovation Lab' },
  ]
}

export function eventCalendarLocaleLabels(locale = getContentLocale()): Partial<EventCalendarLabels> | undefined {
  if (locale !== 'uk') return undefined
  return {
    previous: 'Попередній період',
    next: 'Наступний період',
    today: 'Сьогодні',
    viewGroup: 'Вигляд календаря',
    month: 'Місяць',
    week: 'Тиждень',
    day: 'День',
    allDay: 'Весь день',
    noEvents: 'Подій немає.',
    moreEvents: count => `Ще ${count}`,
    moveHandle: title => `Перемістити «${title}»`,
    moveMenu: title => `Перенести «${title}»`,
    moveEarlier: 'Перенести раніше',
    moveLater: 'Перенести пізніше',
    movePreviousDay: 'На попередній день',
    moveNextDay: 'На наступний день',
    extendDuration: 'Подовжити тривалість',
    shortenDuration: 'Скоротити тривалість',
    continuesBefore: 'Почалося попереднього дня',
    continuesAfter: 'Триває наступного дня',
    ...ukMove,
    target: time => `Новий час: ${time}`,
    returned: (title, time) => `«${title}» не перенесено. Час лишився той самий: ${time}.`,
    keyboardInstructions: 'Пробіл або Enter — узяти, стрілки — змінити час, Shift і стрілки — змінити тривалість, Пробіл або Enter — відпустити, Escape — скасувати.',
    openDay: date => `Відкрити день: ${date}`,
    weekNumber: week => `Тиждень ${week}`,
    repeatedHour: time => `${time} (вдруге)`,
  }
}

export function sampleTimetableData(locale = getContentLocale()): {
  days: TimetableDay[]
  periods: TimetablePeriod[]
  entries: TimetableEntry[]
  labels?: Partial<TimetableLabels>
} {
  const periods: TimetablePeriod[] = [
    { id: 'p1', number: 1, startTime: '08:30', endTime: '10:05' },
    { id: 'p2', number: 2, startTime: '10:20', endTime: '11:55' },
    { id: 'p3', number: 3, startTime: '12:15', endTime: '13:50' },
  ]
  if (locale === 'uk') {
    return {
      days: [
        { id: 'mon', label: 'Понеділок' },
        { id: 'tue', label: 'Вівторок' },
        { id: 'wed', label: 'Середа' },
        { id: 'thu', label: 'Четвер' },
      ],
      periods,
      entries: [
        { id: 'alg', day: 'mon', period: 'p1', title: 'Лінійна алгебра', room: 'Ауд. 204', teacher: 'О. Коваль', group: 'КН-21', color: 'primary' },
        { id: 'phys', day: 'mon', period: 'p1', title: 'Фізика (конфлікт)', room: 'Ауд. 204', teacher: 'І. Бондар', group: 'КН-22', color: 'warning' },
        { id: 'prog', day: 'tue', period: 'p2', title: 'Алгоритми і структури даних', room: 'Лаб. 305', teacher: 'Т. Мельник', group: 'КН-21', color: 'success' },
        { id: 'hist', day: 'wed', period: 'p1', title: 'Історія України', room: 'Ауд. 108', teacher: 'М. Савченко', group: ['КН-21', 'КН-22'], color: 'secondary' },
        { id: 'db', day: 'wed', period: 'p2', title: 'Бази даних', room: 'Лаб. 305', teacher: 'Т. Мельник', group: 'КН-21', week: 'odd', color: 'success' },
        { id: 'net', day: 'wed', period: 'p2', title: 'Комп’ютерні мережі', room: 'Лаб. 305', teacher: 'І. Бондар', group: 'КН-21', week: 'even', color: 'primary' },
        { id: 'lab', day: 'thu', period: 'p1', span: 2, title: 'Практикум із програмування', room: 'Лаб. 305', teacher: 'Т. Мельник', group: 'КН-21', color: 'success' },
        { id: 'eng', day: 'thu', period: 'p3', title: 'Академічна англійська', room: 'Ауд. 108', teacher: 'Н. Шевченко', group: 'КН-21', color: 'default' },
      ],
      labels: {
        periodColumn: 'Пара',
        roomFilter: 'Фільтр за аудиторією',
        allRooms: 'Усі аудиторії',
        emptyCell: 'Вільно',
        weekFilter: 'Фільтр за тижнем',
        bothWeeks: 'Обидва тижні',
        oddWeek: 'Непарні тижні',
        evenWeek: 'Парні тижні',
        today: 'Сьогодні',
        emptyDay: 'Цього дня пар немає.',
        continued: title => `${title} (продовження)`,
        conflict: 'Аудиторія зайнята двічі',
        moveHandle: title => `Перемістити «${title}»`,
        moveMenu: title => `Перенести «${title}»`,
        previousPeriod: 'На попередню пару',
        nextPeriod: 'На наступну пару',
        previousDay: 'На попередній день',
        nextDay: 'На наступний день',
        place: (day, period) => `${day}, пара ${period}`,
        ...ukMove,
        keyboardInstructions: 'Пробіл або Enter — узяти, стрілки — вибрати день і пару, Пробіл або Enter — відпустити, Escape — скасувати.',
      },
    }
  }
  return {
    days: [
      { id: 'mon', label: 'Monday' },
      { id: 'tue', label: 'Tuesday' },
      { id: 'wed', label: 'Wednesday' },
      { id: 'thu', label: 'Thursday' },
    ],
    periods,
    entries: [
      { id: 'alg', day: 'mon', period: 'p1', title: 'Linear Algebra', room: 'Room 204', teacher: 'O. Koval', group: 'CS-21', color: 'primary' },
      { id: 'phys', day: 'mon', period: 'p1', title: 'Physics (conflict)', room: 'Room 204', teacher: 'I. Bondar', group: 'CS-22', color: 'warning' },
      { id: 'prog', day: 'tue', period: 'p2', title: 'Algorithms & Data Structures', room: 'Lab 305', teacher: 'T. Melnyk', group: 'CS-21', color: 'success' },
      { id: 'hist', day: 'wed', period: 'p1', title: 'History of Ukraine', room: 'Room 108', teacher: 'M. Savchenko', group: ['CS-21', 'CS-22'], color: 'secondary' },
      { id: 'db', day: 'wed', period: 'p2', title: 'Databases', room: 'Lab 305', teacher: 'T. Melnyk', group: 'CS-21', week: 'odd', color: 'success' },
      { id: 'net', day: 'wed', period: 'p2', title: 'Computer Networks', room: 'Lab 305', teacher: 'I. Bondar', group: 'CS-21', week: 'even', color: 'primary' },
      { id: 'lab', day: 'thu', period: 'p1', span: 2, title: 'Programming Workshop', room: 'Lab 305', teacher: 'T. Melnyk', group: 'CS-21', color: 'success' },
      { id: 'eng', day: 'thu', period: 'p3', title: 'Academic English', room: 'Room 108', teacher: 'N. Shevchenko', group: 'CS-21', color: 'default' },
    ],
  }
}

export function agendaLocaleLabels(locale = getContentLocale()): Partial<AgendaListLabels> | undefined {
  if (locale !== 'uk') return undefined
  return {
    allDay: 'Весь день',
    today: 'Сьогодні',
    empty: 'Найближчих подій немає.',
    emptyDay: 'На цей день подій немає.',
    continuesBefore: 'Почалося попереднього дня',
    continuesAfter: 'Триває наступного дня',
    movePreviousDay: title => `Перенести «${title}» на попередній день`,
    moveNextDay: title => `Перенести «${title}» на наступний день`,
    moving: ukMove.moving,
    movedTo: ukMove.movedTo,
    returned: (title, time) => `«${title}» не перенесено. Час лишився той самий: ${time}.`,
    eventCount: ukEvents,
  }
}

export function sampleGanttData(locale = getContentLocale()): {
  tasks: GanttTask[]
  labels?: Partial<GanttChartLabels>
} {
  if (locale === 'uk') {
    return {
      tasks: [
        { id: 'syllabus', title: 'Затвердження силабусу', start: '2026-09-01', end: '2026-09-04', progress: 100, color: 'success' },
        { id: 'slides', title: 'Підготовка лекцій і тестів', start: '2026-09-05', end: '2026-09-10', progress: 65, dependencies: ['syllabus'], color: 'primary' },
        { id: 'review', title: 'Перевірка кафедрою', start: '2026-09-10', end: '2026-09-13', progress: 20, dependencies: ['slides'], color: 'secondary' },
        { id: 'launch', title: 'Відкриття семестру', start: '2026-09-14', milestone: true, dependencies: ['review'] },
      ],
      labels: {
        taskColumn: 'Завдання',
        scaleGroup: 'Масштаб шкали',
        day: 'День',
        week: 'Тиждень',
        month: 'Місяць',
        empty: 'Немає запланованих завдань.',
        milestone: 'Віха',
        dependsOn: names => `Залежить від: ${names}`,
        today: date => `Сьогодні: ${date}`,
        noEnd: start => `${start}, без дати завершення`,
        dependencyConflict: 'Починається раніше, ніж дозволяє залежність',
        dependencyCycle: 'Замкнене коло залежностей',
        dependencyMissing: ids => `Немає завдання: ${ids}`,
        progress: percent => `Виконано ${percent} %`,
        moveHandle: title => `Змінити дати «${title}»`,
        moveMenu: title => `Дати завдання «${title}»`,
        lifted: (title, dates) => `Взято «${title}»: ${dates}. Стрілки зсувають, Shift і стрілки змінюють тривалість, Enter підтверджує, Escape скасовує.`,
        moving: (title, dates) => `Дати «${title}» змінюються: ${dates}…`,
        movedTo: (title, dates) => `Нові дати «${title}»: ${dates}.`,
        returned: (title, dates) => `Дати «${title}» не змінено: ${dates}.`,
        cancelled: title => `Зміну дат «${title}» скасовано.`,
        keyboardInstructions: 'Пробіл або Enter — узяти, стрілки ліворуч і праворуч — зсунути на день, Shift і стрілки — змінити тривалість, Пробіл або Enter — підтвердити, Escape — скасувати.',
        shiftEarlier: 'Зсунути раніше (−1 день)',
        shiftLater: 'Зсунути пізніше (+1 день)',
        extendTask: 'Подовжити (+1 день)',
        shortenTask: 'Скоротити (−1 день)',
      },
    }
  }
  return {
    tasks: [
      { id: 'syllabus', title: 'Approve syllabus', start: '2026-09-01', end: '2026-09-04', progress: 100, color: 'success' },
      { id: 'slides', title: 'Prepare lectures & labs', start: '2026-09-05', end: '2026-09-10', progress: 65, dependencies: ['syllabus'], color: 'primary' },
      { id: 'review', title: 'Department review', start: '2026-09-10', end: '2026-09-13', progress: 20, dependencies: ['slides'], color: 'secondary' },
      { id: 'launch', title: 'Semester launch', start: '2026-09-14', milestone: true, dependencies: ['review'] },
    ],
  }
}

export function samplePlannerData(locale = getContentLocale()): {
  resources: PlannerResource[]
  allocations: ResourceAllocation[]
  labels?: Partial<ResourcePlannerLabels>
} {
  if (locale === 'uk') {
    return {
      resources: [
        { id: 'room-204', name: 'Аудиторія 204', group: 'Аудиторії', capacity: 60 },
        { id: 'lab-305', name: 'Лабораторія 305', group: 'Аудиторії', capacity: 24 },
        { id: 'olena', name: 'Олена Коваль', group: 'Викладачі', subtitle: 'Математика' },
      ],
      allocations: [
        { id: 'al-1', resourceId: 'room-204', title: 'Лінійна алгебра', start: '2026-09-15T09:00', end: '2026-09-15T11:00', color: 'primary' },
        { id: 'al-2', resourceId: 'room-204', title: 'Фізика (накладка)', start: '2026-09-15T10:00', end: '2026-09-15T12:00', color: 'warning' },
        { id: 'al-3', resourceId: 'lab-305', title: 'Практикум Python', start: '2026-09-15T11:00', end: '2026-09-15T13:30', color: 'success' },
        { id: 'al-4', resourceId: 'olena', title: 'Консультації', start: '2026-09-15T14:00', end: '2026-09-15T16:00', color: 'secondary' },
      ],
      labels: {
        resourceColumn: 'Ресурс',
        previous: 'Попередній період',
        next: 'Наступний період',
        today: 'Сьогодні',
        viewGroup: 'Вигляд планувальника',
        day: 'День',
        week: 'Тиждень',
        groupFilter: 'Фільтр за групою',
        allGroups: 'Усі групи',
        empty: 'Ресурси не задані.',
        conflict: 'Накладка',
        unavailable: 'Недоступно',
        allDay: 'Весь день',
        repeatedHour: time => `${time} (вдруге)`,
        capacity: n => `Місць: ${n}`,
        moveHandle: title => `Перемістити «${title}»`,
        moveMenu: title => `Перенести «${title}»`,
        place: (resource, time) => `${resource}, ${time}`,
        ...ukMove,
        keyboardInstructions: 'Пробіл або Enter — узяти, стрілки вгору й вниз — змінити ресурс, ліворуч і праворуч — змінити час, Пробіл або Enter — відпустити, Escape — скасувати.',
        shiftEarlier: 'Зсунути раніше',
        shiftLater: 'Зсунути пізніше',
        moveToResource: name => `Перенести до: ${name}`,
      },
    }
  }
  return {
    resources: [
      { id: 'room-204', name: 'Room 204', group: 'Rooms', capacity: 60 },
      { id: 'lab-305', name: 'Lab 305', group: 'Rooms', capacity: 24 },
      { id: 'olena', name: 'Olena Koval', group: 'Faculty', subtitle: 'Mathematics' },
    ],
    allocations: [
      { id: 'al-1', resourceId: 'room-204', title: 'Linear Algebra', start: '2026-09-15T09:00', end: '2026-09-15T11:00', color: 'primary' },
      { id: 'al-2', resourceId: 'room-204', title: 'Physics (overlap)', start: '2026-09-15T10:00', end: '2026-09-15T12:00', color: 'warning' },
      { id: 'al-3', resourceId: 'lab-305', title: 'Python Lab', start: '2026-09-15T11:00', end: '2026-09-15T13:30', color: 'success' },
      { id: 'al-4', resourceId: 'olena', title: 'Office hours', start: '2026-09-15T14:00', end: '2026-09-15T16:00', color: 'secondary' },
    ],
  }
}
