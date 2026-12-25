import type { ComponentInfo, FrameworkId, Guide } from './catalog-types.js'
import type { PropsManifest } from './props-types.js'

export interface FindComponentOptions {
  need: string
  framework?: FrameworkId
  limit?: number
}

export interface ComponentMatch {
  slug: string
  name: string
  category: string
  description: string
  frameworks: FrameworkId[]
  score: number
  reasons: string[]
  keyProps: string[]
  alternativesNote?: string
}

export interface FinderInput {
  components?: ComponentInfo[]
  propsManifest?: PropsManifest
  guides?: Guide[]
}

interface IntentRule {
  id: string
  pattern: RegExp
  boost: Record<string, number>
  penalize?: Record<string, number>
  reason: string
  alternativesNote?: string
}

// Intent and scale disambiguation rules in English and Ukrainian.
// These layer on top of manifest-driven prop/text indexing so new components are also found automatically.
const INTENT_RULES: IntentRule[] = [
  {
    id: 'multi-large-list',
    pattern: /(?:\b(?:many|multiple|several|multi|bulk|tags?)\b|кілька|багато|множинн).*(?:\b(?:\d{2,}|hundreds?|thousands?|large|big|long|search(?:able)?|filter(?:able)?|directory|list)\b|пошук|велик|\d{2,})|(?:\b(?:\d{2,}|hundreds?|thousands?|large|search(?:able)?)\b).*(?:\b(?:many|multiple|several|multi)\b|кілька|багато)/i,
    boost: { 'multi-autocomplete': 64, 'tree-select': 34, 'transfer-list': 28 },
    penalize: { 'select': -18, 'checkbox-group': -20, 'radio-group': -24 },
    reason: 'Supports searching and choosing multiple values from a large list without rendering hundreds of checkboxes.',
    alternativesNote: 'Prefer MultiAutocomplete over Select or CheckboxGroup when users pick many items from 50+ options; use TreeSelect for hierarchical options or TransferList for two-column assignment.',
  },
  {
    id: 'single-large-list',
    pattern: /(?:\b(?:choose|pick|select|find)\b|обрати|вибрати).*(?:\b(?:\d{2,}|hundreds?|thousands?|large|search(?:able)?|typeahead|combobox|autocomplete)\b|пошук|велик|\d{2,})/i,
    boost: { 'autocomplete': 42, 'multi-autocomplete': 28, 'tree-select': 24, 'command-palette': 18 },
    penalize: { 'radio-group': -16 },
    reason: 'Provides type-to-filter search over large option lists.',
    alternativesNote: 'Use Autocomplete for single choice from a large searchable list, or MultiAutocomplete for multiple choices.',
  },
  {
    id: 'multi-select-general',
    pattern: /\b(?:choose many|pick many|select many|multi[- ]?select|multiple (?:options|items|values|choices))\b|обрати кілька|вибрати кілька|множинний вибір/i,
    boost: { 'multi-autocomplete': 36, 'checkbox-group': 32, 'tree-select': 26, 'transfer-list': 24, 'listbox': 20 },
    reason: 'Supports selecting multiple items.',
  },
  {
    id: 'transfer-two-lists',
    pattern: /\b(?:two lists?|move (?:items|between)|shuttle|dual[- ]?list|assign(?:ed)? and available|transfer)\b|два списки|перенести між списк/i,
    boost: { 'transfer-list': 55 },
    reason: 'Moves items back and forth between available and selected lists with keyboard support.',
  },
  {
    id: 'tree-hierarchy',
    pattern: /\b(?:tree|hierarch\w*|nested (?:list|options|folders?|categories)|faculty|department|parent[- ]child)\b|дерев|ієрарх|факультет|кафедр/i,
    boost: { 'tree-select': 44, 'tree': 42 },
    reason: 'Handles nested parent-child hierarchies with expandable nodes.',
    alternativesNote: 'Use TreeSelect inside forms to pick hierarchical values, or Tree for browsing a hierarchy.',
  },
  {
    id: 'confirm-destructive',
    pattern: /\b(?:confirm|delete|remove|destructive|are you sure|irreversible|danger dialog|confirm action)\b|підтверд|видалити|незворотн/i,
    boost: { 'alert-dialog': 50, 'modal': 20 },
    reason: 'Blocks accidental dismissal and uses role="alertdialog" for high-consequence confirmations.',
    alternativesNote: 'Prefer AlertDialog over Modal for destructive confirmations.',
  },
  {
    id: 'modal-dialog',
    pattern: /\b(?:modal|dialog|popup form|lightbox|overlay window)\b|модальн|діалог/i,
    boost: { 'modal': 42, 'alert-dialog': 26, 'drawer': 22 },
    reason: 'Renders an accessible native top-layer <dialog> with focus management.',
  },
  {
    id: 'drawer-panel',
    pattern: /\b(?:drawer|side panel|slide[- ]?over|off[- ]?canvas|sheet|settings panel)\b|бокова панель|висувн/i,
    boost: { 'drawer': 52 },
    reason: 'Slides a panel from a viewport edge for secondary workflows or filters.',
  },
  {
    id: 'money-currency',
    pattern: /\b(?:money|price|amount|currency|payment|invoice|salary|cost|uah|usd|eur)\b|грош|сума|ціна|валют|оплат/i,
    boost: { 'money-field': 55 },
    penalize: { 'number-input': -10, 'masked-input': -15 },
    reason: 'Formats currency amounts and emits an exact decimal string without floating-point errors.',
    alternativesNote: 'Prefer MoneyField over Input or NumberInput for money; convert with toMinorUnits() rather than parseFloat().',
  },
  {
    id: 'phone-number',
    pattern: /\b(?:phone|telephone|mobile|cell|country code|dial code|sms number)\b|телефон|мобільн/i,
    boost: { 'phone-field': 55 },
    penalize: { 'masked-input': -18 },
    reason: 'Parses international phone numbers with country selector and submits a single "+..." value.',
    alternativesNote: 'Prefer PhoneField over MaskedInput for phone numbers.',
  },
  {
    id: 'masked-code',
    pattern: /\b(?:mask|iban|tax id|edrpou|rnokpp|ssn|card number|fixed format|formatted code|license plate)\b|єдрпоу|рнокпп|маска|шаблон коду/i,
    boost: { 'masked-input': 52 },
    reason: 'Guides fixed-shape codes (such as IBAN, ЄДРПОУ, РНОКПП) while exposing the raw value.',
    alternativesNote: 'Never use MaskedInput for free text, names, email, or phone numbers (use PhoneField for phones).',
  },
  {
    id: 'otp-pin',
    pattern: /\b(?:otp|one[- ]?time|2fa|two[- ]?factor|pin code|verification code|sms code|6[- ]digit)\b|одноразов|код підтвердження|пін/i,
    boost: { 'input-otp': 55 },
    reason: 'Splits fixed-length verification codes across accessible cells with paste and autofill support.',
  },
  {
    id: 'signature',
    pattern: /\b(?:signature|sign (?:document|contract|here)|handwritten|draw sign)\b|підпис|розпис/i,
    boost: { 'signature-pad': 55 },
    reason: 'Captures drawn or typed signatures as SVG with accessible text fallback.',
  },
  {
    id: 'date-calendar',
    pattern: /\b(?:date|calendar|birthday|deadline|schedule day|pick a day)\b|дата|календар|день народження/i,
    boost: { 'date-picker': 40, 'date-input': 36, 'calendar': 32 },
    reason: 'Provides locale-aware date entry and calendar grid selection.',
    alternativesNote: 'Use DatePicker for input + calendar popup, DateInput for keyboard-first segmented entry, or Calendar for an inline month grid.',
  },
  {
    id: 'color-pick',
    pattern: /\b(?:colou?r|hex|palette|swatch|brand colou?r|picker colou?r)\b|колір|палітр/i,
    boost: { 'color-picker': 52 },
    reason: 'Selects colors with visual picker, swatches, and hex input.',
  },
  {
    id: 'file-upload',
    pattern: /\b(?:upload|dropzone|drag and drop files?|attach(?:ment)?|choose files?)\b|завантаж|прикріпити файл/i,
    boost: { 'upload': 50 },
    reason: 'Handles file picking, drag-and-drop, and file list state.',
  },
  {
    id: 'file-view-diff',
    pattern: /\b(?:diff|compare (?:two |text|code|files?|versions?)|side[- ]by[- ]side changes|patch)\b|порівня|різниц|зміни файлу/i,
    boost: { 'diff-viewer': 55 },
    reason: 'Displays unified or split line-by-line diffs between two versions.',
  },
  {
    id: 'file-preview',
    pattern: /\b(?:preview (?:file|pdf|document|image)|file viewer|document viewer|inspect file)\b|перегляд файлу|перегляд документ/i,
    boost: { 'file-viewer': 52 },
    reason: 'Previews documents, images, and text files inside the page.',
  },
  {
    id: 'kanban-board',
    pattern: /\b(?:kanban|task board|columns? and cards?|swimlanes?|board workflow)\b|канбан|дошка задач/i,
    boost: { 'kanban': 55 },
    reason: 'Organizes cards across workflow columns with keyboard and pointer movement.',
  },
  {
    id: 'command-palette',
    pattern: /\b(?:command palette|cmd\+k|ctrl\+k|quick (?:search|jump|actions?|switcher)|spotlight)\b|палітра команд|швидкий пошук/i,
    boost: { 'command-palette': 55 },
    reason: 'Opens a keyboard-first command and navigation dialog on a global shortcut.',
  },
  {
    id: 'table-data',
    pattern: /\b(?:table|data grid|sortable columns?|rows? and columns?|tabular)\b|таблиц|сортування колон/i,
    boost: { 'table': 46, 'pagination': 18, 'search-input': 14 },
    reason: 'Renders semantic tabular data with sortable column headers.',
  },
  {
    id: 'pagination',
    pattern: /\b(?:paginate|pagination|page numbers?|next previous page|pages of results)\b|пагінац|сторінк/i,
    boost: { 'pagination': 50 },
    reason: 'Navigates multi-page result sets with keyboard and ARIA current-page support.',
  },
  {
    id: 'stepper-wizard',
    pattern: /\b(?:steps?|stepper|wizard|multi[- ]step|onboarding steps?|progress steps?)\b|крок|майстер|етап/i,
    boost: { 'stepper': 50, 'stepper-item': 24 },
    reason: 'Shows ordered workflow steps with completed, active, and upcoming states.',
  },
  {
    id: 'tour-onboarding',
    pattern: /\b(?:product tour|walkthrough|guided tour|feature hint|coachmark|highlight new feature|onboarding hint)\b|тур по продукту|підказка функц/i,
    boost: { 'product-tour': 50, 'feature-hint': 44 },
    reason: 'Guides users through interface steps or highlights a new feature on demand.',
  },
  {
    id: 'notifications-toast',
    pattern: /\b(?:toast|snackbar|temporary notification|flash message|saved notification|alert banner)\b|сповіщення|тост|банер/i,
    boost: { 'toast': 44, 'toaster': 36, 'alert': 30, 'banner': 28 },
    reason: 'Announces transient status updates or persistent inline notices with live regions.',
  },
  {
    id: 'loading-skeleton',
    pattern: /\b(?:loading|spinner|placeholder|skeleton|progress bar|busy state)\b|завантаження|спінер|скелет|прогрес/i,
    boost: { 'skeleton': 36, 'spinner': 36, 'progress': 32, 'progress-circle': 28 },
    reason: 'Communicates loading progress or reserves layout space while data loads.',
  },
  {
    id: 'tooltip-popover',
    pattern: /\b(?:tooltip|hover hint|popover|floating info|dropdown menu|context menu)\b|підказка|випадаюче меню|поповер/i,
    boost: { 'tooltip': 36, 'popover': 36, 'menu': 34, 'dropdown': 32 },
    reason: 'Displays contextual floating content or action menus anchored to a trigger.',
  },
  {
    id: 'charts',
    pattern: /\b(?:chart|graph|plot|analytics|metrics?|kpi|trend|sparkline|heatmap|bar chart|line chart|donut|pie)\b|графік|діаграм|метрик|аналітик/i,
    boost: { 'line-chart': 32, 'bar-chart': 32, 'donut-chart': 28, 'sparkline': 26, 'heatmap': 26, 'calendar-heatmap': 24, 'stat': 24 },
    reason: 'Visualizes numeric metrics and trends using shared theme tokens.',
  },
  {
    id: 'copy-code',
    pattern: /\b(?:copy to clipboard|copy button|code snippet|cli command)\b|скопіювати|копіювання/i,
    boost: { 'copy-button': 48, 'snippet': 44, 'code': 20 },
    reason: 'Copies text or commands to the clipboard with accessible feedback.',
  },
  {
    id: 'chat-messages',
    pattern: /\b(?:chat|messages?|conversation|ai assistant|bubbles?)\b|чат|повідомлення|діалог/i,
    boost: { 'chat-message-list': 52 },
    reason: 'Displays structured chat turns and messages with accessible log semantics.',
  },
  {
    id: 'carousel-slides',
    pattern: /\b(?:carousel|slider images?|slides?|gallery strip|banner slides?)\b|карусель|слайдер зображ/i,
    boost: { 'carousel': 52 },
    reason: 'Cycles through slides with keyboard, touch, and reduced-motion support.',
  },
  {
    id: 'empty-zero-state',
    pattern: /\b(?:empty state|no results|zero state|nothing here yet)\b|порожній стан|нічого не знайдено/i,
    boost: { 'empty-state': 52 },
    reason: 'Explains an empty view and offers a clear next action.',
  },
  {
    id: 'toggle-switch',
    pattern: /\b(?:toggle|on\/off|switch setting|boolean setting|enable disable)\b|перемикач|увімкнути|вимкнути/i,
    boost: { 'switch': 44, 'checkbox': 26, 'toggle-button': 24 },
    reason: 'Toggles an immediate on/off setting with native switch semantics.',
  },
  {
    id: 'single-few-options',
    pattern: /\b(?:radio|choose one|single choice|one of (?:few|2|3|4|5)|pick one)\b|один варіант|радіо/i,
    boost: { 'radio-group': 44, 'select': 34 },
    reason: 'Presents mutually exclusive choices clearly.',
    alternativesNote: 'Use RadioGroup for 2–5 visible choices, Select for 6–20 choices, or Autocomplete for searchable large lists.',
  },
  {
    id: 'tabs-sections',
    pattern: /\b(?:tabs?|switch views?|tabbed|panels?)\b|вкладк/i,
    boost: { 'tabs': 48 },
    reason: 'Organizes sibling views under an accessible tablist.',
  },
  {
    id: 'accordion-faq',
    pattern: /\b(?:accordion|collapse|expandable|faq|disclosure sections?)\b|акордеон|розгорнути|часті питання/i,
    boost: { 'accordion': 48 },
    reason: 'Expands and collapses stacked content sections.',
  },
  {
    id: 'breadcrumbs-nav',
    pattern: /\b(?:breadcrumbs?|path trail|hierarchy trail|sidebar nav|navigation menu)\b|хлібні крихти|навігац|бічне меню/i,
    boost: { 'breadcrumbs': 40, 'sidebar-nav': 38, 'navbar': 34, 'nav-link': 26 },
    reason: 'Provides semantic navigation landmarks and current-page indicators.',
  },
  {
    id: 'timeline-history',
    pattern: /\b(?:timeline|history|chronolog\w*|audit events?|activity log)\b|історія|хронолог|таймлайн/i,
    boost: { 'timeline': 48 },
    reason: 'Lists chronological events in a semantic ordered list.',
  },
  {
    id: 'key-value-details',
    pattern: /\b(?:key[- ]?value|metadata|details list|definition list|summary fields?)\b|ключ[- ]значення|деталі|метадані/i,
    boost: { 'key-value': 48 },
    reason: 'Displays label/value pairs in a semantic definition list.',
  },
  {
    id: 'range-slider',
    pattern: /\b(?:slider|range|volume|brightness|drag number)\b|повзунок|діапазон/i,
    boost: { 'slider': 48, 'number-input': 22 },
    reason: 'Selects a numeric value along a continuous or stepped range.',
  },
]

// Capability-based signals derived directly from prop names so brand-new components match automatically.
const PROP_CAPABILITY_SIGNALS: { queryRe: RegExp; propNames: string[]; score: number; reason: string }[] = [
  { queryRe: /\b(?:many|multiple|multi|several)\b|кілька|багато/i, propNames: ['selectionMode', 'multiple', 'selectedKeys', 'defaultSelectedKeys', 'onSelectionChange'], score: 14, reason: 'Exposes multi-selection props in its type definition.' },
  { queryRe: /\b(?:search|filter|query|find)\b|пошук|фільтр/i, propNames: ['inputValue', 'onInputChange', 'filter', 'allowsCustomValue', 'onSearch'], score: 14, reason: 'Exposes search/filtering props.' },
  { queryRe: /\b(?:date|month|year|day|calendar)\b|дата|місяць|рік/i, propNames: ['min', 'max', 'locale', 'calendar', 'firstDayOfWeek', 'unavailableDates'], score: 12, reason: 'Exposes calendar/date props.' },
  { queryRe: /\b(?:sort|column|row)\b|сорт|колон/i, propNames: ['sortable', 'sortDirection', 'onSort'], score: 14, reason: 'Exposes sorting props.' },
  { queryRe: /\b(?:page|paginate)\b|сторінк/i, propNames: ['page', 'total', 'onPageChange', 'siblings'], score: 14, reason: 'Exposes pagination props.' },
  { queryRe: /\b(?:open|close|dismiss|modal|dialog|overlay)\b|відкри|закри/i, propNames: ['open', 'onOpenChange', 'dismissable', 'backdrop'], score: 10, reason: 'Exposes controlled open/close overlay props.' },
  { queryRe: /\b(?:currency|money|price|amount)\b|валют|сума|грош/i, propNames: ['currency', 'currencies', 'onCurrencyChange'], score: 18, reason: 'Exposes currency props.' },
  { queryRe: /\b(?:mask|format|code)\b|маска|код/i, propNames: ['mask', 'complete', 'onComplete'], score: 14, reason: 'Exposes masked/structured code props.' },
  { queryRe: /\b(?:upload|file|drop)\b|файл|завантаж/i, propNames: ['accept', 'maxFiles', 'maxSize', 'onFilesChange'], score: 16, reason: 'Exposes file upload props.' },
  { queryRe: /\b(?:chart|series|data|axis)\b|графік|дані/i, propNames: ['series', 'categories', 'xAxis', 'yAxis', 'formatValue'], score: 14, reason: 'Exposes chart data/axis props.' },
]

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .split(/[^a-z0-9\u0400-\u04ff]+/i)
    .filter(token => token.length >= 2)
}

interface NormalizedCandidate {
  slug: string
  name: string
  category: string
  description: string
  frameworks: FrameworkId[]
  propNames: string[]
  keyProps: string[]
  searchText: string
}

function collectCandidates(input: FinderInput, framework?: FrameworkId): NormalizedCandidate[] {
  const bySlug = new Map<string, NormalizedCandidate>()

  if (input.propsManifest) {
    for (const comp of input.propsManifest.components) {
      const fws = Object.keys(comp.frameworks) as FrameworkId[]
      if (framework && !comp.frameworks[framework]) continue
      const targetFw = framework ? comp.frameworks[framework] : (comp.frameworks.react ?? Object.values(comp.frameworks)[0])
      const propNames = targetFw ? targetFw.props.map(p => p.name) : []
      const keyProps = propNames
        .filter(n => !n.startsWith('aria-') && !n.startsWith('aria') && n !== 'disableAnimation' && n !== 'disableRipple')
        .slice(0, 8)
      bySlug.set(comp.slug, {
        slug: comp.slug,
        name: comp.name,
        category: comp.category,
        description: comp.description,
        frameworks: fws,
        propNames,
        keyProps,
        searchText: `${comp.slug} ${comp.name} ${comp.category} ${comp.description} ${propNames.join(' ')}`.toLowerCase(),
      })
    }
  }

  if (input.components) {
    for (const comp of input.components) {
      const fws = Object.keys(comp.implementations) as FrameworkId[]
      if (framework && !comp.implementations[framework]) continue
      const existing = bySlug.get(comp.slug)
      if (existing) {
        existing.frameworks = fws
        if (comp.description && existing.description.endsWith('public component export.')) {
          existing.description = comp.description
          existing.searchText += ` ${comp.description.toLowerCase()}`
        }
      } else {
        bySlug.set(comp.slug, {
          slug: comp.slug,
          name: comp.name,
          category: comp.category,
          description: comp.description,
          frameworks: fws,
          propNames: [],
          keyProps: [],
          searchText: `${comp.slug} ${comp.name} ${comp.category} ${comp.description}`.toLowerCase(),
        })
      }
    }
  }

  // Enrich search text with matching guide headings/titles when available
  if (input.guides) {
    for (const guide of input.guides) {
      const candidate = bySlug.get(guide.slug)
      if (candidate) {
        candidate.searchText += ` ${guide.title.toLowerCase()} ${guide.content.slice(0, 600).toLowerCase()}`
      }
    }
  }

  return [...bySlug.values()]
}

/** Find and rank umstack components by a natural-language user need (English or Ukrainian). */
export function findComponent(options: FindComponentOptions, input: FinderInput): ComponentMatch[] {
  const need = options.need.trim()
  if (!need) return []

  const limit = Math.max(1, Math.min(20, options.limit ?? 5))
  const lowerNeed = need.toLowerCase()
  const tokens = tokenize(need)
  const candidates = collectCandidates(input, options.framework)
  const matchedIntents = INTENT_RULES.filter(rule => rule.pattern.test(need))
  const matchedCapabilities = PROP_CAPABILITY_SIGNALS.filter(cap => cap.queryRe.test(need))

  const scored: ComponentMatch[] = []

  for (const cand of candidates) {
    let score = 0
    const reasons: string[] = []
    let alternativesNote: string | undefined

    // 1. Exact / prefix slug or name match
    if (cand.slug === lowerNeed || cand.name.toLowerCase() === lowerNeed) {
      score += 60
      reasons.push(`Exact match for "${cand.name}".`)
    } else if (lowerNeed.includes(cand.slug) || lowerNeed.includes(cand.name.toLowerCase())) {
      score += 30
      reasons.push(`Directly named in request (${cand.name}).`)
    }

    // 2. Intent rules & scale disambiguation
    for (const rule of matchedIntents) {
      const boost = rule.boost[cand.slug]
      if (boost) {
        score += boost
        if (!reasons.includes(rule.reason)) reasons.push(rule.reason)
        if (rule.alternativesNote && !alternativesNote) alternativesNote = rule.alternativesNote
      }
      const penalty = rule.penalize?.[cand.slug]
      if (penalty) score += penalty
    }

    // 3. Manifest-driven prop capability signals (covers new components automatically)
    if (cand.propNames.length > 0) {
      const propSet = new Set(cand.propNames)
      for (const cap of matchedCapabilities) {
        const hits = cap.propNames.filter(p => propSet.has(p))
        if (hits.length > 0) {
          score += cap.score + Math.min(6, (hits.length - 1) * 3)
          if (!reasons.includes(cap.reason)) reasons.push(cap.reason)
        }
      }
    }

    // 4. Token overlap across slug, name, category, description, and props
    const slugWords = new Set(cand.slug.split('-'))
    let tokenHits = 0
    for (const token of tokens) {
      if (slugWords.has(token)) {
        score += 14
        tokenHits++
      } else if (cand.description.toLowerCase().includes(token) || cand.category.toLowerCase().includes(token)) {
        score += 7
        tokenHits++
      } else if (cand.searchText.includes(token)) {
        score += 3
        tokenHits++
      }
    }
    if (tokenHits > 0 && reasons.length === 0) {
      reasons.push(`Matches ${tokenHits} keyword${tokenHits === 1 ? '' : 's'} in ${cand.name} (${cand.category}).`)
    }

    // Slightly prefer primary components over subcomponents (`modal` over `modal-footer`) unless explicitly named
    if (cand.category === 'Related components' && score > 0 && !lowerNeed.includes(cand.slug)) {
      score -= 8
    }

    if (score > 0) {
      scored.push({
        slug: cand.slug,
        name: cand.name,
        category: cand.category,
        description: cand.description,
        frameworks: cand.frameworks,
        score,
        reasons,
        keyProps: cand.keyProps,
        ...(alternativesNote ? { alternativesNote } : {}),
      })
    }
  }

  scored.sort((a, b) => b.score - a.score || a.slug.localeCompare(b.slug))
  return scored.slice(0, limit)
}
