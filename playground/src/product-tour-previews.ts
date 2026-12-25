import type { TourEndDetails, TourStep, UmFeatureHint, UmProductTour } from '@umstack/web'
import { tourSteps } from './catalog-example-data'
import { section, showcase } from './showcase'

const row = 'display:flex;flex-wrap:wrap;gap:0.5rem;align-items:center'
const stack = 'display:grid;gap:0.75rem;inline-size:100%'

const ukrainianSteps: TourStep[] = [
  { target: '#tour-uk-search', title: 'Знайдіть курс', content: 'Введіть назву курсу або прізвище викладача.' },
  { target: '#tour-uk-filter', title: 'Залиште потрібне', content: 'Фільтр працює разом із пошуком.', placement: 'right' },
  { target: '#tour-uk-create', title: 'Створіть власний курс', content: 'Чернетку бачите лише ви, доки не опублікуєте її.' },
]
const arabicSteps: TourStep[] = [
  { target: '#tour-rtl-search', title: 'ابحث عن دورة', content: 'اكتب اسم الدورة أو المعلم.' },
  { target: '#tour-rtl-create', title: 'أنشئ دورتك', content: 'تبقى المسودة خاصة حتى تنشرها.', placement: 'left' },
]

/** Keep "already seen" in the application. This demo keeps it in memory, so a reload forgets it. */
function reportEnd(element: UmProductTour | UmFeatureHint, output: HTMLOutputElement, describe: (details: TourEndDetails) => string) {
  element.addEventListener('um-end', event => { output.textContent = describe((event as CustomEvent<TourEndDetails>).detail) })
}

export function productTourPreview(c: HTMLElement) {
  c.innerHTML = showcase(
    section('Course page tour', `<div style="${stack}">
      <div style="${row}">
        <um-button id="tour-start" color="primary">Start the tour</um-button>
        <label><input type="checkbox" id="tour-hide-filter"> Hide the filter, so its step is skipped</label>
      </div>
      <div style="${row}">
        <um-search-input id="tour-web-search" aria-label="Search courses" placeholder="Search courses"></um-search-input>
        <um-button id="tour-web-filter" variant="flat">Filter</um-button>
        <um-button id="tour-web-create" variant="flat">New course</um-button>
      </div>
      <um-product-tour id="tour-web" version="2026-12"></um-product-tour>
      <output aria-live="polite">Not seen yet</output>
    </div>`),
    section('Scrolls to a distant element', `<div style="${stack}">
      <div style="${row}"><um-button id="tour-scroll-start" variant="flat">Show the last lesson</um-button></div>
      <div tabindex="0" role="region" aria-label="Lessons" style="block-size:10rem;overflow:auto;padding:0.75rem;border-radius:var(--um-radius-medium);background:var(--um-default-100)">
        ${Array.from({ length: 16 }, (_, index) => `<p id="tour-lesson-${index + 1}">Lesson ${index + 1}</p>`).join('')}
      </div>
      <um-product-tour id="tour-scroll" steps='[{"target":"#tour-lesson-1","title":"Start here"},{"target":"#tour-lesson-16","title":"Finish here","content":"The final test opens after this lesson."}]'></um-product-tour>
    </div>`),
    section('Ukrainian', `<div lang="uk" style="${stack}">
      <div style="${row}"><um-button id="tour-uk-start" variant="flat">Почати огляд</um-button></div>
      <div style="${row}">
        <um-search-input id="tour-uk-search" aria-label="Пошук курсів" placeholder="Пошук курсів"></um-search-input>
        <um-button id="tour-uk-filter" variant="flat">Фільтр</um-button>
        <um-button id="tour-uk-create" variant="flat">Новий курс</um-button>
      </div>
      <um-product-tour id="tour-uk" version="2026-12" previous-label="Назад" next-label="Далі" done-label="Готово" skip-label="Пропустити огляд"></um-product-tour>
      <output aria-live="polite">Ще не переглянуто</output>
    </div>`),
    section('RTL', `<div dir="rtl" lang="ar" style="${stack}">
      <div style="${row}">
        <um-button id="tour-rtl-start" variant="flat">ابدأ الجولة</um-button>
        <um-button id="tour-rtl-search" variant="flat">بحث</um-button>
        <um-button id="tour-rtl-create" variant="flat">دورة جديدة</um-button>
      </div>
      <um-product-tour id="tour-rtl" previous-label="السابق" next-label="التالي" done-label="تم" skip-label="تخطي الجولة"></um-product-tour>
    </div>`),
    section('Remix', '<div id="remix-product-tour-demo"></div>'),
  )
  const tour = (id: string, steps?: TourStep[]) => {
    const element = c.querySelector<UmProductTour>(`#${id}`)!
    if (steps) element.steps = steps
    c.querySelector(`#${id === 'tour-web' ? 'tour' : id}-start`)!.addEventListener('click', () => element.start())
    return element
  }
  const main = tour('tour-web', tourSteps('web'))
  reportEnd(main, main.parentElement!.querySelector('output')!, ({ reason, version }) =>
    reason === 'missing' ? 'Nothing could be shown, so the tour stays unseen' : `Seen version ${version} (${reason})`)
  tour('tour-scroll')
  const ukrainian = tour('tour-uk', ukrainianSteps)
  ukrainian.formatProgress = (current, total) => `Крок ${current} з ${total}`
  reportEnd(ukrainian, ukrainian.parentElement!.querySelector('output')!, ({ reason, version }) =>
    reason === 'completed' ? `Переглянуто повністю, версія ${version}` : `Закрито раніше, версія ${version}`)
  tour('tour-rtl', arabicSteps).formatProgress = (current, total) => `الخطوة ${current} من ${total}`
  c.querySelector<HTMLInputElement>('#tour-hide-filter')!.addEventListener('change', event => {
    c.querySelector<HTMLElement>('#tour-web-filter')!.style.display = (event.target as HTMLInputElement).checked ? 'none' : ''
  })
  return mountRemix(c, '#remix-product-tour-demo', 'product-tour')
}

export function featureHintPreview(c: HTMLElement) {
  const placements = ['top', 'bottom', 'left', 'right']
  c.innerHTML = showcase(
    section('One new feature', `<div style="${stack}">
      <div style="${row}">
        <um-button id="hint-show" color="primary">Show the hint</um-button>
        <um-button id="hint-export" variant="flat">Export grades</um-button>
        <um-feature-hint id="hint-web" target="#hint-export" heading="New: export to Excel" content="Download the grades of the whole group in one file." version="export-1"></um-feature-hint>
      </div>
      <output aria-live="polite">Not seen yet</output>
    </div>`),
    section('Placement', `<div style="${row};justify-content:center;inline-size:100%">
      ${placements.map(placement => `<um-button id="hint-${placement}" variant="flat" data-hint="${placement}">${placement}</um-button>
        <um-feature-hint target="#hint-${placement}" placement="${placement}" content="Shown on the ${placement} when there is room."></um-feature-hint>`).join('')}
    </div>`),
    section('Ukrainian', `<div lang="uk" style="${row}">
      <um-button id="hint-uk" variant="flat">Експорт оцінок</um-button>
      <um-feature-hint id="hint-uk-panel" target="#hint-uk" heading="Нове: експорт в Excel" content="Завантажте оцінки всієї групи одним файлом." close-label="Зрозуміло"></um-feature-hint>
    </div>`),
    section('Remix', '<div id="remix-feature-hint-demo"></div>'),
  )
  const hint = c.querySelector<UmFeatureHint>('#hint-web')!
  c.querySelector('#hint-show')!.addEventListener('click', () => hint.show())
  reportEnd(hint, c.querySelector('output')!, ({ reason, version }) => `Seen ${version} (${reason})`)
  for (const button of c.querySelectorAll('[data-hint], #hint-uk')) {
    button.addEventListener('click', () => (button.nextElementSibling as UmFeatureHint).show())
  }
  return mountRemix(c, '#remix-feature-hint-demo', 'feature-hint')
}

function mountRemix(c: HTMLElement, selector: string, kind: 'product-tour' | 'feature-hint') {
  let disposed = false
  let dispose: (() => void) | undefined
  void import('./remix-product-tour').then(({ mountRemixProductTour }) => {
    if (!disposed) dispose = mountRemixProductTour(c.querySelector(selector)!, kind)
  })
  return () => {
    disposed = true
    dispose?.()
  }
}
