import type { OverflowListItem, OverflowListLabels, SplitSide } from '@umstack/core'
import { section, showcase } from './showcase'
import { masonryNotes, overflowTopics, snapCourseCards } from './catalog-example-data'

const frameStyle = 'border:1px dashed var(--um-default-300);border-radius:var(--um-radius-medium);padding:0.75rem;background:var(--um-default-50)'
const cardStyle = 'padding:0.875rem;border-radius:var(--um-radius-medium);border:1px solid var(--um-divider);background:var(--um-content1);display:grid;gap:0.375rem'

export function overflowListPreview(c: HTMLElement) {
  c.innerHTML = showcase(
    section('Responsive list with "+N" overflow menu', `
      <div style="inline-size:100%;display:grid;gap:0.75rem">
        <div style="display:flex;align-items:center;gap:0.75rem;flex-wrap:wrap">
          <label for="overflow-width-range" style="font-size:0.875rem">Container width: <strong id="overflow-width-val">420px</strong></label>
          <input id="overflow-width-range" type="range" min="180" max="680" value="420" step="20" />
        </div>
        <div id="overflow-stage" style="inline-size:420px;max-inline-size:100%;${frameStyle}">
          <um-overflow-list id="overflow-main" label="Course topics"></um-overflow-list>
        </div>
        <output id="overflow-status" aria-live="polite" style="font-size:0.875rem">Choose a visible topic or open the +N menu.</output>
      </div>
    `),
    section('Collapse from start (Ukrainian labels, RTL)', `
      <div dir="rtl" style="inline-size:19rem;max-inline-size:100%;${frameStyle}">
        <um-overflow-list id="overflow-uk" label="Теми семестру" collapse-from="start"></um-overflow-list>
      </div>
    `),
  )

  const main = c.querySelector<HTMLElement & { items: readonly OverflowListItem[] }>('#overflow-main')!
  main.items = overflowTopics
  const uk = c.querySelector<HTMLElement & { items: readonly OverflowListItem[]; labels: Partial<OverflowListLabels> }>('#overflow-uk')!
  uk.items = [
    { key: 'intro', label: 'Вступ' },
    { key: 'a11y', label: 'Доступність' },
    { key: 'tokens', label: 'Токени' },
    { key: 'grid', label: 'Сітка' },
    { key: 'tests', label: 'Тести' },
  ]
  const plural = new Intl.PluralRules('uk')
  const topics: Partial<Record<Intl.LDMLPluralRule, string>> = { one: 'тему', few: 'теми' }
  uk.labels = {
    overflowTriggerLabel: count => `Показати ще ${count} ${topics[plural.select(count)] ?? 'тем'}`,
    overflowMenuLabel: 'Інші теми',
  }

  const status = c.querySelector<HTMLOutputElement>('#overflow-status')!
  main.addEventListener('um-select', event => {
    const { item } = (event as CustomEvent<{ key: string; item: OverflowListItem }>).detail
    status.textContent = `Selected topic: ${item.label}`
  })

  const range = c.querySelector<HTMLInputElement>('#overflow-width-range')!
  const stage = c.querySelector<HTMLElement>('#overflow-stage')!
  const val = c.querySelector<HTMLElement>('#overflow-width-val')!
  range.addEventListener('input', () => {
    const w = Number(range.value)
    stage.style.inlineSize = `${w}px`
    val.textContent = `${w}px`
  })
}

export function containerVisibilityPreview(c: HTMLElement) {
  c.innerHTML = showcase(
    section('Resize container width (independent of browser window)', `
      <div style="inline-size:100%;display:grid;gap:0.75rem">
        <div style="display:flex;align-items:center;gap:0.75rem;flex-wrap:wrap">
          <label for="cv-width-range" style="font-size:0.875rem">Card width: <strong id="cv-width-val">540px</strong></label>
          <input id="cv-width-range" type="range" min="260" max="760" value="540" step="20" />
        </div>
        <div role="group" aria-label="Resizable card" tabindex="0" style="overflow-x:auto">
        <div id="cv-stage" style="inline-size:540px;box-sizing:border-box;${frameStyle};display:grid;gap:0.5rem">
          <um-container-visibility above="sm">
            <div style="${cardStyle}"><strong>Visible at &ge; 480px (above=&quot;sm&quot;)</strong><span>Full course summary, instructor office hours, and prerequisites.</span></div>
          </um-container-visibility>
          <um-container-visibility below="sm">
            <div style="${cardStyle}"><strong>Compact view (&lt; 480px, below=&quot;sm&quot;)</strong><span>Short summary tailored for narrow sidebars.</span></div>
          </um-container-visibility>
          <um-container-visibility min-width="600">
            <div style="${cardStyle}"><strong>Custom pixel rule (min-width=&quot;600&quot;)</strong><span>Hidden content uses the HTML hidden attribute so it leaves the accessibility tree.</span></div>
          </um-container-visibility>
        </div>
        </div>
      </div>
    `),
  )

  const range = c.querySelector<HTMLInputElement>('#cv-width-range')!
  const stage = c.querySelector<HTMLElement>('#cv-stage')!
  const val = c.querySelector<HTMLElement>('#cv-width-val')!
  range.addEventListener('input', () => {
    stage.style.inlineSize = `${range.value}px`
    val.textContent = `${range.value}px`
  })
}

export function stickySectionPreview(c: HTMLElement) {
  const rows = Array.from({ length: 12 }, (_, i) => `
    <div style="display:flex;align-items:center;justify-content:space-between;gap:0.75rem;padding-block:0.5rem;border-block-end:1px solid var(--um-divider)">
      <span>Week ${i + 1}: Module checkpoint</span>
      <button type="button" class="btn" data-variant="flat" data-size="sm" style="padding:0.25rem 0.625rem;min-block-size:2rem">Open week ${i + 1}</button>
    </div>
  `).join('')

  c.innerHTML = showcase(
    section('Scrollable section with sticky header and footer (Tab through controls)', `
      <div style="inline-size:100%;max-inline-size:34rem">
        <um-sticky-section label="Semester checkpoints" max-height="260" scroll-margin="10" bordered>
          <div slot="header" style="display:flex;align-items:center;justify-content:space-between;gap:0.5rem">
            <strong>Semester checkpoints</strong>
            <span style="font-size:0.8125rem;opacity:0.75">12 modules</span>
          </div>
          ${rows}
          <div slot="footer" style="display:flex;align-items:center;justify-content:space-between;gap:0.5rem">
            <span style="font-size:0.8125rem">Focused items scroll clear of both bars</span>
            <um-button size="sm" color="primary">Save order</um-button>
          </div>
        </um-sticky-section>
      </div>
    `),
    section('Without a maximum height the bars stick to the page or the nearest scrolling area', `
      <div id="sticky-frame" style="inline-size:100%;max-inline-size:34rem;block-size:18rem;overflow-y:auto;${frameStyle}">
        <p style="margin:0 0 1rem">Text above the section scrolls away first.</p>
        <um-sticky-section label="Attendance" bordered>
          <strong slot="header">Attendance</strong>
          ${rows}
          <span slot="footer">Saved a minute ago</span>
        </um-sticky-section>
        <p style="margin:1rem 0 0">Text below the section follows its footer.</p>
      </div>
    `),
  )
}

export function masonryPreview(c: HTMLElement) {
  const cards = masonryNotes.map((note, idx) => `
    <article style="${cardStyle}">
      <strong style="font-size:0.9375rem">${idx + 1}. ${note.title}</strong>
      <p style="margin:0;font-size:0.875rem;opacity:0.85">${note.body}</p>
      <button type="button" style="justify-self:start;padding:0.25rem 0.625rem;min-block-size:2rem;border-radius:var(--um-radius-small);border:1px solid var(--um-default-200);background:var(--um-default-100);color:var(--um-foreground);cursor:pointer">
        Open note ${idx + 1}
      </button>
    </article>
  `).join('')

  c.innerHTML = showcase(
    section('Uneven card wall keeping reading and Tab order', `
      <div style="inline-size:100%">
        <um-masonry min-item-width="200" gap="14">${cards}</um-masonry>
      </div>
    `),
    section('RTL masonry (3 columns)', `
      <div dir="rtl" style="inline-size:100%">
        <um-masonry columns="3" gap="12">
          <article style="${cardStyle}"><strong>1. Вступ</strong><p style="margin:0;font-size:0.875rem">Короткий опис модуля.</p></article>
          <article style="${cardStyle}"><strong>2. Практикум</strong><p style="margin:0;font-size:0.875rem">Довший опис із переліком завдань, критеріїв оцінювання та рекомендованих джерел для самостійного опрацювання.</p></article>
          <article style="${cardStyle}"><strong>3. Залік</strong><p style="margin:0;font-size:0.875rem">Фінальна перевірка знань.</p></article>
        </um-masonry>
      </div>
    `),
  )
}

export function splitTabsPreview(c: HTMLElement) {
  c.innerHTML = showcase(
    section('Two columns that become tabs when narrow (type in both sides and switch)', `
      <div style="inline-size:100%;display:grid;gap:0.75rem">
        <div style="display:flex;align-items:center;gap:0.75rem;flex-wrap:wrap">
          <label for="split-width-range" style="font-size:0.875rem">Workspace width: <strong id="split-width-val">420px</strong></label>
          <input id="split-width-range" type="range" min="320" max="820" value="420" step="20" />
        </div>
        <div style="overflow-x:auto">
        <div id="split-stage" style="inline-size:420px;${frameStyle}">
          <um-split-tabs id="split-demo" start-label="Notes" end-label="Checklist" label="Lesson workspace" breakpoint="md">
            <div style="${cardStyle}">
              <label for="split-demo-note" style="font-size:0.875rem;font-weight:600">Lecture note (stays mounted)</label>
              <textarea id="split-demo-note" rows="3" style="inline-size:100%;padding:0.5rem;border-radius:6px;border:1px solid var(--um-default-300);background:var(--um-background);color:var(--um-foreground)">Remember to review graph traversal complexity.</textarea>
            </div>
            <div slot="end" style="${cardStyle}">
              <label for="split-demo-check" style="font-size:0.875rem;font-weight:600">Review status (stays mounted)</label>
              <input id="split-demo-check" type="text" value="Ready for review" style="inline-size:100%;padding:0.5rem;border-radius:6px;border:1px solid var(--um-default-300);background:var(--um-background);color:var(--um-foreground)" />
            </div>
          </um-split-tabs>
        </div>
        </div>
        <output id="split-status" aria-live="polite" style="font-size:0.875rem">Active side: start</output>
      </div>
    `),
  )

  const range = c.querySelector<HTMLInputElement>('#split-width-range')!
  const stage = c.querySelector<HTMLElement>('#split-stage')!
  const val = c.querySelector<HTMLElement>('#split-width-val')!
  const status = c.querySelector<HTMLOutputElement>('#split-status')!

  range.addEventListener('input', () => {
    stage.style.inlineSize = `${range.value}px`
    val.textContent = `${range.value}px`
  })
  c.querySelector('#split-demo')!.addEventListener('um-change', event => {
    const { activeSide } = (event as CustomEvent<{ activeSide: SplitSide }>).detail
    status.textContent = `Active side: ${activeSide}`
  })
}

export function snapRowPreview(c: HTMLElement) {
  const cards = snapCourseCards.map(card => `
    <article style="${cardStyle};min-block-size:7.5rem">
      <strong>${card.title}</strong>
      <span style="font-size:0.875rem;opacity:0.8">${card.subtitle}</span>
      <span style="font-size:0.8125rem;color:var(--um-primary-700)">${card.meta}</span>
    </article>
  `).join('')

  c.innerHTML = showcase(
    section('Scroll-snap card row with keyboard navigation and visible position', `
      <div style="inline-size:100%;display:grid;gap:0.75rem">
        <um-snap-row id="snap-row-main" label="Featured modules" item-width="240" gap="12">${cards}</um-snap-row>
        <output id="snap-row-status" aria-live="polite" style="font-size:0.875rem">Active card: 1</output>
      </div>
    `),
    section('RTL snap row (ArrowLeft moves forward)', `
      <div dir="rtl" style="inline-size:100%">
        <um-snap-row label="Рекомендовані курси" item-width="220" gap="12">
          <article style="${cardStyle}"><strong>1. Алгоритми</strong><span>Графи та пошук</span></article>
          <article style="${cardStyle}"><strong>2. Доступність</strong><span>Клавіатура та ARIA</span></article>
          <article style="${cardStyle}"><strong>3. Дизайн-токени</strong><span>Світла й темна теми</span></article>
        </um-snap-row>
      </div>
    `),
  )

  const status = c.querySelector<HTMLOutputElement>('#snap-row-status')!
  c.querySelector('#snap-row-main')!.addEventListener('um-change', event => {
    const { index } = (event as CustomEvent<{ index: number }>).detail
    status.textContent = `Active card: ${index + 1}`
  })
}

export function autoHideHeaderPreview(c: HTMLElement) {
  const paragraphs = Array.from({ length: 12 }, (_, i) => `
    <p style="margin:0 0 0.75rem;font-size:0.875rem;line-height:1.5">
      Section ${i + 1}: Scroll down inside this frame to hide the sticky header, scroll up to reveal it, or press Tab into the header button to bring it back immediately.
    </p>
  `).join('')

  c.innerHTML = showcase(
    section('Scroll inside the frame (hides on scroll down, returns on scroll up or focus)', `
      <div style="inline-size:100%;max-inline-size:36rem;display:grid;gap:0.75rem">
        <div id="auto-hide-frame" style="block-size:16rem;overflow-y:auto;border:1px solid var(--um-divider);border-radius:var(--um-radius-medium);background:var(--um-content1)">
          <um-auto-hide-header id="auto-hide-demo" scroll-target="nearest" threshold="40" delta="8" bordered blurred>
            <div style="display:flex;align-items:center;justify-content:space-between;gap:0.75rem">
              <strong>Course Reader</strong>
              <button type="button" style="padding:0.25rem 0.625rem;min-block-size:2rem;border-radius:var(--um-radius-small);border:1px solid var(--um-default-200);background:var(--um-content1);color:var(--um-foreground);cursor:pointer">
                Table of contents
              </button>
            </div>
          </um-auto-hide-header>
          <div style="padding:1rem">${paragraphs}</div>
        </div>
        <output id="auto-hide-status" aria-live="polite" style="font-size:0.875rem">Header state: visible</output>
      </div>
    `),
  )

  const status = c.querySelector<HTMLOutputElement>('#auto-hide-status')!
  c.querySelector('#auto-hide-demo')!.addEventListener('um-hidden-change', event => {
    const { hidden } = (event as CustomEvent<{ hidden: boolean }>).detail
    status.textContent = `Header state: ${hidden ? 'hidden (scroll up or focus to return)' : 'visible'}`
  })
}

export function textPreview(c: HTMLElement) {
  const sizes = ['xs', 'sm', 'md', 'lg', 'xl', '2xl'] as const
  c.innerHTML = showcase(
    section('Shared typography size scale', `
      <div style="inline-size:100%;display:grid;gap:0.5rem">
        ${sizes.map(size => `<um-text size="${size}"><strong>${size}</strong> — Readable course copy on the shared scale.</um-text>`).join('')}
      </div>
    `),
    section('Tones, truncation, and line clamp', `
      <div style="inline-size:100%;max-inline-size:26rem;display:grid;gap:0.5rem">
        <um-text tone="muted" size="sm">Muted caption text for secondary metadata.</um-text>
        <um-text tone="primary" weight="semibold">Primary emphasized callout.</um-text>
        <um-text tone="success">All accessibility checks passed.</um-text>
        <um-text tone="danger">Deadline passed two hours ago.</um-text>
        <um-text truncate>Single-line truncated text that gracefully appends an ellipsis when space runs out in a narrow column.</um-text>
        <um-text clamp="2">Multi-line clamped paragraph that shows two lines of course syllabus description and clips the remaining overflow cleanly without breaking card rhythm.</um-text>
      </div>
    `),
  )
}

export function headingPreview(c: HTMLElement) {
  c.innerHTML = showcase(
    section('Semantic level decoupled from visual size', `
      <div style="inline-size:100%;display:grid;gap:0.75rem">
        <um-heading level="2" size="lg">h2 element styled compact (size=&quot;lg&quot;)</um-heading>
        <um-heading level="3" size="3xl">h3 element styled large (size=&quot;3xl&quot;)</um-heading>
        <um-heading level="4" size="md" tone="muted">h4 element with muted tone (size=&quot;md&quot;)</um-heading>
        <um-heading level="2">h2 element with default scale (2xl)</um-heading>
      </div>
    `),
    section('Ukrainian heading with balanced wrapping', `
      <div style="inline-size:100%;max-inline-size:24rem">
        <um-heading level="2" size="2xl" wrap="balance">Основи доступних інтерфейсів та систем компонентів</um-heading>
      </div>
    `),
  )
}

export function visuallyHiddenPreview(c: HTMLElement) {
  c.innerHTML = showcase(
    section('Screen-reader-only text and focus-revealed skip link (press Tab)', `
      <div style="inline-size:100%;display:grid;gap:0.75rem">
        <div style="${cardStyle}">
          <p style="margin:0;font-size:0.875rem">Focus the link below with the keyboard (Tab) to see the focusable <code>VisuallyHidden</code> skip link appear.</p>
          <div style="display:flex;align-items:center;gap:0.75rem;flex-wrap:wrap">
            <um-visually-hidden focusable>
              <a href="#visually-hidden-target" style="color:inherit;text-decoration:underline">Skip to course summary</a>
            </um-visually-hidden>
            <button type="button" id="vh-demo-btn" style="padding:0.375rem 0.75rem;min-block-size:2.25rem;border-radius:var(--um-radius-small);border:1px solid var(--um-default-200);background:var(--um-content1);color:var(--um-foreground);cursor:pointer">
              <span aria-hidden="true">&#9733;</span>
              <um-visually-hidden>Bookmark Algorithms course</um-visually-hidden>
            </button>
            <span id="visually-hidden-target" style="font-size:0.875rem;opacity:0.8">The star button announces &ldquo;Bookmark Algorithms course&rdquo; to screen readers.</span>
          </div>
        </div>
      </div>
    `),
  )
}
