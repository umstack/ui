export interface PropEntry {
  name: string
  type: string
  default?: string
  description: string
}

export interface ComponentEntry {
  name: string
  slug: string
  category: string
  description: string
  status: 'stable' | 'beta' | 'planned'
  props?: PropEntry[]
  example?: string
}

export const categories = [
  'Icons',
  'Actions',
  'Forms',
  'Layout',
  'Data Display',
  'Feedback',
  'Navigation',
  'Overlay',
  'Hooks',
  'Frameworks',
  'Screens',
] as const

const dialogLifecycleProps: PropEntry[] = [
  { name: 'open / defaultOpen', type: 'boolean', description: 'Visibility state. React and Remix support defaultOpen for uncontrolled initialization. Web uses the open attribute.' },
  { name: 'onOpenChange / um-open-change', type: '(open, details) => void / CustomEvent', description: 'Close request with reason and returnValue. Controlled owners choose whether to close.' },
  { name: 'id / dialogId / dialog-id', type: 'string', description: 'Id of the native dialog for buttons with commandfor and command="show-modal". Angular: dialogId. Web: dialog-id.' },
  { name: 'onClose / um-close', type: '(details) => void / CustomEvent', description: 'Reports completed closure in Web, Remix, React Modal and React AlertDialog. React Drawer uses onAfterClose. Vue emits the native close event.' },
  { name: 'onBeforeClose', type: '(details) => boolean | void', description: 'Return false to reject a React or Remix request. Web requests support preventDefault().' },
  { name: 'initialFocus / initial-focus', type: 'string | (() => HTMLElement) / string', description: 'An initial focus target inside the dialog.' },
  { name: 'aria-label / aria-labelledby / aria-describedby', type: 'string', description: 'Explicit names and descriptions override the automatic heading/body associations.' },
]

const collectionProps: PropEntry[] = [
  { name: 'label / aria-label', type: 'string', description: 'Accessible collection name.' },
  { name: 'selection-mode', type: "'none' | 'single' | 'multiple'", default: "'none'", description: 'Action-only, single selection, or multiple selection. Remix: selectionMode.' },
  { name: 'selected-keys', type: 'string[]', description: 'Current selection; Web attributes use JSON arrays and properties accept iterables. Remix selectedKeys is controlled.' },
  { name: 'default-selected-keys', type: 'string[]', description: 'Initial uncontrolled selection. Remix: defaultSelectedKeys.' },
  { name: 'disabled-keys', type: 'string[]', description: 'Prevent actions and selection for these item values. Remix: disabledKeys.' },
  { name: 'disabled', type: 'boolean', default: 'false', description: 'Disable the whole collection.' },
  { name: 'disallow-empty-selection', type: 'boolean', default: 'false', description: 'Prevent clearing the final selected value. Remix: disallowEmptySelection.' },
  { name: 'orientation', type: "'vertical' | 'horizontal'", default: "'vertical'", description: 'Layout and keyboard axis, including RTL horizontal navigation.' },
  { name: 'loop', type: 'boolean', default: 'true', description: 'Wrap keyboard navigation at the ends. Web: loop="false" disables wrapping.' },
  { name: 'item: value / text-value', type: 'string', description: 'Stable item identity and optional typeahead label. Remix: value / textValue.' },
  { name: 'section: title', type: 'string', description: 'Visible and accessible section title.' },
  { name: 'um-selection-change', type: 'CustomEvent<{ selectedKeys: string[] }>', description: 'One notification per changed user selection. Remix: onSelectionChange(keys).' },
  { name: 'um-action', type: 'CustomEvent<{ key: string }>', description: 'Activation via click, Enter, or Space. Remix: onAction(key).' },
]

const remixNavigationProps: PropEntry[] = [
  { name: 'frameTarget / frameSrc', type: 'string', description: 'Remix: target a named frame and optionally override its content URL.' },
  { name: 'resetFocus / resetScroll', type: "'after-transition' | 'manual'", description: 'Remix: choose whether intercepted navigation resets focus and scroll.' },
  { name: 'history', type: "'push' | 'replace'", description: 'Remix: browser history behavior for intercepted navigation.' },
  { name: 'documentNavigation', type: 'boolean', description: 'Remix: bypass frame interception for native document navigation.' },
]

const chartProps: PropEntry[] = [
  { name: 'label', type: 'string', description: 'Required accessible name and visible chart title.' },
  { name: 'description', type: 'string', description: 'Units, period, or other context shown below the title.' },
  { name: 'hide-label', type: 'boolean', default: 'false', description: 'Hide the title visually when a heading already shows it. Framework adapters: hideLabel.' },
  { name: 'locale', type: 'string', default: "'en-US'", description: 'Number format. Set it explicitly so server and browser output agree.' },
  { name: 'formatValue', type: '(value: number) => string', description: 'Replace the number format of values and axis ticks. Property only in Web.' },
  { name: 'labels', type: 'Partial<ChartLabels>', description: 'Localize the data table, empty state, and spoken text. Property only in Web.' },
]
const cartesianChartProps: PropEntry[] = [
  { name: 'categories', type: 'string[]', description: 'Names along the horizontal axis. Web accepts a JSON attribute or a property.' },
  { name: 'series', type: 'ChartSeries[]', description: 'Named values per category; null marks a gap. An optional color (1 to 8) keeps a series recognizable when others are filtered out. Web accepts a JSON attribute or a property.' },
  { name: 'height', type: 'number', default: '280', description: 'Height in pixels. The width follows the container.' },
  { name: 'hide-legend', type: 'boolean', default: 'false', description: 'Hide the legend, for example when several charts share one. Framework adapters: hideLegend.' },
  { name: 'min / max', type: 'number', description: 'Explicit scale bounds shared across several charts; data outside them widens the axis.' },
  { name: 'targets', type: 'ChartTargetLine[]', description: 'Reference target lines named in the legend, readout, and data table. Web accepts a JSON attribute or a property.' },
  { name: 'ranges', type: 'ChartMarkedRange[]', description: 'Marked value ranges named in the legend, readout, and data table. Web accepts a JSON attribute or a property.' },
  { name: 'comparison', type: 'ChartComparison', description: 'Previous-period series aligned by position, with the signed difference in the readout and data table. Web accepts a JSON attribute or a property.' },
  ...chartProps,
]

const heatmapProps: PropEntry[] = [
  { name: 'color', type: '1 | 2 | 3 | 4 | 5 | 6 | 7 | 8', default: '1', description: 'Chart palette slot. Heatmap steps are mixed from it.' },
  { name: 'min', type: 'number', description: 'Lower bound of the scale. Share it between charts to make them comparable; data outside widens it.' },
  { name: 'max', type: 'number', description: 'Upper bound of the scale.' },
]

const chartExportProps: PropEntry[] = [
  { name: 'exportable', type: 'boolean', default: 'false', description: 'Show Save SVG, Save PNG, and Export CSV buttons in the chart toolbar.' },
  { name: 'export-filename', type: 'string', description: 'Base filename for exported SVG, PNG, and CSV files. Framework adapters: exportFilename.' },
  { name: 'um-export', type: 'CustomEvent<{ format: ChartExportFormat; filename: string }>', description: 'A file was saved. Framework adapters: onExport(format, filename); Vue: @export; Angular: (chartExport).' },
  ...chartProps.map(prop => (prop.name === 'labels' ? { ...prop, type: 'Partial<ChartShapeLabels>' } : prop)),
]
const chartShapeSharedProps: PropEntry[] = [
  { name: 'zoomable', type: 'boolean', default: 'false', description: 'Zoom with Ctrl or ⌘ and the wheel, a two-finger pinch, the keys + − 0, or buttons, and move with a drag or Shift+Arrows. The plain wheel and one finger scroll the page.' },
  ...chartExportProps,
]

/** Every ready screen takes the same three. */
const screenProps: PropEntry[] = [
  { name: 'locale', type: "'en' | 'uk'", default: "'en'", description: 'Language of the texts, dates, and numbers.' },
  { name: 'headingLevel', type: '1 | 2 | 3 | 4 | 5 | 6', default: '1', description: 'Level of the screen title. The headings inside follow it.' },
  { name: 'load', type: '(locale, signal) => Promise<ScreenResult>', default: 'sample data', description: 'Your request. It answers with data, with “empty”, or with “error”, and the screen shows each of them.' },
]

export const registry: ComponentEntry[] = [
  {
    name: 'UMSystem Workflow',
    slug: 'umsystem-workflow',
    category: 'Forms',
    description: 'A complete course form combining bordered fields, native submission and reset, themed actions, tabs and cards.',
    status: 'stable',
    example: `import '@umstack/web'

// Native form submission includes the web components' input values.
// Use type="submit" and type="reset" for form action buttons.
const form = document.querySelector('form')!
form.addEventListener('submit', event => {
  event.preventDefault()
  const values = new FormData(form)
  console.log(values.get('courseName'), values.get('credits'))
})`,
  },
  {
    name: 'Workspace Settings Showcase',
    slug: 'settings-showcase',
    category: 'Forms',
    description: 'Interactive workspace settings workflow combining tabs, switches, selects, inputs, slider, dirty-state badge, inline alert, and reset.',
    status: 'stable',
    example: `import '@umstack/web'

// Combine tabs, form controls, a dirty-state badge, and an inline save confirmation alert.
const root = document.querySelector('[data-testid="settings-showcase"]')!
root.addEventListener('um-value-change', event => {
  console.log('Field edited:', (event as CustomEvent<{ value: string }>).detail.value)
})`,
  },
  {
    name: 'Analytics Dashboard Showcase',
    slug: 'dashboard-showcase',
    category: 'Forms',
    description: 'Interactive analytics dashboard combining KPI stat cards, sparklines, line, bar, and donut charts, progress bars, chips, and a period switcher.',
    status: 'stable',
    example: `import '@umstack/web'

// Update KPI stats, sparklines, and charts dynamically when the reporting period changes.
const chart = document.querySelector('um-line-chart')!
Object.assign(chart, {
  categories: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
  series: [{ name: 'Active users', values: [1120, 1240, 1210, 1340, 1390] }],
})`,
  },
  {
    name: 'Data Management Workbench',
    slug: 'data-workbench',
    category: 'Forms',
    description: 'Interactive data management workbench combining live search, status filtering, row selection with bulk archive, pagination, and empty-state recovery.',
    status: 'stable',
    example: `import '@umstack/web'

// Filter rows with um-search-input and um-select, track selection with um-checkbox, and paginate with um-pagination.
const pagination = document.querySelector('um-pagination')!
pagination.addEventListener('um-change', event => {
  console.log('Page:', (event as CustomEvent<{ page: number }>).detail.page)
})`,
  },
  // ── Actions ──────────────────────────────────────────────
  {
    name: 'Button',
    slug: 'button',
    category: 'Actions',
    description: 'Primary action trigger with multiple variants, colors, sizes, and wrapping labels for narrow containers.',
    status: 'stable',
    props: [
      { name: 'aria-label / aria-labelledby / aria-describedby', type: 'string', description: 'Name the native action and attach supplementary descriptions; required for icon-only actions without visible text.' },
      { name: 'variant', type: "'solid' | 'bordered' | 'light' | 'flat' | 'faded' | 'shadow' | 'ghost'", default: "'solid'", description: 'Visual style variant.' },
      { name: 'color', type: "'default' | 'primary' | 'secondary' | 'success' | 'warning' | 'danger'", default: "'default'", description: 'Semantic color.' },
      { name: 'size', type: "'sm' | 'md' | 'lg'", default: "'md'", description: 'Button size.' },
      { name: 'radius', type: "'none' | 'sm' | 'md' | 'lg' | 'full'", description: 'Border radius scale.' },
      { name: 'type', type: "'button' | 'submit' | 'reset'", default: "'button'", description: 'Native button type inside forms.' },
      { name: 'icon-only', type: 'boolean', default: 'false', description: 'Square icon-only button layout. Requires an accessible name such as aria-label.' },
      { name: 'full-width', type: 'boolean', default: 'false', description: 'Fill the available container width. Long labels wrap within the button.' },
      { name: 'disabled', type: 'boolean', default: 'false', description: 'Disables the button.' },
      { name: 'loading', type: 'boolean', default: 'false', description: 'Shows spinner and disables interaction.' },
      { name: 'spinner-placement', type: "'start' | 'end'", default: "'start'", description: 'Where to place the loading spinner relative to button content.' },
      { name: 'disable-ripple / disable-animation', type: 'boolean', default: 'false', description: 'Disable pointer ripple or visual transitions.' },
      { name: 'href', type: 'string', description: 'Renders as anchor element when provided.' },
    ],
    example: `import '@umstack/web'

// <um-button variant="solid" color="primary">Click me</um-button>
// <um-button variant="bordered" color="danger" loading spinner-placement="end">Deleting</um-button>`,
  },
  {
    name: 'IconButton',
    slug: 'icon-button',
    category: 'Actions',
    description: 'Compact button that displays only an icon.',
    status: 'stable',
    props: [
      { name: 'icon-only', type: 'boolean', default: 'false', description: 'Square icon-only button layout. Requires an accessible name such as aria-label.' },
      { name: 'aria-label', type: 'string', description: 'Required accessible name for an icon-only button.' },
      { name: 'variant', type: "'solid' | 'bordered' | 'light' | 'flat' | 'faded' | 'shadow' | 'ghost'", default: "'solid'", description: 'Visual style variant.' },
      { name: 'color', type: "'default' | 'primary' | 'secondary' | 'success' | 'warning' | 'danger'", default: "'default'", description: 'Semantic color.' },
      { name: 'size', type: "'sm' | 'md' | 'lg'", default: "'md'", description: 'Button size.' },
      { name: 'radius', type: "'none' | 'sm' | 'md' | 'lg' | 'full'", description: 'Border radius scale.' },
      { name: 'disabled / loading', type: 'boolean', default: 'false', description: 'Disable interaction or show a loading spinner.' },
    ],
    example: `import '@umstack/web'

// Icon buttons use <um-button icon-only> with a required accessible name
// <um-button variant="flat" color="primary" icon-only aria-label="Favorite">&#9825;</um-button>`,
  },
  {
    name: 'Toggle',
    slug: 'toggle',
    category: 'Actions',
    description: 'A boolean toggle button component.',
    status: 'stable',
    props: [
      { name: 'selected', type: 'boolean', default: 'false', description: 'Pressed state reflected to aria-pressed. Framework adapters: isSelected.' },
      { name: 'variant', type: "'default' | 'ghost'", default: "'default'", description: 'Visual style variant.' },
      { name: 'color', type: "'default' | 'primary' | 'secondary' | 'success' | 'warning' | 'danger'", default: "'default'", description: 'Semantic color.' },
      { name: 'size', type: "'sm' | 'md' | 'lg'", default: "'md'", description: 'Button size.' },
      { name: 'icon-only', type: 'boolean', default: 'false', description: 'Square icon-only toggle layout. Provide aria-label when text is omitted.' },
      { name: 'disabled / disable-animation', type: 'boolean', default: 'false', description: 'Prevent activation or disable visual transitions.' },
    ],
    example: `import '@umstack/web'

// <um-toggle-button selected color="primary">Show archived</um-toggle-button>`,
  },
  {
    name: 'ButtonGroup',
    slug: 'button-group',
    category: 'Actions',
    description: 'Groups related buttons with shared styling and spacing.',
    status: 'stable',
    props: [
      { name: 'variant', type: "'solid' | 'bordered' | 'light' | 'flat' | 'faded' | 'shadow' | 'ghost'", description: 'Shared visual variant inherited by child buttons unless overridden.' },
      { name: 'color', type: "'default' | 'primary' | 'secondary' | 'success' | 'warning' | 'danger'", description: 'Shared semantic color inherited by child buttons.' },
      { name: 'size', type: "'sm' | 'md' | 'lg'", description: 'Shared size inherited by child buttons.' },
      { name: 'radius', type: "'none' | 'sm' | 'md' | 'lg' | 'full'", description: 'Shared border radius inherited by child buttons.' },
      { name: 'full-width', type: 'boolean', default: 'false', description: 'Stretch the button group across the container width.' },
      { name: 'disabled', type: 'boolean', default: 'false', description: 'Disable every button in the group and set aria-disabled="true".' },
    ],
    example: `import '@umstack/web'

// <um-button-group variant="bordered" color="primary">
//   <um-button>Previous</um-button>
//   <um-button>Next</um-button>
// </um-button-group>`,
  },
  {
    name: 'CopyButton',
    slug: 'copy-button',
    category: 'Actions',
    description: 'Copies text with pending, success, and error feedback using the UMSystem button styles. Available in all seven adapters; use the framework selector below.',
    status: 'stable',
    props: [
      { name: 'text', type: 'string', description: 'Text copied on activation.' },
      { name: 'label / pending-label / copied-label / error-label', type: 'string', description: 'Visible and accessible labels for each clipboard state. Remix: label / pendingLabel / copiedLabel / errorLabel.' },
      { name: 'reset-delay', type: 'number', default: '2000', description: 'Milliseconds before success or error feedback returns to the idle label. Remix: resetDelay.' },
      { name: 'color / variant / size / radius', type: 'SemanticColor / ButtonVariant / Size / Radius', description: 'UMSystem button appearance.' },
      { name: 'disabled / disable-animation', type: 'boolean', default: 'false', description: 'Prevent activation or turn off visual transitions. Remix: disabled / disableAnimation.' },
      { name: 'icon-only', type: 'boolean', default: 'false', description: 'Show only the state icon while retaining the accessible label. Remix: iconOnly.' },
      { name: 'um-copy', type: 'CustomEvent<{ text: string }>', description: 'Clipboard success notification. Remix: onCopy(text).' },
      { name: 'um-copy-error', type: 'CustomEvent<{ text: string; error: unknown }>', description: 'Clipboard failure notification. Remix: onCopyError(error, text).' },
    ],
    example: `import '@umstack/web'

// <um-copy-button text="https://umsystem.example/courses" label="Copy link"
//   copied-label="Link copied" color="primary" variant="flat"></um-copy-button>`,
  },
  {
    name: 'FloatingAction',
    slug: 'floating-action',
    category: 'Actions',
    description: 'Fixed-position action button for primary app actions.',
    status: 'stable',
    props: [
      { name: 'label', type: 'string', description: 'Required accessible name, also displayed as visible text when extended.' },
      { name: 'extended', type: 'boolean', default: 'false', description: 'Show the label text alongside the optional icon.' },
      { name: 'placement', type: "'bottom-end' | 'bottom-start' | 'top-end' | 'top-start'", default: "'bottom-end'", description: 'Corner placement using logical inset properties for RTL support.' },
      { name: 'color', type: "'default' | 'primary' | 'secondary' | 'success' | 'warning' | 'danger'", default: "'primary'", description: 'Semantic color.' },
      { name: 'size', type: "'sm' | 'md' | 'lg'", default: "'md'", description: 'Button size.' },
      { name: 'disabled', type: 'boolean', default: 'false', description: 'Disables the button.' },
      { name: 'slot="icon"', type: 'content', description: 'Decorative icon marked aria-hidden="true". Framework adapters accept icon prop or slot.' },
    ],
    example: `import '@umstack/web'

// <um-floating-action label="Add course" extended placement="bottom-end" color="primary">
//   <span slot="icon">+</span>
// </um-floating-action>`,
  },

  {
    name: 'Form', slug: 'form', category: 'Forms', status: 'stable',
    description: 'Native form submission, reset, and constraint validation. Remix also supports frame navigation.',
    props: [
      ...remixNavigationProps,
      { name: 'action / method / encType / target', type: 'native form attributes', description: 'Remix: destination, submission method, encoding and browsing context; native validation and submitter values remain intact.' },
      { name: 'validation-behavior', type: "'native' | 'aria'", default: "'native'", description: 'Use native validation or application-managed ARIA validation.' },
      { name: 'inline', type: 'boolean', default: 'false', description: 'Arrange the fields horizontally.' },
      { name: 'um-submit', type: 'CustomEvent<{ event: SubmitEvent; data: FormData }>', description: 'Cancel this event to prevent native navigation. Includes the submit button value.' },
    ],
    example: `import '@umstack/web'

// <um-form aria-label="Course search">
//   <um-input name="query" label="Course title" required></um-input>
//   <um-button type="submit" color="primary">Search</um-button>
//   <um-button type="reset">Reset</um-button>
// </um-form>`,
  },
  // ── Forms ────────────────────────────────────────────────
  {
    name: 'Input',
    slug: 'input',
    category: 'Forms',
    description: 'Single-line text input with label, validation, clearable, and error states.',
    status: 'stable',
    props: [
      { name: 'variant', type: "'flat' | 'bordered' | 'faded' | 'underlined'", default: "'flat'", description: 'Visual style variant.' },
      { name: 'label', type: 'string', description: 'Input label text.' },
      { name: 'placeholder', type: 'string', description: 'Placeholder text.' },
      { name: 'errorMessage', type: 'string', description: 'Error message to display.' },
      { name: 'clearable', type: 'boolean', default: 'true', description: 'Shows clear button when input has value.' },
      { name: 'onValueChange', type: '(value: string) => void', description: 'Input change handler.' },
    ],
    example: `import '@umstack/web'

// <um-input variant="bordered" label="Email" placeholder="you@example.com"></um-input>`,
  },
  {
    name: 'TextArea',
    slug: 'textarea',
    category: 'Forms',
    description: 'Multi-line text input with auto-resize support.',
    status: 'stable',
    props: [
      { name: 'variant', type: "'flat' | 'bordered' | 'faded' | 'underlined'", default: "'flat'", description: 'Visual style variant.' },
      { name: 'color', type: "'default' | 'primary' | 'secondary' | 'success' | 'warning' | 'danger'", default: "'default'", description: 'Semantic color.' },
      { name: 'size', type: "'sm' | 'md' | 'lg'", default: "'md'", description: 'Field size.' },
      { name: 'radius', type: "'none' | 'sm' | 'md' | 'lg' | 'full'", default: "'md'", description: 'Border radius scale.' },
      { name: 'label-placement', type: "'inside' | 'outside' | 'outside-left'", default: "'outside'", description: 'Visible label position.' },
      { name: 'label / placeholder / description / error-message', type: 'string', description: 'Accessible field label, hint, and validation message. Framework adapters: errorMessage.' },
      { name: 'name / value / rows', type: 'string / string / number', description: 'Native form name, text value, and visible row count.' },
      { name: 'minlength / maxlength', type: 'number', description: 'Native minimum and maximum character length constraints.' },
      { name: 'clearable', type: 'boolean', default: 'true', description: 'Shows clear button unless clearable="false".' },
      { name: 'disabled / readonly / required', type: 'boolean', default: 'false', description: 'Native editing and validation constraints.' },
      { name: 'um-value-change / um-clear', type: 'CustomEvent<{ value: string }> / CustomEvent', description: 'Dispatched on text input and when cleared.' },
    ],
    example: `import '@umstack/web'

// <um-textarea variant="bordered" name="notes" label="Course notes"
//   description="Include module goals." rows="4" required></um-textarea>`,
  },
  {
    name: 'Select',
    slug: 'select',
    category: 'Forms',
    description: 'Native single-choice select with platform keyboard, touch, validation, and form behavior.',
    status: 'stable',
    props: [
      { name: 'label', type: 'string', description: 'Input label text.' },
      { name: 'aria-label / aria-labelledby', type: 'string', description: 'Accessible name or IDs of external labels for the native select.' },
      { name: 'aria-describedby', type: 'string', description: 'IDs of external instructions to read alongside the select helper or error.' },
      { name: 'styledPicker / styled-picker', type: 'boolean', default: 'false', description: 'Style the native list of options in browsers with appearance: base-select. Others keep the system list.' },
    ],
    example: `<span id="delivery-label">Course delivery mode</span>
<p id="delivery-help">Used for the course schedule.</p>
<um-select name="delivery" aria-labelledby="delivery-label" aria-describedby="delivery-help"
  description="Pick one delivery mode."
  options='[{"value":"online","label":"Online"},{"value":"campus","label":"On campus"}]'></um-select>`,
  },
  {
    name: 'RichSelect',
    slug: 'rich-select',
    category: 'Forms',
    description: 'Field that opens a list of options with pictures, second lines, and groups, for one choice or several, with search.',
    status: 'stable',
    props: [
      { name: 'options', type: 'readonly RichSelectOption[]', description: 'A unique value and a label, and optionally description, image, badge, trailing, group, keywords, and disabled. Web: also a JSON attribute.' },
      { name: 'selectionMode', type: "'single' | 'multiple'", default: "'single'", description: 'With several choices the list stays open, and the form gets one entry per value.' },
      { name: 'selectedKeys / defaultSelectedKeys', type: 'Iterable<string>', description: 'Chosen values, controlled or initial. A value that the list does not have stays. Web: read or assign selectedKeys.' },
      { name: 'searchable', type: 'boolean', default: 'false', description: 'Add a search field. It covers names, second lines, and keywords, also typed on the other keyboard layout.' },
      { name: 'clearable', type: 'boolean', default: 'false', description: 'Add a button that removes the choice.' },
      { name: 'maxShown', type: 'number', default: '3', description: 'With several choices, how many names the closed field shows before “+2”.' },
      { name: 'loading', type: 'boolean', default: 'false', description: 'Say that the options are still on their way.' },
      { name: 'name / required / disabled / readOnly', type: 'string / boolean', description: 'Native form participation. Web: readonly.' },
      { name: 'label / placeholder / description / errorMessage', type: 'string', description: 'Accessible field name, empty text, help, and an error that also stops the form.' },
      { name: 'variant / size / radius / fullWidth', type: 'InputVariant / Size / Radius / boolean', description: 'The same look as in the other fields.' },
      { name: 'onSelectionChange / onOpenChange', type: 'callbacks', description: 'Requested choice and state of the list (Web: um-selection-change, um-open-change).' },
    ],
    example: `import { RichSelect } from '@umstack/react/rich-select'

<RichSelect
  label="Course teacher"
  name="teacher"
  searchable
  options={[
    { value: 'olena', label: 'Olena Kovalenko', description: 'Professor', image: '/olena.png', group: 'Computer Science' },
    { value: 'taras', label: 'Taras Melnyk', description: 'Lecturer', group: 'Mathematics' },
  ]}
/>`,
  },
  {
    name: 'RangeSlider',
    slug: 'range-slider',
    category: 'Forms',
    description: 'Slider with two handles for a lower and an upper value, such as a price filter.',
    status: 'stable',
    props: [
      { name: 'value / defaultValue', type: 'readonly [number, number]', default: '[min, max]', description: 'Lower and upper value, controlled or initial. Web: read or assign value; default-value is JSON.' },
      { name: 'min / max / step', type: 'number', default: '0 / 100 / 1', description: 'The scale and the size of one step.' },
      { name: 'minDistance', type: 'number', default: '0', description: 'The handles never come closer than this.' },
      { name: 'startName / endName', type: 'string', description: 'Names of the two values in the form.' },
      { name: 'label / description', type: 'string', description: 'Name of the group and help below it. Each handle also says “From” or “To”.' },
      { name: 'showValue / formatOptions / locale', type: 'boolean / Intl.NumberFormatOptions / string', description: 'Show both values, and how they are written and spoken, for example as money.' },
      { name: 'color / size / disabled', type: 'SemanticColor / Size / boolean', default: "'primary' / 'md' / false", description: 'The same look as Slider.' },
      { name: 'onValueChange / onValueCommit', type: '(value: [number, number]) => void', description: 'Every change, and the end of a drag or key press. Load results from the second one (Web: um-value-change, um-value-commit).' },
    ],
    example: `import { RangeSlider } from '@umstack/react/range-slider'

<RangeSlider
  label="Price"
  max={5000}
  step={100}
  defaultValue={[1000, 3000]}
  startName="priceFrom"
  endName="priceTo"
  showValue
  formatOptions={{ style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }}
/>`,
  },
  {
    name: 'EditableText',
    slug: 'editable-text',
    category: 'Forms',
    description: 'Text that turns into an input in place, for renaming a title or changing one value without a form.',
    status: 'stable',
    props: [
      { name: 'value / defaultValue', type: 'string', default: "''", description: 'The saved text, controlled or initial. Web: read or assign value.' },
      { name: 'onSave', type: '(value: string) => void | { error: string } | Promise<void | { error: string }>', description: 'Stores the text. A promise keeps the input open and busy. A rejected promise or { error } keeps what was typed (Angular: saveAction, Web: the onSave property).' },
      { name: 'onValueChange / onEditingChange', type: '(value: string) => void / (editing: boolean) => void', description: 'After a save, and when the input opens or closes (Web: um-value-change, um-editing-change).' },
      { name: 'editing', type: 'boolean', description: 'Opens the input from outside, for example from a “Rename” command.' },
      { name: 'blurBehavior', type: "'save' | 'cancel'", default: "'save'", description: 'What happens to a changed text when the focus leaves.' },
      { name: 'label / description / placeholder', type: 'string', description: 'Name, help below, and what stands in place of an empty text. aria-label gives a name without showing it.' },
      { name: 'name / required / maxLength / errorMessage', type: 'string / boolean / number / string', description: 'The saved text in a form, its limits, and an error from the server.' },
      { name: 'disabled / readOnly', type: 'boolean', default: 'false', description: 'A button that cannot be pressed, or plain text without a button.' },
    ],
    example: `import { EditableText } from '@umstack/react/editable-text'

<EditableText
  label="Course name"
  value={name}
  required
  onSave={async value => {
    const answer = await api.rename(course.id, value)
    return answer.ok ? undefined : { error: answer.message }
  }}
  onValueChange={setName}
/>`,
  },
  {
    name: 'CheckboxGroup',
    slug: 'checkbox-group',
    category: 'Forms',
    description: 'Multiple checkbox selection with shared labels, validation, and native form support.',
    status: 'stable',
    props: [
      { name: 'label', type: 'string', description: 'Accessible group legend. Use aria-label when the visible label is omitted.' },
      { name: 'name', type: 'string', description: 'Form name shared by the selected checkboxes.' },
      { name: 'value', type: 'string[]', description: 'Current selection. Web attributes use a JSON array; the property accepts an array.' },
      { name: 'default-value / defaultValue', type: 'string[]', default: '[]', description: 'Initial uncontrolled selection restored by native form reset.' },
      { name: 'orientation', type: "'vertical' | 'horizontal'", default: "'vertical'", description: 'Layout of the options.' },
      { name: 'required', type: 'boolean', default: 'false', description: 'Require at least one selection; individually required children stay required.' },
      { name: 'disabled / readonly', type: 'boolean', default: 'false', description: 'Prevent edits. Readonly inputs remain focusable and are submitted.' },
      { name: 'description / error-message', type: 'string', description: 'Associated helper text and validation message. Framework adapters: errorMessage.' },
      { name: 'validation-behavior', type: "'native' | 'aria'", default: "'native'", description: 'Native blocks invalid submission; ARIA displays validation immediately. Inherits from the enclosing Form.' },
      { name: 'validation-state / validationState', type: "'valid' | 'warning' | 'invalid'", description: 'Explicit validation state, including current server errors.' },
      { name: 'validate', type: '(values: readonly string[]) => string | undefined', description: 'Custom validation callback; assign as a property in Web Components.' },
      { name: 'color / size / radius', type: 'SemanticColor / Size / Radius', description: 'Shared checkbox appearance; individual checkbox styles override it.' },
      { name: 'line-through / disable-animation', type: 'boolean', description: 'Shared appearance. Framework adapters: lineThrough / disableAnimation; child overrides may explicitly be false.' },
      { name: 'um-change / onValueChange / @value-change', type: '(values: string[]) => void', description: 'One notification per interaction. Controlled framework groups wait for the owner to accept changes. Web uses CustomEvent<{ value }>.' },
      { name: 'v-model:value', type: 'string[]', description: 'Vue model binding. Svelte uses value and onValueChange for controlled ownership.' },
    ],
    example: `import '@umstack/web'

// <um-checkbox-group name="cities" label="Cities" default-value='["kyiv"]' required>
//   <um-checkbox value="kyiv">Kyiv</um-checkbox>
//   <um-checkbox value="lviv">Lviv</um-checkbox>
// </um-checkbox-group>`,
  },
  {
    name: 'Checkbox',
    slug: 'checkbox',
    category: 'Forms',
    description: 'Boolean checkbox with indeterminate state support.',
    status: 'stable',
    props: [
      { name: 'checked / indeterminate', type: 'boolean', default: 'false', description: 'Checked state (also defaultChecked in Web) and mixed indeterminate state.' },
      { name: 'name / value', type: 'string', description: 'Native form name and submitted value when checked.' },
      { name: 'color', type: "'default' | 'primary' | 'secondary' | 'success' | 'warning' | 'danger'", default: "'primary'", description: 'Semantic color.' },
      { name: 'size', type: "'sm' | 'md' | 'lg'", default: "'md'", description: 'Checkbox size.' },
      { name: 'radius', type: "'none' | 'sm' | 'md' | 'lg' | 'full'", description: 'Border radius scale.' },
      { name: 'line-through / disable-animation', type: 'boolean', default: 'false', description: 'Strike through the label when checked or disable animations.' },
      { name: 'disabled / readonly / required', type: 'boolean', default: 'false', description: 'Native interaction and validation constraints.' },
      { name: 'um-change', type: 'CustomEvent<{ checked: boolean }>', description: 'Dispatched when toggled outside a CheckboxGroup.' },
    ],
    example: `import '@umstack/web'

// <um-checkbox name="updates" value="weekly" color="primary" checked>
//   Send weekly course updates
// </um-checkbox>`,
  },
  {
    name: 'Radio',
    slug: 'radio',
    category: 'Forms',
    description: 'Radio button group for single-option selection.',
    status: 'stable',
    props: [
      { name: 'RadioGroup.value / defaultValue', type: 'string', description: 'Remix controlled selection or initial uncontrolled selection restored by native form reset.' },
      { name: 'RadioGroup.onValueChange', type: '(value: string) => void', description: 'Remix user selection request. Controlled owners accept changes by updating value.' },
      { name: 'RadioGroup.name / required / disabled', type: 'string / boolean', description: 'Shared native form name and selection constraints. Disabled options cannot request changes.' },
    ],
    example: `import '@umstack/web'

// <um-radio-group name="format" aria-label="Class format" value="online">
//   <um-radio value="online">Online</um-radio>
//   <um-radio value="campus">On campus</um-radio>
// </um-radio-group>`,
  },
  {
    name: 'Switch',
    slug: 'switch',
    category: 'Forms',
    description: 'Toggle switch for binary settings.',
    status: 'stable',
    props: [
      { name: 'checked / defaultChecked', type: 'boolean', description: 'Selection and initial reset default. React/Solid/Remix support controlled checked; Angular uses [(checked)], Vue uses v-model, and Svelte supports bind:checked. See the Switch contract for reset ownership.' },
      { name: 'onValueChange', type: '(checked: boolean) => void', description: 'Remix and Svelte user changes. React/Solid use native onChange; Vue emits update:modelValue; Angular model generates checkedChange.' },
      { name: 'disabled / readOnly', type: 'boolean', default: 'false', description: 'Read-only switches remain focusable and submit if checked. Disabled switches never submit. Read-only switches are exempt from required validation.' },
      { name: 'name / value', type: 'string', description: 'Native form entry name and checked value (default: on). Unchecked switches omit their entry.' },
      { name: 'aria-describedby / ariaDescribedby', type: 'string', description: 'IDs of external helper text. Use ariaDescribedby in Angular/Vue/Svelte, aria-describedby in React/Solid/Remix/Web.' },
    ],
    example: `import '@umstack/web'

// <um-switch name="notifications" value="enabled" color="primary" checked>
//   Course notifications
// </um-switch>`,
  },
  {
    name: 'Slider',
    slug: 'slider',
    category: 'Forms',
    description: 'Range input with customizable track and thumb.',
    status: 'stable',
    props: [
      { name: 'value / defaultValue', type: 'number', description: 'Remix controlled value or initial uncontrolled value restored by native form reset.' },
      { name: 'onValueChange', type: '(value: number) => void', description: 'Remix user range changes. Controlled owners accept changes by updating value.' },
      { name: 'min / max / step', type: 'number', default: '0 / 100 / 1', description: 'Native range bounds and increment.' },
      { name: 'name / label / disabled', type: 'string / JSX / boolean', description: 'Native form name, accessible label, and interaction state.' },
    ],
    example: `import '@umstack/web'

// <um-slider label="Study hours per week" name="hours" min="1" max="20" step="1" value="8"></um-slider>`,
  },
  {
    name: 'NumberInput',
    slug: 'number-input',
    category: 'Forms',
    description: 'Numeric input with stepper buttons, min/max, and step control.',
    status: 'stable',
    props: [
      { name: 'value / defaultValue', type: 'string', description: 'Remix controlled value or initial native value restored by form reset. Strings retain empty and partial edits.' },
      { name: 'onValueChange', type: '(value: string) => void', description: 'Remix typed and stepper changes. Controlled owners accept changes by updating value.' },
      { name: 'min / max / step', type: 'number', description: 'Numeric bounds and decimal step size.' },
      { name: 'disabled / readOnly', type: 'boolean', default: 'false', description: 'Prevent editing and stepper activation.' },
    ],
    example: `import '@umstack/web'

// <um-number-input variant="bordered" label="Credits" name="credits" min="1" max="30" step="1" value="5"></um-number-input>`,
  },
  {
    name: 'ToggleButton',
    slug: 'toggle-button',
    category: 'Forms',
    description: 'Toggle button with selected/unselected state and group support.',
    status: 'stable',
    props: [
      { name: 'selected', type: 'boolean', default: 'false', description: 'Pressed state reflected to aria-pressed. Framework adapters: isSelected.' },
      { name: 'variant', type: "'default' | 'ghost'", default: "'default'", description: 'Visual style variant.' },
      { name: 'color', type: "'default' | 'primary' | 'secondary' | 'success' | 'warning' | 'danger'", default: "'default'", description: 'Semantic color.' },
      { name: 'size', type: "'sm' | 'md' | 'lg'", default: "'md'", description: 'Button size.' },
      { name: 'icon-only', type: 'boolean', default: 'false', description: 'Square icon-only toggle layout. Provide aria-label when text is omitted.' },
      { name: 'disabled / disable-animation', type: 'boolean', default: 'false', description: 'Prevent activation or disable visual transitions.' },
      { name: 'ToggleButtonGroup: orientation / disabled', type: "'horizontal' | 'vertical' / boolean", default: "'horizontal' / false", description: 'Group layout axis and shared disabled state.' },
    ],
    example: `import '@umstack/web'

// <um-toggle-button-group aria-label="Text style">
//   <um-toggle-button selected>Bold</um-toggle-button>
//   <um-toggle-button>Italic</um-toggle-button>
// </um-toggle-button-group>`,
  },
  {
    name: 'InputOTP',
    slug: 'input-otp',
    category: 'Forms',
    description: 'One-time password input with individual digit cells.',
    status: 'stable',
    props: [
      { name: 'value / defaultValue', type: 'string', description: 'Remix controlled digits or the initial uncontrolled digits.' },
      { name: 'onValueChange', type: '(value: string) => void', description: 'Remix digit changes from typing, paste, or deletion. Controlled owners accept changes by updating value.' },
      { name: 'length', type: 'number', default: '6', description: 'Number of digit cells.' },
      { name: 'name', type: 'string', description: 'Submits the whole code as one value of the surrounding form. Reset restores the starting code.' },
      { name: 'disabled / readOnly', type: 'boolean', default: 'false', description: 'Prevent typing, pasting, and deleting digits.' },
    ],
    example: `import '@umstack/web'

// <um-input-otp length="6" aria-label="Verification code"></um-input-otp>`,
  },
  {
    name: 'Autocomplete', slug: 'autocomplete', category: 'Forms', status: 'stable',
    description: 'Searchable single selection with sections, async results, and virtualized suggestions.',
    props: [
      { name: 'items', type: 'AutocompleteItem[] / JSON', description: 'Keyed options with label, description, section, disabled, and optional textValue.' },
      { name: 'value / default-value / name', type: 'string', description: 'Selected option key and native form name; display labels are not submitted.' },
      { name: 'input-value / filter / loading', type: 'string / function | false / boolean', description: 'Search query, filtering, and asynchronous result state. Use properties for a custom filter.' },
      { name: 'virtualized / item-height / max-listbox-height', type: 'boolean / number', description: 'Render a bounded window for large lists. Virtualization defaults on above 50 items.' },
      { name: 'um-selection-change', type: 'CustomEvent<{ value, label }>', description: 'Selection changes, including clearing. Remix: onSelectionChange(value, label).' },
      { name: 'um-input-change / um-open-change', type: 'CustomEvent', description: 'Query and popup changes. Remix also supports controlled inputValue and open.' },
    ],
    example: `import '@umstack/web'

// <um-autocomplete label="Home city" name="city"
//   items='[{"value":"kyiv","label":"Kyiv"},{"value":"lviv","label":"Lviv"}]'></um-autocomplete>`,
  },
  {
    name: 'MultiAutocomplete', slug: 'multi-autocomplete', category: 'Forms', status: 'stable',
    description: 'Search and select multiple values with removable tags and native form validation.',
    props: [
      { name: 'value / default-value', type: 'string[] / JSON', description: 'Selected keys. Web also exposes selectedKeys; Remix value is controlled.' },
      { name: 'items / disabled-keys', type: 'AutocompleteItem[] / string[]', description: 'Options and locked keys, including selected tags retained across async results.' },
      { name: 'required / name / clearable', type: 'boolean / string / boolean', description: 'Require a selection, submit repeated values, and enable clearing.' },
      { name: 'um-selection-change', type: 'CustomEvent<{ selectedKeys: string[] }>', description: 'Multiple selection changes. Remix: onSelectionChange(keys).' },
    ],
    example: `import '@umstack/web'

// <um-multi-autocomplete label="Destinations" name="destinations"
//   items='[{"value":"kyiv","label":"Kyiv"},{"value":"lviv","label":"Lviv"}]'></um-multi-autocomplete>`,
  },
  {
    name: 'Calendar', slug: 'calendar', category: 'Forms', status: 'stable',
    description: 'Locale-aware date grid with keyboard navigation, multiple separate dates, multiple months, and unavailable dates.',
    props: [
      { name: 'selection-mode', type: "'single' | 'multiple'", default: "'single'", description: 'Select one date or toggle several separate dates. Adapters: selectionMode.' },
      { name: 'value / default-value', type: 'string', description: 'Selected ISO date in single mode. Adapters: value / defaultValue.' },
      { name: 'values / default-values / max-selected', type: 'string[] / number', description: 'Selected ISO dates in multiple mode, kept sorted without duplicates, with an optional limit.' },
      { name: 'locale / calendar', type: 'string', description: 'Locale and calendar system for display; values remain ISO dates.' },
      { name: 'min / max / unavailable-dates', type: 'string / JSON string[]', description: 'Selection bounds and unavailable dates. Assign isDateUnavailable for a custom predicate.' },
      { name: 'labels', type: 'Partial<CalendarLabels>', description: 'Texts of multiple mode: number of dates, added, removed, and limit reached. Property only in Web.' },
      { name: 'visible-months / fixed-weeks', type: 'number / boolean', description: 'Number of visible months and optional six-row grids.' },
      { name: 'show-month-and-year-pickers', type: 'boolean', description: 'Show direct month and year navigation controls.' },
      { name: 'um-value-change / um-values-change', type: 'CustomEvent<{ value } | { values }>', description: 'Selected date in single mode or sorted ISO list in multiple mode. Adapters: onValueChange / onValuesChange.' },
    ],
    example: `import '@umstack/web'

// <um-calendar label="Travel dates" default-value="2026-09-15" locale="en-US"
//   show-month-and-year-pickers></um-calendar>
// <um-calendar label="Workshop dates" selection-mode="multiple"
//   default-values='["2026-09-15","2026-09-18","2026-09-24"]'></um-calendar>`,
  },
  {
    name: 'MonthPicker', slug: 'month-picker', category: 'Forms', status: 'stable',
    description: 'Month and year picker grid submitting a plain ISO year-month (YYYY-MM) with keyboard navigation, bounds, and unavailable months.',
    props: [
      { name: 'value / default-value', type: 'string', description: 'Selected ISO year-month (YYYY-MM). Adapters: value / defaultValue.' },
      { name: 'min / max / unavailable-months', type: 'string / JSON string[]', description: 'Inclusive month bounds (YYYY-MM or YYYY-MM-DD) and unavailable months.' },
      { name: 'locale / clearable', type: 'string / boolean', description: 'Locale for month names and optional clear action.' },
      { name: 'today', type: 'string', description: 'Today as YYYY-MM-DD in the time zone of the user. Without it the browser date is used after the page has loaded.' },
      { name: 'name / required / disabled / readonly', type: 'string / boolean', description: 'Native form participation, validation, reset, and read-only lock.' },
      { name: 'labels', type: 'Partial<MonthPickerLabels>', description: 'Translated UI names and validation messages.' },
      { name: 'um-value-change', type: 'CustomEvent<{ value: string }>', description: 'Emitted when the user picks or clears a month. Adapters: onValueChange.' },
    ],
    example: `import '@umstack/web'

// <um-month-picker label="Billing month" name="month" locale="uk-UA"
//   default-value="2026-09" min="2026-01" max="2027-12" clearable required></um-month-picker>`,
  },
  {
    name: 'WeekPicker', slug: 'week-picker', category: 'Forms', status: 'stable',
    description: 'ISO 8601 week picker (YYYY-Www) rendered in a calendar grid with one whole week, Monday to Sunday, in each row.',
    props: [
      { name: 'value / default-value', type: 'string', description: 'Selected ISO 8601 week such as 2026-W53 or 2027-W01. Adapters: value / defaultValue.' },
      { name: 'locale / first-day-of-week', type: 'string / DayOfWeek', description: 'Display locale, and another first column. A row then shows days of two ISO weeks, and a click picks the week of that day.' },
      { name: 'today', type: 'string', description: 'Today as YYYY-MM-DD in the time zone of the user. Without it the browser date is used after the page has loaded.' },
      { name: 'min / max / unavailable-weeks', type: 'string / JSON string[]', description: 'Inclusive bounds (YYYY-Www or YYYY-MM-DD) and unavailable ISO weeks.' },
      { name: 'name / clearable / required / disabled / readonly', type: 'string / boolean', description: 'Native form submission, validation, clear button, and form reset.' },
      { name: 'labels', type: 'Partial<WeekPickerLabels>', description: 'Translated headings, week labels, and validation messages.' },
      { name: 'um-value-change', type: 'CustomEvent<{ value: string }>', description: 'Emitted with the selected ISO week string. Adapters: onValueChange.' },
    ],
    example: `import '@umstack/web'

// <um-week-picker label="Sprint week" name="week" locale="uk-UA"
//   default-value="2026-W53" clearable required></um-week-picker>`,
  },
  {
    name: 'DurationField', slug: 'duration-field', category: 'Forms', status: 'stable',
    description: 'Hours and minutes duration field exposing its value in both ISO 8601 (PT1H30M) and total minutes (90).',
    props: [
      { name: 'value / default-value', type: 'string', description: 'Duration as canonical ISO 8601 string such as PT1H30M. Adapters: value / defaultValue.' },
      { name: 'minutes / default-minutes', type: 'number | null', description: 'Duration in whole minutes, synchronized with the ISO 8601 value.' },
      { name: 'min / max / step / allow-zero', type: 'string | number / boolean', description: 'Bounds (ISO 8601 or minutes), step of the arrows and buttons in minutes (typed values are not rounded), and zero-duration validation.' },
      { name: 'name / minutes-name', type: 'string', description: 'Hidden form field names for the ISO 8601 value and total minutes.' },
      { name: 'variant / color / size / clearable / hide-stepper', type: 'string / boolean', description: 'Field appearance, clear action, and stepper visibility.' },
      { name: 'um-value-change / um-minutes-change', type: 'CustomEvent<{ value, minutes }>', description: 'Emitted with both ISO 8601 text and whole minutes. Adapters: onValueChange / onMinutesChange.' },
    ],
    example: `import '@umstack/web'

// <um-duration-field label="Lesson duration" name="duration" minutes-name="minutes"
//   default-value="PT1H30M" min="PT15M" max="PT8H" step="15" clearable required></um-duration-field>`,
  },
  {
    name: 'WorkingHours', slug: 'working-hours', category: 'Forms', status: 'stable',
    description: 'Seven-day working-hours editor with breaks, closed days, copy to other days, overnight shifts past midnight, and overlap errors.',
    props: [
      { name: 'value / default-value', type: 'WorkingHoursSchedule', description: 'Seven-day schedule mapping mon..sun to closed flag and start/end shifts. A day that is missing is closed. 00:00 to 00:00 is the whole day.' },
      { name: 'locale / first-day-of-week', type: 'string / DayOfWeek', description: 'Weekday names and row ordering.' },
      { name: 'allow-overnight / max-shifts-per-day', type: 'boolean / number', description: 'Allow shifts running past midnight into the next day (default true) and cap shifts per day.' },
      { name: 'name / required / disabled / readonly', type: 'string / boolean', description: 'Submits canonical JSON in native forms and blocks submission on overlap errors.' },
      { name: 'labels', type: 'Partial<WorkingHoursLabels>', description: 'Translated button, break, overnight, and overlap error texts.' },
      { name: 'um-value-change', type: 'CustomEvent<{ value: WorkingHoursSchedule }>', description: 'Emitted whenever shifts, breaks, closed days, or copied days change. Adapters: onValueChange.' },
    ],
    example: `import '@umstack/web'

// <um-working-hours label="Clinic hours" name="hours" locale="uk-UA" required></um-working-hours>`,
  },
  {
    name: 'RepeatRule', slug: 'repeat-rule', category: 'Forms', status: 'stable',
    description: 'Repeat rule editor outputting RFC 5545 RRULE text, a human-readable sentence in the interface language, and the next five dates preview.',
    props: [
      { name: 'value / default-value', type: 'string', description: 'RFC 5545 RRULE string, empty when nothing repeats. Edits FREQ, INTERVAL, BYDAY, BYMONTHDAY, BYMONTH, UNTIL, COUNT, and keeps WKST. Any other rule is shown as a custom rule and submitted unchanged until the user picks a frequency.' },
      { name: 'start-date / preview-count', type: 'string / number', description: 'Plain ISO anchor date (YYYY-MM-DD) and number of preview occurrences (default 5).' },
      { name: 'min / max / unavailable-dates', type: 'string / JSON string[]', description: 'End-date bounds and unavailable dates flagged in the preview list.' },
      { name: 'locale / first-day-of-week', type: 'string / DayOfWeek', description: 'Language of the weekday chips, the preview dates, and the summary sentence. By default it is the language of the localization provider; pass formatSentence for your own wording.' },
      { name: 'name / required / disabled / readonly', type: 'string / boolean', description: 'Native form submission of the RRULE string, validation, and form reset.' },
      { name: 'um-value-change', type: 'CustomEvent<{ value: string }>', description: 'Emitted with the updated RFC 5545 RRULE string. Adapters: onValueChange.' },
    ],
    example: `import '@umstack/web'

// <um-repeat-rule label="Lecture recurrence" name="rrule" locale="uk-UA"
//   start-date="2026-01-05" default-value="FREQ=WEEKLY;INTERVAL=2;BYDAY=MO;UNTIL=20260630"></um-repeat-rule>`,
  },
  {
    name: 'ColorPicker', slug: 'color-picker', category: 'Forms', status: 'stable',
    description: 'Color field with the native browser picker, typed values, swatches, and optional opacity.',
    props: [
      { name: 'value / default-value', type: 'string', description: 'Hex, rgb(), hsl(), or a CSS color name. Submitted as #rrggbb. Remix: value / defaultValue.' },
      { name: 'alpha', type: 'boolean', description: 'Add an opacity slider and accept transparent colors, submitted as #rrggbbaa.' },
      { name: 'swatches', type: 'JSON (string | { value, label? })[]', description: 'Preset colors. A label is spoken instead of the bare value.' },
      { name: 'name / required / disabled / readonly', type: 'string / boolean', description: 'Native form participation and editing rules.' },
      { name: 'label / description / error-message', type: 'string', description: 'Accessible field name, help, and application error. Remix: errorMessage.' },
      { name: 'labels', type: 'Partial<ColorPickerLabels>', description: 'Translations for the built-in names and messages. Web: a property, not an attribute.' },
      { name: 'um-value-change', type: 'CustomEvent<{ value: string }>', description: 'Each new color, or an empty string after clearing. Remix: onValueChange.' },
    ],
    example: `import '@umstack/web'

// <um-color-picker label="Course color" name="accent" default-value="#006fee" required
//   swatches='[{"value":"#006fee","label":"Blue"}]'></um-color-picker>`,
  },
  {
    name: 'MaskedInput', slug: 'masked-input', category: 'Forms', status: 'stable',
    description: 'Input mask for codes, tax numbers (ЄДРПОУ, РНОКПП), IBAN, and dates, with the shown and the raw value.',
    props: [
      { name: 'mask', type: "'edrpou' | 'rnokpp' | 'iban' | 'date' | string | InputMaskDefinition", description: 'A ready mask, a pattern (# digit, @ letter, * either), or a definition with custom slots. Web: assign a definition to the property.' },
      { name: 'value / default-value', type: 'string', description: 'Raw value without separators. Text that already has them is read too. Remix: value / defaultValue.' },
      { name: 'submit-value', type: "'raw' | 'masked'", default: "'raw'", description: 'What the form receives under name. Remix: submitValue.' },
      { name: 'incomplete-message', type: 'string', default: "'Fill in every character.'", description: 'Browser message that blocks a half-filled value. An empty string allows it. Remix: incompleteMessage.' },
      { name: 'autocomplete / inputmode', type: 'string', description: 'Autofill hint, and an on-screen keyboard other than the one the mask suggests. Remix: autoComplete / inputMode.' },
      { name: 'name / required / disabled / readonly', type: 'string / boolean', description: 'Native form participation and editing rules.' },
      { name: 'label / description / error-message / placeholder', type: 'string', description: 'Field name, format help, and application error. Describe the format in the description: a placeholder disappears.' },
      { name: 'variant / color / size / radius / label-placement', type: 'string', description: 'The same appearance options as Input.' },
      { name: 'um-value-change', type: 'CustomEvent<{ value, masked, complete }>', description: 'Raw value, shown text, and whether every slot is filled. Remix: onValueChange(value, details).' },
    ],
    example: `import '@umstack/web'

// <um-masked-input mask="edrpou" name="company" label="Код ЄДРПОУ" required></um-masked-input>
// <um-masked-input mask="iban" name="account" label="IBAN"></um-masked-input>

// Your own mask: a digit or a letter from A to F in every slot.
const locker = document.querySelector('um-masked-input#locker')
locker.mask = { pattern: 'HH-HH', slots: { H: /[0-9A-F]/ } }
locker.addEventListener('um-value-change', event => {
  const { value, masked, complete } = event.detail // 'A1B2', 'A1-B2', true
})`,
  },
  {
    name: 'SignaturePad', slug: 'signature-pad', category: 'Forms', status: 'stable',
    description: 'Signature field to draw with a mouse, finger, or pen, or to type a name. It produces a picture, not a qualified electronic signature.',
    props: [
      { name: 'value / default-value', type: 'string', description: 'A value this component submitted earlier. Other text, including other SVG, counts as no signature. Remix: value / defaultValue.' },
      { name: 'name / required / disabled / readonly', type: 'string / boolean', description: 'Native form participation and editing rules. The form receives one SVG document. Remix: readOnly.' },
      { name: 'label / description / error-message', type: 'string', description: 'Visible field name, help, and application error. Remix: errorMessage.' },
      { name: 'variant / radius', type: 'flat | bordered | faded / Radius', default: 'flat', description: 'Surface style and corners of the pad and the text field.' },
      { name: 'labels', type: 'Partial<SignaturePadLabels>', description: 'Translations for the hint, buttons, text field, and messages. Web: a property, not an attribute.' },
      { name: 'um-value-change', type: 'CustomEvent<{ value: string }>', description: 'The SVG document after each stroke, typed letter, undo, or clear. An empty string without a signature. Remix: onValueChange.' },
      { name: 'signatureToPng(value, options)', type: 'Promise<Blob | undefined>', description: 'Function. Draws a value as a PNG in the browser with a chosen width, ink color, and paper color.' },
    ],
    example: `import { signatureToPng } from '@umstack/web'

// <um-signature-pad label="Parent signature" name="signature" required></um-signature-pad>

const pad = document.querySelector('um-signature-pad')
pad.addEventListener('um-value-change', async event => {
  const svg = event.detail.value
  const png = await signatureToPng(svg, { width: 960, background: 'white' })
})`,
  },
  {
    name: 'ImageCropper', slug: 'image-cropper', category: 'Forms', status: 'stable',
    description: 'Crop, rotate and mirror a picture before upload. The form receives the finished picture as a file.',
    props: [
      { name: 'value / default-value', type: 'ImageCropValue | null', description: 'The picture and the frame as fractions of it. value is a property. Framework adapters: value / defaultValue.' },
      { name: 'src', type: 'string', description: 'Address of a stored picture. It is sent only after a change; removing it sends an empty file.' },
      { name: 'aspect-ratio', type: 'number', description: 'Width divided by height of the result in pixels, such as 1 for a square. Framework adapters: aspectRatio.' },
      { name: 'max-dimension / output-type', type: 'number / string', description: 'Longest side in pixels and type of the submitted picture. Framework adapters: maxDimension / outputType.' },
      { name: 'accept / max-size', type: 'string / number', default: 'image/* / none', description: 'Largest accepted file in bytes. Framework adapters: maxSize.' },
      { name: 'name / required / disabled / readonly / error-message', type: 'string / boolean', description: 'Works like a native control: required, reset, disabled and an application error. Framework adapters: readOnly / errorMessage.' },
      { name: 'labels', type: 'Partial<ImageCropperLabels>', description: 'Every text and announcement of the field, for translation.' },
      { name: 'um-value-change', type: 'CustomEvent<{ value: ImageCropValue | null }>', description: 'A picture was chosen, changed or removed. Framework adapters: onValueChange.' },
    ],
    example: `import { cropImageToFile } from '@umstack/web'

// <um-image-cropper label="Profile photo" name="avatar" aspect-ratio="1" max-dimension="1024" required></um-image-cropper>

// The form already contains the cropped file: new FormData(form).get('avatar')
// Without a form, make the same file yourself:
document.querySelector('um-image-cropper').addEventListener('um-value-change', async event => {
  if (!event.detail.value) return
  const result = await cropImageToFile(event.detail.value, { maxDimension: 1024 })
  if (result.ok) await upload(result.file)
})`,
  },
  {
    name: 'CameraCapture', slug: 'camera-capture', category: 'Forms', status: 'stable',
    description: 'Take a photo inside a form, or upload one. The form receives a file.',
    props: [
      { name: 'value / default-value', type: 'File | null', description: 'The new photo. Both are properties. Framework adapters: value / defaultValue.' },
      { name: 'src', type: 'string', description: 'Address of a stored photo. It is shown and never sent; removing it sends an empty file.' },
      { name: 'facing-mode', type: "'user' | 'environment'", default: "'environment'", description: 'Camera to open first. Framework adapters: facingMode.' },
      { name: 'max-dimension', type: 'number', description: 'Longest side in pixels. It also redraws chosen photos, which removes hidden data such as the place. Framework adapters: maxDimension.' },
      { name: 'accept / max-size', type: 'string / number', default: 'image/* / none', description: 'Largest accepted file in bytes. Framework adapters: maxSize.' },
      { name: 'mediaProvider / captureFrame', type: 'MediaDeviceProvider / function', description: 'Replace the camera access of the browser, for tests and other runtimes.' },
      { name: 'name / required / disabled / readonly / error-message', type: 'string / boolean', description: 'Works like a native control: required, reset, disabled and an application error. Framework adapters: readOnly / errorMessage.' },
      { name: 'labels', type: 'Partial<CameraCaptureLabels>', description: 'Every text and announcement of the field, for translation.' },
      { name: 'um-value-change', type: 'CustomEvent<{ value: File | null }>', description: 'A photo was taken, chosen or removed. Framework adapters: onValueChange.' },
    ],
    example: `import '@umstack/web'

// <um-camera-capture label="Document photo" name="photo" max-dimension="2000" required></um-camera-capture>`,
  },
  {
    name: 'VoiceRecorder', slug: 'voice-recorder', category: 'Forms', status: 'stable',
    description: 'Record a voice note inside a form, listen to it, or upload an audio file. The form receives a file.',
    props: [
      { name: 'value / default-value', type: 'File | null', description: 'The new voice note. Both are properties. Framework adapters: value / defaultValue.' },
      { name: 'src', type: 'string', description: 'Address of a stored voice note. It is played and never sent; removing it sends an empty file.' },
      { name: 'max-duration', type: 'number', description: 'Longest recording in seconds. It stops there and keeps what was said. Framework adapters: maxDuration.' },
      { name: 'mime-type', type: 'string', description: 'Wished type, used when the browser can write it. Chrome and Firefox usually write WebM and Safari MP4. Framework adapters: mimeType.' },
      { name: 'accept / max-size', type: 'string / number', default: 'audio/* / none', description: 'Largest accepted file in bytes. Framework adapters: maxSize.' },
      { name: 'mediaProvider / recorderFactory', type: 'MediaDeviceProvider / VoiceRecorderFactory', description: 'Replace the microphone access and the recorder of the browser, for tests and other runtimes.' },
      { name: 'name / required / disabled / readonly / error-message', type: 'string / boolean', description: 'Works like a native control: required, reset, disabled and an application error. Framework adapters: readOnly / errorMessage.' },
      { name: 'labels', type: 'Partial<VoiceRecorderLabels>', description: 'Every text and announcement of the field, for translation.' },
      { name: 'um-value-change', type: 'CustomEvent<{ value: File | null }>', description: 'A note was recorded, chosen or removed. Framework adapters: onValueChange.' },
    ],
    example: `import '@umstack/web'

// <um-voice-recorder label="Voice note" name="voice" max-duration="120" required></um-voice-recorder>`,
  },
  {
    name: 'BarcodeScanner', slug: 'barcode-scanner', category: 'Forms', status: 'stable',
    description: 'A text field for a barcode or QR code that can also scan it. Most desktop browsers and Safari cannot scan without your own decoder.',
    props: [
      { name: 'value / default-value', type: 'string', description: 'The typed or scanned code. It is untrusted text: check it before you use it. Framework adapters: value / defaultValue.' },
      { name: 'detect', type: 'BarcodeDetectorFn', description: 'Your own decoder. Without it scanning works only where the browser has BarcodeDetector: Chrome on Android, macOS and ChromeOS.' },
      { name: 'formats', type: 'readonly BarcodeFormat[]', default: 'all', description: 'Wanted formats, such as qr_code or ean_13, for the decoder of the browser.' },
      { name: 'continuous', type: 'boolean', default: 'false', description: 'Keeps the camera on after a code. A code is reported once while it stays in view.' },
      { name: 'name / required / disabled / readonly / pattern / error-message', type: 'string / boolean', description: 'Works like a native control: required, reset, disabled and an application error. Framework adapters: readOnly / errorMessage.' },
      { name: 'labels', type: 'Partial<BarcodeScannerLabels>', description: 'Every text and announcement of the field, for translation.' },
      { name: 'um-value-change / um-scan', type: 'CustomEvent', description: 'The value changed, or a code was scanned ({ rawValue, format }). Framework adapters: onValueChange / onScan.' },
    ],
    example: `import '@umstack/web'
import { readBarcodes } from 'zxing-wasm/reader' // or any other decoder

// <um-barcode-scanner label="Parcel barcode" name="code" required></um-barcode-scanner>

function videoFrame(video) {
  const canvas = new OffscreenCanvas(video.videoWidth, video.videoHeight)
  const context = canvas.getContext('2d')
  context.drawImage(video, 0, 0)
  return context.getImageData(0, 0, canvas.width, canvas.height)
}

// Safari, Firefox and Chrome on Windows and Linux have no decoder of their own.
document.querySelector('um-barcode-scanner').detect = async source => {
  const found = await readBarcodes(source instanceof Blob ? source : videoFrame(source), { formats: ['QRCode', 'EAN13'] })
  return found.map(code => ({ rawValue: code.text, format: code.format }))
}`,
  },
  {
    name: 'ImageAnnotator', slug: 'image-annotator', category: 'Forms', status: 'stable',
    description: 'Draw and write on a picture inside a form, with a pointer or the keyboard. The form receives the picture together with its marks.',
    props: [
      { name: 'value / default-value', type: 'ImageAnnotationDocument | null', description: 'The picture and its marks, which stay editable. value is a property. Framework adapters: value / defaultValue.' },
      { name: 'src / alt', type: 'string', description: 'Address of a stored picture to draw on, and its text alternative. It is sent only together with marks.' },
      { name: 'colors / stroke-width', type: 'AnnotationColorSwatch[] / number', default: '6 colours / 4', description: 'Named colours and the width of lines. Framework adapters: strokeWidth.' },
      { name: 'max-dimension / output-type', type: 'number / string', description: 'Longest side in pixels and type of the submitted picture. Framework adapters: maxDimension / outputType.' },
      { name: 'accept / max-size', type: 'string / number', default: 'image/* / none', description: 'Largest accepted file in bytes. Framework adapters: maxSize.' },
      { name: 'name / required / disabled / readonly / error-message', type: 'string / boolean', description: 'Works like a native control: required, reset, disabled and an application error. Framework adapters: readOnly / errorMessage.' },
      { name: 'labels', type: 'Partial<ImageAnnotatorLabels>', description: 'Every text and announcement of the field, for translation.' },
      { name: 'um-value-change', type: 'CustomEvent<{ value: ImageAnnotationDocument | null }>', description: 'A mark or the picture changed. Framework adapters: onValueChange.' },
    ],
    example: `import { annotationsToFile } from '@umstack/web'

// <um-image-annotator label="Inspection photo" name="markup" src="/photos/parcel.jpg" required></um-image-annotator>

// The form already contains the marked picture. Without a form, make the same file yourself:
document.querySelector('um-image-annotator').addEventListener('um-value-change', async event => {
  if (!event.detail.value) return
  const result = await annotationsToFile(event.detail.value)
  if (!result.ok && result.reason === 'blocked') console.warn('The picture is from a site that forbids copies.')
})`,
  },
  {
    name: 'TransferList',
    slug: 'transfer-list',
    category: 'Forms',
    description: 'Two lists for choosing many items, with search, counts, moving by button or keyboard, and optional ordering.',
    status: 'stable',
    props: [
      { name: 'items', type: 'TransferListItem[] / JSON', default: '[]', description: 'Items with a unique value, a label, and optional description and disabled. A disabled item stays in its list.' },
      { name: 'value / default-value', type: 'string[]', description: 'Chosen values in order. Web attributes use JSON arrays. Framework adapters treat value as controlled and defaultValue as the initial choice.' },
      { name: 'reorderable', type: 'boolean', default: 'false', description: 'Add buttons and Alt+Arrow keys that change the order of the chosen items.' },
      { name: 'searchable', type: 'boolean', default: 'true', description: 'Show a search field above each list. Select all covers only the items it shows. Web: searchable="false" removes it.' },
      { name: 'name', type: 'string', description: 'Submit one form field for each chosen value, in order.' },
      { name: 'required / disabled / readonly', type: 'boolean', default: 'false', description: 'Require a choice, block the whole field, or allow browsing only. Remix: readOnly.' },
      { name: 'label / description / error-message', type: 'string', description: 'Field name, help, and application error. Remix: errorMessage.' },
      { name: 'labels', type: 'Partial<TransferListLabels>', description: 'Translations for list titles, buttons, counts, and announcements. Web: a property, not an attribute.' },
      { name: 'um-value-change', type: 'CustomEvent<{ value: string[] }>', description: 'The chosen values after each move or reorder. Remix: onValueChange(value).' },
    ],
    example: `import '@umstack/web'

// <um-transfer-list label="Course students" name="students" default-value='["melnyk"]' reorderable
//   items='[{"value":"bondar","label":"Anna Bondar"},{"value":"melnyk","label":"Maria Melnyk"}]'></um-transfer-list>`,
  },
  {
    name: 'TreeSelect', slug: 'tree-select', category: 'Forms', status: 'stable',
    description: 'Field that opens a tree to choose one or several items, with search and branches loaded on demand.',
    props: [
      { name: 'items', type: 'TreeItem[] / JSON', default: '[]', description: 'Nested items, the same as in TreeView: a unique value, a label, and optional description, textValue, disabled, children, and hasChildren.' },
      { name: 'selection-mode', type: "'single' | 'multiple'", default: "'single'", description: 'With several choices, ticking a parent ticks everything enabled inside it, and a partly ticked parent shows a dash.' },
      { name: 'independent-selection', type: 'boolean', default: 'false', description: 'With several choices, tick a parent and its children separately.' },
      { name: 'selected-keys / default-selected-keys', type: 'string[]', description: 'Chosen values. A fully ticked parent replaces its children, so it also covers a branch that is not loaded.' },
      { name: 'valueLabels', type: 'Record<string, string>', description: 'Names for chosen values whose branch is not loaded yet. Web: property only.' },
      { name: 'searchable', type: 'boolean', default: 'false', description: 'Add a search field. Parents of a match stay visible. It covers the loaded items.' },
      { name: 'clearable', type: 'boolean', default: 'false', description: 'Add a button that removes the choice. Disabled choices stay when several are possible.' },
      { name: 'loadChildren', type: '(item, { signal }) => Promise<TreeItem[]>', description: 'Load children when an item with hasChildren opens. A rejected promise shows a retry row. Web: property only.' },
      { name: 'default-expanded-keys / disabled-keys', type: 'string[]', description: 'Branches that are open at first, and items that cannot be chosen or opened.' },
      { name: 'name / required / disabled / readonly', type: 'string / boolean', description: 'Native form participation. The form receives one entry per chosen value.' },
      { name: 'label / placeholder / description / error-message', type: 'string', description: 'Accessible field name, empty text, help, and application error. Remix: errorMessage.' },
      { name: 'labels', type: 'Partial<TreeSelectLabels>', description: 'Translations for the built-in names and messages. Web: a property, not an attribute.' },
      { name: 'um-selection-change', type: 'CustomEvent<{ selectedKeys: string[] }>', description: 'One notification per changed choice. Remix: onSelectionChange(keys).' },
    ],
    example: `import '@umstack/web'

// <um-tree-select label="Audience" name="audience" selection-mode="multiple" searchable
//   items='[{"value":"science","label":"Science","children":[{"value":"math","label":"Mathematics"}]}]'></um-tree-select>`,
  },
  {
    name: 'PhoneField', slug: 'phone-field', category: 'Forms', status: 'stable',
    description: 'Phone number with a searchable country list, formatting while typing, and one international value.',
    props: [
      { name: 'value / default-value', type: 'string', description: 'International number such as +380671234567. The form submits the same format. Remix: value / defaultValue.' },
      { name: 'default-country', type: 'string', description: 'ISO country code selected while there is no number, such as UA. Remix: defaultCountry.' },
      { name: 'countries', type: 'string', description: 'ISO codes of the countries to offer, separated by spaces. All countries by default. Remix: string[].' },
      { name: 'locale', type: 'string', default: "'en'", description: 'Language of the country names, taken from the browser through Intl.' },
      { name: 'validate', type: '(value, country) => string | undefined', description: 'Extra check after the built-in length check. Returns the message to show. Web: a property, not an attribute.' },
      { name: 'name / required / disabled / readonly', type: 'string / boolean', description: 'Native form participation and editing rules.' },
      { name: 'label / description / error-message', type: 'string', description: 'Accessible field name, help, and application error. Remix: errorMessage.' },
      { name: 'labels', type: 'Partial<PhoneFieldLabels>', description: 'Translations for the built-in names and messages. Web: a property, not an attribute.' },
      { name: 'um-value-change', type: 'CustomEvent<{ value: string; country?: string }>', description: 'The number typed so far, possibly incomplete, or an empty string. Remix: onValueChange.' },
      { name: 'um-country-change', type: 'CustomEvent<{ country?: string }>', description: 'A country picked from the list or recognized in the number. Remix: onCountryChange.' },
    ],
    example: `import '@umstack/web'

// <um-phone-field label="Contact phone" name="phone" default-country="UA" required></um-phone-field>
// The form submits phone=+380671234567.`,
  },
  {
    name: 'MoneyField', slug: 'money-field', category: 'Forms', status: 'stable',
    description: 'Exact amount with a fixed or selectable currency, written the way the reader\'s language writes it.',
    props: [
      { name: 'value / default-value', type: 'string', description: 'Exact decimal string with a dot, such as 1234.50. Extra decimal places are reported, never rounded. Adapters: value / defaultValue.' },
      { name: 'currency / default-currency', type: 'string', description: 'ISO 4217 code of the amount. It sets the symbol and the number of decimal places.' },
      { name: 'currencies', type: 'string', description: 'Codes to choose from, separated by spaces, such as UAH USD EUR. Adapters: a string array.' },
      { name: 'locale', type: 'string', description: 'Language of the separators, symbol position, and digits. Defaults to the reader\'s language.' },
      { name: 'min / max / step', type: 'string', description: 'Exact limits and step in the current currency. A typed amount outside the limits is reported, not changed.' },
      { name: 'allow-negative', type: 'boolean', description: 'Accept amounts below zero. A negative min does too. Adapters: allowNegative.' },
      { name: 'name / currency-name', type: 'string', description: 'Form fields that receive the decimal string and the currency code. Adapters: name / currencyName.' },
      { name: 'label / description / error-message', type: 'string', description: 'Accessible field name, help, and application error. Remix: errorMessage.' },
      { name: 'required / disabled / readonly / hide-stepper', type: 'boolean', description: 'Native validation, editing rules, and the step buttons.' },
      { name: 'variant / color / size / radius / label-placement', type: 'string', description: 'The same appearance options as NumberInput.' },
      { name: 'labels', type: 'Partial<MoneyFieldLabels>', description: 'Translations for the built-in names and messages. Web: a property, not an attribute.' },
      { name: 'um-value-change', type: 'CustomEvent<{ value: string }>', description: 'Each new amount, or an empty string while the text is not a readable amount. Adapters: onValueChange.' },
      { name: 'um-currency-change', type: 'CustomEvent<{ currency: string }>', description: 'A currency chosen in the list or named in pasted text. Adapters: onCurrencyChange.' },
    ],
    example: `import '@umstack/web'
import { toMinorUnits } from '@umstack/core'

// <um-money-field label="Course price" name="price" currency-name="currency"
//   currencies="UAH USD EUR" default-value="1234.50" locale="uk-UA" required></um-money-field>

document.querySelector('um-money-field').addEventListener('um-value-change', event => {
  // '1234.50' in UAH is 123450n. Never use parseFloat to add amounts.
  console.log(toMinorUnits(event.detail.value, event.currentTarget.currency))
})`,
  },
  {
    name: 'TextEditor', slug: 'text-editor', category: 'Forms', status: 'stable',
    description: 'Small rich-text editor with bold, italic, lists, validated inline links, safe HTML paste, keyboard shortcuts, and Ukrainian IME support.',
    props: [
      { name: 'value / default-value', type: 'string', description: 'Sanitized HTML value. Clean it again on your server: a request can skip the editor. Adapters: value / defaultValue.' },
      { name: 'features', type: 'TextEditorFeature[]', default: "['bold', 'italic', 'bulletList', 'orderedList', 'link', 'undo', 'redo']", description: 'Toolbar features shown in order.' },
      { name: 'name / placeholder / max-length', type: 'string | number', description: 'Native form field name, empty placeholder, and plain-text character limit.' },
      { name: 'label / description / error-message', type: 'string', description: 'Accessible field name, helper text, and validation message.' },
      { name: 'required / disabled / readonly', type: 'boolean', description: 'Native validation and editing locks.' },
      { name: 'labels', type: 'Partial<TextEditorLabels>', description: 'Translatable toolbar, link dialog, and screen-reader messages.' },
      { name: 'um-value-change', type: 'CustomEvent<{ value: string }>', description: 'Emitted when sanitized HTML changes. Adapters: onValueChange.' },
    ],
    example: `import '@umstack/web/text-editor'

// <um-text-editor label="Course announcement" name="announcement" required></um-text-editor>`,
  },
  {
    name: 'MarkdownEditor', slug: 'markdown-editor', category: 'Forms', status: 'stable',
    description: 'Markdown editor with formatting toolbar, write/preview/split modes, and an XSS-safe live preview.',
    props: [
      { name: 'value / default-value', type: 'string', description: 'Raw Markdown text submitted in forms. Adapters: value / defaultValue.' },
      { name: 'mode / default-mode', type: "'write' | 'preview' | 'split'", default: "'split'", description: 'Active view layout. Adapters: mode / defaultMode.' },
      { name: 'name / rows / placeholder / max-length', type: 'string | number', description: 'Native textarea form attributes.' },
      { name: 'label / description / error-message', type: 'string', description: 'Accessible label, description, and error text.' },
      { name: 'required / disabled / readonly', type: 'boolean', description: 'Native form validation and read-only states.' },
      { name: 'labels', type: 'Partial<MarkdownEditorLabels>', description: 'Translatable toolbar, mode, and status strings.' },
      { name: 'um-value-change / um-mode-change', type: 'CustomEvent', description: 'Dispatched when Markdown or active view mode changes.' },
    ],
    example: `import '@umstack/web/markdown-editor'

// <um-markdown-editor label="Syllabus" name="syllabus" default-mode="split"></um-markdown-editor>`,
  },
  {
    name: 'CodeField', slug: 'code-field', category: 'Forms', status: 'stable',
    description: 'Code editor field with synced line numbers, per-line diagnostic markers, jump-to-error list, and non-trapping keyboard navigation.',
    props: [
      { name: 'value / default-value', type: 'string', description: 'Source code text. Adapters: value / defaultValue.' },
      { name: 'diagnostics', type: 'CodeFieldDiagnostic[] | JSON string', description: 'Line/column errors, warnings, and info markers with click and F8 jump support.' },
      { name: 'language / rows / tab-size', type: 'string | number', default: 'rows: 8, tabSize: 2', description: 'Language badge, visible rows, and indentation width.' },
      { name: 'indent-with-tab', type: 'boolean', default: 'false', description: 'When enabled, Tab indents lines and Escape exits tab capture.' },
      { name: 'name / label / description / error-message', type: 'string', description: 'Native form field name, label, help, and error message.' },
      { name: 'required / disabled / readonly', type: 'boolean', description: 'Native form validation and editing guards.' },
      { name: 'um-value-change', type: 'CustomEvent<{ value: string }>', description: 'Dispatched when source text changes. Adapters: onValueChange.' },
      { name: 'labels', type: 'Partial<CodeFieldLabels>', description: 'Translatable names, counts, and announcements of problems.' },
    ],
    example: `import '@umstack/web/code-field'

// <um-code-field label="Config JSON" name="config" language="json"></um-code-field>`,
  },
  {
    name: 'FormWizard', slug: 'form-wizard', category: 'Forms', status: 'stable',
    description: 'Multi-step form with per-step validation errors, accessible step navigation, and automatic saved draft recovery.',
    props: [
      { name: 'steps', type: 'FormWizardStep[] | JSON string', description: 'Ordered step definitions matched to child [data-wizard-step="<id>"] panels.' },
      { name: 'active-step / default-active-step', type: 'string', description: 'Controlled or initial step ID. Adapters: activeStep / defaultActiveStep.' },
      { name: 'values / defaultValues', type: 'Record<string, string | string[]>', description: 'Values by field name. Chosen files are not included.' },
      { name: 'validateStep / stepErrors', type: 'function | Record<string, string[]>', description: 'Custom per-step validation and external/server step errors.' },
      { name: 'action / method / enctype', type: 'string', default: 'method: post', description: 'Submits the fields of all steps natively. Without an address only the complete event is sent.' },
      { name: 'draft-key / draftStorage', type: 'string | Storage', description: 'Enables automatic draft persistence and restore/discard banner.' },
      { name: 'draft-max-age-days / draft-exclude', type: 'number | string[]', default: '7', description: 'When a draft expires, and more fields it must not keep. Passwords, codes, card data, and files are never kept.' },
      { name: 'disabled / readonly', type: 'boolean', description: 'Locks the fields. A read-only form still shows its steps.' },
      { name: 'linear', type: 'boolean', default: 'true', description: 'Validate the current step before advancing forward.' },
      { name: 'labels', type: 'Partial<FormWizardLabels>', description: 'Translatable step, navigation, error, and draft labels.' },
      { name: 'um-complete / um-step-change', type: 'CustomEvent', description: 'Fired when all steps validate and submit or when the active step changes.' },
    ],
    example: `import '@umstack/web/form-wizard'

// <um-form-wizard label="Registration" draft-key="reg"
//   steps='[{"id":"account","title":"Account"},{"id":"details","title":"Details"}]'>
//   <div data-wizard-step="account"><input name="fullName" required></div>
//   <div data-wizard-step="details"><input name="city" required></div>
// </um-form-wizard>`,
  },
  {
    name: 'DateInput', slug: 'date-input', category: 'Forms', status: 'stable',
    description: 'Segmented date and time entry with native form validation and localized fields.',
    props: [
      { name: 'value / default-value', type: 'string', description: 'ISO date, local date-time, or zoned date-time. Remix: value / defaultValue.' },
      { name: 'granularity', type: "'day' | 'hour' | 'minute' | 'second'", description: 'Smallest editable time unit; inferred from the initial value when omitted.' },
      { name: 'locale / calendar / time-zone', type: 'string', description: 'Display locale, calendar system, and optional IANA time zone.' },
      { name: 'name / required / disabled / readonly', type: 'string / boolean', description: 'Native form participation and editing rules.' },
      { name: 'min / max / unavailable-dates', type: 'string / JSON string[]', description: 'Validation constraints; date-only bounds include the whole day.' },
      { name: 'um-value-change', type: 'CustomEvent<{ value: string }>', description: 'Completed date edits and explicit clearing. Remix: onValueChange.' },
    ],
    example: `import '@umstack/web'

// <um-date-input label="Start date" name="startDate" locale="uk-UA" required></um-date-input>`,
  },
  {
    name: 'DatePicker',
    slug: 'date-picker',
    category: 'Forms',
    description: 'Editable date and time input with a keyboard-accessible calendar popup.',
    props: [
      { name: 'value / default-value / name', type: 'string', description: 'DateInput value and native form contracts also apply to DatePicker.' },
      { name: 'visible-months / show-month-and-year-pickers', type: 'number / boolean', description: 'Calendar display and navigation controls.' },
      { name: 'min / max / unavailable-dates', type: 'string / JSON string[]', description: 'Inclusive selection and validation constraints.' },
      { name: 'granularity / hour-cycle / time-zone', type: 'string / number', description: 'Time entry; calendar selection preserves time and zone.' },
      { name: 'um-value-change', type: 'CustomEvent<{ value: string }>', description: 'One completed edit or selection event. Remix: onValueChange.' },
    ],
    example: `import '@umstack/web'

// <um-date-picker label="Booking date" name="booking" min="2026-09-10" max="2026-10-20" required></um-date-picker>`,
    status: 'stable',
  },
  {
    name: 'FileUpload',
    slug: 'file-upload',
    category: 'Forms',
    description: 'Drag-and-drop file upload with progress indicators.',
    status: 'stable',
    props: [
      { name: 'name / label / description / error-message', type: 'string', description: 'Native form name, visible label, helper text, and validation error. Framework adapters: errorMessage.' },
      { name: 'placeholder / hint', type: 'string', description: 'Dropzone prompt text and secondary format hint.' },
      { name: 'accept', type: 'string', description: 'Comma-separated MIME types or extensions accepted by the file input.' },
      { name: 'multiple', type: 'boolean', default: 'false', description: 'Allow selecting and dropping multiple files.' },
      { name: 'max-size / max-files', type: 'number', description: 'Maximum file size in bytes and maximum total file count.' },
      { name: 'disabled / required', type: 'boolean', default: 'false', description: 'Disable file selection or require at least one file.' },
      { name: 'files-change / files-rejected', type: 'CustomEvent<{ files: File[] }> / CustomEvent<{ rejected: RejectedFile[] }>', description: 'Emitted when accepted files change or files fail validation.' },
    ],
    example: `import '@umstack/web'

// <um-upload label="Course outline" name="outline" accept="application/pdf"
//   max-size="5242880" description="Select a PDF up to 5 MB." required></um-upload>`,
  },
  {
    name: 'SearchInput',
    slug: 'search-input',
    category: 'Forms',
    description: 'UMSystem search field with immediate edits, debounced search, and a clear button. Available in all seven adapters; use the framework selector below.',
    status: 'stable',
    props: [
      { name: 'value / default-value', type: 'string', description: 'Current query or the initial query restored by form reset. Remix: value / defaultValue.' },
      { name: 'debounce-ms', type: 'number', default: '300', description: 'Delay before emitting a search. Zero searches immediately. Remix: debounceMs.' },
      { name: 'label / placeholder / description / error-message', type: 'string', description: 'Accessible field label, hint, and validation message. Remix: errorMessage.' },
      { name: 'name / required / disabled / readonly', type: 'string / boolean', description: 'Native form participation and editing constraints. Remix: readOnly.' },
      { name: 'color / variant / size / radius', type: 'SemanticColor / InputVariant / Size / Radius', description: 'Shared UMSystem input appearance.' },
      { name: 'label-placement', type: 'LabelPlacement', default: "'outside'", description: 'Visible label position. Remix: labelPlacement.' },
      { name: 'clearable / clear-label', type: 'boolean / string', default: 'true', description: 'Set clearable="false" to hide clearing. Override the clear button accessible name. Remix: clearable / clearLabel.' },
      { name: 'disable-animation', type: 'boolean', default: 'false', description: 'Disable focus and clear button transitions. Remix: disableAnimation.' },
      { name: 'um-value-change', type: 'CustomEvent<{ value: string }>', description: 'Immediate user query changes. Remix: onValueChange(value).' },
      { name: 'um-search', type: 'CustomEvent<{ value: string }>', description: 'Debounced search requests; Enter searches immediately. Remix: onSearch(value).' },
      { name: 'um-clear', type: 'CustomEvent', description: 'Explicit clear action. Remix: onClear().' },
    ],
    example: `import '@umstack/web'

// <um-search-input label="Search courses" placeholder="Course name"
//   variant="bordered" debounce-ms="300"></um-search-input>
// Listen for um-search to filter your results.`,
  },

  // ── Layout ───────────────────────────────────────────────
  {
    name: 'Stack',
    slug: 'stack',
    category: 'Layout',
    description: 'Vertical or horizontal flex layout with gap control.',
    status: 'stable',
    props: [
      { name: 'direction', type: "'vertical' | 'horizontal'", default: "'vertical'", description: 'Stack direction.' },
      { name: 'gap', type: 'number | string', default: "'1rem'", description: 'Gap between children as pixels or any CSS length.' },
      { name: 'align', type: "'start' | 'center' | 'end' | 'stretch' | 'baseline'", description: 'Cross-axis alignment.' },
      { name: 'justify', type: "'start' | 'center' | 'end' | 'between' | 'around' | 'evenly'", description: 'Main-axis distribution.' },
      { name: 'wrap', type: 'boolean', default: 'false', description: 'Allow items to wrap onto multiple lines.' },
    ],
    example: `import '@umstack/web'

// <um-stack direction="horizontal" gap="12" align="center" justify="between" wrap>
//   <span>Linear Algebra</span>
//   <um-button size="sm" color="primary">Enroll</um-button>
// </um-stack>`,
  },
  {
    name: 'Grid',
    slug: 'grid',
    category: 'Layout',
    description: 'CSS grid layout with responsive column control.',
    status: 'stable',
    props: [
      { name: 'columns', type: 'number', default: '1', description: 'Fixed column count. Ignored when min-item-width is set.' },
      { name: 'min-item-width', type: 'number | string', description: 'Fit as many columns as space allows, each at least this wide. Framework adapters: minItemWidth.' },
      { name: 'gap', type: 'number | string', default: "'1rem'", description: 'Gap between grid cells as pixels or any CSS length.' },
    ],
    example: `import '@umstack/web'

// <um-grid min-item-width="220" gap="1rem">
//   <um-card><um-card-body>Module 1</um-card-body></um-card>
//   <um-card><um-card-body>Module 2</um-card-body></um-card>
// </um-grid>`,
  },
  {
    name: 'Container',
    slug: 'container',
    category: 'Layout',
    description: 'Centered content container with max-width constraints.',
    status: 'stable',
    props: [
      { name: 'size', type: "'sm' | 'md' | 'lg' | 'xl' | '2xl' | 'full'", default: "'lg'", description: 'Maximum inline width of the centered container.' },
      { name: 'flush', type: 'boolean', default: 'false', description: 'Remove inline padding.' },
    ],
    example: `import '@umstack/web'

// <um-container size="md">
//   <p>Course syllabus overview.</p>
// </um-container>`,
  },
  {
    name: 'Divider',
    slug: 'divider',
    category: 'Layout',
    description: 'Horizontal or vertical divider line.',
    status: 'stable',
    props: [
      { name: 'orientation', type: "'horizontal' | 'vertical'", default: "'horizontal'", description: 'Separator orientation reflected to aria-orientation.' },
      { name: 'color', type: "'default' | 'primary' | 'secondary' | 'success' | 'warning' | 'danger'", description: 'Optional semantic divider color.' },
    ],
    example: `import '@umstack/web'

// <um-divider></um-divider>
// <um-divider orientation="vertical"></um-divider>`,
  },
  {
    name: 'Spacer',
    slug: 'spacer',
    category: 'Layout',
    description: 'Flexible space filler for flex layouts.',
    status: 'stable',
    props: [
      { name: 'x', type: 'number | string', description: 'Horizontal spacing in pixels or any CSS length.' },
      { name: 'y', type: 'number | string', description: 'Vertical spacing in pixels or any CSS length.' },
      { name: 'inline', type: 'boolean', default: 'false', description: 'Render as an inline-block spacer.' },
    ],
    example: `import '@umstack/web'

// <p>Account settings</p>
// <um-spacer y="1rem"></um-spacer>
// <p>Notification preferences</p>`,
  },
  {
    name: 'AspectRatio',
    slug: 'aspect-ratio',
    category: 'Layout',
    description: 'Constrains children to a specific aspect ratio.',
    status: 'stable',
    props: [
      { name: 'ratio', type: 'number | string', default: "'16 / 9'", description: 'Numeric ratio or CSS aspect-ratio expression such as "4 / 3".' },
    ],
    example: `import '@umstack/web'

// <um-aspect-ratio ratio="4 / 3">
//   <img src="/avatar-demo.svg" alt="Course cover" />
// </um-aspect-ratio>`,
  },
  {
    name: 'ScrollArea',
    slug: 'scroll-area',
    category: 'Layout',
    description: 'Custom-styled scrollable container with shadow hints.',
    status: 'stable',
    props: [
      { name: 'orientation', type: "'vertical' | 'horizontal'", default: "'vertical'", description: 'Scroll axis monitored for overflow shadows.' },
      { name: 'size', type: "'sm' | 'md' | 'lg' | number | string", description: 'Shadow edge size token or CSS length.' },
      { name: 'hide-scrollbar', type: 'boolean', default: 'false', description: 'Visually hide the scrollbar while keeping scroll interaction.' },
      { name: 'label / aria-label', type: 'string', description: 'When set, exposes the scrollable region with role="region" and an accessible name.' },
    ],
    example: `import '@umstack/web'

// <um-scroll-shadow label="Course list" style="height: 8rem">
//   <ul><li>Linear Algebra</li><li>Physics</li><li>Academic Writing</li></ul>
// </um-scroll-shadow>`,
  },

  // ── Data Display ─────────────────────────────────────────
  {
    name: 'Card',
    slug: 'card',
    category: 'Data Display',
    description: 'Versatile content container with header, body, and footer sections.',
    status: 'stable',
    props: [
      { name: 'radius', type: "'none' | 'sm' | 'md' | 'lg'", default: "'lg'", description: 'Card corner radius.' },
      { name: 'shadow', type: "'none' | 'sm' | 'md' | 'lg'", default: "'md'", description: 'Card elevation shadow.' },
      { name: 'full-width', type: 'boolean', default: 'false', description: 'Fill the available container width.' },
      { name: 'hoverable / pressable', type: 'boolean', default: 'false', description: 'Enable hover elevation or press feedback.' },
      { name: 'blurred / footer-blurred', type: 'boolean', default: 'false', description: 'Apply backdrop blur to the card surface or footer.' },
      { name: 'disabled / disable-animation', type: 'boolean', default: 'false', description: 'Disable card interaction styles or motion.' },
    ],
    example: `import '@umstack/web'

// <um-card shadow="sm" radius="lg">
//   <um-card-header>Linear Algebra</um-card-header>
//   <um-card-body>12 learning modules.</um-card-body>
//   <um-card-footer><um-button size="sm" color="primary">Open</um-button></um-card-footer>
// </um-card>`,
  },
  {
    name: 'Avatar',
    slug: 'avatar',
    category: 'Data Display',
    description: 'User avatar with image recovery, Unicode initials, and custom fallback content.',
    status: 'stable',
    props: [
      { name: 'src / alt / name', type: 'string', description: 'Image source, accessible name, and fallback initials. Empty alt makes the avatar decorative.' },
      { name: 'fallback / slot="fallback"', type: 'string / content', description: 'Custom content shown before loading and on image failure. Remix: fallback.' },
      { name: 'slot="icon"', type: 'content', description: 'Icon used when no name or fallback is provided. Remix: icon.' },
      { name: 'focusable / disabled / decorative', type: 'boolean', description: 'Optional keyboard focus, disabled state, and decorative presentation.' },
      { name: 'um-load / um-error', type: 'CustomEvent', description: 'Image request result. Remix: onLoad / onError.' },
      { name: 'AvatarGroup: max / total / grid', type: 'number / number / boolean', description: 'Visible member limit, explicit additional member count, and grid layout. Omit max to show all members.' },
    ],
    example: `import '@umstack/web'

// <um-avatar src="/avatar-demo.svg" name="Olena Kovalenko" alt="Olena Kovalenko"></um-avatar>`,
  },
  {
    name: 'User',
    slug: 'user',
    category: 'Data Display',
    description: 'User identity with a shared avatar and rich name or description content.',
    status: 'stable',
    props: [
      { name: 'name / description', type: 'string', description: 'Visible identity and supporting text. Remix also accepts JSX content.' },
      { name: 'avatar-src / avatar-name / avatar-alt', type: 'string', description: 'Avatar source, initials name, and optional distinct accessible description. Remix: avatarSrc, avatarName, avatarAlt.' },
      { name: 'avatar-color / avatar-size / avatar-radius', type: 'string', description: 'Avatar styling. Remix: setup options or avatarProps.' },
      { name: 'slot="name" / slot="description" / slot="avatar"', type: 'content', description: 'Rich content that takes precedence over corresponding attributes. Remix: name, description, avatar.' },
      { name: 'focusable / disabled', type: 'boolean', description: 'Optional container tab stop and disabled state.' },
      { name: 'um-avatar-load / um-avatar-error', type: 'CustomEvent', description: 'Built-in avatar image result. Remix: avatarProps.onLoad / onError.' },
    ],
    example: `import '@umstack/web'

// <um-user name="Olena Kovalenko" description="Course coordinator" avatar-src="/avatar-demo.svg"></um-user>`,
  },
  {
    name: 'Badge',
    slug: 'badge',
    category: 'Data Display',
    description: 'Small status indicator for counts or labels.',
    status: 'stable',
    props: [
      { name: 'content', type: 'string', description: 'Short text or count rendered inside the badge.' },
      { name: 'variant', type: "'solid' | 'flat' | 'faded' | 'shadow'", default: "'solid'", description: 'Visual style variant.' },
      { name: 'color', type: "'default' | 'primary' | 'secondary' | 'success' | 'warning' | 'danger'", default: "'default'", description: 'Semantic color.' },
      { name: 'size', type: "'sm' | 'md' | 'lg'", default: "'md'", description: 'Badge size.' },
      { name: 'placement', type: "'top-right' | 'top-left' | 'bottom-right' | 'bottom-left'", default: "'top-right'", description: 'Corner placement over the wrapped child.' },
      { name: 'shape', type: "'rectangle' | 'circle'", default: "'rectangle'", description: 'Offsets placement for rectangular or circular targets.' },
      { name: 'dot / invisible / disable-animation', type: 'boolean', default: 'false', description: 'Show a dot indicator, hide the badge, or disable transitions.' },
      { name: 'show-outline', type: "'true' | 'false'", description: 'Control the contrasting outline ring around the badge.' },
    ],
    example: `import '@umstack/web'

// <um-badge content="3" color="danger">
//   <um-avatar name="Olena Kovalenko"></um-avatar>
// </um-badge>`,
  },
  {
    name: 'Chip',
    slug: 'chip',
    category: 'Data Display',
    description: 'Compact element for tags, labels, and status indicators.',
    status: 'stable',
    props: [
      { name: 'variant', type: "'solid' | 'bordered' | 'light' | 'flat' | 'faded' | 'shadow' | 'dot'", default: "'solid'", description: 'Visual style variant.' },
      { name: 'color', type: "'default' | 'primary' | 'secondary' | 'success' | 'warning' | 'danger'", default: "'default'", description: 'Semantic color.' },
      { name: 'size', type: "'sm' | 'md' | 'lg'", default: "'md'", description: 'Chip size.' },
      { name: 'radius', type: "'none' | 'sm' | 'md' | 'lg' | 'full'", default: "'full'", description: 'Border radius scale.' },
      { name: 'closeable', type: 'boolean', default: 'false', description: 'Render a dismiss button that emits um-close.' },
      { name: 'disabled', type: 'boolean', default: 'false', description: 'Disable styling and the close button.' },
      { name: 'um-close', type: 'CustomEvent', description: 'Dispatched when the close button is clicked.' },
    ],
    example: `import '@umstack/web'

// <um-chip variant="flat" color="primary" closeable>Evening class</um-chip>`,
  },
  {
    name: 'Code',
    slug: 'code',
    category: 'Data Display',
    description: 'Inline code display with semantic color coding.',
    status: 'stable',
    props: [
      { name: 'color', type: "'default' | 'primary' | 'secondary' | 'success' | 'warning' | 'danger'", default: "'default'", description: 'Semantic color.' },
      { name: 'size', type: "'sm' | 'md' | 'lg'", default: "'md'", description: 'Text size.' },
      { name: 'radius', type: "'none' | 'sm' | 'md' | 'lg' | 'full'", description: 'Border radius scale.' },
    ],
    example: `import '@umstack/web'

// <p>Run <um-code color="primary">pnpm test</um-code> to verify your changes.</p>`,
  },
  {
    name: 'Kbd',
    slug: 'kbd',
    category: 'Data Display',
    description: 'Keyboard key display for shortcuts and key combinations.',
    status: 'stable',
    props: [
      { name: 'keys', type: 'string (comma-separated KbdKey)', description: 'Modifier or special key names such as "command,shift" rendered with accessible <abbr> titles.' },
      { name: 'size', type: "'sm' | 'md' | 'lg'", default: "'md'", description: 'Keycap size.' },
    ],
    example: `import '@umstack/web'

// <um-kbd keys="command,shift">K</um-kbd>`,
  },
  {
    name: 'Snippet',
    slug: 'snippet',
    category: 'Data Display',
    description: 'Code snippet with copy-to-clipboard functionality.',
    status: 'stable',
    props: [
      { name: 'variant', type: "'flat' | 'solid' | 'bordered' | 'shadow'", default: "'flat'", description: 'Visual style variant.' },
      { name: 'color', type: "'default' | 'primary' | 'secondary' | 'success' | 'warning' | 'danger'", default: "'default'", description: 'Semantic color.' },
      { name: 'size', type: "'sm' | 'md' | 'lg'", default: "'md'", description: 'Snippet size.' },
      { name: 'radius', type: "'none' | 'sm' | 'md' | 'lg' | 'full'", description: 'Border radius scale.' },
      { name: 'symbol', type: 'string', default: "'$'", description: 'Leading prompt symbol; pass empty string to hide it.' },
      { name: 'hide-copy-button', type: 'boolean', default: 'false', description: 'Hide the built-in copy button.' },
    ],
    example: `import '@umstack/web'

// <um-snippet variant="bordered" color="primary">pnpm add @umstack/web</um-snippet>`,
  },
  {
    name: 'Image',
    slug: 'image',
    category: 'Data Display',
    description: 'Image display with loading states and fallback support.',
    status: 'stable',
    props: [
      { name: 'src / alt', type: 'string', description: 'Image URL and alternative text.' },
      { name: 'fallback', type: 'string', description: 'Fallback text shown if the image fails to load.' },
      { name: 'width / height', type: 'number', description: 'Intrinsic image dimensions to reserve layout space.' },
      { name: 'radius', type: "'none' | 'sm' | 'md' | 'lg' | 'full'", default: "'lg'", description: 'Corner radius applied to the frame and image.' },
      { name: 'shadow', type: "'none' | 'sm' | 'md' | 'lg'", description: 'Frame elevation shadow.' },
      { name: 'loading', type: "'eager' | 'lazy'", description: 'Native image loading strategy.' },
    ],
    example: `import '@umstack/web'

// <um-image src="/avatar-demo.svg" alt="Course instructor" width="120" height="120" radius="lg"></um-image>`,
  },
  {
    name: 'Tag',
    slug: 'tag',
    category: 'Data Display',
    description: 'Removable label for categorization and filtering (composed with Chip).',
    status: 'stable',
    props: [
      { name: 'variant', type: "'solid' | 'bordered' | 'light' | 'flat' | 'faded' | 'shadow' | 'dot'", default: "'flat'", description: 'Chip style variant used for tag presentation.' },
      { name: 'color', type: "'default' | 'primary' | 'secondary' | 'success' | 'warning' | 'danger'", default: "'default'", description: 'Semantic color.' },
      { name: 'size / radius', type: "'sm' | 'md' | 'lg' / Radius", default: "'sm' / 'sm'", description: 'Compact tag sizing and corner radius.' },
      { name: 'closeable', type: 'boolean', default: 'false', description: 'Enable removal by listening to um-close on the underlying Chip.' },
      { name: 'um-close', type: 'CustomEvent', description: 'Fired by <um-chip closeable> when the user removes a tag.' },
    ],
    example: `import '@umstack/web'

// Tag is composed from <um-chip> with closeable removal
// <um-chip variant="flat" color="primary" radius="sm" closeable>TypeScript</um-chip>`,
  },
  {
    name: 'Counter',
    slug: 'counter',
    category: 'Data Display',
    description: 'An increment/decrement counter composition built with NumberInput.',
    status: 'stable',
    props: [
      { name: 'value', type: 'string', default: "'0'", description: 'Starting count value on <um-number-input>.' },
      { name: 'min / max / step', type: 'number', description: 'Numeric bounds and increment step.' },
      { name: 'label', type: 'string', description: 'Accessible name for the counter field.' },
      { name: 'disabled / readonly', type: 'boolean', default: 'false', description: 'Prevent editing and stepper activation.' },
    ],
    example: `import '@umstack/web'

// Counter is composed from <um-number-input>
// <um-number-input variant="bordered" label="Seats" min="0" max="50" step="1" value="1"></um-number-input>`,
  },
  {
    name: 'List',
    slug: 'list',
    category: 'Data Display',
    description: 'Structured list with dividers, selection, and sections.',
    status: 'stable',
    props: collectionProps,
    example: `import '@umstack/web'

// <um-listbox label="Fruit" selection-mode="multiple">
//   <um-listbox-item value="apple">Apple</um-listbox-item>
//   <um-listbox-item value="banana">Banana</um-listbox-item>
// </um-listbox>`,
  },
  {
    name: 'TreeView',
    slug: 'tree-view',
    category: 'Data Display',
    description: 'Hierarchical list with keyboard navigation, single or multiple selection, and children loaded on demand.',
    status: 'stable',
    props: [
      { name: 'items', type: 'TreeItem[] / JSON', default: '[]', description: 'Nested items with a unique value, label, and optional description, textValue, disabled, children, and hasChildren.' },
      { name: 'label / aria-label / aria-labelledby', type: 'string', description: 'Accessible tree name.' },
      { name: 'expanded-keys / default-expanded-keys', type: 'string[]', description: 'Open branches. Framework adapters treat expandedKeys as controlled and defaultExpandedKeys as the initial state.' },
      { name: 'selection-mode', type: "'none' | 'single' | 'multiple'", default: "'none'", description: 'Without selection, activating a branch opens or closes it. Selecting a parent does not select its children.' },
      { name: 'selected-keys / default-selected-keys', type: 'string[]', description: 'Selected values, including those inside closed or not yet loaded branches.' },
      { name: 'disabled-keys / disabled', type: 'string[] / boolean', description: 'Block selection, activation, and opening for some items or the whole tree. Disabled items stay reachable by keyboard.' },
      { name: 'disallow-empty-selection', type: 'boolean', default: 'false', description: 'Prevent clearing the final selected value.' },
      { name: 'loadChildren', type: '(item, { signal }) => Promise<TreeItem[]>', description: 'Load children when an item with hasChildren opens. A rejected promise shows a retry row. Web: property only.' },
      { name: 'loading-content / loaded-content / error-content / empty-content', type: 'string', description: 'Visible and announced messages for loading states and an empty tree.' },
      { name: 'renderItem', type: '(item, row) => content', description: 'Custom item content without interactive controls. Vue: item slot. Svelte: renderItem snippet. Angular: #item template.' },
      { name: 'um-expanded-change', type: 'CustomEvent<{ expandedKeys: string[] }>', description: 'Branches opened or closed by the user. React, Remix, Svelte, and Solid: onExpandedChange(keys).' },
      { name: 'um-selection-change', type: 'CustomEvent<{ selectedKeys: string[] }>', description: 'One notification per changed user selection. Remix: onSelectionChange(keys).' },
      { name: 'um-action', type: 'CustomEvent<{ key: string }>', description: 'Activation via click, Enter, or Space. Remix: onAction(key).' },
    ],
    example: `import '@umstack/web'

// <um-tree-view label="Course files" selection-mode="single" expanded-keys='["lessons"]'
//   items='[{"value":"lessons","label":"Lessons","children":[{"value":"intro","label":"Introduction"}]}]'></um-tree-view>`,
  },
  {
    name: 'Kanban',
    slug: 'kanban',
    category: 'Data Display',
    description: 'Board of columns and cards that move by pointer, touch, keyboard, or menu, with limits and spoken updates.',
    status: 'stable',
    props: [
      { name: 'columns', type: 'KanbanColumn[] / JSON', default: '[]', description: 'Columns with a unique value, label, cards, and optional limit. Cards have a unique value, label, and optional description and disabled.' },
      { name: 'label / aria-label / aria-labelledby', type: 'string', description: 'Accessible board name.' },
      { name: 'read-only', type: 'boolean', default: 'false', description: 'Hide the controls that move cards. Framework adapters: readOnly.' },
      { name: 'heading-level', type: 'number', default: '3', description: 'Level of the column headings. Framework adapters: headingLevel.' },
      { name: 'labels', type: 'Partial<KanbanLabels>', description: 'Property only. Localize button names, menu items, counts, instructions, and spoken updates.' },
      { name: 'renderCard', type: '(card, view) => content', description: 'Custom card content, which may contain links and buttons. Vue: card slot. Svelte: renderCard snippet. Angular: #card template.' },
      { name: 'um-move', type: 'CustomEvent<KanbanMoveEvent>', description: 'A requested move with card, from, to, fromIndex, and index. Supply new columns to accept it, or leave them to put the card back. Pass a promise to waitUntil to answer later. React, Remix, Svelte, and Solid: onMove(move). Vue and Angular: move.' },
      { name: '--kanban-column-size / --kanban-column-max-size / --kanban-list-max-size', type: 'CSS length', default: '16rem / 24rem / none', description: 'Column width limits, and the height after which a column scrolls.' },
    ],
    example: `import { moveKanbanCard } from '@umstack/web'

// <um-kanban label="Course preparation"
//   columns='[{"value":"todo","label":"To do","cards":[{"value":"outline","label":"Write the outline"}]},{"value":"done","label":"Done","limit":3,"cards":[]}]'></um-kanban>
// const board = document.querySelector('um-kanban')
// board.addEventListener('um-move', event => { board.columns = moveKanbanCard(board.columns, event.detail) })`,
  },
  {
    name: 'Table',
    slug: 'table',
    category: 'Data Display',
    description: 'Data table with sorting, selection, and pagination.',
    status: 'stable',
    props: [
      { name: 'aria-label / aria-labelledby', type: 'string', description: 'Accessible name forwarded to the native <table> element.' },
      { name: 'striped / compact / sticky-header', type: 'boolean', default: 'false', description: 'Alternating row striping, dense padding, or sticky column headers.' },
      { name: 'layout', type: "'auto' | 'fixed'", description: 'CSS table-layout mode.' },
      { name: 'TableColumn: sortable / sort-direction / pinned / width', type: "boolean / 'asc' | 'desc' / string / string", description: 'Column sorting state (maps to aria-sort), pinning, and explicit column width.' },
      { name: 'TableBody: empty-content / col-span', type: 'string / number', description: 'Fallback message row rendered when the table body has no rows.' },
      { name: 'TableRow: selected / disabled', type: 'boolean', default: 'false', description: 'Visual selected or disabled row state.' },
      { name: 'TableCell: pinned / col-span', type: 'string / number', description: 'Cell pinning and native colspan.' },
    ],
    example: `import '@umstack/web'

// <um-table aria-label="Course enrollment" striped>
//   <um-table-header>
//     <um-table-row>
//       <um-table-column sortable sort-direction="asc">Course</um-table-column>
//       <um-table-column>Students</um-table-column>
//     </um-table-row>
//   </um-table-header>
//   <um-table-body>
//     <um-table-row>
//       <um-table-cell>Algorithms</um-table-cell>
//       <um-table-cell>24</um-table-cell>
//     </um-table-row>
//   </um-table-body>
//   <um-table-footer>1 course</um-table-footer>
// </um-table>`,
  },
  {
    name: 'Stat',
    slug: 'stat',
    category: 'Data Display',
    description: 'UMSystem metric tile with semantic tones, rich content, and optional trend text. Available in all seven adapters; use the framework selector below.',
    status: 'stable',
    props: [
      { name: 'label / value / description / trend', type: 'string', description: 'Metric content; named slots take precedence over text attributes.' },
      { name: 'tone', type: "SemanticColor | 'blue' | 'green' | 'purple'", default: "'default'", description: 'Icon well and accent colors from UMSystem StatTile.' },
      { name: 'variant', type: "'card' | 'metric' | 'panel'", default: "'card'", description: 'Card, compact metric, or panel layout.' },
      { name: 'direction', type: "'up' | 'down' | 'neutral'", description: 'Optional trend direction indicator.' },
      { name: 'accent-value / disable-animation', type: 'boolean', default: 'false', description: 'Apply the tone to the value or disable entry and hover animations. Remix: accentValue / disableAnimation.' },
      { name: 'slot="icon" / "label" / "value" / "description" / "trend"', type: 'content', description: 'Custom decorative icon and rich metric content. Remix accepts corresponding JSX props.' },
    ],
    example: `import '@umstack/web'

// <um-stat label="Registered students" value="128" tone="success" variant="panel"
//   description="Current semester" trend="8 this week" direction="up" accent-value></um-stat>`,
  },
  {
    name: 'Timeline',
    slug: 'timeline',
    category: 'Data Display',
    description: 'Vertical timeline of sequential events.',
    status: 'stable',
    props: [
      { name: 'label / aria-label / aria-labelledby', type: 'string', default: "'Timeline'", description: 'Accessible name for the ordered list.' },
      { name: 'TimelineItem: title', type: 'string', description: 'Visible event heading.' },
      { name: 'TimelineItem: time / date-time', type: 'string', description: 'Visible timestamp text and optional machine-readable datetime attribute. Framework adapters: dateTime.' },
      { name: 'TimelineItem: color', type: "'default' | 'primary' | 'secondary' | 'success' | 'warning' | 'danger'", description: 'Semantic marker color.' },
      { name: 'TimelineItem: current', type: 'boolean', default: 'false', description: 'Mark the active step with aria-current="step".' },
    ],
    example: `import '@umstack/web'

// <um-timeline label="Course history">
//   <um-timeline-item title="Created" time="1 September" date-time="2026-09-01">Draft saved.</um-timeline-item>
//   <um-timeline-item title="In review" color="primary" current>Waiting for faculty approval.</um-timeline-item>
// </um-timeline>`,
  },
  {
    name: 'KeyValue',
    slug: 'key-value',
    category: 'Data Display',
    description: 'Key-value pair display for metadata and details.',
    status: 'stable',
    props: [
      { name: 'orientation', type: "'horizontal' | 'vertical'", default: "'horizontal'", description: 'Place labels beside values or stack them above.' },
      { name: 'divided', type: 'boolean', default: 'false', description: 'Add dividers between description list rows.' },
      { name: 'KeyValueItem: label', type: 'string', description: 'Term label rendered inside <dt> and paired with child content in <dd>.' },
    ],
    example: `import '@umstack/web'

// <um-key-value divided>
//   <um-key-value-item label="Credits">5 ECTS</um-key-value-item>
//   <um-key-value-item label="Format">Hybrid</um-key-value-item>
// </um-key-value>`,
  },
  {
    name: 'Carousel',
    slug: 'carousel',
    category: 'Data Display',
    description: 'Accessible slides on native scroll snapping, with buttons, indicators, several slides per view, and optional rotation.',
    status: 'stable',
    props: [
      { name: 'label / aria-labelledby', type: 'string', description: 'Accessible name for the region. Describe the content without the word carousel. Framework adapters: label is required.' },
      { name: 'index / default-index', type: 'number', default: '0', description: 'Controlled or initial first visible slide, counted from 0. A controlled owner must accept each change. Framework adapters: index / defaultIndex.' },
      { name: 'slides-per-view / slides-per-move', type: 'number', default: '1 / all visible', description: 'Visible slides and the step of each move. For responsive counts, omit slides-per-view and set --carousel-slides-per-view in CSS. Framework adapters: slidesPerView / slidesPerMove.' },
      { name: 'loop', type: 'boolean', default: 'false', description: 'Continue past both ends without rewinding. No slide is copied. Needs more slides than fit in one view.' },
      { name: 'orientation', type: "'horizontal' | 'vertical'", default: 'horizontal', description: 'Scroll direction. Set the height of a vertical carousel with --carousel-block-size.' },
      { name: 'mouse-drag', type: 'boolean', default: 'false', description: 'Let a mouse drag the slides. This replaces selecting their text with the mouse. Framework adapters: mouseDrag.' },
      { name: 'autoplay / autoplay-interval', type: 'boolean / number', default: 'false / 6000', description: 'Rotate slides and show a pause button. Rotation stops on focus, hover, and reduced motion. Framework adapters: autoplayInterval.' },
      { name: 'hide-controls / hide-indicators', type: 'boolean', default: 'false', description: 'Remove the arrow buttons or the slide indicators. The slides stay scrollable. Framework adapters: hideControls / hideIndicators.' },
      { name: 'disable-animation', type: 'boolean', default: 'false', description: 'Jump between slides without smooth scrolling. Framework adapters: disableAnimation.' },
      { name: 'labels', type: 'Partial<CarouselLabels>', description: 'Property only. Localize button names, positions, and announced roles.' },
      { name: 'CarouselSlide: label', type: 'string', description: 'Name of one slide. Defaults to its position, such as 2 of 5.' },
      { name: 'CarouselSlide: thumbnail', type: 'string', description: "Image URL shown in the slide's indicator instead of a dot." },
      { name: 'um-change', type: 'CustomEvent<{ index: number }>', description: 'Position after a button, key, swipe, or rotation. Framework adapters: onIndexChange; Vue also supports v-model:index and Angular [(index)].' },
    ],
    example: `import '@umstack/web'

// <um-carousel label="Campus news" slides-per-view="2">
//   <um-carousel-slide label="Open day">Meet the teachers.</um-carousel-slide>
//   <um-carousel-slide label="Library">New opening hours.</um-carousel-slide>
//   <um-carousel-slide label="Sports week">Join a team.</um-carousel-slide>
// </um-carousel>
// document.querySelector('um-carousel').addEventListener('um-change', event => console.log(event.detail.index))`,
  },
  {
    name: 'Diff Viewer',
    slug: 'diff-viewer',
    category: 'Data Display',
    description: 'Compares two texts side by side or in one column, marks changed words, folds unchanged lines, and moves between changes.',
    status: 'stable',
    props: [
      { name: 'old-text / new-text', type: 'string', default: "''", description: 'Old and new text. Set the properties for long texts; the attributes suit short ones. Line endings and letter encoding do not count as changes. Framework adapters and properties: oldText / newText.' },
      { name: 'label / aria-labelledby', type: 'string', description: 'Accessible name of the viewer and its table, such as Changes in the contract.' },
      { name: 'view / default-view', type: "'split' | 'unified'", default: 'split', description: 'Side by side or one column. A controlled owner must accept each change. Without either, a viewer narrower than 640 pixels starts in one column. Framework adapters: view / defaultView.' },
      { name: 'context', type: 'number', default: '3', description: 'Unchanged lines around each change. Longer unchanged parts fold behind a button. Infinity never folds.' },
      { name: 'max-length', type: 'number', default: '1000000', description: 'Characters allowed in each text. Longer texts are not compared and a message explains the limit. Framework adapters: maxLength.' },
      { name: 'hide-view-switch', type: 'boolean', default: 'false', description: 'Remove the buttons that switch between side by side and one column. Framework adapters: hideViewSwitch.' },
      { name: 'text-lang', type: 'string', description: 'Language of the compared texts, when it differs from the language of the labels. Framework adapters: textLang.' },
      { name: 'labels', type: 'Partial<DiffViewerLabels>', description: 'Property only. Localize headings, button names, counts, and the words read around changes.' },
      { name: 'um-view-change', type: 'CustomEvent<{ view }>', description: 'Requested view after a press on a view button. Framework adapters: onViewChange; Vue also supports v-model:view and Angular [(view)].' },
      { name: 'um-compare', type: 'CustomEvent<DiffViewerResult>', description: 'Counts of changes, removed lines, and added lines, or status too-long with the limit. Framework adapters: onCompare; Vue and Angular emit compare.' },
    ],
    example: `import '@umstack/web'

// <um-diff-viewer label="Changes in the course rules"></um-diff-viewer>
const viewer = document.querySelector('um-diff-viewer')
viewer.oldText = 'Lectures start at 9:00.\\nThe exam takes two hours.'
viewer.newText = 'Lectures start at 9:30.\\nThe exam takes two hours.\\nBring your student card.'
viewer.addEventListener('um-compare', event => console.log(event.detail))`,
  },
  {
    name: 'LineChart',
    slug: 'line-chart',
    category: 'Data Display',
    description: 'Lines that show change over ordered categories, with keyboard access to values and a data table.',
    status: 'beta',
    props: [
      ...cartesianChartProps,
      { name: 'zero-baseline', type: 'boolean', default: 'true', description: 'Start the value axis at zero. Set false to fit the axis to the data. Framework adapters: zeroBaseline.' },
    ],
    example: `import '@umstack/web'

// <um-line-chart label="Course enrollment" categories='["September","October","November"]'
//   series='[{"name":"Day courses","values":[320,342,338]},{"name":"Online courses","values":[210,null,262]}]'>
// </um-line-chart>`,
  },
  {
    name: 'BarChart',
    slug: 'bar-chart',
    category: 'Data Display',
    description: 'Grouped, stacked, and 100%-stacked columns that compare series per category, with clear rules for negative and missing values.',
    status: 'beta',
    props: [
      { name: 'layout', type: "'grouped' | 'stacked' | 'percent'", default: "'grouped'", description: 'Compare series side by side, stack diverging positive and negative sums around zero, or stack positive shares to 100%.' },
      ...cartesianChartProps,
    ],
    example: `import '@umstack/web'

// <um-bar-chart label="Balance by quarter" layout="stacked" categories='["Q1","Q2"]'
//   series='[{"name":"Tuition","values":[420,380]},{"name":"Operating result","values":[60,-35]}]'>
// </um-bar-chart>`,
  },
  {
    name: 'AreaChart',
    slug: 'area-chart',
    category: 'Data Display',
    description: 'Single and stacked area charts with textures, markers, target lines, period comparison, and a data table.',
    status: 'beta',
    props: [
      { name: 'stacked', type: 'boolean', default: 'false', description: 'Stack series cumulatively around zero and include totals in the readout and data table.' },
      { name: 'zero-baseline', type: 'boolean', default: 'true', description: 'Start the value axis at zero for unstacked areas. Framework adapters: zeroBaseline.' },
      ...cartesianChartProps,
    ],
    example: `import '@umstack/web'

// <um-area-chart label="Active learners" stacked categories='["Week 1","Week 2","Week 3"]'
//   series='[{"name":"Organic","values":[320,360,390]},{"name":"Partners","values":[140,155,165]}]'>
// </um-area-chart>`,
  },
  {
    name: 'ComboChart',
    slug: 'combo-chart',
    category: 'Data Display',
    description: 'Bars and lines in one chart, sharing one value axis by default or using a clearly labelled second axis.',
    status: 'beta',
    props: [
      { name: 'series', type: 'ComboChartSeries[]', description: 'Each series chooses type (bar or line) and optional axis (primary or secondary). Web accepts a JSON attribute or a property.' },
      { name: 'bar-layout', type: "'grouped' | 'stacked'", default: "'grouped'", description: 'Group or stack bar series behind lines. Framework adapters: barLayout.' },
      { name: 'primary-axis-label', type: 'string', description: 'Visible title for the primary (left) axis. Framework adapters: primaryAxisLabel.' },
      { name: 'secondary-axis-label', type: 'string', description: 'Visible title for the secondary (right) axis when any series uses axis="secondary". Framework adapters: secondaryAxisLabel.' },
      { name: 'zero-baseline / secondary-zero-baseline', type: 'boolean', default: 'true', description: 'Start an axis at zero. An axis with bars always does. Framework adapters: zeroBaseline and secondaryZeroBaseline.' },
      { name: 'secondary-min / secondary-max', type: 'number', description: 'Explicit bounds of the secondary axis; data outside them widens it. Framework adapters: secondaryMin and secondaryMax.' },
      { name: 'formatSecondaryValue', type: '(value: number) => string', description: 'Number format for secondary-axis values and ticks. Property only in Web.' },
      ...cartesianChartProps.filter(prop => prop.name !== 'series'),
    ],
    example: `import '@umstack/web'

// <um-combo-chart label="Applications and conversion" primary-axis-label="Applications" secondary-axis-label="Conversion (%)"
//   categories='["Sep","Oct","Nov"]'
//   series='[{"name":"Applications","type":"bar","values":[420,510,480]},{"name":"Conversion","type":"line","axis":"secondary","values":[14.2,16.8,15.9]}]'>
// </um-combo-chart>`,
  },
  {
    name: 'SmallMultiples',
    slug: 'small-multiples',
    category: 'Data Display',
    description: 'Several small line, bar, or area charts plotted on one shared value scale with a unified legend.',
    status: 'beta',
    props: [
      { name: 'type', type: "'line' | 'bar' | 'area'", default: "'line'", description: 'Chart type rendered in every panel.' },
      { name: 'categories', type: 'string[]', description: 'Categories shared by every panel. Web accepts a JSON attribute or a property.' },
      { name: 'panels', type: 'SmallMultiplesPanel[]', description: 'Panel titles and series lists rendered on one shared scale. Web accepts a JSON attribute or a property.' },
      { name: 'layout / stacked', type: "BarChartLayout / boolean", description: 'Bar layout or stacked area mode applied to every panel.' },
      { name: 'zero-baseline', type: 'boolean', default: 'true', description: 'Start the shared axis at zero for lines and unstacked areas. Framework adapters: zeroBaseline.' },
      { name: 'min / max', type: 'number', description: 'Explicit bounds of the shared axis; data outside them widens it.' },
      { name: 'height', type: 'number', default: '180', description: 'Height of every panel in pixels.' },
      { name: 'min-panel-width', type: 'number', default: '240', description: 'Minimum panel width in pixels for responsive grid columns. Framework adapters: minPanelWidth.' },
      { name: 'targets / ranges', type: 'ChartTargetLine[] / ChartMarkedRange[]', description: 'Shared target lines and marked ranges drawn on every panel.' },
      ...chartProps,
    ],
    example: `import '@umstack/web'

// <um-small-multiples label="Quarterly tuition by campus" type="bar" categories='["Q1","Q2"]'
//   panels='[{"label":"Kyiv","series":[{"name":"Online","values":[180,210]}]},{"label":"Lviv","series":[{"name":"Online","values":[90,110]}]}]'>
// </um-small-multiples>`,
  },
  {
    name: 'DonutChart',
    slug: 'donut-chart',
    category: 'Data Display',
    description: 'Shares of a total with a value legend and a data table.',
    status: 'beta',
    props: [
      { name: 'items', type: 'DonutChartItem[]', description: 'Labels and values. Only positive values take a share of the ring; all of them stay in the legend and table. Web accepts a JSON attribute or a property.' },
      { name: 'size', type: 'number', default: '240', description: 'Diameter in pixels.' },
      { name: 'hide-total', type: 'boolean', default: 'false', description: 'Hide the total in the center. Framework adapters: hideTotal.' },
      ...chartProps,
    ],
    example: `import '@umstack/web'

// <um-donut-chart label="Teaching load"
//   items='[{"label":"Lectures","value":64},{"label":"Seminars","value":48}]'></um-donut-chart>`,
  },
  {
    name: 'Chat Message',
    slug: 'chat-message',
    category: 'Data Display',
    description: "Chat messages with status, actions, and sources, in a list that follows new text, keeps the reader's place, and announces a streamed answer once.",
    status: 'stable',
    props: [
      { name: 'author', type: 'string', description: 'Who wrote the message. Part of its accessible name.' },
      { name: 'time / datetime', type: 'string', description: 'Ready text and its machine-readable form. Framework adapters: time / dateTime.' },
      { name: 'side', type: "'start' | 'end'", default: 'start', description: "Use end for the reader's own messages." },
      { name: 'variant', type: "'bubble' | 'plain'", default: 'bubble', description: 'Plain drops the bubble and uses the full width, for long answers.' },
      { name: 'status / status-text', type: "'sending' | 'sent' | 'delivered' | 'read' | 'streaming' | 'failed'", description: 'State shown as an icon and text. Streaming marks an unfinished answer. status-text replaces the text, for example with the reason of a failure. Framework adapters: statusText.' },
      { name: 'continued', type: 'boolean', default: 'false', description: 'Hide the author, time, and avatar of a message that continues the one above.' },
      { name: 'sources', type: '{ title: string; url?: string }[]', description: 'Property only. Numbered links below the message. Addresses other than http, https, and relative ones stay text.' },
      { name: 'children / avatar / actions', type: 'slots', description: 'Ready content, a decorative avatar, and action controls. The component never parses HTML or Markdown.' },
      { name: 'ChatMessageList: label / aria-labelledby', type: 'string', description: 'Accessible name for the conversation. Framework adapters: label is required.' },
      { name: 'ChatMessageList: has-older / loading-older', type: 'boolean', default: 'false', description: 'Show the button that asks for older messages, and mark it busy. The reader keeps their place when messages appear above. Framework adapters: hasOlder / loadingOlder.' },
      { name: 'ChatMessageList: follow-own', type: 'boolean', default: 'false', description: 'Go to the end when the reader sends a message from further up. Framework adapters: followOwn.' },
      { name: 'ChatMessageList: disable-animation', type: 'boolean', default: 'false', description: 'Jump to the newest message without smooth scrolling. Framework adapters: disableAnimation.' },
      { name: 'labels', type: 'Partial<ChatMessageLabels> / Partial<ChatMessageListLabels>', description: 'Property only. Localize every built-in string and announcement of a message or a list.' },
      { name: 'um-load-older', type: 'CustomEvent', description: 'The reader asked for older messages. Framework adapters: onLoadOlder; Vue load-older and Angular (loadOlder).' },
    ],
    example: `import '@umstack/web'

// <um-chat-message-list label="Course assistant" has-older>
//   <um-chat-message author="You" side="end" status="read" time="10:24">When is the exam?</um-chat-message>
//   <um-chat-message author="Assistant" variant="plain" status="streaming"><p id="answer"></p></um-chat-message>
// </um-chat-message-list>
// const answer = document.querySelector('#answer')
// answer.textContent += 'The exam is on Monday.'      // The list follows while the reader is at the end.
// answer.closest('um-chat-message').removeAttribute('status') // Now the answer is announced, once.`,
  },

  {
    name: 'Sparkline',
    slug: 'sparkline',
    category: 'Data Display',
    description: 'Word-sized line or bar trend for a table cell or stat card, with a spoken summary.',
    status: 'beta',
    props: [
      { name: 'label', type: 'string', description: 'Required accessible name. It is not visible, so show it in the table or card around the sparkline.' },
      { name: 'values', type: '(number | null)[]', description: 'Values in order; null marks a gap. Web accepts a JSON attribute or a property.' },
      { name: 'variant', type: "'line' | 'bar'", default: "'line'", description: 'A line fits its scale to the data; bars always include zero.' },
      ...heatmapProps,
      { name: 'data-table', type: 'boolean', default: 'false', description: 'Add a disclosure with every value below the drawing. Framework adapters: dataTable.' },
      { name: 'categories', type: 'string[]', description: 'Names of the values in the data table. Web accepts a JSON attribute or a property.' },
      { name: '--sparkline-width', type: 'CSS length', default: '6rem', description: 'Width, set on the sparkline or a parent such as the table.' },
      { name: '--sparkline-height', type: 'CSS length', default: '1.5rem', description: 'Height, set on the sparkline or a parent such as the table.' },
      ...chartProps.slice(3),
    ],
    example: `import '@umstack/web'

// <um-sparkline label="Applications per week" values="[14,18,null,25,31]" min="0" max="40"></um-sparkline>
// <um-sparkline label="Late submissions" variant="bar" values="[3,0,null,2]" data-table></um-sparkline>`,
  },
  {
    name: 'Heatmap',
    slug: 'heatmap',
    category: 'Data Display',
    description: 'Rows by columns colored by value, such as timetable load, with a legend and arrow keys to read cells.',
    status: 'beta',
    props: [
      { name: 'rows', type: 'string[]', description: 'Row names. Web accepts a JSON attribute or a property.' },
      { name: 'columns', type: 'string[]', description: 'Column names. Web accepts a JSON attribute or a property.' },
      { name: 'values', type: '(number | null)[][]', description: 'One list per row; null marks a missing value, which is drawn as a crossed-out cell. Web accepts a JSON attribute or a property.' },
      ...heatmapProps,
      { name: 'row-height', type: 'number', default: '28', description: 'Row height in pixels. The width follows the container. Framework adapters: rowHeight.' },
      ...chartProps,
    ],
    example: `import '@umstack/web'

// <um-heatmap label="Timetable load" rows='["Monday","Tuesday"]' columns='["08:30","10:20","12:10"]'
//   values='[[21,38,0],[18,null,39]]'></um-heatmap>`,
  },
  {
    name: 'CalendarHeatmap',
    slug: 'calendar-heatmap',
    category: 'Data Display',
    description: 'Days of a calendar year or another period colored by value, read by day, week, or month from the keyboard.',
    status: 'beta',
    props: [
      { name: 'items', type: 'CalendarHeatmapItem[]', description: 'Days as { date: "YYYY-MM-DD", value }. An absent day has no data. Web accepts a JSON attribute or a property.' },
      { name: 'year', type: 'number', description: 'Calendar year to show. Defaults to the year of the earliest day.' },
      { name: 'start', type: 'string', description: 'First day, for example of an academic year. Overrides year; a range covers two years at most.' },
      { name: 'end', type: 'string', description: 'Last day of the range.' },
      { name: 'first-day-of-week', type: "'sun' | 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat'", description: 'First row. Defaults to the locale. Framework adapters: firstDayOfWeek.' },
      ...heatmapProps,
      { name: 'row-height', type: 'number', default: '14', description: 'Row height in pixels. The width follows the container. Framework adapters: rowHeight.' },
      ...chartProps,
    ],
    example: `import '@umstack/web'

// <um-calendar-heatmap label="Library visits" year="2026" first-day-of-week="mon"
//   items='[{"date":"2026-01-12","value":84},{"date":"2026-01-13","value":0}]'></um-calendar-heatmap>`,
  },
  {
    name: 'Histogram',
    slug: 'histogram',
    category: 'Data Display',
    description: 'Frequency or density distribution of continuous numeric observations grouped into automatic or custom bins, with a full data table.',
    status: 'beta',
    props: [
      { name: 'values', type: '(number | null)[]', description: 'Raw numeric observations. Non-finite values are counted as missing. Web accepts a JSON attribute or a property.' },
      { name: 'bins', type: "number | 'auto' | 'sturges' | 'fd' | 'scott'", default: "'auto'", description: 'Explicit bin count or automatic binning rule (Freedman-Diaconis, Sturges, or Scott).' },
      { name: 'bin-edges', type: 'number[]', description: 'Explicit sorted bin boundaries overriding bins, min, and max. Framework adapters: binEdges.' },
      { name: 'density', type: 'boolean', default: 'false', description: 'Plot probability density instead of raw frequency counts.' },
      { name: 'color', type: '1 | 2 | 3 | 4 | 5 | 6 | 7 | 8', default: '1', description: 'Palette slot used to paint the histogram bars.' },
      { name: 'height', type: 'number', default: '280', description: 'Height in pixels. The width follows the container.' },
      ...chartShapeSharedProps,
    ],
    example: `import '@umstack/web'

// <um-histogram label="Exam scores" values="[52,61,67,72,78,84,91]" bins="5" zoomable exportable></um-histogram>`,
  },
  {
    name: 'ScatterChart',
    slug: 'scatter-chart',
    category: 'Data Display',
    description: 'Two-dimensional numeric scatter plot with distinct marker shapes per series, optional bubble size, zoom and pan, and a data table.',
    status: 'beta',
    props: [
      { name: 'series', type: 'ScatterSeries[]', description: 'Named groups of { x, y, size?, label? } points. Each series receives a distinct marker shape and color.' },
      { name: 'x-label / y-label', type: 'string', description: 'Visible axis titles and data table column headers. Framework adapters: xLabel / yLabel.' },
      { name: 'x-min / x-max / y-min / y-max', type: 'number', description: 'Explicit numeric axis bounds; data outside them widens the scale. Framework adapters: xMin / xMax / yMin / yMax.' },
      { name: 'formatX / formatY', type: '(value: number) => string', description: 'Custom formatters for horizontal and vertical values and axis ticks. Properties only in Web.' },
      { name: 'height', type: 'number', default: '300', description: 'Height in pixels. The width follows the container.' },
      ...chartShapeSharedProps,
    ],
    example: `import '@umstack/web'

// <um-scatter-chart label="Study hours vs score" x-label="Hours" y-label="Score" zoomable exportable
//   series='[{"name":"Day","points":[{"x":4,"y":68},{"x":9,"y":88}]}]'></um-scatter-chart>`,
  },
  {
    name: 'Gauge',
    slug: 'gauge',
    category: 'Data Display',
    description: 'Arc gauge for a value in a range with textured threshold zones, optional target marker, native meter semantics, and a data table.',
    status: 'beta',
    props: [
      { name: 'value', type: 'number | null', description: 'Current value displayed by the needle and active arc.' },
      { name: 'min / max', type: 'number', default: '0 / 100', description: 'Lower and upper bounds of the gauge scale.' },
      { name: 'unit', type: 'string', description: 'Unit suffix displayed beside the formatted value (such as %, ms, or km/h).' },
      { name: 'target / target-label', type: 'number / string', description: 'Optional target marker across the arc and its accessible label. Framework adapters: target / targetLabel.' },
      { name: 'zones', type: 'GaugeZone[]', description: 'Named threshold bands { from, to, label, color? } painted with distinct textures and listed in the legend.' },
      { name: 'size', type: 'number', default: '240', description: 'Gauge diameter in pixels.' },
      ...chartExportProps,
    ],
    example: `import '@umstack/web'

// <um-gauge label="Cluster load" value="74" min="0" max="100" unit="%" target="80" exportable></um-gauge>`,
  },
  {
    name: 'FunnelChart',
    slug: 'funnel-chart',
    category: 'Data Display',
    description: 'Process conversion funnel with tapering textured stages, step-by-step and overall conversion rates, keyboard exploration, and a data table.',
    status: 'beta',
    props: [
      { name: 'stages', type: 'FunnelStage[]', description: 'Ordered process steps as { label, value, color? }. Each stage gets a distinct texture and conversion metrics.' },
      { name: 'show-percentages', type: 'boolean', default: 'true', description: 'Show overall share percentages beside each stage value. Framework adapters: showPercentages.' },
      { name: 'height', type: 'number', description: 'Height in pixels. Defaults to a height proportional to the number of stages.' },
      ...chartExportProps,
    ],
    example: `import '@umstack/web'

// <um-funnel-chart label="Admissions funnel" exportable
//   stages='[{"label":"Visitors","value":4200},{"label":"Applied","value":1680},{"label":"Enrolled","value":630}]'></um-funnel-chart>`,
  },
  {
    name: 'Treemap',
    slug: 'treemap',
    category: 'Data Display',
    description: 'Squarified proportional treemap with group textures, in-tile labels, 2D spatial keyboard navigation, zoomable viewBox, and a data table.',
    status: 'beta',
    props: [
      { name: 'items', type: 'TreemapItem[]', description: 'Flat or one-level grouped items { label, value?, group?, color?, children? }. Zero or missing items remain in the data table.' },
      { name: 'height', type: 'number', default: '320', description: 'Height in pixels. The width follows the container.' },
      ...chartShapeSharedProps,
    ],
    example: `import '@umstack/web'

// <um-treemap label="Faculty budget" zoomable exportable
//   items='[{"label":"Engineering","children":[{"label":"Cluster","value":420},{"label":"Labs","value":210}]}]'></um-treemap>`,
  },
  {
    name: 'RadarChart',
    slug: 'radar-chart',
    category: 'Data Display',
    description: 'Compares a few series over the same three or more categories, one spoke for each, with a marker shape per series, a summary, and a data table.',
    status: 'beta',
    props: [
      { name: 'categories / series', type: 'string[] / ChartSeries[]', description: 'Names of the spokes, clockwise from the top, and one value for each of them per series. All categories share one scale. Web accepts JSON attributes or properties.' },
      { name: 'min / max', type: 'number', default: '0 / from the data', description: 'Values of the center and of the outer ring. Data outside them widens the scale.' },
      { name: 'hide-area', type: 'boolean', default: 'false', description: 'Draw lines and markers without filled areas, for more than three series. Framework adapters: hideArea.' },
      { name: 'height', type: 'number', default: '320', description: 'Height in pixels. The width follows the container.' },
      ...chartExportProps.map(prop => (prop.name === 'labels' ? { ...prop, type: 'Partial<RadarChartLabels>' } : prop)),
    ],
    example: `import '@umstack/web'

// <um-radar-chart label="Supplier scores" max="100" exportable
//   categories='["Price","Quality","Delivery","Support"]'
//   series='[{"name":"Nova","values":[82,64,91,70]},{"name":"Orion","values":[61,88,73,79]}]'></um-radar-chart>`,
  },
  {
    name: 'SankeyChart',
    slug: 'sankey-chart',
    category: 'Data Display',
    description: 'Shows how much flows from one node to the next, with arrow keys that follow the flows, zoom, and a data table. Flows that lead back are listed, not drawn.',
    status: 'beta',
    props: [
      { name: 'links', type: 'SankeyLink[]', description: 'Flows as { source, target, value }. Zero, negative, and missing values, and flows that lead back to an earlier node, appear only in the data table.' },
      { name: 'nodes', type: 'SankeyNode[]', description: 'Optional names, colors, and order as { id, label?, color? }. Nodes that only links name are added after them.' },
      { name: 'height', type: 'number', default: '320', description: 'Height in pixels. The width follows the container.' },
      ...chartShapeSharedProps.map(prop => (prop.name === 'labels' ? { ...prop, type: 'Partial<SankeyChartLabels>' } : prop)),
    ],
    example: `import '@umstack/web'

// <um-sankey-chart label="Applicants" zoomable exportable
//   links='[{"source":"Website","target":"Applied","value":420},{"source":"Applied","target":"Enrolled","value":250}]'></um-sankey-chart>`,
  },
  {
    name: 'CandlestickChart',
    slug: 'candlestick-chart',
    category: 'Data Display',
    description: 'Shows the opening, highest, lowest, and closing value of each period, with hollow rising and solid falling bodies, zoom along the periods, and a data table.',
    status: 'beta',
    props: [
      { name: 'items', type: 'CandlestickItem[]', description: 'Periods in order as { label, open, high, low, close }. A period without all four values leaves a gap and stays in the data table.' },
      { name: 'rising-color / falling-color', type: '1 | 2 | 3 | 4 | 5 | 6 | 7 | 8', default: '3 / 8', description: 'Palette slots of both directions. Framework adapters: risingColor / fallingColor.' },
      { name: 'min / max', type: 'number', description: 'Widen the value axis, for example to share it between two charts.' },
      { name: 'height', type: 'number', default: '320', description: 'Height in pixels. The width follows the container.' },
      ...chartShapeSharedProps.map(prop => (prop.name === 'labels' ? { ...prop, type: 'Partial<CandlestickChartLabels>' } : prop)),
    ],
    example: `import '@umstack/web'

// <um-candlestick-chart label="Share price" zoomable exportable
//   items='[{"label":"Mon","open":142,"high":149,"low":140,"close":147},{"label":"Tue","open":147,"high":151,"low":143,"close":144}]'></um-candlestick-chart>`,
  },
  {
    name: 'SunburstChart',
    slug: 'sunburst-chart',
    category: 'Data Display',
    description: 'Shows parts of a whole in rings, where each ring splits the one inside it, with textures, arrow keys between the levels, and a data table.',
    status: 'beta',
    props: [
      { name: 'items', type: 'SunburstItem[]', description: 'Nested items { label, value?, color?, children? }. An item with children is the sum of them, so its own value is ignored.' },
      { name: 'max-depth', type: 'number', default: '5', description: 'Number of rings, 1 to 8. Deeper items count in the ring above and stay in the data table. Framework adapters: maxDepth.' },
      { name: 'size', type: 'number', default: '320', description: 'Diameter in pixels. A narrow container makes the chart smaller.' },
      { name: 'hide-total', type: 'boolean', default: 'false', description: 'Hide the total in the center. Framework adapters: hideTotal.' },
      ...chartExportProps.map(prop => (prop.name === 'labels' ? { ...prop, type: 'Partial<SunburstChartLabels>' } : prop)),
    ],
    example: `import '@umstack/web'

// <um-sunburst-chart label="Spending" exportable
//   items='[{"label":"Teaching","children":[{"label":"Salaries","value":60},{"label":"Books","value":12}]},{"label":"Campus","value":23}]'></um-sunburst-chart>`,
  },
  {
    name: 'LiveChart',
    slug: 'live-chart',
    category: 'Data Display',
    description: 'Streaming line chart that keeps the Y-axis domain and label gutter stable without jumping, with pause/resume controls and a data table.',
    status: 'beta',
    props: [
      { name: 'categories / series', type: 'string[] / ChartSeries[]', description: 'Rolling window labels and multi-series values rendered with distinct marker shapes.' },
      { name: 'window-size', type: 'number', description: 'Fixed horizontal slot count so incoming samples do not stretch the X axis. Framework adapters: windowSize.' },
      { name: 'y-min / y-max', type: 'number', description: 'Optional lower and upper bounds for the stabilized Y axis. Framework adapters: yMin / yMax.' },
      { name: 'domain-padding / shrink-rate', type: 'number', default: '0.15 / 0.08', description: 'Expansion headroom and gentle shrink damping that eliminate Y-axis jitter. Framework adapters: domainPadding / shrinkRate.' },
      { name: 'paused / onPausedChange', type: 'boolean / (paused: boolean) => void', description: 'Pause live updates to inspect values steadily. Leave paused out to let the chart keep the state. Web dispatches um-paused-change.' },
      { name: 'gutter-width', type: 'number', default: '56', description: 'Minimum Y-axis label gutter in pixels so tick digit changes never shift the plot. Framework adapters: gutterWidth.' },
      ...chartShapeSharedProps,
    ],
    example: `import { LiveChartBuffer } from '@umstack/core'
import '@umstack/web'

const buffer = new LiveChartBuffer([{ name: 'p50 (ms)' }, { name: 'p95 (ms)' }], { windowSize: 12 })
buffer.push('10:00', [41, 92])
// Pass the time as the last argument when samples can arrive late or twice:
buffer.push('10:05', [43, 90], Date.parse('2026-09-01T10:05:00Z'))
// <um-live-chart label="API latency" window-size="12" zoomable exportable></um-live-chart>`,
  },
  {
    name: 'InteractiveChart',
    slug: 'interactive-chart',
    category: 'Data Display',
    description: 'Line, bar, area, combo, or donut chart that zooms and moves along its categories and saves its data as a picture or CSV.',
    status: 'beta',
    props: [
      { name: 'type', type: "'line' | 'bar' | 'area' | 'combo' | 'donut'", default: "'line'", description: 'Kind of chart. A donut can be exported, but it does not zoom.' },
      { name: 'categories / series', type: 'string[] / ComboChartSeries[]', description: 'The same data as in LineChart, BarChart, AreaChart, and ComboChart. Web accepts JSON attributes or properties.' },
      { name: 'items', type: 'DonutChartItem[]', description: 'Slices of a donut. Web accepts a JSON attribute or a property.' },
      { name: 'layout / stacked', type: "'grouped' | 'stacked' | 'percent' / boolean", description: 'Layout of a bar chart, and stacking of an area chart.' },
      ...chartShapeSharedProps.map(prop => (prop.name === 'labels' ? { ...prop, type: 'Partial<InteractiveChartLabels>' } : prop)),
    ],
    example: `import '@umstack/web'

// Takes every option of LineChart, BarChart, AreaChart, ComboChart, and DonutChart.
// Use those components when a page needs no zoom or export: they load less code.
// <um-interactive-chart type="bar" label="Applications" zoomable exportable
//   categories='["September","October","November"]'
//   series='[{"name":"Applications","values":[420,510,480]}]'></um-interactive-chart>`,
  },
  {
    name: 'Chart Zoom',
    slug: 'chart-zoom',
    category: 'Data Display',
    description: 'Shared zoom and pan helpers for any chart: Ctrl or ⌘ and the wheel, touch pinch, drag, keyboard (+, -, 0, Shift+Arrows), and buttons.',
    status: 'beta',
    props: [
      { name: 'ChartZoomController', type: 'class', description: 'Adds zoom with Ctrl or ⌘ and the wheel, drag, two-finger pinch, and keys to any plot element. Call dispose() to remove it.' },
      { name: 'zoomAround / panZoomViewport / zoomByStep', type: 'functions', description: 'Pure normalized viewport transforms that keep the cursor anchor stationary and clamp bounds cleanly.' },
      { name: 'zoomVisibleDomain / viewBoxForZoom', type: 'functions', description: 'Map a normalized zoom viewport to visible numeric axis bounds or an SVG viewBox rectangle.' },
    ],
    example: `import { ChartZoomController } from '@umstack/core'

const controller = new ChartZoomController(plotElement, viewport => {
  console.log(viewport.scaleX, viewport.x)
}, { axis: 'both', maxScale: 16 })`,
  },
  {
    name: 'Chart Export',
    slug: 'chart-export',
    category: 'Data Display',
    description: 'Shared helpers to save any chart as a standalone styled SVG, retina PNG image, or RFC 4180 CSV file.',
    status: 'beta',
    props: [
      { name: 'chartTableToCsv / downloadChartCsv', type: 'functions', description: 'Turn raw rows or a ChartTable into RFC 4180 CSV. The locale sets the decimal and list separators, a UTF-8 BOM keeps Ukrainian text readable, and formulas are neutralized.' },
      { name: 'serializeChartSvg / downloadChartSvg', type: 'functions', description: 'Clone a chart SVG with computed CSS theme colors inlined so it renders cleanly outside the page.' },
      { name: 'svgToPngBlob / downloadChartPng', type: 'functions', description: 'Rasterize a serialized chart SVG onto an offscreen retina canvas and download a PNG image.' },
    ],
    example: `import { downloadChartCsv, downloadChartPng, downloadChartSvg } from '@umstack/core'

downloadChartCsv({ columns: ['Group', 'Score'], rows: [['CS-21', 86.5]] }, 'scores.csv', { locale: 'uk' })
downloadChartSvg(svgElement, 'scores.svg')
await downloadChartPng(svgElement, 'scores.png', { scale: 2 })`,
  },
  {
    name: 'FileViewer',
    slug: 'file-viewer',
    category: 'Data Display',
    description: 'Shows a PDF, an image, or plain text from a URL or a File, with zoom, rotation, download, and moving between files.',
    status: 'stable',
    props: [
      { name: 'files', type: '(string | File | Blob | FileViewerFile)[]', description: 'Property for File objects, or a JSON attribute with URLs. An object adds name, type, alt and encoding.' },
      { name: 'src / name / type / alt / encoding', type: 'string', description: 'One file by URL, as attributes. Web only; framework adapters use files.' },
      { name: 'index', type: 'number', default: '0', description: 'Current file, counted from 0. Framework adapters: controlled index, or defaultIndex.' },
      { name: 'label', type: 'string', default: "'File viewer'", description: 'Accessible name of the region.' },
      { name: 'hide-download', type: 'boolean', default: 'false', description: 'Remove the download link. Framework adapters: hideDownload.' },
      { name: 'max-text-size', type: 'number', default: '1048576', description: 'Bytes of a text file to show. A longer file is cut and says so. Framework adapters: maxTextSize.' },
      { name: 'fetchFile', type: '(url, { signal }) => Promise<Response>', description: 'Property only. Requests URLs your way, for example with an authorization header.' },
      { name: 'renderers', type: 'FileViewerRenderer[]', description: 'Property only. Replaces the built-in display for matching files, for example with a PDF engine.' },
      { name: 'labels', type: 'Partial<FileViewerLabels>', description: 'Property only. Translations for button names, messages and announcements.' },
      { name: 'um-index-change', type: 'CustomEvent<{ index: number }>', description: 'The file the reader moved to. Framework adapters: onIndexChange; Vue also supports v-model:index and Angular [(index)].' },
      { name: 'um-file-error', type: 'CustomEvent<FileViewerError>', description: 'Why a file could not be shown: blocked, network, http, damaged or renderer. Framework adapters: onFileError.' },
    ],
    example: `import '@umstack/web'

// <um-file-viewer label="Attachments" files='["/files/plan.pdf", "/files/map.png"]'></um-file-viewer>
// Files from an input or a drop:
// document.querySelector('um-file-viewer').files = [...input.files]`,
  },
  {
    name: 'RelativeTime',
    slug: 'relative-time',
    category: 'Data Display',
    description: 'Locale-aware relative timestamp such as "5 minutes ago" that reveals the exact formatted date on focus and hover.',
    status: 'stable',
    props: [
      { name: 'value', type: 'Date | number | string', description: 'Timestamp to display as a native <time> element.' },
      { name: 'now', type: 'Date | number | string', description: 'Optional fixed clock. Without it the server writes the exact date and the browser changes it to relative text.' },
      { name: 'locale / timeZone', type: 'string', description: 'BCP 47 locale and IANA time zone used with Intl.RelativeTimeFormat and Intl.DateTimeFormat.' },
      { name: 'numeric / styleFormat', type: "'auto' | 'always' / 'long' | 'short' | 'narrow'", default: "'auto' / 'long'", description: 'Controls wording such as "yesterday" vs "1 day ago" and unit verbosity.' },
      { name: 'live / disableTooltip', type: 'boolean', default: 'true / false', description: 'Follow the clock. In long lists, disableTooltip keeps the exact date as a title and removes the tab stop.' },
    ],
    example: `import '@umstack/web'

// <um-relative-time value="2026-12-25T11:55:00Z" locale="en"></um-relative-time>`,
  },
  {
    name: 'Countdown',
    slug: 'countdown',
    category: 'Data Display',
    description: 'Wall-clock countdown timer to a deadline with sleep recovery, urgency styling, and completion announcements.',
    status: 'stable',
    props: [
      { name: 'target', type: 'Date | number | string', description: 'Deadline timestamp to count down toward.' },
      { name: 'variant', type: "'default' | 'compact' | 'cards'", default: "'default'", description: 'Inline colon display, compact unit suffixes, or labelled unit cards.' },
      { name: 'showDays / showSeconds', type: "boolean | 'auto' / boolean", default: "'auto' / true", description: 'Controls whether day and second segments are displayed.' },
      { name: 'urgentThresholdMs', type: 'number', description: 'Marks the countdown urgent when remaining time drops below this threshold.' },
      { name: 'paused / labels', type: 'boolean / CountdownLabels', default: 'false', description: 'Freeze the countdown, or replace the completion text, its announcement, and the unit words, which follow the locale.' },
      { name: 'onTick / onComplete', type: '(parts) => void / () => void', description: 'Callbacks for each tick and single-fire deadline completion. Web: um-tick / um-complete.' },
    ],
    example: `import '@umstack/web'

// <um-countdown target="2026-12-31T23:59:59Z" variant="cards"></um-countdown>`,
  },
  {
    name: 'CountUp',
    slug: 'count-up',
    category: 'Data Display',
    description: 'Animated numeric counter that counts up smoothly and stays completely still when reduced motion is enabled.',
    status: 'stable',
    props: [
      { name: 'value / from', type: 'number', default: '0', description: 'Target number and starting value for the transition.' },
      { name: 'duration / easing', type: "number / 'easeOut' | 'linear'", default: "800 / 'easeOut'", description: 'Animation duration in milliseconds and easing curve.' },
      { name: 'locale / decimals / formatOptions', type: 'string / number / Intl.NumberFormatOptions', description: 'Number formatting options passed to Intl.NumberFormat.' },
      { name: 'prefix / suffix', type: 'string', description: 'Text rendered directly before or after the formatted number.' },
      { name: 'startOnVisible / disableAnimation', type: 'boolean', default: 'false / false', description: 'Wait for IntersectionObserver visibility or disable motion unconditionally.' },
    ],
    example: `import '@umstack/web'

// <um-count-up value="12840" locale="en-US" suffix=" students"></um-count-up>`,
  },
  {
    name: 'Meter',
    slug: 'meter',
    category: 'Data Display',
    description: 'Native HTML <meter> bar for a scalar measurement in a known range with low, high, and optimum thresholds.',
    status: 'stable',
    props: [
      { name: 'value / min / max', type: 'number', default: '0 / 0 / 100', description: 'Current scalar measurement and known numeric range.' },
      { name: 'low / high / optimum', type: 'number', description: 'Threshold bounds used to classify optimum, warning, and danger zones.' },
      { name: 'label / valueLabel / showValueLabel', type: 'string / string / boolean', default: 'showValueLabel: true', description: 'Visible and accessible label plus formatted or custom measurement text.' },
      { name: 'color / size / radius', type: "SemanticColor / 'sm' | 'md' | 'lg' / Radius", default: "auto / 'md' / 'full'", description: 'Explicit color override, bar thickness, and corner radius.' },
    ],
    example: `import '@umstack/web'

// <um-meter label="Storage used" value="78" min="0" max="100" low="60" high="85" optimum="20" value-label="78 GB / 100 GB"></um-meter>`,
  },
  {
    name: 'StatusDot',
    slug: 'status-dot',
    category: 'Data Display',
    description: 'Inline status indicator that pairs a distinct non-color shape and visible text with semantic color.',
    status: 'stable',
    props: [
      { name: 'status', type: "'default' | 'online' | 'offline' | 'busy' | 'away' | 'success' | 'warning' | 'danger' | 'info'", default: "'default'", description: 'Semantic state determining color, shape, and fallback text.' },
      { name: 'label', type: 'string', description: 'Visible status text; falls back to the status preset name so the indicator is never color-only.' },
      { name: 'size / pulse / live', type: "Size / boolean / boolean | 'polite' | 'assertive'", default: "'md' / false / false", description: 'Indicator scale, optional reduced-motion-safe pulse ring, and live region announcement.' },
    ],
    example: `import '@umstack/web'

// <um-status-dot status="online" label="Online" pulse></um-status-dot>`,
  },
  {
    name: 'ReactionBar',
    slug: 'reaction-bar',
    category: 'Data Display',
    description: 'Accessible emoji reaction bar with toggle counts, an add-reaction picker, RTL arrow navigation, and polite announcements.',
    status: 'stable',
    props: [
      { name: 'reactions / defaultReactions', type: 'ReactionItem[]', description: 'Controlled or initial uncontrolled reaction items with id, emoji, label, count, reacted state, and names of the people who reacted.' },
      { name: 'availableReactions / allowAdd', type: 'ReactionOption[] / boolean', description: 'Options shown in the add-reaction picker popup.' },
      { name: 'disabled / size / locale / labels', type: 'boolean / Size / string / Partial<ReactionBarLabels>', description: 'Interaction lock, chip scale, locale of the numbers, and every string the component adds.' },
      { name: 'onToggle / onAdd / onReactionsChange', type: 'callbacks', description: 'Notifications when a reaction is toggled or added. Web: um-toggle / um-add / um-reactions-change.' },
    ],
    example: `import '@umstack/web'

// const bar = document.querySelector('um-reaction-bar')
// bar.defaultReactions = [{ id: 'like', emoji: '👍', label: 'Thumbs up', count: 4 }]`,
  },
  {
    name: 'ResultPage',
    slug: 'result-page',
    category: 'Feedback',
    description: 'Outcome view for done, failed, waiting, warning, or info states with clear next-step actions.',
    status: 'stable',
    props: [
      { name: 'status', type: "'success' | 'error' | 'waiting' | 'warning' | 'info'", default: "'info'", description: 'Outcome status determining default icon, tone, and fallback heading.' },
      { name: 'title / description / code / details', type: 'string', description: 'Outcome heading, explanation text, optional status badge, and technical details.' },
      { name: 'headingLevel / size / variant / live', type: "1..6 / 'default' | 'compact' / 'plain' | 'card' / boolean", default: "2 / 'default' / 'plain' / false", description: 'Semantic heading level, layout density, card surface, and optional status role.' },
      { name: 'focusTitle', type: 'boolean', default: 'false', description: 'Move the focus to the title once, when the page replaces a form or a list.' },
      { name: 'actions / icon', type: 'slot / content', description: 'Next-step buttons or links and an optional custom status icon.' },
    ],
    example: `import '@umstack/web'

// <um-result-page status="success" title="Payment confirmed" description="Receipt sent.">
//   <um-button color="primary">Continue</um-button>
// </um-result-page>`,
  },
  {
    name: 'ErrorPage',
    slug: 'error-page',
    category: 'Feedback',
    description: 'Ready-made error pages for HTTP 403, 404, 500, and offline states with reference IDs and recovery actions.',
    status: 'stable',
    props: [
      { name: 'code', type: "'403' | '404' | '500' | 'offline'", default: "'404'", description: 'Error preset determining default icon, badge, heading, and description.' },
      { name: 'title / description / details / referenceId', type: 'string', description: 'Custom copy overrides, diagnostic details, and support reference code.' },
      { name: 'headingLevel / size / variant / labels', type: "1..6 / 'default' | 'compact' / 'plain' | 'card' / ErrorPageLabels", default: "1 / 'default' / 'plain'", description: 'Semantic heading level, container style, and localized preset strings.' },
      { name: 'focusTitle / onReconnect', type: 'boolean / () => void', default: 'false', description: 'Focus the title once; report that the browser is back online for the offline page. Web: um-reconnect.' },
    ],
    example: `import '@umstack/web'

// <um-error-page code="404" reference-id="REQ-404">
//   <um-button color="primary">Back home</um-button>
// </um-error-page>`,
  },
  {
    name: 'SettingsList',
    slug: 'settings-list',
    category: 'Data Display',
    description: 'Structured settings rows pairing a label, description, current display value, and native switch control with form support.',
    status: 'stable',
    props: [
      { name: 'items', type: 'SettingsListItem[]', description: 'Row definitions with id, label, description, value or checkedValue/uncheckedValue, switch name, and kind.' },
      { name: 'values / defaultValues', type: 'Record<string, boolean>', description: 'Controlled switch state map or uncontrolled defaults restored on native form reset.' },
      { name: 'title / headingLevel / description / divided / variant', type: "string / 2..6 / string / boolean / 'plain' | 'card'", default: "headingLevel: 3, divided: true, variant: 'card'", description: 'Optional section heading and its level, row dividers, and surface framing.' },
      { name: 'disabled / readOnly / onItemChange / onValuesChange', type: 'boolean / boolean / callbacks', description: 'Lock editing while preserving submitted form values in readOnly mode, plus change callbacks.' },
    ],
    example: `import '@umstack/web'

// const list = document.querySelector('um-settings-list')
// list.items = [{ id: 'alerts', label: 'Email alerts', checkedValue: 'Daily', uncheckedValue: 'Off', checked: true, name: 'alerts' }]`,
  },
  {
    name: 'Watermark',
    slug: 'watermark',
    category: 'Data Display',
    description: 'Non-interactive repeating SVG watermark over a container, picture, or full viewport for light and dark themes and print. A reminder, not a security feature.',
    status: 'stable',
    props: [
      { name: 'text', type: 'string | string[]', description: 'Single-line or multi-line watermark text, escaped safely inside the generated SVG tile.' },
      { name: 'rotate / gap / offset', type: 'number / [number, number] / [number, number]', default: '-22 / [96, 72] / [0, 0]', description: 'Tile angle in degrees, horizontal and vertical spacing, and pattern offset.' },
      { name: 'fontSize / fontWeight / color / opacity', type: 'number / number | string / string / number', default: '14 / 500 / theme / 0.14', description: 'Watermark typography, optional explicit color, and opacity.' },
      { name: 'fullPage / protect', type: 'boolean', default: 'false / false', description: 'Cover the entire viewport, and put the overlay back when a script removes or hides it. Easy to bypass.' },
    ],
    example: `import '@umstack/web'

// <um-watermark text="CONFIDENTIAL" opacity="0.16">
//   <img src="/avatar-demo.svg" alt="Preview" />
// </um-watermark>`,
  },
  {
    name: 'QrCode',
    slug: 'qr-code',
    category: 'Data Display',
    description: 'Standards-compliant SVG QR code generator with error correction levels, UTF-8 support, and optional SVG download.',
    status: 'stable',
    props: [
      { name: 'value', type: 'string', description: 'Text, URL, or UTF-8 payload encoded in the QR code.' },
      { name: 'level', type: "'L' | 'M' | 'Q' | 'H'", default: "'M'", description: 'Error correction level (7%, 15%, 25%, or 30%).' },
      { name: 'size', type: 'number', default: '192', description: 'Rendered square size in pixels (minimum 64).' },
      { name: 'quiet-zone', type: 'number', default: '4', description: 'Light margin around the code, in modules. Scanners need 4. Framework adapters: quietZone.' },
      { name: 'label', type: 'string', description: 'Accessible name of the picture. Say what the code opens; without it the value is read.' },
      { name: 'caption', type: 'string', description: 'Optional visible caption displayed below the QR code.' },
      { name: 'show-download', type: 'boolean', default: 'false', description: 'Shows a native button to download the QR code as an SVG file. Framework adapters: showDownload.' },
      { name: 'download-name', type: 'string', default: "'qr-code.svg'", description: 'File name of the downloaded SVG. Framework adapters: downloadName.' },
      { name: 'labels', type: 'Partial<QrCodeLabels>', description: 'Localized strings for empty/too-long states and download announcements.' },
      { name: 'um-download', type: 'CustomEvent<{ svg: string }>', description: 'Dispatched with the SVG text when the file is downloaded. Framework adapters: onDownload.' },
    ],
    example: `import '@umstack/web'

// <um-qr-code value="https://umstack.dev/courses/algebra" level="M" caption="Course invite" show-download></um-qr-code>`,
  },
  {
    name: 'ImageGallery',
    slug: 'image-gallery',
    category: 'Data Display',
    description: 'Responsive thumbnail grid with a native modal dialog full-screen viewer, keyboard and RTL navigation, swipe, and zoom.',
    status: 'stable',
    props: [
      { name: 'items', type: 'ImageGalleryItem[]', description: 'Array of images with src, optional fullSrc (loaded only when opened), alt, and optional caption.' },
      { name: 'label', type: 'string', default: "'Image gallery'", description: 'Accessible name of the gallery region.' },
      { name: 'columns', type: 'number', description: 'Optional fixed column count; omit for responsive auto-fill.' },
      { name: 'index / default-index', type: 'number', default: '0', description: 'Controlled or initial active image index. Framework adapters: index / defaultIndex.' },
      { name: 'open / default-open', type: 'boolean', default: 'false', description: 'Controlled or initial full-screen viewer state. Framework adapters: open / defaultOpen.' },
      { name: 'loop / zoomable', type: 'boolean', default: 'true / true', description: 'Wrap navigation at gallery ends and allow 1x–3x lightbox zoom.' },
      { name: 'labels', type: 'Partial<ImageGalleryLabels>', description: 'Localized labels for buttons, counter, zoom, and status announcements.' },
      { name: 'um-index-change / um-open-change', type: 'CustomEvent', description: 'Dispatched on slide or lightbox changes. Framework adapters: onIndexChange / onOpenChange.' },
    ],
    example: `import '@umstack/web'

// <um-image-gallery label="Campus photos" items='[{"src":"/media/campus-hall.svg","alt":"Main hall"}]'></um-image-gallery>`,
  },
  {
    name: 'ImageCompare',
    slug: 'image-compare',
    category: 'Data Display',
    description: 'Before-and-after picture comparison slider built on a native range input with pointer drag, RTL support, and form reset.',
    status: 'stable',
    props: [
      { name: 'before-src / before-alt', type: 'string', description: 'Before image URL and accessible alternative text. Framework adapters: beforeSrc / beforeAlt.' },
      { name: 'after-src / after-alt', type: 'string', description: 'After image URL and accessible alternative text. Framework adapters: afterSrc / afterAlt.' },
      { name: 'before-label / after-label', type: 'string', default: "'Before' / 'After'", description: 'Corner badge labels; pass empty string to hide. Framework adapters: beforeLabel / afterLabel.' },
      { name: 'position / default-position', type: 'number', default: '50', description: 'Controlled or initial split percentage (0–100). Framework adapters: position / defaultPosition.' },
      { name: 'orientation', type: "'horizontal' | 'vertical'", default: "'horizontal'", description: 'Split direction.' },
      { name: 'step / name / disabled / readonly', type: 'number | string | boolean', description: 'Keyboard step, native form field name, and interaction guards.' },
      { name: 'label / labels', type: 'string / Partial<ImageCompareLabels>', description: 'Accessible name of the slider and localized texts, with the spoken position.' },
      { name: 'um-position-change', type: 'CustomEvent<{ position: number }>', description: 'Dispatched when the split moves. Framework adapters: onPositionChange.' },
    ],
    example: `import '@umstack/web'

// <um-image-compare before-src="/media/room-before.svg" before-alt="Before" after-src="/media/room-after.svg" after-alt="After"></um-image-compare>`,
  },
  {
    name: 'AudioPlayer',
    slug: 'audio-player',
    category: 'Data Display',
    description: 'Native audio player with playback speed selector, skip buttons, keyboard shortcuts, and clickable chapter time marks.',
    status: 'stable',
    props: [
      { name: 'src', type: 'string', description: 'Safe audio file URL.' },
      { name: 'title / subtitle', type: 'string', description: 'Optional track title and secondary metadata.' },
      { name: 'label', type: 'string', description: 'Accessible name of the player. Defaults to the title.' },
      { name: 'markers', type: 'AudioMarker[]', description: 'Timestamped chapter markers ({ time, label }) shown on the timeline and as quick-jump buttons.' },
      { name: 'playback-rate / playback-rates', type: 'number / number[]', default: '1 / [0.5..2]', description: 'Controlled playback speed and selectable multipliers. Framework adapters: playbackRate / playbackRates.' },
      { name: 'default-playback-rate', type: 'number', default: '1', description: 'Initial playback speed. Framework adapters: defaultPlaybackRate.' },
      { name: 'duration / skip-seconds', type: 'number', default: '0 / 10', description: 'Optional known duration before metadata loads and skip button step.' },
      { name: 'current-time', type: 'number', description: 'Controlled time in seconds. Pass back the value of the time event unchanged. Framework adapters: currentTime.' },
      { name: 'muted / default-muted / loop / preload', type: 'boolean / boolean / boolean / string', description: 'Controlled or initial muted state, repeat, and how much loads before playback. Framework adapters: defaultMuted.' },
      { name: 'um-play-change / um-time-change / um-muted-change / um-error', type: 'CustomEvent', description: 'Dispatched when playback starts or stops, time moves, sound is muted, or the file cannot play. Framework adapters: onPlayChange / onTimeChange / onMutedChange / onError (Angular: mediaError).' },
      { name: 'labels', type: 'Partial<AudioPlayerLabels>', description: 'Localized strings for controls, time marks, and announcements.' },
      { name: 'um-marker-select / um-playback-rate-change', type: 'CustomEvent', description: 'Dispatched when jumping to a marker or changing playback speed.' },
    ],
    example: `import '@umstack/web'

// <um-audio-player src="/media/demo-lecture.wav" title="Lecture 1" markers='[{"time":0,"label":"Intro"},{"time":3,"label":"Basis"}]'></um-audio-player>`,
  },
  {
    name: 'VideoPlayer',
    slug: 'video-player',
    category: 'Data Display',
    description: 'Native video player with WebVTT captions, a language switcher, an optional transcript, speed, full screen, and picture in picture.',
    status: 'stable',
    props: [
      { name: 'src / poster', type: 'string', description: 'Safe video URL and optional poster image URL.' },
      { name: 'title / label', type: 'string', description: 'Accessible name of the player; label wins over title.' },
      { name: 'tracks', type: 'VideoCaptionTrack[]', description: 'Caption tracks ({ srcLang, label, src, vtt, cues, default }). The browser draws a track that has only src; vtt or cues also give a transcript.' },
      { name: 'captions-enabled / active-track', type: 'boolean / string', description: 'Controlled captions toggle and active track srcLang. Framework adapters: captionsEnabled / activeTrack.' },
      { name: 'default-captions-enabled / default-active-track', type: 'boolean / string', default: 'true', description: 'Initial captions. Without a track: the default one, then the page language, then the first. Framework adapters: defaultCaptionsEnabled / defaultActiveTrack.' },
      { name: 'crossorigin', type: "'anonymous' | 'use-credentials'", description: 'Needed to load caption files from another origin. Framework adapters: crossOrigin.' },
      { name: 'show-transcript', type: 'boolean', default: 'false', description: 'Shows the text of the video in a list that jumps to a line. Needs vtt or cues in the track. Framework adapters: showTranscript.' },
      { name: 'playback-rate / playback-rates', type: 'number / number[]', default: '1 / [0.5..2]', description: 'Playback speed control.' },
      { name: 'duration / muted / default-muted / loop / preload', type: 'number / boolean / boolean / boolean / string', description: 'Known length before the file loads, controlled or initial muted state, repeat, and how much loads before playback. Framework adapters: defaultMuted.' },
      { name: 'um-play-change / um-time-change / um-muted-change / um-error', type: 'CustomEvent', description: 'Dispatched when playback starts or stops, time moves, sound is muted, or the file cannot play. Framework adapters: onPlayChange / onTimeChange / onMutedChange / onError (Angular: mediaError).' },
      { name: 'labels', type: 'Partial<VideoPlayerLabels>', description: 'Localized control names, caption announcements, and error text.' },
      { name: 'um-captions-change / um-fullscreen-change', type: 'CustomEvent', description: 'Dispatched on caption toggle/track change or fullscreen state change.' },
    ],
    example: `import '@umstack/web'

// <um-video-player src="/media/demo-video.mp4" poster="/media/video-poster.svg" tracks='[{"src":"/media/demo-en.vtt","srcLang":"en","label":"English","default":true}]'></um-video-player>`,
  },
  {
    name: 'OrgChart',
    slug: 'org-chart',
    category: 'Data Display',
    description: 'Interactive organization chart with collapsible branches, search, RTL keyboard tree navigation, and vertical or horizontal layout.',
    status: 'stable',
    props: [
      { name: 'items', type: 'readonly OrgChartNode[]', description: 'Hierarchical tree of people, roles, or units (compatible with TreeItem).' },
      { name: 'orientation', type: "'vertical' | 'horizontal'", default: "'vertical'", description: 'Top-down or start-to-end branching layout.' },
      { name: 'selectionMode', type: "'none' | 'single' | 'multiple'", default: "'single'", description: 'Node selection behavior across adapters.' },
      { name: 'selectedKeys / defaultSelectedKeys', type: 'Iterable<string>', description: 'Controlled or initial selected member keys.' },
      { name: 'expandedKeys / defaultExpandedKeys', type: 'Iterable<string>', description: 'Controlled or initial expanded branch keys.' },
      { name: 'searchable', type: 'boolean', default: 'false', description: 'Show a Ukrainian-aware search box that highlights matches and opens ancestor paths.' },
      { name: 'onSelectionChange / onExpandedChange / onAction', type: 'callbacks', description: 'Selection, expansion, and activation notifications (Web: um-selection-change, um-expanded-change, um-action).' },
    ],
    example: `import { OrgChart } from '@umstack/react/org-chart'

<OrgChart
  label="University leadership"
  searchable
  items={[{ value: 'rector', label: 'Olena Kovalenko', title: 'Rector', children: [] }]}
/>`,
  },
  {
    name: 'FlowDiagram',
    slug: 'flow-diagram',
    category: 'Data Display',
    description: 'Approval-route flow diagram with automatic stage layering, parallel branches, status badges, cycle safety, and keyboard navigation.',
    status: 'stable',
    props: [
      { name: 'nodes', type: 'readonly FlowNode[]', description: 'Workflow steps with id, label, kind, status, assignee, and description.' },
      { name: 'edges', type: 'readonly FlowEdge[]', description: 'Directed transitions with optional labels or approval conditions.' },
      { name: 'orientation', type: "'horizontal' | 'vertical'", default: "'horizontal'", description: 'Stage progression direction.' },
      { name: 'selectedNodeId / defaultSelectedNodeId', type: 'string | null', description: 'Controlled or initial selected step showing route details.' },
      { name: 'showSummary / showDetails', type: 'boolean', default: 'true', description: 'Show approval progress summary and selected step details panel.' },
      { name: 'onSelect / onNodeAction', type: 'callbacks', description: 'Step selection and activation callbacks (Web: um-select, um-node-action).' },
    ],
    example: `import { FlowDiagram } from '@umstack/react/flow-diagram'

<FlowDiagram
  label="Purchase approval"
  nodes={[
    { id: 'draft', label: 'Request', status: 'approved' },
    { id: 'legal', label: 'Legal review', status: 'active' },
  ]}
  edges={[{ from: 'draft', to: 'legal', label: 'Submitted' }]}
/>`,
  },
  {
    name: 'ComparisonTable',
    slug: 'comparison-table',
    category: 'Data Display',
    description: 'Side-by-side plan or version comparison table with differences-only filtering, sticky headers, grouped features, and plan actions.',
    status: 'stable',
    props: [
      { name: 'columns', type: 'readonly ComparisonColumn[]', description: 'Plans or versions compared side by side, with price, badge, highlight, and action button.' },
      { name: 'rows', type: 'readonly ComparisonRow[]', description: 'Feature rows with optional group and per-column boolean, text, or status values.' },
      { name: 'differencesOnly / defaultDifferencesOnly', type: 'boolean', default: 'false', description: 'Hide rows where all compared columns have identical values.' },
      { name: 'highlightedColumn', type: 'string', description: 'Column key to emphasize as recommended.' },
      { name: 'collapsibleGroups', type: 'boolean', default: 'false', description: 'Allow expanding and collapsing feature groups.' },
      { name: 'onDifferencesOnlyChange / onColumnAction', type: 'callbacks', description: 'Toggle and plan CTA notifications (Web: um-differences-only-change, um-column-action).' },
    ],
    example: `import { ComparisonTable } from '@umstack/react/comparison-table'

<ComparisonTable
  label="Plan comparison"
  columns={[{ key: 'free', label: 'Starter' }, { key: 'pro', label: 'Pro', highlighted: true }]}
  rows={[{ key: 'sso', label: 'SAML SSO', values: { free: false, pro: true } }]}
/>`,
  },
  {
    name: 'PivotTable',
    slug: 'pivot-table',
    category: 'Data Display',
    description: 'Multidimensional pivot table with hierarchical row groups, row and column totals, grand total, sorting, aggregation switching, and virtualized large rows.',
    status: 'stable',
    props: [
      { name: 'data', type: 'readonly Record<string, unknown>[]', description: 'Raw tabular records aggregated in O(N) time.' },
      { name: 'rows', type: 'readonly string[]', description: 'One or more row dimension fields forming expandable subtotals.' },
      { name: 'columns', type: 'readonly string[]', description: 'Optional column dimension fields.' },
      { name: 'valueField', type: 'string', description: 'Numeric field to aggregate. Values that are not numbers are left out, and a cell without any number shows a dash.' },
      { name: 'aggregator / defaultAggregator', type: "'sum' | 'count' | 'avg' | 'min' | 'max'", default: "'sum'", description: 'Aggregation function applied to cells and totals.' },
      { name: 'virtualized', type: 'boolean', default: 'rows > 100', description: 'Render only the visible row window for very large pivot tables.' },
      { name: 'locale', type: 'string', default: "'en-US'", description: 'Language of the numbers, the same on the server and in the browser.' },
      { name: 'selectableCells', type: 'boolean', description: 'Make cells pressable. On by itself with onCellSelect in React, Remix, Svelte, and Solid; set it in Vue, Angular, and Web.' },
      { name: 'onAggregatorChange / onSortChange / onExpandedChange / onCellSelect', type: 'callbacks', description: 'Interactive pivot notifications (Web: um-aggregator-change, um-sort-change, um-expanded-change, um-cell-select).' },
    ],
    example: `import { PivotTable } from '@umstack/react/pivot-table'

<PivotTable
  label="Course enrollment"
  data={records}
  rows={['faculty', 'department']}
  columns={['semester']}
  valueField="students"
/>`,
  },
  {
    name: 'VirtualTable',
    slug: 'virtual-table',
    category: 'Data Display',
    description: 'Table that keeps only the rows in view in the page, so that it stays fast with a hundred thousand of them, with sorting, selection, and rows that load on demand.',
    status: 'stable',
    props: [
      { name: 'columns', type: 'readonly VirtualTableColumn[]', description: 'A key and a label, and optionally width, align, sortable, format, href, and render. The first column names each row.' },
      { name: 'rows', type: 'readonly (Record | undefined)[]', description: 'The records. Pass a new list when values change. A missing entry is a row that has not arrived yet.' },
      { name: 'rowCount / onRangeChange', type: 'number / (range) => void', description: 'Number of all rows, and a request for those that come into view (Web: um-range-change).' },
      { name: 'rowKey', type: 'string | (row) => string', default: "'id'", description: 'Field with the identity of a row.' },
      { name: 'rowHeight / maxHeight', type: 'number', default: '40 / 480', description: 'Height of each row and of the scroll area in pixels. Every row holds one line.' },
      { name: 'sort / defaultSort / manualSort', type: 'VirtualTableSort | null / boolean', description: 'Controlled or initial order. With manualSort the owner sorts the rows, for example on a server.' },
      { name: 'selectionMode', type: 'VirtualTableSelectionMode', default: "'none'", description: 'Add checkboxes. Shift selects a range, also over rows that are not in the page.' },
      { name: 'selectedKeys / defaultSelectedKeys / disabledKeys', type: 'Iterable<string>', description: 'Keys of selected rows and of rows that cannot be selected.' },
      { name: 'stickyFirstColumn / striped / compact', type: 'boolean', default: 'false', description: 'Keep the first column in view, colour every second row, or use less space.' },
      { name: 'rowActions', type: 'boolean', description: 'Make the name of each row a button. On by itself with onRowAction in React, Remix, Svelte, and Solid; set it in Vue, Angular, and Web.' },
      { name: 'onSortChange / onSelectionChange / onRowAction', type: 'callbacks', description: 'Requested order, selection, and an action on a row (Web: um-sort-change, um-selection-change, um-row-action).' },
    ],
    example: `import { VirtualTable } from '@umstack/react/virtual-table'

<VirtualTable
  label="Payments"
  rows={payments}
  columns={[
    { key: 'student', label: 'Student', sortable: true },
    { key: 'amount', label: 'Amount', align: 'end', sortable: true },
  ]}
  selectionMode="multiple"
/>`,
  },
  {
    name: 'CommentThread',
    slug: 'comment-thread',
    category: 'Data Display',
    description: 'Nested comment discussion with inline reply forms, validation, safe plain-text rendering, and thread or comment resolved states.',
    status: 'stable',
    props: [
      { name: 'comments', type: 'readonly CommentItem[]', description: 'Nested tree of comments and replies.' },
      { name: 'resolved / defaultResolved', type: 'boolean', default: 'false', description: 'Controlled or initial thread resolved state.' },
      { name: 'allowCommentResolve', type: 'boolean', default: 'false', description: 'Enable per-comment resolve buttons.' },
      { name: 'allowDelete', type: 'boolean', description: 'Offer a delete button. On by itself with onDelete in React, Remix, Svelte, and Solid; set it in Vue, Angular, and Web.' },
      { name: 'collapseWhenResolved', type: 'boolean', default: 'true', description: 'Collapse resolved thread content behind a Show resolved button.' },
      { name: 'readOnly / disabled', type: 'boolean', default: 'false', description: 'Prevent replying, resolving, and deleting.' },
      { name: 'onReply / onResolveChange / onDelete', type: 'callbacks', description: 'Reply, resolve, and delete notifications (Web: um-reply, um-resolve-change, um-delete). Return a promise from onReply, or call event.waitUntil, to keep the text until it is saved.' },
    ],
    example: `import { CommentThread } from '@umstack/react/comment-thread'

<CommentThread
  label="Syllabus review"
  comments={[{ id: 'c1', author: 'Olena Kovalenko', body: 'Check Week 3 dates.', time: '10:15' }]}
  onReply={({ parentId, body }) => console.log(parentId, body)}
/>`,
  },
  {
    name: 'ActivityFeed',
    slug: 'activity-feed',
    category: 'Data Display',
    description: 'Chronological activity feed that joins similar adjacent events into expandable groups, with type filtering, safe links, and pagination.',
    status: 'stable',
    props: [
      { name: 'items', type: 'readonly ActivityEvent[]', description: 'Chronological stream of raw activity events.' },
      { name: 'groupBy', type: "'none' | 'type' | 'actor' | 'target' | 'type-target' | 'type-actor'", default: "'type-target'", description: 'Key rule for joining consecutive similar events.' },
      { name: 'groupWindowMs', type: 'number', description: 'Longest gap between two joined events that have timestamps. Events of different days are never joined.' },
      { name: 'timeZone', type: 'string', default: "'UTC'", description: 'Time zone whose midnight separates the days.' },
      { name: 'filterable / filter / defaultFilter', type: 'boolean / string | null', description: 'Show event-type filter chips and control the active filter.' },
      { name: 'pageSize / hasMore / loadingMore', type: 'number / boolean', description: 'Paginate long feeds with a Show more control.' },
      { name: 'onFilterChange / onExpandedGroupsChange / onLoadMore', type: 'callbacks', description: 'Filter, group-expand, and load-more notifications (Web: um-filter-change, um-expanded-groups-change, um-load-more).' },
    ],
    example: `import { ActivityFeed } from '@umstack/react/activity-feed'

<ActivityFeed
  label="Workspace activity"
  filterable
  items={[
    { id: '1', type: 'edit', actor: 'Olena', target: 'Syllabus', summary: 'Updated Week 1', time: '10:00' },
    { id: '2', type: 'edit', actor: 'Taras', target: 'Syllabus', summary: 'Updated Week 2', time: '10:02' },
  ]}
/>`,
  },
  {
    name: 'SeatMap',
    slug: 'seat-map',
    category: 'Data Display',
    description: 'Interactive seat map and 2D floor plan with single or multi-seat selection, accessibility markers, zoom controls, 2D keyboard navigation, and form submission.',
    status: 'stable',
    props: [
      { name: 'items', type: 'readonly SeatMapItem[]', description: 'Seats or floor-plan spaces with coordinates, status, price, and accessible marker.' },
      { name: 'zones', type: 'readonly SeatMapZone[]', description: 'Optional labeled background regions for floor plans, rooms, or stages.' },
      { name: 'mode', type: "'seats' | 'floor-plan'", default: "'seats'", description: 'Visual scale for auditorium seating or 2D rooms and desks.' },
      { name: 'selectionMode / maxSelected', type: "'single' | 'multiple' | 'none' / number", default: "'multiple'", description: 'Selection mode and maximum seats allowed.' },
      { name: 'selectedIds / defaultSelectedIds', type: 'Iterable<string>', description: 'Controlled or initial selected seat/space IDs.' },
      { name: 'name / required / disabled / readOnly / errorMessage', type: 'form props', description: 'Native hidden form inputs, form reset restoration, and accessible error display.' },
      { name: 'onSelectionChange / onItemAction', type: 'callbacks', description: 'Selection and activation notifications (Web: um-selection-change, um-item-action).' },
    ],
    example: `import { SeatMap } from '@umstack/react/seat-map'

<SeatMap
  label="Lecture Hall A"
  stageLabel="Stage"
  name="seats"
  maxSelected={4}
  items={[{ id: 'a1', label: 'A1', row: 'A', x: 1, y: 1, status: 'available' }]}
/>`,
  },
  {
    name: 'JsonViewer',
    slug: 'json-viewer',
    category: 'Data Display',
    description: 'Collapsible JSON tree viewer with keyboard navigation, Ukrainian-aware search, copy, and cycle-safe untrusted rendering.',
    status: 'stable',
    props: [
      { name: 'value', type: 'unknown', description: 'Any JavaScript value. Cycles and BigInt are shown safely. Pass a new object when the data changes.' },
      { name: 'source', type: 'string', description: 'Untrusted JSON text. Numbers and key order stay as written. A mistake shows a message.' },
      { name: 'default-expand-depth', type: 'number', default: '2', description: 'Initial expansion depth when uncontrolled. Framework adapters: defaultExpandDepth.' },
      { name: 'expandedPaths / defaultExpandedPaths', type: 'string[]', description: 'Controlled or initial list of expanded JSON paths (e.g. ["$", "$.stats"]).' },
      { name: 'searchable / copyable / sort-keys', type: 'boolean', default: 'true / true / false', description: 'Toggle search input, Copy JSON button, or alphabetical key sorting. Framework adapters: sortKeys.' },
      { name: 'root-name / max-nodes', type: 'string / number', default: '— / 10000', description: 'Name of the root entry, and the most entries to show (outer levels first). Framework adapters: rootName, maxNodes.' },
      { name: 'label', type: 'string', default: "'JSON data'", description: 'Accessible name of the viewer and the tree.' },
      { name: 'labels', type: 'Partial<JsonViewerLabels>', description: 'Property only. Translations for buttons, counts, errors, and announcements.' },
      { name: 'um-expanded-paths-change', type: 'CustomEvent<{ expandedPaths: string[] }>', description: 'Dispatched when expanded paths change. Framework adapters: onExpandedPathsChange.' },
      { name: 'um-copy', type: 'CustomEvent<{ json: string }>', description: 'Dispatched after the JSON was copied. Framework adapters: onCopy.' },
    ],
    example: `import '@umstack/web'

// <um-json-viewer id="payload" label="API response" default-expand-depth="2"></um-json-viewer>
// document.querySelector('#payload').value = { service: 'umstack', active: true }`,
  },
  {
    name: 'LogViewer',
    slug: 'log-viewer',
    category: 'Data Display',
    description: 'Streaming log viewer with level filters, highlighted search, expandable details, and follow-the-end tailing.',
    status: 'stable',
    props: [
      { name: 'entries', type: 'LogEntry[]', description: 'Log entries with level, message, and optional id, timestamp, source, and details. An id keeps the row when older entries are removed.' },
      { name: 'text', type: 'string', description: 'Plain multi-line log text parsed automatically when entries is omitted.' },
      { name: 'levels / defaultLevels', type: 'LogLevel[]', default: "['debug', 'info', 'warn', 'error']", description: 'Controlled or initial visible log levels.' },
      { name: 'query / default-query', type: 'string', default: "''", description: 'Controlled or initial search query with Ukrainian-aware matching.' },
      { name: 'follow / default-follow', type: 'boolean', default: 'true', description: 'Follow new entries. Scrolling up pauses it, and scrolling back to the end continues it.' },
      { name: 'show-line-numbers / show-timestamps / wrap-lines', type: 'boolean', default: 'true', description: 'Configure line numbers, timestamps, and line wrapping.' },
      { name: 'labels', type: 'Partial<LogViewerLabels>', description: 'Property only. Translations for levels, controls, and announcements.' },
      { name: 'um-levels-change / um-query-change / um-follow-change / um-copy', type: 'CustomEvent', description: 'Emitted when the filters or following change, and after copying. Framework adapters: onLevelsChange, onQueryChange, onFollowChange, onCopy.' },
    ],
    example: `import '@umstack/web'

// <um-log-viewer id="logs" label="Server logs"></um-log-viewer>
// document.querySelector('#logs').entries = [{ level: 'info', message: 'Ready' }]`,
  },
  {
    name: 'CodeBlock',
    slug: 'code-block',
    category: 'Data Display',
    description: 'Syntax-highlighted code block with line numbers, marked lines, safe text-node rendering, and clipboard copy.',
    status: 'stable',
    props: [
      { name: 'code', type: 'string', description: 'Source code, treated as untrusted text. It can also be the text inside the Web Component.' },
      { name: 'language', type: 'string', default: "'plain'", description: 'Language name or alias (ts, js, json, html, css, py, bash, sql, yaml, md).' },
      { name: 'title', type: 'string', description: 'Optional filename or heading displayed in the header bar.' },
      { name: 'show-line-numbers / start-line', type: 'boolean / number', default: 'true / 1', description: 'Line numbers, which are not copied or read aloud, and the first number. Framework adapters: showLineNumbers, startLine.' },
      { name: 'marked-lines', type: 'number[] | string', description: 'Line numbers to mark, such as [2, 5] or "2, 4-6". Framework adapters: markedLines.' },
      { name: 'wrap-lines / hide-copy-button', type: 'boolean', default: 'false', description: 'Wrap long lines or hide the copy button.' },
      { name: 'labels', type: 'Partial<CodeBlockLabels>', description: 'Property only. Translations for copy button, marked line cue, and announcements.' },
      { name: 'um-copy', type: 'CustomEvent<{ code: string }>', description: 'Emitted after the code was copied. Framework adapters: onCopy.' },
    ],
    example: `import '@umstack/web'

// <um-code-block title="demo.ts" language="ts" marked-lines="2">
//   const x = 1
//   const y = 2
// </um-code-block>`,
  },
  {
    name: 'MarkdownViewer',
    slug: 'markdown-viewer',
    category: 'Data Display',
    description: 'Markdown viewer for untrusted text, with tables, task lists, and colored code. HTML in the text stays text.',
    status: 'stable',
    props: [
      { name: 'content', type: 'string', description: 'Untrusted Markdown. It follows CommonMark, except that HTML stays text and only http, https, mailto, and tel links work.' },
      { name: 'heading-offset', type: 'number', default: '0', description: 'Shifts heading levels down (0-5) to preserve page document outline. Framework adapters: headingOffset.' },
      { name: 'open-links-in-new-tab', type: 'boolean', default: 'false', description: 'Opens external links with target="_blank" and rel="noopener noreferrer".' },
      { name: 'allow-images / allow-mailto / allow-tel', type: 'boolean', default: 'true', description: 'Control safe http/https/relative images and mailto/tel links; javascript/data URLs are always blocked.' },
      { name: 'max-length', type: 'number', default: '500000', description: 'Maximum character length parsed before refusing oversized untrusted input.' },
      { name: 'labels', type: 'Partial<MarkdownViewerLabels>', description: 'Property only. Translations for code copy, external link hint, and limit message.' },
    ],
    example: `import '@umstack/web'

// <um-markdown-viewer label="Notes" heading-offset="2">
//   # Hello
//
//   Safe **Markdown**.
// </um-markdown-viewer>`,
  },
  {
    name: 'FormulaViewer',
    slug: 'formula-viewer',
    category: 'Data Display',
    description: 'Shows a documented part of LaTeX math as native MathML, and the source text of everything else.',
    status: 'stable',
    props: [
      { name: 'formula', type: 'string', description: 'Untrusted formula in a part of LaTeX math. A mistake or an unsupported command shows a message and the source text.' },
      { name: 'display', type: "'block' | 'inline'", default: "'block'", description: 'Block display equation or inline formula inside prose.' },
      { name: 'label', type: 'string', description: 'Accessible name. The default is a spoken description in English, so set it in other languages.' },
      { name: 'show-copy-button / show-source-toggle', type: 'boolean', default: 'false', description: 'Show Copy TeX and Show/Hide TeX source buttons in block mode.' },
      { name: 'max-length', type: 'number', default: '10000', description: 'Maximum characters parsed before reporting an error.' },
      { name: 'labels', type: 'Partial<FormulaViewerLabels>', description: 'Property only. Translations for controls, errors, and announcements.' },
      { name: 'um-copy', type: 'CustomEvent<{ formula: string }>', description: 'Emitted after the formula was copied. Framework adapters: onCopy.' },
    ],
    example: `import '@umstack/web'

// <um-formula-viewer formula="x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}" show-copy-button></um-formula-viewer>`,
  },
  {
    name: 'ExpandableText',
    slug: 'expandable-text',
    category: 'Data Display',
    description: 'Long plain text behind a "Show more" button, limited by lines or characters. Find-in-page still finds all of it.',
    status: 'stable',
    props: [
      { name: 'text', type: 'string', description: 'Untrusted plain text. All of it is in the page, also when it is closed.' },
      { name: 'lines', type: 'number', default: '3', description: 'Number of visible lines when closed.' },
      { name: 'max-chars', type: 'number', description: 'Limit in characters instead of lines. The cut is at the end of a word. Framework adapters: maxChars.' },
      { name: 'expanded / default-expanded', type: 'boolean', default: 'false', description: 'Controlled or initial expanded state.' },
      { name: 'label', type: 'string', description: 'Optional context appended to the toggle button accessible name.' },
      { name: 'labels', type: 'Partial<ExpandableTextLabels>', description: 'Property only. Custom Show more / Show less button texts.' },
      { name: 'um-expanded-change', type: 'CustomEvent<{ expanded: boolean }>', description: 'Emitted when toggled. Framework adapters: onExpandedChange.' },
    ],
    example: `import '@umstack/web'

// <um-expandable-text lines="2" text="Long announcement text..."></um-expandable-text>`,
  },
  {
    name: 'EventCalendar',
    slug: 'event-calendar',
    category: 'Data Display',
    description: 'Month, week, and day event calendar with overlapping lanes, all-day tracks, overnight splits, DST-aware grids, and keyboard, menu, and drag rescheduling.',
    status: 'stable',
    props: [
      { name: 'events', type: 'ScheduleEvent[]', description: 'Events with id, title, ISO start/end, optional allDay, color, location, and locked flags.' },
      { name: 'view / default-view', type: "'month' | 'week' | 'day'", default: "'week'", description: 'Active calendar view. Framework adapters: view / defaultView.' },
      { name: 'date / default-date', type: 'string', description: 'Anchor ISO date (YYYY-MM-DD). Framework adapters: date / defaultDate.' },
      { name: 'first-day-of-week / locale / time-zone', type: 'DayOfWeek / string', description: 'Controls week start, formatting locale, and IANA time zone for DST grids.' },
      { name: 'start-hour / end-hour / step-minutes', type: 'number', default: '0 / 24 / 30', description: 'Visible hour window, which grows for events outside it, and rescheduling step in minutes.' },
      { name: 'show-week-numbers', type: 'boolean', default: 'false', description: 'Shows ISO 8601 week numbers. Framework adapters: showWeekNumbers.' },
      { name: 'read-only', type: 'boolean', default: 'false', description: 'Hides move handles and rescheduling menus. Framework adapters: readOnly.' },
      { name: 'labels', type: 'Partial<EventCalendarLabels>', description: 'Localized strings for toolbar buttons, menu actions, and announcements.' },
      { name: 'um-event-move', type: 'CustomEvent<EventCalendarMoveEvent>', description: 'Requested reschedule from drag, keyboard, or menu. Leave events as they are to refuse it, or call detail.waitUntil(promise) to answer later. Framework adapters: onEventMove, which can return the promise.' },
    ],
    example: `import '@umstack/web'

// <um-event-calendar label="Faculty calendar" default-view="week" default-date="2026-09-15"></um-event-calendar>`,
  },
  {
    name: 'Timetable',
    slug: 'timetable',
    category: 'Data Display',
    description: 'Lesson timetable grid by days, lesson numbers, and rooms with room filtering, conflict detection, and keyboard, menu, and drag moves.',
    status: 'stable',
    props: [
      { name: 'days / periods / entries', type: 'TimetableDay[] / TimetablePeriod[] / TimetableEntry[]', description: 'Column days, numbered lesson rows with time ranges, and scheduled lessons.' },
      { name: 'room / default-room', type: 'string', description: 'Selected room filter; empty string shows all rooms. Framework adapters: room / defaultRoom.' },
      { name: 'hide-room-filter', type: 'boolean', default: 'false', description: 'Hides the native room filter select. Framework adapters: hideRoomFilter.' },
      { name: 'week / default-week / hide-week-filter', type: "'' | 'odd' | 'even'", description: 'Week filter, shown when an entry has a week. Framework adapters: week / defaultWeek / hideWeekFilter / onWeekChange.' },
      { name: 'layout', type: "'auto' | 'table' | 'list'", default: "'auto'", description: 'A table, or a list by day where the table does not fit.' },
      { name: 'today', type: 'string', description: 'The id of the day that is marked as today.' },
      { name: 'read-only', type: 'boolean', default: 'false', description: 'Hides move handles and action menus. Framework adapters: readOnly.' },
      { name: 'labels', type: 'Partial<TimetableLabels>', description: 'Localized strings for headers, filters, conflict badges, and announcements.' },
      { name: 'um-entry-move', type: 'CustomEvent<TimetableMoveEvent>', description: 'Requested cell change from drag, keyboard, or menu. Framework adapters: onEntryMove.' },
    ],
    example: `import '@umstack/web'

// <um-timetable label="Group CS-21 timetable"></um-timetable>`,
  },
  {
    name: 'AgendaList',
    slug: 'agenda-list',
    category: 'Data Display',
    description: 'Chronological agenda list grouped by day with all-day events first, overnight continuation notices, keyboard navigation, and optional day-shift actions.',
    status: 'stable',
    props: [
      { name: 'events', type: 'ScheduleEvent[]', description: 'Schedule events grouped chronologically by calendar day.' },
      { name: 'start-date / end-date / show-empty-days', type: 'string / boolean', description: 'Optional visible date window and toggle to render days with no events.' },
      { name: 'today / locale / time-zone', type: 'string', description: 'Reference date for the Today badge, formatting locale, and IANA time zone.' },
      { name: 'heading-level', type: 'number', default: '3', description: 'ARIA heading level for day headers (2 to 6). Framework adapters: headingLevel.' },
      { name: 'read-only', type: 'boolean', default: 'false', description: 'Hides day-shift action buttons. Framework adapters: readOnly.' },
      { name: 'um-event-move', type: 'CustomEvent<AgendaListMoveEvent>', description: 'Dispatched when shifting an event to the previous or next day. Framework adapters: onEventMove.' },
    ],
    example: `import '@umstack/web'

// <um-agenda-list label="Upcoming agenda" today="2026-09-15"></um-agenda-list>`,
  },
  {
    name: 'GanttChart',
    slug: 'gantt-chart',
    category: 'Data Display',
    description: 'Project and course Gantt chart with date bars, milestones, progress, dependency links, conflict warnings, and keyboard, menu, and drag date adjustments.',
    status: 'stable',
    props: [
      { name: 'tasks / links', type: 'GanttTask[] / GanttLink[]', description: 'Tasks with start/end ISO dates, progress, milestone flag, and dependency links.' },
      { name: 'scale / default-scale', type: "'day' | 'week' | 'month'", default: "'day'", description: 'Timeline granularity. Framework adapters: scale / defaultScale.' },
      { name: 'today / locale / first-day-of-week', type: 'string / DayOfWeek', description: 'Today marker line date, formatting locale, and week start.' },
      { name: 'read-only', type: 'boolean', default: 'false', description: 'Hides keyboard handles, resize edges, and date menus. Framework adapters: readOnly.' },
      { name: 'labels', type: 'Partial<GanttChartLabels>', description: 'Localized strings for columns, scales, dependency notices, and announcements.' },
      { name: 'um-task-change', type: 'CustomEvent<GanttTaskChangeEvent>', description: 'Requested start/end update from drag, keyboard, or menu. Framework adapters: onTaskChange.' },
    ],
    example: `import '@umstack/web'

// <um-gantt-chart label="Course launch plan" today="2026-09-08"></um-gantt-chart>`,
  },
  {
    name: 'ResourcePlanner',
    slug: 'resource-planner',
    category: 'Data Display',
    description: 'Room and people resource planner with one row per resource, day and week timelines, double-booking conflict lanes, and keyboard, menu, and drag reassignment.',
    status: 'stable',
    props: [
      { name: 'resources / allocations', type: 'PlannerResource[] / ResourceAllocation[]', description: 'Resource rows (rooms, people, equipment) and scheduled allocations assigned by resourceId.' },
      { name: 'view / default-view', type: "'day' | 'week'", default: "'day'", description: 'Timeline mode. Framework adapters: view / defaultView.' },
      { name: 'date / default-date', type: 'string', description: 'Anchor ISO date (YYYY-MM-DD). Framework adapters: date / defaultDate.' },
      { name: 'group / default-group', type: 'string', description: 'Selected resource group filter. Framework adapters: group / defaultGroup.' },
      { name: 'read-only', type: 'boolean', default: 'false', description: 'Hides move handles and reassignment menus. Framework adapters: readOnly.' },
      { name: 'um-allocation-move', type: 'CustomEvent<ResourceAllocationMoveEvent>', description: 'Requested resource or time change from drag, keyboard, or menu. Framework adapters: onAllocationMove.' },
    ],
    example: `import '@umstack/web'

// <um-resource-planner label="Room and faculty planner" default-view="day" default-date="2026-09-15"></um-resource-planner>`,
  },

  // ── Feedback ─────────────────────────────────────────────
  {
    name: 'Alert',
    slug: 'alert',
    category: 'Feedback',
    description: 'Contextual message for success, warning, error, or info.',
    status: 'stable',
    props: [
      { name: 'variant', type: "'solid' | 'bordered' | 'flat' | 'faded'", default: "'solid'", description: 'Visual style variant.' },
      { name: 'color', type: "'default' | 'primary' | 'secondary' | 'success' | 'warning' | 'danger'", default: "'default'", description: 'Semantic color.' },
      { name: 'radius', type: "'none' | 'sm' | 'md' | 'lg' | 'full'", default: "'lg'", description: 'Border radius scale.' },
      { name: 'title', type: 'string', description: 'Alert heading.' },
      { name: 'dismissible', type: 'boolean', default: 'false', description: 'Shows close button.' },
      { name: 'um-dismiss', type: 'CustomEvent', description: 'Dispatched after dismissal completes.' },
    ],
    example: `import '@umstack/web'

// <um-alert variant="flat" color="warning" title="Unsaved draft" dismissible>
//   Save your changes before leaving this page.
// </um-alert>`,
  },
  {
    name: 'Toast',
    slug: 'toast',
    category: 'Feedback',
    description: 'Temporary notification popup with auto-dismiss.',
    status: 'stable',
    props: [
      { name: 'ToastRegion: placement', type: "'top-right' | 'top-left' | 'top-center' | 'bottom-right' | 'bottom-left' | 'bottom-center'", default: "'bottom-right'", description: 'Viewport corner or edge where toasts stack.' },
      { name: 'ToastRegion: label', type: 'string', default: "'Notifications'", description: 'Accessible name for the toast region.' },
      { name: 'title / description', type: 'string', description: 'Toast heading and supporting message.' },
      { name: 'color / variant', type: "SemanticColor / 'solid' | 'bordered' | 'flat' | 'faded'", default: "'default' / 'flat'", description: 'Semantic color and surface style.' },
      { name: 'closeable', type: 'boolean', default: 'false', description: 'Show a dismiss button on the toast.' },
      { name: 'duration', type: 'number', default: '5000', description: 'Auto-dismiss delay in milliseconds; 0 keeps the toast open.' },
      { name: 'um-dismiss', type: "CustomEvent<{ reason: 'close' | 'timeout' }>", description: 'Cancelable dismissal notification.' },
    ],
    example: `import '@umstack/web'

// <um-toast-region placement="bottom-right" label="Course notifications">
//   <um-toast title="Course saved" description="Draft updated." color="success" closeable duration="5000"></um-toast>
// </um-toast-region>`,
  },
  {
    name: 'Progress',
    slug: 'progress',
    category: 'Feedback',
    description: 'Determinate or indeterminate progress indicator.',
    status: 'stable',
    props: [
      { name: 'value / min / max', type: 'number', default: '0 / 0 / 100', description: 'Current progress value and numeric range.' },
      { name: 'label / value-label / show-value-label', type: 'string / string / boolean', description: 'Visible and accessible task label, custom value text, and percentage display.' },
      { name: 'color', type: "'default' | 'primary' | 'secondary' | 'success' | 'warning' | 'danger'", default: "'primary'", description: 'Semantic color.' },
      { name: 'size / radius', type: "'sm' | 'md' | 'lg' / Radius", default: "'md' / 'full'", description: 'Track thickness and corner radius.' },
      { name: 'striped / indeterminate / disable-animation', type: 'boolean', default: 'false', description: 'Striped fill, unknown total state, or disable motion.' },
    ],
    example: `import '@umstack/web'

// <um-progress label="Importing courses" value="65" color="primary" show-value-label></um-progress>`,
  },
  {
    name: 'Spinner',
    slug: 'spinner',
    category: 'Feedback',
    description: 'Loading spinner with size and color options.',
    status: 'stable',
    props: [
      { name: 'variant', type: "'default' | 'gradient' | 'spinner' | 'simple' | 'wave' | 'dots'", default: "'default'", description: 'Spinner animation style.' },
      { name: 'color', type: "'default' | 'primary' | 'secondary' | 'success' | 'warning' | 'danger'", default: "'primary'", description: 'Semantic color.' },
      { name: 'size', type: "'sm' | 'md' | 'lg'", default: "'md'", description: 'Spinner size.' },
      { name: 'label', type: 'string', default: "'Loading'", description: 'Visible label and accessible name for role="status".' },
      { name: 'disable-animation', type: 'boolean', default: 'false', description: 'Disable spinner animation.' },
    ],
    example: `import '@umstack/web'

// <um-spinner color="primary" label="Loading courses"></um-spinner>`,
  },
  {
    name: 'ProgressCircle',
    slug: 'progress-circle',
    category: 'Feedback',
    description: 'Circular progress indicator with customizable value and color.',
    status: 'stable',
    props: [
      { name: 'value / min / max', type: 'number', default: '0 / 0 / 100', description: 'Current progress value and numeric range.' },
      { name: 'stroke-width', type: 'number', default: '3', description: 'SVG ring stroke width.' },
      { name: 'label', type: 'string', default: "'Progress'", description: 'Accessible name for the native progress element.' },
      { name: 'color', type: "'default' | 'primary' | 'secondary' | 'success' | 'warning' | 'danger'", default: "'primary'", description: 'Semantic color.' },
      { name: 'size', type: "'sm' | 'md' | 'lg'", default: "'md'", description: 'Ring diameter scale.' },
      { name: 'indeterminate / disable-animation', type: 'boolean', default: 'false', description: 'Unknown total state or disable transitions.' },
    ],
    example: `import '@umstack/web'

// <um-progress-circle label="Indexing files" value="72" color="success">72%</um-progress-circle>`,
  },
  {
    name: 'Skeleton',
    slug: 'skeleton',
    category: 'Feedback',
    description: 'Content placeholder with shimmer animation.',
    status: 'stable',
    props: [
      { name: 'loaded', type: 'boolean', default: 'false', description: 'Reveal wrapped content once loading completes. Framework adapters: isLoaded.' },
      { name: 'radius', type: "'none' | 'sm' | 'md' | 'lg' | 'full'", description: 'Placeholder corner radius.' },
      { name: 'disable-animation', type: 'boolean', default: 'false', description: 'Disable shimmer motion.' },
    ],
    example: `import '@umstack/web'

// <um-skeleton radius="md"><p>12 courses available.</p></um-skeleton>`,
  },
  {
    name: 'Banner',
    slug: 'banner',
    category: 'Feedback',
    description: 'Full-width static announcement or status bar with optional actions and dismissal.',
    status: 'stable',
    props: [
      { name: 'label / aria-label / aria-labelledby', type: 'string', default: "'Announcement'", description: 'Accessible name for the banner region landmark.' },
      { name: 'color', type: "'default' | 'primary' | 'secondary' | 'success' | 'warning' | 'danger'", default: "'default'", description: 'Semantic color.' },
      { name: 'dismissible', type: 'boolean', default: 'false', description: 'Show a native close button that hides the banner once.' },
      { name: 'close-label', type: 'string', default: "'Dismiss'", description: 'Accessible label for the close button. Framework adapters: closeLabel.' },
      { name: 'slot="actions"', type: 'content', description: 'Optional action controls rendered beside the banner message.' },
      { name: 'um-dismiss', type: 'CustomEvent', description: 'Cancelable event dispatched once before hiding. Framework adapters: onDismiss.' },
    ],
    example: `import '@umstack/web'

// <um-banner label="Maintenance" color="warning" dismissible close-label="Hide notice">
//   Scheduled maintenance tonight at 23:00 UTC.
//   <um-button slot="actions" size="sm" variant="bordered">Status</um-button>
// </um-banner>`,
  },
  {
    name: 'EmptyState',
    slug: 'empty-state',
    category: 'Feedback',
    description: 'UMSystem empty collection message with framed and unframed layouts and optional actions. Available in all seven adapters; use the framework selector below.',
    status: 'stable',
    props: [
      { name: 'title / description', type: 'string', description: 'Heading and associated supporting text. Remix title also accepts JSX.' },
      { name: 'size', type: "'default' | 'compact'", default: "'default'", description: 'Icon, text, and spacing scale.' },
      { name: 'variant', type: "'framed' | 'unframed'", default: "'framed'", description: 'Dashed card frame or an open empty content area.' },
      { name: 'heading-level', type: '1 | 2 | 3 | 4 | 5 | 6', default: '3', description: 'Semantic heading level. Remix: headingLevel.' },
      { name: 'shadow', type: 'Shadow', description: 'Frame shadow.' },
      { name: 'illustration', type: "'empty-box' | 'no-results' | 'no-data' | 'no-messages' | 'offline' | 'error' | 'no-access' | 'empty-folder'", description: 'Built-in theme-colored SVG illustration rendered when no custom icon slot is provided.' },
      { name: 'disable-animation', type: 'boolean', default: 'false', description: 'Disable the entry animation. Reduced motion preferences are also respected. Remix: disableAnimation.' },
      { name: 'slot="icon" / "title" / "description" / "action"', type: 'content', description: 'Decorative icon, rich text, and interactive next action. Text slots override attributes. Remix: icon / title / description / action.' },
    ],
    example: `import '@umstack/web'

// <um-empty-state title="No courses yet" description="Create your first course.">
//   <um-button slot="action" color="primary" variant="flat">Create course</um-button>
// </um-empty-state>`,
  },

  // ── Navigation ───────────────────────────────────────────
  {
    name: 'Tabs',
    slug: 'tabs',
    category: 'Navigation',
    description: 'Tabbed navigation with content panels.',
    status: 'stable',
    props: [
      { name: 'selected-key / default-selected-key', type: 'string', description: 'Controlled selection or initial uncontrolled key. Remix: selectedKey / defaultSelectedKey.' },
      { name: 'keyboard-activation', type: "'automatic' | 'manual'", default: "'automatic'", description: 'Web/Remix: manual mode moves focus with arrows and activates with Enter or Space. Remix: keyboardActivation.' },
      { name: 'selection-change', type: 'CustomEvent<{ key: string }>', description: 'Web selection request. Remix: onSelectionChange(key); controlled owners must accept the new key.' },
      { name: 'TabList: vertical / aria-label', type: 'boolean / string', description: 'Choose vertical arrow navigation and name the tab list. Remix: vertical / ariaLabel.' },
      { name: 'Tab: tab-id / disabled', type: 'string / boolean', description: 'Stable panel key and unavailable state. Remix: id / disabled. Horizontal arrow navigation respects RTL.' },
    ],
    example: `import '@umstack/web'

// <um-tabs default-selected-key="summary">
//   <um-tab-list aria-label="Course sections">
//     <um-tab tab-id="summary">Summary</um-tab>
//     <um-tab tab-id="schedule">Schedule</um-tab>
//   </um-tab-list>
//   <um-tab-panel tab-id="summary">Course overview.</um-tab-panel>
//   <um-tab-panel tab-id="schedule">Sessions and deadlines.</um-tab-panel>
// </um-tabs>`,
  },
  {
    name: 'Accordion',
    slug: 'accordion',
    category: 'Navigation',
    description: 'Native expandable sections with progressive open/close motion, reduced-motion support, and an animation opt-out.',
    status: 'stable',
    props: [
      { name: 'selection-mode', type: "'single' | 'multiple'", default: "'multiple'", description: 'Web/Remix group expansion policy. Remix: selectionMode.' },
      { name: 'selected-keys / default-selected-keys', type: 'JSON string[]', description: 'Web/Remix controlled or initial expanded keys. Web properties and Remix props: selectedKeys / defaultSelectedKeys.' },
      { name: 'disabled-keys', type: 'JSON string[]', description: 'Prevent activation of keyed items. Web property and Remix prop: disabledKeys.' },
      { name: 'disallow-empty-selection', type: 'boolean', default: 'false', description: 'Keep the final expanded item open during user interaction. Remix: disallowEmptySelection.' },
      { name: 'selection-change', type: 'CustomEvent<{ keys: string[] }>', description: 'Web group expansion request; Remix: onSelectionChange(keys). Controlled owners accept by updating selectedKeys.' },
      { name: 'AccordionItem: item-key', type: 'string', description: 'Stable group identity. Remix: itemKey.' },
      { name: 'AccordionItem.open / defaultOpen', type: 'boolean', description: 'Remix controlled expansion or initial uncontrolled expansion.' },
      { name: 'AccordionItem.onOpenChange', type: '(open: boolean) => void', description: 'Remix expansion request from pointer or keyboard activation. Controlled owners accept changes by updating open.' },
      { name: 'AccordionItem.disabled', type: 'boolean', default: 'false', description: 'Prevent expansion requests and exclude the trigger from arrow-key navigation.' },
    ],
    example: `import '@umstack/web'

// <um-accordion>
//   <um-accordion-item title="Course dates" default-open>Starts September 8.</um-accordion-item>
//   <um-accordion-item title="Assessment">Final project due December 4.</um-accordion-item>
// </um-accordion>`,
  },
  {
    name: 'Breadcrumb',
    slug: 'breadcrumb',
    category: 'Navigation',
    description: 'Hierarchical navigation path indicator.',
    status: 'stable',
    props: [
      { name: 'size', type: "'sm' | 'md' | 'lg'", default: "'md'", description: 'Breadcrumb text size.' },
      { name: 'color', type: "'default' | 'primary' | 'secondary' | 'success' | 'warning' | 'danger'", description: 'Semantic link color.' },
      { name: 'radius', type: "'none' | 'sm' | 'md' | 'lg' | 'full'", description: 'Corner radius for bordered breadcrumb styles.' },
      { name: 'underline', type: "'always' | 'hover' | 'active' | 'focus'", description: 'Link underline behavior.' },
      { name: 'disabled', type: 'boolean', default: 'false', description: 'Visually disable the breadcrumb trail.' },
      { name: 'max-items / items-before-collapse / items-after-collapse', type: 'number', description: 'Collapse long paths into an interactive overflow menu of real links. Framework adapters: maxItems / itemsBeforeCollapse / itemsAfterCollapse.' },
      { name: 'BreadcrumbItem: href / current / separator / disabled', type: 'string / boolean / string / boolean', description: 'Link destination, aria-current="page" marker, custom separator text, and item disabled state.' },
    ],
    example: `import '@umstack/web'

// <um-breadcrumbs>
//   <um-breadcrumb-item href="/courses">Courses</um-breadcrumb-item>
//   <um-breadcrumb-item current>Linear Algebra</um-breadcrumb-item>
// </um-breadcrumbs>`,
  },
  {
    name: 'Navbar',
    slug: 'navbar',
    category: 'Navigation',
    description: 'Top navigation bar with brand, content, and responsive menu.',
    status: 'stable',
    props: [
      { name: 'position', type: "'static' | 'sticky'", description: 'Header positioning mode.' },
      { name: 'max-width', type: "'sm' | 'md' | 'lg' | 'xl' | '2xl' | 'full'", default: "'lg'", description: 'Maximum width of the inner navbar container.' },
      { name: 'bordered / blurred', type: 'boolean', default: 'false', description: 'Add a bottom border or translucent backdrop blur.' },
      { name: 'NavbarContent: justify', type: "'start' | 'center' | 'end'", description: 'Alignment of a navbar content group.' },
      { name: 'NavbarItem: active', type: 'boolean', default: 'false', description: 'Highlight the active navigation item.' },
      { name: 'NavbarMenuToggle / NavbarMenu: is-open', type: 'boolean', default: 'false', description: 'Open state synchronized within the same navbar; Escape closes and returns focus.' },
    ],
    example: `import '@umstack/web'

// <um-navbar bordered>
//   <um-navbar-brand><a href="/">Course portal</a></um-navbar-brand>
//   <um-navbar-content justify="end">
//     <um-navbar-item active><a href="/courses" aria-current="page">Courses</a></um-navbar-item>
//     <um-navbar-menu-toggle></um-navbar-menu-toggle>
//   </um-navbar-content>
//   <um-navbar-menu><a href="/reports" role="menuitem">Reports</a></um-navbar-menu>
// </um-navbar>`,
  },
  {
    name: 'Link',
    slug: 'link',
    category: 'Navigation',
    description: 'Styled anchor link with color, underline, and external support.',
    status: 'stable',
    props: [
      { name: 'href', type: 'string', description: 'Native anchor destination. Omitted while disabled.' },
      { name: 'color', type: "'primary' | 'secondary' | 'success' | 'warning' | 'danger' | 'foreground'", default: "'primary'", description: 'Link color.' },
      { name: 'size', type: "'sm' | 'md' | 'lg'", default: "'md'", description: 'Link text size.' },
      { name: 'underline', type: "'none' | 'always' | 'hover' | 'active' | 'focus'", default: "'none'", description: 'Underline behavior.' },
      { name: 'block / disabled / disable-animation', type: 'boolean', default: 'false', description: 'Padded block hover surface, disabled state, or motion opt-out.' },
      { name: 'external / show-anchor-icon', type: 'boolean', default: 'false / true', description: 'Open in a new tab with rel="noreferrer" and optional external-link icon.' },
      ...remixNavigationProps,
      { name: 'prefetch', type: "'intent' | 'viewport'", description: 'Remix: opt-in frame prefetching when the host application runs the Remix navigation runtime.' },
    ],
    example: `import '@umstack/web'

// <um-link href="/courses" underline="hover">Browse courses</um-link>
// <um-link href="https://example.com" external>Documentation</um-link>`,
  },
  {
    name: 'Menu',
    slug: 'menu',
    category: 'Navigation',
    description: 'Keyboard-accessible actions, radio choices, and checkbox choices with named sections.',
    status: 'stable',
    props: [...collectionProps,
      { name: 'close-on-select', type: 'boolean', default: 'true', description: 'Request close after activation. Web: close-on-select="false" keeps selection menus open. Remix: closeOnSelect.' },
      { name: 'um-close', type: "CustomEvent<{ reason: 'select' | 'escape' | 'tab' }>", description: 'The overlay owner handles dismissal and restoring focus. Remix: onClose(reason).' },
    ],
    example: `import '@umstack/web'

// <um-menu label="File actions">
//   <um-menu-item value="new">New file</um-menu-item>
//   <um-menu-item value="delete" danger>Delete</um-menu-item>
// </um-menu>`,
  },
  {
    name: 'Pagination',
    slug: 'pagination',
    category: 'Navigation',
    description: 'Page navigation with keyboard controls, ellipsis jumps, and compact mode.',
    status: 'stable',
    props: [
      { name: 'total', type: 'number', default: '1', description: 'Total pages (at least one).' },
      { name: 'page', type: 'number', default: '1', description: 'Current page, clamped to the available pages.' },
      { name: 'siblings', type: 'number', default: '1', description: 'Pages shown beside the current page.' },
      { name: 'boundaries', type: 'number', default: '1', description: 'Pages always shown at each boundary.' },
      { name: 'show-controls', type: 'boolean', default: 'false', description: 'Show previous and next buttons.' },
      { name: 'compact', type: 'boolean', default: 'false', description: 'Show only controls and the page count.' },
      { name: 'loop', type: 'boolean', default: 'false', description: 'Wrap at the first and last page.' },
      { name: 'disabled', type: 'boolean', default: 'false', description: 'Disable page changes.' },
      { name: 'um-change', type: 'CustomEvent<{ page: number }>', description: 'Emitted once for each user page change.' },
      { name: 'defaultPage', type: 'number', default: '1', description: 'Framework adapters: initial uncontrolled page, read once.' },
      { name: 'onPageChange / @page-change', type: '(page: number) => void', description: 'Framework callback, Vue event, or Angular pageChange output. Controlled owners decide whether to accept the request. Vue also supports v-model:page.' },
      { name: 'dotsJump', type: 'number', default: '5', description: 'Page count for ellipsis jumps, clamped at the boundaries. Web: dots-jump.' },
      { name: 'size / color / radius', type: 'Size / SemanticColor / Radius', description: 'Shared sizes, semantic colors, and radii.' },
      { name: 'getItemAriaLabel', type: '(value, destination) => string', description: 'Localize every page, control, and ellipsis label. Web callback property; framework prop.' },
      { name: 'classNames', type: '{ base?, item?, previous?, next?, summary? }', description: 'Remix/Vue/Svelte/Solid: classes for navigation, native buttons, and compact summary.' },
      { name: 'item / summary', type: 'Vue scoped slots / Svelte snippets', description: 'Customize button content or the compact live summary. Remix/Solid: renderItem / renderSummary. Native button behavior remains in the adapter.' },
    ],
    example: `import '@umstack/web'

// <um-pagination label="Course results" total="12" page="3" show-controls></um-pagination>`,
  },
  {
    name: 'Stepper',
    slug: 'stepper',
    category: 'Navigation',
    description: 'UMSystem wizard navigation with current, completed, and error states and progress animations. Available in all seven adapters; use the framework selector below.',
    status: 'stable',
    props: [
      { name: 'active-step / default-active-step', type: 'string', description: 'Current step value or initial uncontrolled selection. Remix: activeStep / defaultActiveStep.' },
      { name: 'label', type: 'string', description: 'Accessible name for the step navigation.' },
      { name: 'orientation', type: "'horizontal' | 'vertical'", default: "'horizontal'", description: 'Step and connector layout.' },
      { name: 'disabled / error / disable-animation', type: 'boolean', default: 'false', description: 'Prevent step changes, mark the current step invalid, or disable progress animations. Remix: disableAnimation.' },
      { name: 'item: value / title / description', type: 'string', description: 'Stable step identity and visible text. Remix StepperItem title and description also accept JSX.' },
      { name: 'item: completed / error / error-message / disabled', type: 'boolean / string', description: 'Override completion, show validation feedback, or prevent selecting the step. Remix: errorMessage.' },
      { name: 'item: panel-id', type: 'string', description: 'Associate the step button with its content panel through aria-controls. Remix: panelId.' },
      { name: 'item: aria-label', type: 'string', description: 'Override the generated accessible step name. Remix: ariaLabel.' },
      { name: 'item: slot="icon" / "title" / "description" / "error-message"', type: 'content', description: 'Decorative icon and rich step text. Text slots override attributes. Remix: icon / title / description / errorMessage.' },
      { name: 'um-change', type: 'CustomEvent<{ activeStep: string }>', description: 'User step selection request. Remix: onActiveStepChange(value). Controlled owners decide whether to accept it.' },
    ],
    example: `import '@umstack/web'

// <um-stepper label="Course setup" default-active-step="details">
//   <um-stepper-item value="details" title="Course details"></um-stepper-item>
//   <um-stepper-item value="students" title="Students"></um-stepper-item>
//   <um-stepper-item value="review" title="Review"></um-stepper-item>
// </um-stepper>`,
  },
  {
    name: 'NavLink',
    slug: 'nav-link',
    category: 'Navigation',
    description: 'UMSystem sidebar link with an explicit active state, primary indicator, and hover animations. Available in all seven adapters; use the framework selector below.',
    status: 'stable',
    props: [
      ...remixNavigationProps,
      { name: 'prefetch', type: "'intent' | 'viewport'", description: 'Remix: opt-in prefetching; omitted for disabled links.' },
      { name: 'href', type: 'string', description: 'Native anchor destination. Routing and active matching remain with the application.' },
      { name: 'active', type: 'boolean', default: 'false', description: 'Apply the primary active surface and aria-current="page".' },
      { name: 'disabled', type: 'boolean', default: 'false', description: 'Prevent navigation and remove the link from keyboard tab order.' },
      { name: 'size', type: 'Size', default: "'md'", description: 'Navigation link spacing and type scale.' },
      { name: 'aria-label / title', type: 'string', description: 'Override the accessible name or provide a native title. Remix: ariaLabel / title.' },
      { name: 'disable-animation', type: 'boolean', default: 'false', description: 'Disable hover and press transforms. Reduced motion preferences are also respected. Remix: disableAnimation.' },
      { name: 'slot="icon" / "start" / "end" / default', type: 'content', description: 'Decorative icon, supplementary content, and rich link label. Remix: icon / startContent / endContent / children.' },
      { name: 'click / onClick', type: 'MouseEvent / (event: MouseEvent) => void', description: 'Native click event for application navigation or explicitly accepting an active page change.' },
    ],
    example: `import '@umstack/web'

// <nav aria-label="Course sections">
//   <um-nav-link href="/courses" active>Courses</um-nav-link>
//   <um-nav-link href="/students">Students</um-nav-link>
// </nav>`,
  },
  {
    name: 'SidebarNav',
    slug: 'sidebar-nav',
    category: 'Navigation',
    description: 'Vertical sidebar navigation with nested groups.',
    status: 'stable',
    props: [
      { name: 'label / aria-label / aria-labelledby', type: 'string', default: "'Navigation'", description: 'Accessible name for the navigation landmark.' },
      { name: 'collapsible / collapsed / default-collapsed', type: 'boolean', default: 'false', description: 'Fold the sidebar into an icon rail with a collapse toggle button. Framework adapters: collapsible / collapsed / defaultCollapsed / onCollapsedChange.' },
      { name: 'SidebarNavGroup: title', type: 'string', description: 'Visible disclosure summary label for the group.' },
      { name: 'SidebarNavGroup: default-open', type: 'boolean', default: 'false', description: 'Initial open state of the native <details> group. Framework adapters: defaultOpen.' },
    ],
    example: `import '@umstack/web'

// <um-sidebar-nav label="Course sections">
//   <um-sidebar-nav-group title="Curriculum" default-open>
//     <um-nav-link href="/courses" active>Courses</um-nav-link>
//     <um-nav-link href="/modules">Modules</um-nav-link>
//   </um-sidebar-nav-group>
// </um-sidebar-nav>`,
  },
  {
    name: 'AppFrame',
    slug: 'app-frame',
    category: 'Navigation',
    description: 'Shared application shell combining a top header, foldable sidebar, main content region, mobile drawer, and phone bottom navigation.',
    status: 'stable',
    props: [
      { name: 'collapsible / sidebar-collapsed / default-sidebar-collapsed', type: 'boolean', default: 'false', description: 'Collapse the desktop sidebar to its icon rail. Framework adapters: collapsible / sidebarCollapsed / defaultSidebarCollapsed / onSidebarCollapsedChange.' },
      { name: 'mobile-menu-open / default-mobile-menu-open', type: 'boolean', default: 'false', description: 'Open the mobile slide-over menu; Escape closes it and restores focus. Framework adapters: mobileMenuOpen / defaultMobileMenuOpen / onMobileMenuOpenChange.' },
      { name: 'skip-link / main-id', type: 'boolean / string', default: 'true / "um-app-main"', description: 'Built-in skip-to-content link and main landmark target id. Framework adapters: skipLink / mainId.' },
      { name: 'slots: header / sidebar / aside / bottom / default', type: 'content', description: 'Top bar, desktop sidebar, optional aside, bottom phone bar, and main content. Framework adapters accept named slots or props.' },
    ],
    example: `import '@umstack/web'

// <um-app-frame collapsible>
//   <div slot="header">Course Portal</div>
//   <div slot="sidebar"><um-sidebar-nav label="Sections"></um-sidebar-nav></div>
//   <p>Workspace content</p>
// </um-app-frame>`,
  },
  {
    name: 'BottomNav',
    slug: 'bottom-nav',
    category: 'Navigation',
    description: 'Bottom tab bar for phones with real anchor links, badges, safe-area padding, and RTL arrow navigation.',
    status: 'stable',
    props: [
      { name: 'items', type: 'BottomNavItem[]', description: 'Destinations with value, label, optional href, icon path, badge, and disabled state.' },
      { name: 'value / default-value', type: 'string', description: 'Active tab value marked with aria-current="page". Framework adapters: value / defaultValue.' },
      { name: 'position', type: "'fixed' | 'sticky' | 'static'", default: "'fixed'", description: 'Bar positioning mode.' },
      { name: 'label', type: 'string', default: "'Primary navigation'", description: 'Accessible name for the bottom navigation landmark.' },
      { name: 'um-select / onSelect', type: '(value, item, event) => void', description: 'Emitted when a destination is selected.' },
    ],
    example: `import '@umstack/web'

// <um-bottom-nav position="static" default-value="courses"></um-bottom-nav>`,
  },
  {
    name: 'TabBar',
    slug: 'tab-bar',
    category: 'Navigation',
    description: 'Dynamic tab strip that moves overflowing tabs into a More menu and supports closing, adding, pinning, and moving tabs with the keyboard, by dragging, or with two buttons.',
    status: 'stable',
    props: [
      { name: 'items', type: 'TabBarItem[]', description: 'Tab entries with value, label, optional href, closable, pinned, badge, disabled, and panelId (the id of the panel, for aria-controls).' },
      { name: 'value / default-value', type: 'string', description: 'Selected tab value. Framework adapters: value / defaultValue / onSelect.' },
      { name: 'closable / addable / reorderable / max-visible', type: 'boolean / boolean / boolean / number', default: 'false / false / false', description: 'Let tabs close, show the add-tab button, let tabs move, or cap the visible tabs before the rest go into More. The current tab always stays visible.' },
      { name: 'labels', type: 'Partial<TabBarLabels>', description: 'Localized labels for the More button, the close, move and add actions, and screen-reader announcements.' },
      { name: 'onClose / onAdd / onReorder', type: 'callbacks / um-close / um-add / um-reorder', description: 'Tab lifecycle notifications owned by the application.' },
    ],
    example: `import '@umstack/web'

// <um-tab-bar label="Course tabs" addable reorderable default-value="overview"></um-tab-bar>`,
  },
  {
    name: 'TableOfContents',
    slug: 'table-of-contents',
    category: 'Navigation',
    description: 'Page contents list with real anchor links that highlights the currently visible section.',
    status: 'stable',
    props: [
      { name: 'items', type: 'TocItem[]', description: 'Ordered section entries with id, label, and heading level.' },
      { name: 'active-id / default-active-id', type: 'string', description: 'Currently active section id marked with aria-current="location". Framework adapters: activeId / defaultActiveId.' },
      { name: 'title / label', type: 'string', description: 'Visible heading above the list and accessible navigation landmark name.' },
      { name: 'offset', type: 'number', default: '96', description: 'Top viewport offset in pixels used when resolving the active section during scroll.' },
      { name: 'um-active-change / onActiveChange', type: '(id: string) => void', description: 'Notifies when the active section changes.' },
    ],
    example: `import '@umstack/web'

// <um-table-of-contents title="On this page" default-active-id="overview"></um-table-of-contents>`,
  },
  {
    name: 'PageHeader',
    slug: 'page-header',
    category: 'Navigation',
    description: 'Page header combining title, description, breadcrumbs, primary actions, and real-link section tabs.',
    status: 'stable',
    props: [
      { name: 'title / subtitle', type: 'string', description: 'Main page heading and supporting subtitle.' },
      { name: 'breadcrumbs', type: 'PageHeaderBreadcrumb[]', description: 'Optional breadcrumb path entries rendered above the title.' },
      { name: 'tabs', type: 'PageHeaderTab[]', description: 'Optional horizontal navigation tabs rendered as real links when href is provided.' },
      { name: 'active-tab / default-active-tab', type: 'string', description: 'Selected section tab value. Framework adapters: activeTab / defaultActiveTab / onTabSelect.' },
      { name: 'slots: actions / badge', type: 'content', description: 'Optional status badge and action controls aligned to the end.' },
    ],
    example: `import '@umstack/web'

// <um-page-header title="Algorithms" subtitle="Fall 2026 syllabus"></um-page-header>`,
  },
  {
    name: 'AccountSwitcher',
    slug: 'account-switcher',
    category: 'Navigation',
    description: 'Organization and account switcher with grouped entries, search filtering, real links, and custom footer actions.',
    status: 'stable',
    props: [
      { name: 'items', type: 'AccountSwitcherItem[]', description: 'Organizations and accounts with value, name, subtitle, group, badge, avatar, and optional href.' },
      { name: 'actions', type: 'AccountSwitcherAction[]', description: 'Footer actions such as creating an organization or managing account settings.' },
      { name: 'value / default-value', type: 'string', description: 'Currently selected organization or account value. Framework adapters: value / defaultValue.' },
      { name: 'searchable', type: 'boolean', description: 'Show the search filter input; enabled automatically for larger lists when omitted.' },
      { name: 'onSelect / onAction', type: 'callbacks / um-select / um-action', description: 'Fired when switching workspaces or triggering a footer action.' },
    ],
    example: `import '@umstack/web'

// <um-account-switcher default-value="knu" searchable></um-account-switcher>`,
  },
  {
    name: 'NavigationProgress',
    slug: 'navigation-progress',
    category: 'Navigation',
    description: 'Top loading indicator bar during page transitions with automatic Navigation API tracking and manual progress control.',
    status: 'stable',
    props: [
      { name: 'use-navigation-api', type: 'boolean', default: 'true', description: 'Automatically subscribe to browser Navigation API navigate, navigatesuccess, and navigateerror events. Framework adapters: useNavigationApi.' },
      { name: 'active / value', type: 'boolean / number', description: 'Manual loading state or explicit percentage from 0 to 100.' },
      { name: 'delay', type: 'number', default: '120', description: 'Milliseconds to wait before showing the bar so instant navigations do not flash.' },
      { name: 'position / color', type: "'fixed' | 'sticky' | 'static' / SemanticColor", default: "'fixed' / 'primary'", description: 'Bar placement and semantic fill color.' },
    ],
    example: `import '@umstack/web'

// <um-navigation-progress position="fixed" color="primary"></um-navigation-progress>`,
  },
  {
    name: 'MegaMenu',
    slug: 'mega-menu',
    category: 'Navigation',
    description: 'Wide multi-column site navigation menu keeping direct top-level links real and supporting featured cards, RTL arrows, and Escape focus return.',
    status: 'stable',
    props: [
      { name: 'items', type: 'MegaMenuItem[]', description: 'Top-level direct links or panel triggers with columns, optional featured card, and footer links.' },
      { name: 'open-value / default-open-value', type: 'string | null', description: 'Currently open panel value. Framework adapters: openValue / defaultOpenValue / onOpenValueChange.' },
      { name: 'label', type: 'string', default: "'Main navigation'", description: 'Accessible name for the site navigation landmark.' },
    ],
    example: `import '@umstack/web'

// <um-mega-menu label="University navigation"></um-mega-menu>`,
  },
  {
    name: 'HelpPanel',
    slug: 'help-panel',
    category: 'Navigation',
    description: 'Context-aware help panel whose articles, links, and shortcuts update automatically with the current page key, with cross-topic search.',
    status: 'stable',
    props: [
      { name: 'contexts', type: 'HelpPanelContext[]', description: 'Page help definitions matched by exact path, wildcard prefix, or fallback rule.' },
      { name: 'page-key', type: 'string', description: 'Current page route or key used to select the active help context. Framework adapters: pageKey.' },
      { name: 'open / default-open', type: 'boolean', default: 'true', description: 'Panel visibility state; Escape and the close button request closing. Framework adapters: open / defaultOpen / onOpenChange.' },
      { name: 'mode', type: "'inline' | 'docked'", default: "'inline'", description: 'Inline side panel or docked overlay layout.' },
    ],
    example: `import '@umstack/web'

// <um-help-panel page-key="/courses/algorithms" default-open="true"></um-help-panel>`,
  },

  // ── Overlay ──────────────────────────────────────────────
  {
    name: 'Modal',
    slug: 'modal',
    category: 'Overlay',
    description: 'Native modal dialog with controlled state, accessible labels, dismissal policies, and focus restoration.',
    status: 'stable',
    props: [
      ...dialogLifecycleProps,
      { name: 'size', type: "'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl' | '3xl' | '4xl' | '5xl' | 'full'", default: "'md'", description: 'Dialog max-width.' },
      { name: 'backdrop', type: "'transparent' | 'opaque' | 'blur'", default: "'opaque'", description: 'Backdrop style.' },
      { name: 'dismissable', type: 'boolean', default: 'true', description: 'Allow closing by clicking backdrop.' },
      { name: 'movable', type: 'boolean', default: 'false', description: 'Lets people drag the dialog by its header, or move it with the button in the header: arrow keys, Home, or single clicks.' },
      { name: 'moveLabel / move-label', type: 'string', default: "'Move window'", description: 'Name of the button that moves the dialog.' },
      { name: 'fullScreenOnMobile / full-screen-on-mobile', type: 'boolean', default: 'false', description: 'Expand the modal to full viewport height and width on narrow mobile viewports.' },
      { name: 'nonModal / non-modal', type: 'boolean', default: 'false', description: 'Open without a blocking backdrop so the page behind stays interactive.' },
      { name: 'queue', type: 'boolean | OverlayQueue', default: 'false', description: 'Queue modal dialogs through the shared overlay queue so two dialogs never open at once.' },
    ],
    example: `import '@umstack/web'

// <um-modal size="md" backdrop="opaque">
//   <um-modal-header>Title</um-modal-header>
//   <um-modal-body>Content</um-modal-body>
//   <um-modal-footer>Actions</um-modal-footer>
// </um-modal>`,
  },
  {
    name: 'Drawer',
    slug: 'drawer',
    category: 'Overlay',
    description: 'Modal panel that slides in from a screen edge.',
    status: 'stable',
    props: [
      ...dialogLifecycleProps,
      { name: 'placement', type: "'left' | 'right' | 'top' | 'bottom'", default: "'right'", description: 'Drawer edge.' },
      { name: 'nonModal / non-modal', type: 'boolean', default: 'false', description: 'Non-blocking side panel: opens without inerting or scrolling-locking the page behind.' },
      { name: 'queue', type: 'boolean | OverlayQueue', default: 'false', description: 'Queue modal drawers through the shared overlay queue.' },
      { name: 'dismissable / keyboardDismissDisabled', type: 'boolean', description: 'Current backdrop and Escape policy; both are enabled by default.' },
    ],
    example: `import '@umstack/web'

// <um-drawer placement="right" size="md">
//   <um-drawer-header>Course filters</um-drawer-header>
//   <um-drawer-body>Filter options.</um-drawer-body>
//   <um-drawer-footer><um-button data-dialog-close="done">Done</um-button></um-drawer-footer>
// </um-drawer>`,
  },
  {
    name: 'AlertDialog',
    slug: 'alert-dialog',
    category: 'Overlay',
    description: 'A modal confirmation with explicit actions and configurable dismissal.',
    status: 'stable',
    props: [
      ...dialogLifecycleProps,
      { name: 'dismissable / keyboardDismissDisabled', type: 'boolean', description: 'Web and Remix require opt-in for backdrop and Escape dismissal. Framework defaults vary.' },
    ],
    example: `import '@umstack/web'

// <um-alert-dialog initial-focus="#keep-draft">
//   <um-alert-dialog-header>
//     <um-alert-dialog-icon>!</um-alert-dialog-icon>
//     <um-alert-dialog-heading>Delete draft?</um-alert-dialog-heading>
//   </um-alert-dialog-header>
//   <um-alert-dialog-body>This action cannot be undone.</um-alert-dialog-body>
//   <um-alert-dialog-footer>
//     <um-button id="keep-draft" data-dialog-close="cancel">Keep draft</um-button>
//     <um-button color="danger" data-dialog-close="delete">Delete</um-button>
//   </um-alert-dialog-footer>
// </um-alert-dialog>`,
  },
  {
    name: 'CommandPalette',
    slug: 'command-palette',
    category: 'Overlay',
    description: 'Searchable list of application commands in a dialog, with sections, shortcut hints, and async results.',
    status: 'stable',
    props: [
      { name: 'items', type: 'CommandItem[]', description: 'Commands with value, label, optional children (nested pages), pageTitle, section, description, keywords, shortcut, icon (24×24 SVG path data) and disabled. Web accepts a JSON attribute or the property.' },
      { name: 'showRecent / show-recent', type: 'boolean', default: 'false', description: 'Show a Recent section above commands when the search query is empty.' },
      { name: 'allowFavorites / allow-favorites', type: 'boolean', default: 'false', description: 'Allow pinning favourite commands into a Favourites section.' },
      { name: 'maxRecent / max-recent', type: 'number', default: '5', description: 'Maximum number of recent commands remembered.' },
      { name: 'storageKey / storage-key', type: 'string', description: 'Keeps recent and favourite commands in localStorage between visits.' },
      { name: 'open / defaultOpen', type: 'boolean', description: 'Controlled or initial visibility. Web uses the open attribute, showModal() and close().' },
      { name: 'hotkey', type: 'string', description: 'Shortcut that opens and closes the palette, such as mod+k. Nothing is bound when omitted.' },
      { name: 'filter', type: 'false | (item, query) => boolean', description: 'Replace the built-in matching, or pass false when the items already answer the query. Web: filter="false" or the property.' },
      { name: 'loading', type: 'boolean', default: 'false', description: 'Show progress and announce the loading text.' },
      { name: 'closeOnSelect / keep-open', type: 'boolean', default: 'true', description: 'Close before running a command. Web uses keep-open to stay open.' },
      { name: 'defaultQuery / default-query', type: 'string', default: "''", description: 'Search text each time the palette opens.' },
      { name: 'locale', type: 'string', description: 'Locale for letter case. Defaults to the browser language.' },
      { name: 'label / placeholder / emptyContent / loadingContent / closeLabel / formatResults', type: 'string / (count) => string', description: 'Texts shown or announced by the palette. Web attributes use kebab-case.' },
      { name: 'onAction / um-action', type: '(value, item) => void / CustomEvent', description: 'Runs after the palette closed and restored focus.' },
      { name: 'onOpenChange / um-open-change', type: '(open) => void / CustomEvent', description: 'Open or close request. Controlled owners decide; the Web event supports preventDefault().' },
      { name: 'onQueryChange / um-query-change', type: '(query) => void / CustomEvent', description: 'Search text changes, for loading results from a server.' },
    ],
    example: `import '@umstack/web'

// <um-command-palette id="commands" hotkey="mod+k" label="Course commands"
//   items='[{"value":"new","label":"New course","section":"Create"}]'></um-command-palette>
// commands.addEventListener('um-action', event => run(event.detail.value))`,
  },
  {
    name: 'ProductTour',
    slug: 'product-tour',
    category: 'Overlay',
    description: 'Guided tour with steps attached to page elements. The page behind stays usable.',
    status: 'stable',
    props: [
      { name: 'steps', type: 'TourStep[]', description: 'Steps with target, title and optional content and placement. A target is a selector, an element or a function. Web accepts a JSON attribute with selectors, or the property.' },
      { name: 'open', type: 'boolean', default: 'false', description: 'Owned by the application, so nothing starts on load. Web has start(), close() and the open property, but no open attribute.' },
      { name: 'version', type: 'string', description: 'Returned unchanged when the tour ends. Store it to decide whether to offer the tour again.' },
      { name: 'previousLabel / nextLabel / doneLabel / skipLabel', type: 'string', default: 'Back / Next / Done / Skip tour', description: 'Button texts. Web attributes use kebab-case.' },
      { name: 'formatProgress', type: '(current, total) => string', default: 'Step 1 of 3', description: 'Progress text, counted over the steps whose element is visible. Web: property only.' },
      { name: 'disableAnimation / disable-animation', type: 'boolean', default: 'false', description: 'Scroll and appear without motion. Reduced motion does this automatically.' },
      { name: 'onStepChange / um-step-change', type: '(index, step) => void / CustomEvent', description: 'Runs for every step shown, including the first.' },
      { name: 'onEnd / um-end', type: '({ reason, version, index }) => void / CustomEvent', description: 'Runs once after closing with the reason: completed, skipped, escape, missing or programmatic. Do not mark missing as seen.' },
      { name: 'onOpenChange / um-open-change', type: '(open) => void / CustomEvent', description: 'Request to close. The application decides; the Web event supports preventDefault().' },
    ],
    example: `import '@umstack/web'

// <um-product-tour id="tour" version="2026-12"
//   steps='[{"target":"#search","title":"Find a course","content":"Search by name or teacher."}]'></um-product-tour>
// helpButton.addEventListener('click', () => tour.start())
// tour.addEventListener('um-end', ({ detail }) => {
//   if (detail.reason !== 'missing') localStorage.setItem('courses-tour', detail.version)
// })`,
  },
  {
    name: 'FeatureHint',
    slug: 'feature-hint',
    category: 'Overlay',
    description: 'One small hint about a page element. It never moves focus or scrolls the page.',
    status: 'stable',
    props: [
      { name: 'target', type: 'string | Element | () => Element | null', description: 'Selector, element or function. The first visible match is used, and the hint closes when there is none.' },
      { name: 'title / heading, content', type: 'string', description: 'Texts of the hint. Web uses heading, because title is a native tooltip.' },
      { name: 'placement', type: "'top' | 'bottom' | 'left' | 'right'", default: "'bottom'", description: 'Preferred side. Left and right swap in right-to-left layouts, and another side is used when there is no room.' },
      { name: 'open', type: 'boolean', default: 'false', description: 'Owned by the application, so no hint appears on load. Web has show(), close() and the open property, but no open attribute.' },
      { name: 'version', type: 'string', description: 'Returned unchanged when the hint ends. Store it to show each hint once.' },
      { name: 'closeLabel / close-label', type: 'string', default: 'Got it', description: 'Text of the closing button.' },
      { name: 'disableAnimation / disable-animation', type: 'boolean', default: 'false', description: 'Scroll and appear without motion. Reduced motion does this automatically.' },
      { name: 'onEnd / um-end', type: '({ reason, version, index }) => void / CustomEvent', description: 'Runs once after closing. The button gives completed, Escape gives escape, and a missing element gives missing.' },
      { name: 'onOpenChange / um-open-change', type: '(open) => void / CustomEvent', description: 'Request to close. The application decides; the Web event supports preventDefault().' },
    ],
    example: `import '@umstack/web'

// <button id="export">Export grades</button>
// <um-feature-hint id="hint" target="#export" version="export-1"
//   heading="New: export to Excel" content="Download all grades in one file."></um-feature-hint>
// if (localStorage.getItem('export-hint') !== 'export-1') hint.show()
// hint.addEventListener('um-end', ({ detail }) => {
//   if (detail.reason !== 'missing') localStorage.setItem('export-hint', detail.version)
// })`,
  },
  {
    name: 'Popover',
    slug: 'popover',
    category: 'Overlay',
    description: 'Floating content panel anchored to a trigger.',
    status: 'stable',
    props: [
      { name: 'open', type: 'boolean', default: 'false', description: 'Presence switches the popover to controlled mode (popover="manual").' },
      { name: 'placement', type: "'top' | 'bottom' | 'left' | 'right'", default: "'bottom'", description: 'Preferred anchor side for the popup.' },
      { name: 'show-arrow', type: 'boolean', default: 'false', description: 'Render a decorative directional arrow.' },
      { name: 'role', type: 'string', default: "'dialog'", description: 'ARIA role on the popup and matching aria-haspopup on the trigger.' },
      { name: 'disable-animation', type: 'boolean', default: 'false', description: 'Disable enter and exit transitions.' },
      { name: 'slot="trigger"', type: 'content', description: 'Trigger element; defaults to the first child element when omitted.' },
      { name: 'um-open-change', type: 'CustomEvent<{ open: boolean }>', description: 'Dispatched when the popover opens, closes, or requests dismissal.' },
    ],
    example: `import '@umstack/web'

// <um-popover placement="bottom" show-arrow>
//   <um-button slot="trigger" variant="bordered">Course details</um-button>
//   <p>Enrollment closes on Friday.</p>
// </um-popover>`,
  },
  {
    name: 'Tooltip',
    slug: 'tooltip',
    category: 'Overlay',
    description: 'Contextual text popup on hover or focus.',
    status: 'stable',
    props: [
      { name: 'content', type: 'string', description: 'Brief noninteractive tooltip text.' },
      { name: 'placement', type: 'TooltipPlacement', default: "'top'", description: 'Anchor placement such as top, bottom-start, left, or right-end.' },
      { name: 'color', type: "'default' | 'foreground' | 'primary' | 'secondary' | 'success' | 'warning' | 'danger'", default: "'default'", description: 'Tooltip surface color.' },
      { name: 'radius', type: "'none' | 'sm' | 'md' | 'lg' | 'full'", default: "'sm'", description: 'Tooltip corner radius.' },
      { name: 'delay / close-delay', type: 'number', default: '0 / 0', description: 'Hover/focus open and close delays in milliseconds.' },
      { name: 'show-arrow / is-disabled / disable-animation', type: 'boolean', default: 'false', description: 'Display an arrow, suppress the tooltip, or disable transitions.' },
    ],
    example: `import '@umstack/web'

// <um-tooltip content="Downloads a CSV file" placement="top" show-arrow>
//   <um-button variant="bordered">Export roster</um-button>
// </um-tooltip>`,
  },
  {
    name: 'HoverCard',
    slug: 'hover-card',
    category: 'Overlay',
    description: 'Card with a preview that opens when the pointer or the keyboard focus rests on a link.',
    status: 'stable',
    props: [
      { name: 'children / content', type: 'slot content', description: 'The link, and what the card shows. A finger follows the link, so the card holds only extras.' },
      { name: 'open / defaultOpen', type: 'boolean', description: 'Controlled or initial state.' },
      { name: 'placement', type: 'HoverCardPlacement', default: "'bottom'", description: 'Side of the link. The card flips when there is no room.' },
      { name: 'openDelay / closeDelay', type: 'number', default: '500 / 250', description: 'Milliseconds before the card opens and closes.' },
      { name: 'label', type: 'string', description: 'Accessible name of the card.' },
      { name: 'onOpenChange', type: '(open: boolean) => void', description: 'The card opened or closed (Web: um-open-change).' },
    ],
    example: `import { HoverCard } from '@umstack/react/hover-card'

<HoverCard label="About Olena Kovalenko" content={<TeacherSummary id="olena" />}>
  <a href="/teachers/olena">Olena Kovalenko</a>
</HoverCard>`,
  },
  {
    name: 'ContextMenu',
    slug: 'context-menu',
    category: 'Overlay',
    description: 'Menu for a right click, a long press of a finger, or Shift+F10 on an area, with submenus and check marks.',
    status: 'stable',
    props: [
      { name: 'children', type: 'slot content', description: 'The area, for example a whole table. One menu serves all its rows.' },
      { name: 'items', type: 'readonly ContextMenuItem[]', description: 'A unique key and a label, and optionally icon, shortcut, checked, danger, disabled, separator, and items of a submenu. Web: also a JSON attribute.' },
      { name: 'label', type: 'string', description: 'Accessible name of the menu.' },
      { name: 'disabled', type: 'boolean', default: 'false', description: 'Leave the menu of the browser in place.' },
      { name: 'onAction', type: '({ key, target }) => void', description: 'The chosen item and the element that was pressed. Find the row with target.closest() (Web: um-action).' },
      { name: 'onOpenChange', type: '(open: boolean) => void', description: 'The menu opened or closed (Web: um-open-change).' },
    ],
    example: `import { ContextMenu } from '@umstack/react/context-menu'

<ContextMenu
  label="Actions with the file"
  items={[
    { key: 'open', label: 'Open' },
    { key: 'delete', label: 'Delete', danger: true, separator: true },
  ]}
  onAction={({ key, target }) => run(key, target.closest('tr')?.id)}
>
  <FileTable />
</ContextMenu>`,
  },
  {
    name: 'Menubar',
    slug: 'menubar',
    category: 'Navigation',
    description: 'Row of menus for the commands of an editor or another tool, with submenus, check marks, and shortcuts.',
    status: 'stable',
    props: [
      { name: 'items', type: 'readonly MenubarItem[]', description: 'The menus: a key, a label, optionally disabled, and items in the format of ContextMenu. Keys of the items are unique in the whole bar. Web: also a JSON attribute.' },
      { name: 'label', type: 'string', description: 'Accessible name of the bar.' },
      { name: 'onAction', type: '(key: string) => void', description: 'Key of the chosen item (Web: um-action with { key }).' },
      { name: 'onOpenChange', type: '(open: boolean) => void', description: 'A menu opened, or the last one closed (Web: um-open-change).' },
    ],
    example: `import { Menubar } from '@umstack/react/menubar'

<Menubar
  label="Document"
  items={[
    { key: 'file', label: 'File', items: [{ key: 'new', label: 'New' }, { key: 'print', label: 'Print' }] },
    { key: 'view', label: 'View', items: [{ key: 'outline', label: 'Outline', checked: isOutlineOpen }] },
  ]}
  onAction={run}
/>`,
  },
  {
    name: 'Dropdown',
    slug: 'dropdown',
    category: 'Overlay',
    description: 'Dropdown menu triggered by a button click.',
    status: 'stable',
    props: [
      { name: 'open', type: 'boolean', default: 'false', description: 'Presence switches the menu to controlled mode.' },
      { name: 'placement', type: "'top' | 'bottom' | 'left' | 'right'", description: 'Preferred anchor side for the menu.' },
      { name: 'disable-animation', type: 'boolean', default: 'false', description: 'Disable menu transitions.' },
      { name: 'slot="trigger"', type: 'content', description: 'Trigger element; non-item children form the trigger when omitted.' },
      { name: 'DropdownItem: active / disabled / danger', type: 'boolean', default: 'false', description: 'Menu item visual state and native disabled behavior.' },
      { name: 'um-open-change', type: 'CustomEvent<{ open: boolean }>', description: 'Dispatched when the menu opens, closes, or requests dismissal.' },
    ],
    example: `import '@umstack/web'

// <um-dropdown>
//   <um-button slot="trigger" variant="bordered">Course actions</um-button>
//   <um-dropdown-item>View syllabus</um-dropdown-item>
//   <um-dropdown-item danger>Archive course</um-dropdown-item>
// </um-dropdown>`,
  },
  {
    name: 'NotificationCenter',
    slug: 'notification-center',
    category: 'Overlay',
    description: 'Notification centre popover with unread badge, All/Unread filter tabs, groups, and mark-all-as-read.',
    status: 'stable',
    props: [
      { name: 'items', type: 'NotificationItem[]', description: 'Notifications with id, title, optional description, timestamp, group, read, tone, and safe href.' },
      { name: 'open / defaultOpen', type: 'boolean', default: 'false', description: 'Controlled or initial popover visibility.' },
      { name: 'dismissible', type: 'boolean', default: 'false', description: 'Show per-item dismiss buttons.' },
      { name: 'onMarkRead / onMarkAllRead / onDismiss', type: 'callbacks', description: 'Handlers for reading, marking all read, and dismissing items.' },
    ],
    example: `import { NotificationCenter } from '@umstack/react'

<NotificationCenter items={items} dismissible onMarkAllRead={markAll} />`,
  },
  {
    name: 'SelectionBar',
    slug: 'selection-bar',
    category: 'Overlay',
    description: 'Contextual floating or sticky action bar for selected table or list rows.',
    status: 'stable',
    props: [
      { name: 'count / total', type: 'number', description: 'Selected item count (visible when > 0) and optional total for Select all.' },
      { name: 'actions', type: 'SelectionBarAction[]', description: 'Action buttons rendered inside a toolbar region.' },
      { name: 'placement', type: "'bottom' | 'top' | 'inline'", default: "'bottom'", description: 'Floating bottom/top bar or inline sticky placement.' },
      { name: 'onAction / onClear / onSelectAll', type: 'callbacks', description: 'Run a bulk action, clear selection (also via Escape), or select all rows.' },
    ],
    example: `import { SelectionBar } from '@umstack/react'

<SelectionBar count={selected.length} total={rows.length} actions={actions} onClear={clear} />`,
  },
  {
    name: 'UnsavedChangesBar',
    slug: 'unsaved-changes-bar',
    category: 'Overlay',
    description: 'Floating or sticky bar warning about unsaved changes with Save and Discard actions.',
    status: 'stable',
    props: [
      { name: 'dirty', type: 'boolean', default: 'false', description: 'Shows the bar when unsaved changes exist.' },
      { name: 'saving / error', type: 'boolean / string', description: 'Busy state during async save and inline alert error message.' },
      { name: 'placement', type: "'bottom' | 'top' | 'inline'", default: "'bottom'", description: 'Bar placement.' },
      { name: 'onSave / onDiscard', type: 'callbacks', description: 'Save (supports async promises) or discard changes.' },
    ],
    example: `import { UnsavedChangesBar } from '@umstack/react'

<UnsavedChangesBar dirty={isDirty} onSave={saveDraft} onDiscard={resetDraft} />`,
  },
  {
    name: 'ConfirmPopover',
    slug: 'confirm-popover',
    category: 'Overlay',
    description: 'Small "Are you sure?" confirmation bubble anchored next to its trigger button.',
    status: 'stable',
    props: [
      { name: 'title / description', type: 'string', default: "'Are you sure?'", description: 'Confirmation heading and optional explanatory text.' },
      { name: 'confirmLabel / cancelLabel', type: 'string', default: "'Confirm' / 'Cancel'", description: 'Action button labels. Cancel receives initial focus for safety.' },
      { name: 'color / placement / showArrow', type: 'SemanticColor / PopoverPlacement / boolean', default: "'danger' / 'top' / true", description: 'Confirm button color, anchor side, and arrow.' },
      { name: 'onConfirm / onCancel', type: 'callbacks', description: 'Called on confirm (supports async promises) or cancel/Escape.' },
    ],
    example: `import { ConfirmPopover } from '@umstack/react'

<ConfirmPopover title="Delete draft?" onConfirm={removeDraft}>
  <button type="button">Delete</button>
</ConfirmPopover>`,
  },
  {
    name: 'SwipeActions',
    slug: 'swipe-actions',
    category: 'Overlay',
    description: 'Row swipe actions with the exact same actions automatically exposed in an accessible menu.',
    status: 'stable',
    props: [
      { name: 'leadingActions / trailingActions', type: 'SwipeActionItem[]', description: 'Actions revealed on inline-start or inline-end swipe (RTL-aware) and mirrored in the menu.' },
      { name: 'menuLabel', type: 'string', default: "'More actions'", description: 'Accessible label for the overflow menu trigger button.' },
      { name: 'threshold', type: 'number', default: '56', description: 'Swipe distance in pixels required to snap open.' },
      { name: 'onAction', type: '(id, action) => void', description: 'Fired when an action is invoked via swipe or menu.' },
    ],
    example: `import { SwipeActions } from '@umstack/react'

<SwipeActions leadingActions={[{ id: 'pin', label: 'Pin' }]} trailingActions={[{ id: 'delete', label: 'Delete', destructive: true }]} onAction={run}>
  <span>Row item</span>
</SwipeActions>`,
  },
  {
    name: 'PullToRefresh',
    slug: 'pull-to-refresh',
    category: 'Overlay',
    description: 'Pull-down-to-refresh container with threshold indicator, live announcements, and keyboard refresh button.',
    status: 'stable',
    props: [
      { name: 'threshold', type: 'number', default: '64', description: 'Pull distance in pixels needed to trigger refresh.' },
      { name: 'refreshing / showRefreshButton', type: 'boolean', default: 'false', description: 'Controlled refreshing state and always-visible keyboard button option.' },
      { name: 'pullLabel / releaseLabel / refreshingLabel / completeLabel', type: 'string', description: 'Localized state labels and screen-reader announcements.' },
      { name: 'onRefresh', type: '() => void | Promise<void>', description: 'Async or sync refresh handler.' },
    ],
    example: `import { PullToRefresh } from '@umstack/react'

<PullToRefresh onRefresh={reloadFeed}>
  <div>Feed items</div>
</PullToRefresh>`,
  },
  {
    name: 'ShortcutSheet',
    slug: 'shortcut-sheet',
    category: 'Overlay',
    description: 'Searchable keyboard shortcuts reference sheet opened with "?".',
    status: 'stable',
    props: [
      { name: 'groups', type: 'ShortcutGroup[]', description: 'Categorized keyboard shortcuts rendered with platform-aware key labels.' },
      { name: 'hotkey', type: 'string | false', default: "'?'", description: 'Global shortcut that toggles the sheet outside text inputs.' },
      { name: 'searchable / open / defaultOpen / queue', type: 'boolean | OverlayQueue', description: 'Filter input toggle, visibility control, and optional dialog queue.' },
    ],
    example: `import { ShortcutSheet } from '@umstack/react'

<ShortcutSheet groups={[{ title: 'Navigation', items: [{ keys: 'mod+k', label: 'Command palette' }] }]} />`,
  },
  {
    name: 'ConnectionBar',
    slug: 'connection-bar',
    category: 'Overlay',
    description: 'Offline alert bar with retry and auto-dismissing "Back online" status bar.',
    status: 'stable',
    props: [
      { name: 'status', type: "'online' | 'offline' | 'reconnecting'", description: 'Set the state yourself. Without it the bar follows the browser.' },
      { name: 'onlineDuration', type: 'number', default: '3000', description: 'Milliseconds to display "Back online" before auto-hiding (0 keeps it open).' },
      { name: 'checkConnection / offlineDelay', type: '() => boolean | Promise<boolean> / number', default: '- / 1000', description: 'Asks your server whether it answers, and how long a break must last before the bar appears.' },
      { name: 'placement', type: "'top' | 'bottom' | 'inline'", default: "'top'", description: 'Bar placement.' },
      { name: 'onRetry / onStatusChange', type: 'callbacks', description: 'Retry action when offline and status transition callback.' },
    ],
    example: `import { ConnectionBar } from '@umstack/react'

<ConnectionBar onRetry={reconnect} />`,
  },
  {
    name: 'SessionWarning',
    slug: 'session-warning',
    category: 'Overlay',
    description: 'High-priority alert dialog with wall-clock countdown, progress bar, and Stay signed in / Sign out actions.',
    status: 'stable',
    props: [
      { name: 'open / remainingSeconds / totalSeconds', type: 'boolean / number', description: 'Visibility and countdown window in seconds.' },
      { name: 'extending / queue', type: 'boolean | OverlayQueue', description: 'Busy state during session refresh and optional overlay queue.' },
      { name: 'onExtend / onSignOut / onExpire', type: 'callbacks', description: 'Extend session, sign out immediately, or handle expiry at 00:00.' },
    ],
    example: `import { SessionWarning } from '@umstack/react'

<SessionWarning open={expiring} remainingSeconds={60} onExtend={keepAlive} onSignOut={logout} onExpire={logout} />`,
  },
  {
    name: 'CookieConsent',
    slug: 'cookie-consent',
    category: 'Overlay',
    description: 'Cookie choice window with equal-weight Accept all and Reject all buttons plus category switches.',
    status: 'stable',
    props: [
      { name: 'open / defaultOpen / modal / placement', type: 'boolean / string', default: "modal: false, placement: 'bottom'", description: 'Visibility, modal vs non-blocking window, and bottom/center placement.' },
      { name: 'categories / value / storageKey', type: 'CookieCategory[] / Record<string, boolean> / string', description: 'Cookie categories (essential required), controlled values, and optional localStorage key.' },
      { name: 'onSave', type: '(preferences, choice) => void', description: 'Called with the chosen categories and the choice ("accept-all", "reject-all", or "custom").' },
    ],
    example: `import { CookieConsent } from '@umstack/react'

<CookieConsent storageKey="um-cookies" onSave={(prefs, choice) => saveConsent(prefs, choice)} />`,
  },

  // ── Hooks ────────────────────────────────────────────────
  {
    name: 'Hooks',
    slug: 'hooks',
    category: 'Hooks',
    description: 'Shared interaction and browser hooks built on @umstack/core primitives: disclosure, copy, debounce, hotkey, interact outside, element size, announcer, media queries, row selection, roving focus, focus trap, scroll lock, visual viewport, long press, swipe, drag, page file drop, clipboard image paste, and closing animation presence.',
    status: 'stable',
    props: [
      { name: 'useDisclosure / injectDisclosure', type: '({ defaultOpen?, onOpenChange? }) => { isOpen, open, close, toggle, setOpen }', default: 'defaultOpen: false', description: 'Manage open/closed state with explicit helpers.' },
      { name: 'useCopy / injectCopy', type: '(text, { resetDelay?, disabled?, onCopy?, onCopyError? }) => { state, copy }', default: 'CopyController (2000 ms)', description: 'Copy text to the clipboard with idle, pending, copied, and error states.' },
      { name: 'useDebouncedValue / injectDebouncedValue', type: '(value, delay) => debouncedValue', default: 'Debouncer', description: 'Publish only the latest value after updates pause for the delay.' },
      { name: 'useHotkey / injectHotkey', type: '(hotkey, listener, options?) => void', default: 'bindHotkey', description: 'Bind keyboard shortcuts like mod+k with non-Latin physical-key fallback.' },
      { name: 'useInteractOutside / injectInteractOutside', type: '(targets, listener, { disabled? }) => void', default: 'observeInteractOutside', description: 'Detect completed pointer presses outside target elements without firing on scroll.' },
      { name: 'useElementSize / injectElementSize', type: '(target) => { width, height }', default: 'observeElementSize (0x0)', description: 'Observe an element border-box size with ResizeObserver.' },
      { name: 'useAnnouncer / injectAnnouncer', type: '({ minInterval, assertiveMinInterval }?) => { announce(message, politeness?, { immediate }?) }', default: 'Announcer (polite)', description: 'Announce screen-reader status messages, relocating into open modal dialogs.' },
      { name: 'useMediaQuery / useReducedMotion', type: '(query, fallback?) => boolean', default: 'createMediaQuery', description: 'Track CSS media queries and prefers-reduced-motion safely during SSR.' },
      { name: 'useUnsavedChanges / injectUnsavedChanges', type: '({ message?, confirm?, interceptLinks? }) => { dirty, setDirty, confirmLeave, guardNavigation }', default: 'UnsavedChangesController', description: 'Warn before page close or in-app navigation when a form has unsaved text.' },
      { name: 'useFormDraft / injectFormDraft', type: '({ key, scope?, version?, maxAgeMs?, includeFields?, excludePatterns? }) => { hasDraft, draft, save, saveForm, restore, discard, clear }', default: 'FormDraftController (7 days)', description: 'Keep an unsent form for a limited time, without passwords, card data, hidden fields or files.' },
      { name: 'useAsyncAction / injectAsyncAction', type: '(action, options?) => { status, busy, data, error, run, cancel, reset, signal }', default: 'AsyncActionController', description: 'Run an async action once at a time, ignoring double clicks and late answers.' },
      { name: 'useDelayedLoading / injectDelayedLoading', type: '(loading, { delayMs?, minDurationMs? }) => boolean', default: 'DelayedLoadingController (200/400 ms)', description: 'Show a spinner only after a short delay and keep it visible for a minimum duration.' },
      { name: 'useUndoRedo / injectUndoRedo', type: '(initial, { limit?, groupWindowMs? }) => { value, canUndo, canRedo, set, undo, redo }', default: 'UndoRedoController (100 / 500 ms)', description: 'Manage undo/redo history with a stack limit and grouping of quick changes.' },
      { name: 'useTableUrlState / injectTableUrlState', type: '(schema?) => { sort, filters, page, pageSize, toggleSort, setFilter, setPage, syncFromLocation }', default: 'TableUrlStateController', description: 'Keep table sort, filters, and page in the address, and ignore wrong values in it.' },
      { name: 'useNetworkStatus / injectNetworkStatus', type: '(options?) => { online, quality, effectiveType, connectionSupported }', default: 'NetworkStatusController', description: 'Track the connection and its speed. The speed is unknown in browsers that do not report it.' },
      { name: 'useInViewport / injectInViewport', type: '(target?, options?) => { inView, intersectionRatio, supported }', default: 'InViewportController', description: 'Detect whether an element is visible on screen via IntersectionObserver.' },
      { name: 'useScrollPosition / injectScrollPosition', type: '(target?, options?) => { x, y, directionX, directionY, atTop, atBottom }', default: 'ScrollPositionController', description: 'Track scroll coordinates and direction with passive listeners.' },
      { name: 'useFullscreen / injectFullscreen', type: '(target?, options?) => { isFullscreen, supported, enter, exit, toggle }', default: 'FullscreenController', description: 'Enter and leave full screen, and tell when the browser does not support it.' },
      { name: 'usePageVisibility / injectPageVisibility', type: '() => { visible, hidden, state }', default: 'PageVisibilityController', description: 'Track whether the current browser tab is hidden or visible.' },
      { name: 'useIdle / injectIdle', type: '({ timeoutMs?, events? }) => { idle, lastActiveAt, reset, pause, resume }', default: 'IdleController (60000 ms)', description: 'Detect when the person has done nothing for some time.' },
      { name: 'useCountdown / injectCountdown', type: '({ durationMs?, targetTime?, intervalMs? }) => { remainingMs, running, completed, start, pause, resume, reset }', default: 'CountdownController', description: 'Run a wall-clock countdown that stays accurate after computer sleep.' },
      { name: 'useCrossTabState / injectCrossTabState', type: '(key, { defaultValue, persist? }) => { value, transport, set, reset }', default: 'CrossTabStateController', description: 'Share a value between open tabs of the same site.' },
      { name: 'useShare / injectShare', type: '(options?) => { status, nativeSupported, share, reset }', default: 'ShareController', description: 'Open the system share sheet and fall back to clipboard copy where unsupported.' },
      { name: 'usePrintSection / injectPrintSection', type: '(target?, options?) => { printing, supported, print, cancel }', default: 'PrintSectionController', description: 'Print one part of the page.' },
      { name: 'useThrottledCallback / injectThrottledCallback', type: '(fn, { intervalMs?, leading?, trailing? }) => { call, flush, cancel, pending }', default: 'Throttler (100 ms)', description: 'Call a function at most once per interval, without losing the last call.' },
      { name: 'useObjectUrl / injectObjectUrl', type: '(source) => string | null', default: 'ObjectUrlController', description: 'Create and automatically revoke object URLs for file and picture previews.' },
      { name: 'useSpeechSynthesis / injectSpeechSynthesis', type: '({ lang?, voiceURI? }) => { available, status, voices, matchingVoices, selectedVoice, speak, cancel }', default: 'SpeechSynthesisController', description: 'Speak text aloud with language-matched voices and a clear unavailable state.' },
      { name: 'useDictation / injectDictation', type: '({ lang?, onDeviceOnly?, disclosureAcknowledged? }) => { supported, status, processingLocation, requiresDisclosure, transcript, start, stop, acknowledgeDisclosure, revokeDisclosure }', default: 'DictationController', description: 'Turn speech into text. The person must agree before sound goes to a server.' },
      { name: 'useRowSelection / injectRowSelection', type: '(options) => { selectedKeys, selectedCount, selectAllState, isSelected, isDisabled, toggle, toggleAll, selectRange, clear }', default: 'RowSelection', description: 'Multi-row selection with Shift ranges, select-all/indeterminate state, disabled rows, and changing data.' },
      { name: 'useRovingFocus / injectRovingFocus', type: '(target, { orientation?, loop?, columns?, selector? }) => void', default: 'observeRovingFocus', description: 'Move focus with arrow keys inside a single-Tab-stop group, supporting both axes, RTL, and disabled items.' },
      { name: 'useFocusTrap / injectFocusTrap', type: '(target, { active?, initialFocus?, restoreFocus?, onEscape? }) => void', default: 'trapFocus', description: 'Keep Tab focus inside a non-modal area with stacked traps and automatic focus restoration.' },
      { name: 'useScrollLock / injectScrollLock', type: '(locked, { strategy?, reserveScrollbarGap? }) => void', default: 'lockScroll', description: 'Lock page scrolling without layout jump, reference-counted across stacked callers and safe on iOS Safari.' },
      { name: 'useVisualViewport / injectVisualViewport', type: '({ keyboardThreshold? }) => VisualViewportState', default: 'observeVisualViewport', description: 'Track the visible viewport rectangle and on-screen keyboard inset safely across SSR.' },
      { name: 'useLongPress / injectLongPress', type: '(target, { delay?, threshold?, keyboard?, onLongPress }) => { pressing }', default: 'observeLongPress (500 ms)', description: 'Detect a held pointer or key. Moving cancels it, and a completed press does not click.' },
      { name: 'useSwipe / injectSwipe', type: '(target, { axis?, threshold?, onSwipe }) => { swiping, direction }', default: 'observeSwipe (horizontal)', description: 'Detect swipes along one axis while the page keeps scrolling along the other.' },
      { name: 'useDrag / injectDrag', type: '(target, { axis?, threshold?, keyboardStep?, label?, onMove, onEnd }) => DragState', default: 'observeDrag', description: 'Accessible dragging with mouse, touch, and keyboard (Space/Enter + arrows) with live-region announcements.' },
      { name: 'usePageDrop / injectPageDrop', type: '({ accept?, maxSize?, maxFiles?, onDrop, onReject }) => { dragging }', default: 'observePageDrop', description: 'Accept file drops anywhere on a page with type/size validation and visible drop target state.' },
      { name: 'usePasteImage / injectPasteImage', type: '({ accept?, maxSize?, ignoreInputs?, onPaste, onReject }) => void', default: 'observePasteImage', description: 'Extract pasted images from the clipboard while leaving plain-text paste untouched.' },
      { name: 'usePresence / injectPresence', type: '(open, target?, { onExitComplete? }) => { present, state }', default: 'PresenceController', description: 'Keep an element mounted until its closing animation ends, respecting reduced motion and interrupted closes.' },
    ],
    example: `import {
  Announcer,
  CopyController,
  Debouncer,
  PresenceController,
  RowSelection,
  bindHotkey,
  createMediaQuery,
  lockScroll,
  observeDrag,
  observeElementSize,
  observeInteractOutside,
  observeLongPress,
  observePageDrop,
  observePasteImage,
  observeRovingFocus,
  observeSwipe,
  observeVisualViewport,
  reducedMotionQuery,
  trapFocus,
} from '@umstack/core'

const toolbar = document.querySelector('[role="toolbar"]')
const stop = observeRovingFocus(toolbar, { orientation: 'horizontal' })
// Every helper returns its cleanup or has dispose(). Call it when the element goes away.
stop()

// Framework packages expose matching hooks (e.g. useDisclosure, useHotkey, useRowSelection,
// useRovingFocus, useFocusTrap, useDrag, usePresence; Angular uses inject* names).`,
  },
  {
    name: 'NaturalDateInput',
    slug: 'natural-date-input',
    category: 'Forms',
    description: 'Date field that understands natural Ukrainian and English phrases like "завтра", "вчора", "15 січня", and "tomorrow", showing a visible interpretation before it is accepted.',
    status: 'stable',
    props: [
      { name: 'value / defaultValue', type: 'string', description: 'Controlled or initial ISO calendar date (YYYY-MM-DD).' },
      { name: 'locale', type: 'string', description: 'BCP 47 locale tag used to format previews and resolve ambiguous slash dates.' },
      { name: 'referenceDate', type: 'string', description: 'Optional ISO date (YYYY-MM-DD) used as "today" for relative phrases.' },
      { name: 'preferFuture', type: 'boolean', default: 'false', description: 'Resolve yearless dates like "15 січня" to the next upcoming occurrence when already passed.' },
      { name: 'min / max / unavailableDates', type: 'string / string[]', description: 'ISO date bounds and blocked dates that disable acceptance when violated.' },
      { name: 'clearable', type: 'boolean', default: 'false', description: 'Show a button that clears the draft and committed date.' },
      { name: 'labels', type: 'Partial<NaturalDateInputLabels>', description: 'Translated UI texts for the preview, Accept button, clear control, and validation messages.' },
      { name: 'onValueChange / um-value-change', type: '(value: string) => void / CustomEvent', description: 'Called with the canonical ISO date once the user accepts the interpreted date or clears the field.' },
    ],
    example: `<um-natural-date-input
  label="Deadline"
  name="deadline"
  locale="uk-UA"
  placeholder="завтра, 15 січня…"
  clearable
  required
></um-natural-date-input>`,
  },
  {
    name: 'Locale',
    slug: 'locale',
    category: 'Hooks',
    description: 'Sets the language, reading direction and built-in texts of every component inside it.',
    status: 'stable',
    props: [
      { name: 'locale / lang', type: 'string', description: 'Language of the subtree, such as "uk" or "de-AT". The Web element uses the native lang attribute.' },
      { name: 'locales', type: 'LocaleDictionary | LocaleDictionary[]', description: 'Language packs that the application imports from @umstack/core/locales or makes with defineLocale().' },
      { name: 'messages', type: 'PartialLocalizedMessages', description: 'Single texts that replace those of the language pack in the whole subtree.' },
      { name: 'direction / dir', type: "'ltr' | 'rtl'", description: 'Reading direction. By default it comes from the language.' },
      { name: 'wrapper', type: 'boolean', default: 'true', description: 'React, Remix, Vue, Svelte and Solid: renders an element with lang and dir. Turn it off around <html> and set both there.' },
    ],
    example: `<um-locale lang="de" id="app-locale">
  <um-pagination total="8" page="2" show-controls></um-pagination>
  <um-date-input label="Datum" value="2026-03-15"></um-date-input>
</um-locale>

<script type="module">
  import '@umstack/web'

  // A finished language: import { de } from '@umstack/core/locales/de' and set locales = [de].
  document.getElementById('app-locale').messages = {
    'pagination.previous': 'Vorherige Seite',
    'pagination.next': 'Nächste Seite',
  }
</script>`,
  },
  {
    name: 'Language Helpers',
    slug: 'languages',
    category: 'Hooks',
    description: 'Pure Ukrainian and multilingual text utilities in @umstack/core: wrong-keyboard-layout and apostrophe search, Ukrainian sorting, Intl.PluralRules pluralization, contract amount in words, KMU No. 55 transliteration, and long-word pseudo-localization.',
    status: 'stable',
    props: [
      { name: 'convertKeyboardLayout / searchMatches', type: '(text, direction?) => string', description: 'Convert and match queries typed on the wrong English/Ukrainian keyboard layout in both directions.' },
      { name: 'normalizeApostrophes / foldSearchText', type: '(value, replacement?) => string', description: 'Treat apostrophes ’, \', and ʼ as one character in search and text normalization.' },
      { name: 'compareUkrainian / sortUkrainian', type: '(items, getText?, options?) => T[]', description: 'Sort Ukrainian names and lists in official alphabetical order with Ґ, Є, І, and Ї.' },
      { name: 'formatPlural / selectPluralForm', type: '(count, forms, options?) => string', description: 'Format locale-aware plural forms built on Intl.PluralRules (1 файл, 2 файли, 5 файлів).' },
      { name: 'amountInWords', type: '(amount, options?) => string', description: 'Format monetary amounts in Ukrainian or English words for contracts (UAH, USD, EUR) while refusing precision loss.' },
      { name: 'transliterateUkrainian', type: '(text: string) => string', description: 'Official Ukrainian-to-Latin spelling of names under Cabinet of Ministers Resolution No. 55 of 27 January 2010.' },
      { name: 'pseudolocalize / pseudolocalizeMessages', type: '(text, options?) => string', description: 'Generate very long accented pseudo-locale strings to expose broken layouts while preserving placeholders.' },
    ],
    example: `import { convertKeyboardLayout, foldSearchText } from '@umstack/core/search-text'
import { sortUkrainian } from '@umstack/core/ukrainian-sort'
import { formatPlural } from '@umstack/core/plural'
import { amountInWords } from '@umstack/core/amount-in-words'
import { transliterateUkrainian } from '@umstack/core/transliterate'
import { pseudolocalize } from '@umstack/core/pseudo-locale'

convertKeyboardLayout('ghbdsn') // "привіт"
sortUkrainian(['Ярослав', 'Ґалаґан', 'Євген', 'Іван', 'Їжакевич'])
formatPlural(2, { one: 'файл', few: 'файли', many: 'файлів', other: 'файла' }, { locale: 'uk' })
amountInWords('1234.56', { locale: 'uk', currency: 'UAH' })
transliterateUkrainian('Згорани') // "Zghorany"
pseudolocalize('Save {count} changes')`,
  },
  {
    name: 'Browser Features',
    slug: 'browser-features',
    category: 'Hooks',
    description: 'New browser features used by the library, with a live check of your browser and a fallback for each one.',
    status: 'beta',
    props: [
      { name: '@scope', type: '@scope (.card) to (:scope .card, …)', default: 'Card, Accordion', description: 'A card or accordion inside another one keeps its own radius and spacing.' },
      { name: 'syncContainerStyleFallback()', type: '--um-variant / --um-color', default: 'Chip, Badge', description: 'Set the variant and color of every chip and badge on their container. The function covers browsers without style queries.' },
      { name: 'SearchHighlightController', type: '(root, options) => { update(query), clear(), dispose() }', default: "highlightName: 'um-search'", description: 'Highlight search words without extra elements. Ukrainian apostrophes and ґ match their variants. Older browsers get <mark> elements.' },
      { name: 'connectCommandInvokerFallback()', type: 'commandfor + command', default: 'Modal, Drawer, AlertDialog', description: 'Open and close a dialog from a button without a script. The function covers browsers without command buttons.' },
      { name: ':open', type: ':is(:open, [open])', default: 'Accordion, Modal', description: 'Style open elements by their native state.' },
      { name: 'PopoverSourceTracker', type: 'ToggleEvent.source', default: 'Popover, Dropdown (Web)', description: 'Find out which of several buttons opened a shared popover, and return focus to it.' },
      { name: 'createSvgIcon / createTrustedHtmlPolicy / AdoptedStyleManager', type: 'Strict CSP, Trusted Types', description: 'Build icons and add styles without inline HTML or CSS. Read docs/strict-csp.md for what works under a strict policy.' },
      { name: 'supportsScopedElementRegistries()', type: 'new CustomElementRegistry()', default: 'Trial only', description: 'A trial with two versions of one element on a page. The Web Components package does not support this yet.' },
      { name: 'styledPicker / styled-picker', type: 'boolean', default: 'false', description: 'Style the native list of options in browsers with appearance: base-select. Others keep the system list.' },
      { name: 'runViewTransition()', type: '(update, { direction }) => Promise', default: "direction: 'forward'", description: 'Animate a page change differently for forward and back. It respects reduced motion.' },
    ],
    example: `import {
  SearchHighlightController,
  connectCommandInvokerFallback,
  detectBrowserFeatures,
  runViewTransition,
} from '@umstack/core'

const support = detectBrowserFeatures()
console.log(support)

const highlight = new SearchHighlightController(document.querySelector('#content')!)
highlight.update('design system')

const invoker = connectCommandInvokerFallback(document)
await runViewTransition(() => { /* update view */ }, { direction: 'forward' })

highlight.dispose()
invoker.dispose()`,
  },
  {
    name: 'TagInput',
    slug: 'tag-input',
    category: 'Forms',
    description: 'Type or paste many values such as emails, split pasted lists, refuse duplicates and invalid entries with clear messages, remove with the keyboard, and submit all values.',
    status: 'stable',
    props: [
      { name: 'value / defaultValue', type: 'readonly string[]', default: '[]', description: 'Controlled or initial list of tags.' },
      { name: 'type', type: "'text' | 'email' | 'url'", default: "'text'", description: 'Built-in value check for entered and pasted tokens.' },
      { name: 'validate', type: '(value: string) => boolean | string | null | undefined', default: '—', description: 'Custom validator returning true/empty or an error message.' },
      { name: 'maxTags', type: 'number', default: '—', description: 'Maximum number of accepted tags.' },
      { name: 'name', type: 'string', default: '—', description: 'Form field name submitted once per tag.' },
    ],
    example: `<um-tag-input name="emails" type="email" label="Invite emails" placeholder="a@edu.ua, b@edu.ua" required></um-tag-input>`,
  },
  {
    name: 'RepeatableRows',
    slug: 'repeatable-rows',
    category: 'Forms',
    description: 'Add, copy, remove, and reorder repeatable groups of fields with focus management, polite announcements, min/max limits, stable keys, and indexed field names.',
    status: 'stable',
    props: [
      { name: 'fields', type: 'readonly RepeatableField[]', default: '[]', description: 'Column definitions for each repeatable row.' },
      { name: 'value / defaultValue', type: 'readonly Record<string, string>[]', default: '[]', description: 'Controlled or initial row values.' },
      { name: 'minRows / maxRows', type: 'number', default: '0 / —', description: 'Lower and upper row count limits.' },
      { name: 'allowDuplicate / allowReorder', type: 'boolean', default: 'true', description: 'Enable row copying and up/down reordering.' },
      { name: 'name', type: 'string', default: '—', description: 'Base name producing indexed names like team[0].name.' },
      { name: 'renderRow', type: '(row: RepeatableRowView) => content', default: '—', description: 'Your own content for each row. Vue uses the row slot, Svelte a snippet, and Angular a #row template.' },
    ],
    example: `<RepeatableRows name="team" label="Team members" minRows={1} maxRows={4} fields={[{ name: 'name', label: 'Name', required: true }]} />`,
  },
  {
    name: 'CascadingSelect',
    slug: 'cascading-select',
    category: 'Forms',
    description: 'Dependent selects such as faculty, department, and group with per-level async loading, retry on error, and cancellation of stale late answers.',
    status: 'stable',
    props: [
      { name: 'levels', type: 'readonly CascadingSelectLevel[]', default: '[]', description: 'Ordered select levels with static options or async loadOptions.' },
      { name: 'value / defaultValue', type: 'readonly string[]', default: '[]', description: 'Selected value per level.' },
      { name: 'loadLevel', type: '(levelIndex, parentValues, signal) => Promise<CascadingSelectOption[]>', default: '—', description: 'Shared async loader for dependent levels.' },
      { name: 'required / disabled / readOnly', type: 'boolean', default: 'false', description: 'Native form constraints across levels.' },
    ],
    example: `<CascadingSelect label="Academic unit" levels={levels} required />`,
  },
  {
    name: 'PasswordField',
    slug: 'password-field',
    category: 'Forms',
    description: 'Password input with a show/hide button, standard autocomplete, paste always allowed, and clear verifiable rules without unprovable strength claims.',
    status: 'stable',
    props: [
      { name: 'purpose', type: "'current-password' | 'new-password'", default: "'current-password'", description: 'Sets the native HTML autocomplete hint.' },
      { name: 'rules', type: 'readonly PasswordRule[]', default: '[]', description: 'Verifiable rule checklist evaluated live and on submit.' },
      { name: 'value / defaultValue', type: 'string', default: "''", description: 'Controlled or initial password value.' },
      { name: 'name', type: 'string', default: '—', description: 'Native form field name.' },
    ],
    example: `<um-password-field name="password" purpose="new-password" label="New password" required></um-password-field>`,
  },
  {
    name: 'ChoiceCards',
    slug: 'choice-cards',
    category: 'Forms',
    description: 'Native radio and checkbox groups presented as large cards with a picture, title, badge, and description.',
    status: 'stable',
    props: [
      { name: 'options', type: 'readonly ChoiceCardOption[]', default: '[]', description: 'Cards with value, title, optional description, imageSrc, and badge.' },
      { name: 'selectionMode', type: "'single' | 'multiple'", default: "'single'", description: 'Renders native radio buttons or checkboxes.' },
      { name: 'value / defaultValue', type: 'readonly string[]', default: '[]', description: 'Selected card values.' },
      { name: 'name', type: 'string', default: '—', description: 'Form field name submitted for selected cards.' },
    ],
    example: `<ChoiceCards name="format" label="Course format" options={options} required />`,
  },
  {
    name: 'SurveyGrid',
    slug: 'survey-grid',
    category: 'Forms',
    description: 'One shared rating scale applied across many questions using native radio buttons, adapting cleanly for phones and screen readers.',
    status: 'stable',
    props: [
      { name: 'questions', type: 'readonly SurveyQuestion[]', default: '[]', description: 'Rows of questions to evaluate.' },
      { name: 'scale', type: 'readonly SurveyScaleOption[]', default: '[]', description: 'Shared answer scale options.' },
      { name: 'value / defaultValue', type: 'Readonly<Record<string, string>>', default: '{}', description: 'Map of question IDs to selected scale values.' },
      { name: 'name', type: 'string', default: '—', description: 'Base name producing survey[questionId] form fields.' },
    ],
    example: `<SurveyGrid name="survey" label="Course feedback" questions={questions} scale={scale} required />`,
  },
  {
    name: 'Rating',
    slug: 'rating',
    category: 'Forms',
    description: 'Star and number rating control built on native radio buttons with full keyboard navigation, optional clear button, and form validation.',
    status: 'stable',
    props: [
      { name: 'variant', type: "'star' | 'number'", default: "'star'", description: 'Visual display as stars or numbered buttons.' },
      { name: 'max', type: 'number', default: '5', description: 'Highest selectable rating value.' },
      { name: 'allowClear', type: 'boolean', default: 'false', description: 'Shows a button to clear the chosen rating.' },
      { name: 'value / defaultValue', type: 'number | null', default: 'null', description: 'Controlled or initial rating value.' },
    ],
    example: `<um-rating name="score" label="Course rating" max="5" allow-clear required></um-rating>`,
  },
  {
    name: 'UnitField',
    slug: 'unit-field',
    category: 'Forms',
    description: 'Numeric measurement field with a fixed or selectable unit (kg, m², litres) announced alongside the value for screen readers.',
    status: 'stable',
    props: [
      { name: 'unit / defaultUnit', type: 'string', default: "''", description: 'Fixed or selected unit code.' },
      { name: 'unitSymbol / unitLabel', type: 'string', default: '—', description: 'Visible symbol and spoken unit name when fixed.' },
      { name: 'units', type: 'readonly UnitOption[]', default: '[]', description: 'Selectable units when more than one is offered.' },
      { name: 'min / max / step', type: 'number | string', default: '—', description: 'Limits and step in the current unit. Pass a decimal string when a number cannot hold it exactly.' },
      { name: 'name / unitName', type: 'string', default: '—', description: 'Hidden form field names for canonical value and unit.' },
    ],
    example: `<um-unit-field name="area" unit-name="areaUnit" label="Room area" unit="m2" unit-symbol="m²" unit-label="square metres" required></um-unit-field>`,
  },
  {
    name: 'UkrainianNameField',
    slug: 'ukrainian-name-field',
    category: 'Forms',
    description: 'Structured Ukrainian full name field (surname, first name, optional patronymic) that splits a pasted full name into parts.',
    status: 'stable',
    props: [
      { name: 'value / defaultValue', type: 'Partial<UkrainianNameValue>', default: '{}', description: 'Structured surname, firstName, and patronymic values.' },
      { name: 'labels', type: 'Partial<UkrainianNameFieldLabels>', default: '—', description: 'Replaces any built-in text, for example with a translation.' },
      { name: 'name', type: 'string', default: '—', description: 'Base name for surname, firstName, and patronymic fields.' },
    ],
    example: `<um-ukrainian-name-field name="student" label="Student full name" required></um-ukrainian-name-field>`,
  },
  {
    name: 'AddressField',
    slug: 'address-field',
    category: 'Forms',
    description: 'Structured postal address field (region, city, street, building, postcode) with standard HTML autocomplete tokens and postcode validation.',
    status: 'stable',
    props: [
      { name: 'value / defaultValue', type: 'Partial<AddressValue>', default: '{}', description: 'Structured region, city, street, building, and postcode.' },
      { name: 'autocompleteSection', type: 'string', default: '—', description: 'Optional autocomplete section prefix such as shipping.' },
      { name: 'postcodePattern', type: 'RegExp | string', default: '/^\\d{5}$/', description: 'Validation pattern for postcodes.' },
      { name: 'name', type: 'string', default: '—', description: 'Base form name for address parts.' },
    ],
    example: `<um-address-field name="address" label="Postal address" required></um-address-field>`,
  },
  {
    name: 'ConsentField',
    slug: 'consent-field',
    category: 'Forms',
    description: 'Agreement checkbox that is never ticked in advance, records the text version and SHA-256 hash when agreed, and unticks if the text changes.',
    status: 'stable',
    props: [
      { name: 'text', type: 'string', default: "''", description: 'Exact consent text shown and hashed with SHA-256.' },
      { name: 'version', type: 'string', default: "''", description: 'Consent text version identifier.' },
      { name: 'name / versionName / hashName', type: 'string', default: "'consent' / 'consentVersion' / 'consentHash'", description: 'Form field names submitted only when agreed.' },
    ],
    example: `<um-consent-field name="consent" version="2026-09-v1" text="I agree to the data policy."></um-consent-field>`,
  },
  {
    name: 'SlugField',
    slug: 'slug-field',
    category: 'Forms',
    description: 'Web address slug field that derives a clean Latin slug from a title (including Ukrainian) and stops following after manual edits.',
    status: 'stable',
    props: [
      { name: 'source', type: 'string', default: "''", description: 'Title text followed until the slug is edited manually.' },
      { name: 'prefix', type: 'string', default: "''", description: 'Fixed URL prefix shown before the slug input.' },
      { name: 'value / defaultValue', type: 'string', default: "''", description: 'Controlled or initial slug. A given slug stays as it is until the reader chooses to follow the title.' },
      { name: 'maxLength', type: 'number', default: '80', description: 'Maximum length of derived slugs.' },
    ],
    example: `<um-slug-field name="slug" label="Course URL" prefix="https://courses.edu.ua/" source="Вступ до алгебри" required></um-slug-field>`,
  },

  // ── Themes & Design Tokens ───────────────────────────────
  {
    name: 'Density',
    slug: 'density',
    category: 'Layout',
    description: 'Compact and comfortable spacing scales set on any parent container without changing the default look.',
    status: 'stable',
    props: [
      { name: 'data-density', type: "'compact' | 'default' | 'comfortable'", default: "'default'", description: 'Density attribute applied to any ancestor element, supporting nested overrides.' },
      { name: 'applyDensity / readDensity', type: '(target, density) => boolean / (target) => Density', description: 'Core helpers to set or read the active density scale from the nearest scoped ancestor.' },
    ],
    example: `import '@umstack/core/css/density'
import { applyDensity } from '@umstack/core'

applyDensity(document.querySelector('#workspace'), 'compact')`,
  },
  {
    name: 'Motion Tokens',
    slug: 'motion-tokens',
    category: 'Layout',
    description: 'Named motion speeds and easing curves defined in one place and shared across component stylesheets.',
    status: 'stable',
    props: [
      { name: '--um-motion-*', type: "'instant' | 'fast' | 'normal' | 'moderate' | 'slow' | 'slower'", default: '100ms–500ms', description: 'Named duration tokens in theme.css used by component transitions and animations.' },
      { name: '--um-motion-ease-*', type: "'standard' | 'enter' | 'exit' | 'spring' | 'linear'", description: 'Named easing curves paired with motion durations via motionTransition().' },
    ],
    example: `import { motionDurations, motionEasings, motionTransition } from '@umstack/core'

const css = motionTransition(['opacity', 'transform'], 'slow', 'enter')`,
  },
  {
    name: 'Chart Colour-Blind Palette',
    slug: 'chart-colorblind',
    category: 'Data Display',
    description: 'Colour-vision-safe chart palette verified automatically under simulated protanopia, deuteranopia, and tritanopia while keeping markers and textures.',
    status: 'stable',
    props: [
      { name: 'data-chart-palette', type: "'colorblind' | 'cvd'", description: 'Activates --um-chart-cvd-1..8 on a chart or any ancestor container.' },
      { name: 'auditChartPalette / simulateColorVision', type: '(palette, surfaces, options?) => ChartPaletteAudit', description: 'Automated color-vision deficiency simulator and contrast/separation audit helpers.' },
    ],
    example: `import { auditChartPalette, cvdSafeChartPalettes } from '@umstack/core'

const report = auditChartPalette(cvdSafeChartPalettes.light, ['#ffffff'])
// <div data-chart-palette="colorblind"><um-bar-chart ...></um-bar-chart></div>`,
  },
  {
    name: 'Icons (@umstack/icons)',
    slug: 'icons',
    category: 'Icons',
    description: 'Curated, tree-shakeable 24x24 icon package usable across all seven frameworks with recorded icon licenses.',
    status: 'stable',
    props: [
      { name: 'icon', type: 'IconDefinition', description: 'Tree-shakeable icon object imported by name from @umstack/icons.' },
      { name: 'size / strokeWidth', type: 'number | string / number', default: "'1em' / 2", description: 'Icon dimensions and stroke width.' },
      { name: 'label', type: 'string', description: 'Accessible icon name; omit for decorative aria-hidden icons.' },
      { name: 'mirrorRtl', type: 'boolean', default: 'true', description: 'Mirrors directional icons automatically in right-to-left layouts.' },
    ],
    example: `import { iconCheck } from '@umstack/icons'
import { UmIcon } from '@umstack/icons/react'

<UmIcon icon={iconCheck} size={20} />`,
  },
  {
    name: 'Native Tokens (Swift & Kotlin)',
    slug: 'native-tokens',
    category: 'Layout',
    description: 'Automated Swift (SwiftUI) and Kotlin (Jetpack Compose) token exports generated from core CSS with a --check verification mode.',
    status: 'stable',
    props: [
      { name: 'pnpm tokens:native', type: 'CLI script', description: 'Generates docs/native/UmstackTokens.swift, UmstackTokens.kt, and not-exported.md from theme.css.' },
      { name: 'pnpm tokens:native --check', type: 'CLI check', description: 'Fails CI when generated Swift or Kotlin files drift from core CSS tokens.' },
    ],
    example: `import '@umstack/core/css/theme'
// Run from workspace root:
// pnpm tokens:native
// pnpm tokens:native --check`,
  },
  {
    name: 'Email Styles',
    slug: 'email-styles',
    category: 'Feedback',
    description: 'Inline-only HTML email styles derived from the same umstack design tokens without CSS variables.',
    status: 'stable',
    props: [
      { name: 'resolveEmailTheme', type: '(options?) => EmailTheme', description: 'Resolves light, dark, or brand tokens into flat hex colors and px units.' },
      { name: 'createEmailStyles / renderEmailHtml', type: '(theme?) => EmailStyleKit / (content, theme?) => string', description: 'Produces email-client-safe inline style maps and table-based HTML without CSS variables.' },
    ],
    example: `import { generateThemeFromBrand, renderEmailHtml } from '@umstack/core'

const brand = generateThemeFromBrand('#0f766e')
const html = renderEmailHtml({ title: 'Welcome', heading: 'Hello', paragraphs: ['Ready.'] }, { tokens: brand.light })`,
  },

  // ── Extended Layout & Typography (610-618) ──────────────
  {
    name: 'OverflowList',
    slug: 'overflow-list',
    category: 'Layout',
    description: 'Horizontal list that shows what fits and collapses remaining items into a "+N" button with an accessible keyboard menu.',
    status: 'stable',
    props: [
      { name: 'items', type: 'readonly OverflowListItem[]', default: '[]', description: 'Items with key, label, optional href, disabled, and badge.' },
      { name: 'label', type: 'string', default: "'Items'", description: 'Accessible name for the list.' },
      { name: 'gap', type: 'number | string', default: "'0.5rem'", description: 'Gap between items.' },
      { name: 'minVisible', type: 'number', default: '0', description: 'Minimum items kept visible in the row.' },
      { name: 'maxVisible', type: 'number', default: '—', description: 'Maximum items shown before collapsing the rest.' },
      { name: 'collapseFrom', type: "'end' | 'start'", default: "'end'", description: 'Which end collapses into the overflow menu.' },
      { name: 'labels', type: 'Partial<OverflowListLabels>', default: '—', description: 'Localised labels. Texts with a count take "{count}" or a function for plural forms.' },
      { name: 'onSelect', type: '(key: string, item: OverflowListItem) => void', default: '—', description: 'Called when a visible or overflow menu item is activated.' },
    ],
    example: `import { OverflowList } from '@umstack/react/overflow-list'

<OverflowList
  label="Course topics"
  items={[
    { key: 'algorithms', label: 'Algorithms' },
    { key: 'a11y', label: 'Accessibility' },
    { key: 'tokens', label: 'Design tokens' },
    { key: 'testing', label: 'Testing' },
  ]}
/>`,
  },
  {
    name: 'ContainerVisibility',
    slug: 'container-visibility',
    category: 'Layout',
    description: 'Shows or hides content by container inline size using CSS container queries so hidden content also leaves the accessibility tree.',
    status: 'stable',
    props: [
      { name: 'above', type: "'xs' | 'sm' | 'md' | 'lg' | 'xl'", default: '—', description: 'Named minimum container width preset (inclusive).' },
      { name: 'below', type: "'xs' | 'sm' | 'md' | 'lg' | 'xl'", default: '—', description: 'Named maximum container width preset (exclusive).' },
      { name: 'minWidth', type: 'number', default: '—', description: 'Custom minimum container width in pixels (inclusive).' },
      { name: 'maxWidth', type: 'number', default: '—', description: 'Custom maximum container width in pixels (exclusive).' },
      { name: 'mode', type: "'show' | 'hide'", default: "'show'", description: 'Show or hide when the container width matches the range.' },
      { name: 'defaultVisible', type: 'boolean', default: 'true', description: 'Initial visibility during server rendering for custom pixel thresholds.' },
    ],
    example: `import { ContainerVisibility } from '@umstack/react/container-visibility'

<ContainerVisibility above="sm">
  <p>Full details when container is at least 480px wide.</p>
</ContainerVisibility>
<ContainerVisibility below="sm">
  <p>Compact summary below 480px.</p>
</ContainerVisibility>`,
  },
  {
    name: 'StickySection',
    slug: 'sticky-section',
    category: 'Layout',
    description: 'Section with sticky header and footer bars whose scroll padding and focus guard keep focused controls uncovered.',
    status: 'stable',
    props: [
      { name: 'label', type: 'string', default: '—', description: 'Accessible name for the section landmark.' },
      { name: 'maxHeight', type: 'number | string', default: '—', description: 'Makes the section scroll inside itself. Without it the bars stick to the page.' },
      { name: 'scrollMargin', type: 'number | string', default: "'0.5rem'", description: 'Extra clearance around focused elements.' },
      { name: 'headerOffset', type: 'number | string', default: "'0px'", description: 'Top sticky offset for the header.' },
      { name: 'footerOffset', type: 'number | string', default: "'0px'", description: 'Bottom sticky offset for the footer.' },
      { name: 'bordered', type: 'boolean', default: 'false', description: 'Draw a border around the section container.' },
    ],
    example: `import { StickySection } from '@umstack/react/sticky-section'

<StickySection label="Checkpoints" maxHeight={260} bordered header={<strong>Syllabus</strong>} footer={<span>Saved</span>}>
  <button type="button">Edit week 1</button>
</StickySection>`,
  },
  {
    name: 'Masonry',
    slug: 'masonry',
    category: 'Layout',
    description: 'Uneven-height card wall built on CSS Grid row spanning so visual reading order and Tab order always match DOM order.',
    status: 'stable',
    props: [
      { name: 'columns', type: 'number', default: '3', description: 'Fixed column count (ignored when minItemWidth is set).' },
      { name: 'minItemWidth', type: 'number | string', default: '—', description: 'Minimum card width for responsive auto-fit columns.' },
      { name: 'gap', type: 'number | string', default: "'1rem'", description: 'Gap between cards.' },
      { name: 'rowUnit', type: 'number', default: '1', description: 'Grid row granularity in pixels for uneven spans.' },
    ],
    example: `import { Masonry } from '@umstack/react/masonry'

<Masonry minItemWidth={200} gap={14}>
  <article>Short note</article>
  <article>Longer card with multiple paragraphs</article>
  <article>Third card kept in Tab order</article>
</Masonry>`,
  },
  {
    name: 'Splitter',
    slug: 'splitter',
    category: 'Layout',
    description: 'Two panels with a border that people drag or move with the arrow keys.',
    status: 'stable',
    props: [
      { name: 'start / end', type: 'slot content', description: 'Content of the two panels. Web: slot="end" marks the second one.' },
      { name: 'orientation', type: "'horizontal' | 'vertical'", default: "'horizontal'", description: 'Side by side, or one above the other.' },
      { name: 'size / defaultSize', type: 'number', default: '50', description: 'Size of the first panel in percent, controlled or initial.' },
      { name: 'minSize / maxSize', type: 'number', default: '10 / 90', description: 'Limits of the first panel in percent.' },
      { name: 'step', type: 'number', default: '5', description: 'Percent for one press of an arrow key.' },
      { name: 'collapsible', type: 'boolean', default: 'false', description: 'Let people close the first panel. Its size is then 0.' },
      { name: 'label', type: 'string', description: 'Accessible name of the border. Say what it resizes.' },
      { name: 'onSizeChange / onSizeCommit', type: '(size: number) => void', description: 'Every change, and the end of a drag or key press. Save the size from the second one (Web: um-size-change, um-size-commit).' },
    ],
    example: `import { Splitter } from '@umstack/react/splitter'

<Splitter
  label="Size of the course list"
  defaultSize={30}
  minSize={20}
  collapsible
  start={<CourseList />}
  end={<CourseDetails />}
/>`,
  },
  {
    name: 'SplitTabs',
    slug: 'split-tabs',
    category: 'Layout',
    description: 'Two-column layout that turns into WAI-ARIA tabs on narrow containers while keeping both sides mounted with their state intact.',
    status: 'stable',
    props: [
      { name: 'startLabel', type: 'string', default: '—', description: 'Label for the start column and first tab.' },
      { name: 'endLabel', type: 'string', default: '—', description: 'Label for the end column and second tab.' },
      { name: 'label', type: 'string', default: "'Panels'", description: 'Accessible name for the tablist.' },
      { name: 'breakpoint', type: "'xs' | 'sm' | 'md' | 'lg' | 'xl' | number", default: "'md'", description: 'Container width below which columns become tabs.' },
      { name: 'ratio', type: 'string', default: "'1fr 1fr'", description: 'CSS grid template columns in split mode.' },
      { name: 'gap', type: 'number | string', default: "'1rem'", description: 'Gap between the two columns.' },
      { name: 'activeSide', type: "'start' | 'end'", default: '—', description: 'Controlled active tab when stacked.' },
      { name: 'defaultActiveSide', type: "'start' | 'end'", default: "'start'", description: 'Initial active tab when uncontrolled.' },
      { name: 'onActiveSideChange', type: "(side: 'start' | 'end') => void", default: '—', description: 'Called when switching tabs.' },
    ],
    example: `import { SplitTabs } from '@umstack/react/split-tabs'

<SplitTabs
  startLabel="Notes"
  endLabel="Checklist"
  breakpoint="md"
  start={<textarea defaultValue="Draft" />}
  end={<input defaultValue="Ready" />}
/>`,
  },
  {
    name: 'SnapRow',
    slug: 'snap-row',
    category: 'Layout',
    description: 'Horizontal scroll-snap card strip that stops at each card, supports RTL-aware keyboard navigation, and shows the active position.',
    status: 'stable',
    props: [
      { name: 'label', type: 'string', default: "'Card row'", description: 'Accessible name for the scrollable row region.' },
      { name: 'itemWidth', type: 'number | string', default: '—', description: 'Fixed inline size for each card.' },
      { name: 'gap', type: 'number | string', default: "'1rem'", description: 'Gap between cards.' },
      { name: 'snapAlign', type: "'start' | 'center' | 'end'", default: "'start'", description: 'Scroll-snap alignment per card.' },
      { name: 'index', type: 'number', default: '—', description: 'Controlled active card index (0-based).' },
      { name: 'defaultIndex', type: 'number', default: '0', description: 'Initial active card index when uncontrolled.' },
      { name: 'hideControls', type: 'boolean', default: 'false', description: 'Hide the previous and next buttons.' },
      { name: 'onIndexChange', type: '(index: number) => void', default: '—', description: 'Called when a button, key, swipe, or removed card changes the active card.' },
    ],
    example: `import { SnapRow } from '@umstack/react/snap-row'

<SnapRow label="Featured modules" itemWidth={240} gap={12}>
  <article>Linear Algebra</article>
  <article>Algorithms</article>
  <article>Accessibility</article>
</SnapRow>`,
  },
  {
    name: 'AutoHideHeader',
    slug: 'auto-hide-header',
    category: 'Layout',
    description: 'Sticky header that hides on scroll down, comes back on scroll up or keyboard focus, and stays visible with reduced motion.',
    status: 'stable',
    props: [
      { name: 'threshold', type: 'number', default: '48', description: 'Scroll distance from top (px) before the header can hide.' },
      { name: 'delta', type: 'number', default: '8', description: 'Minimum directional scroll distance (px) before toggling.' },
      { name: 'scrollTarget', type: "'window' | 'nearest' | HTMLElement", default: "'window'", description: 'Scroll container to observe.' },
      { name: 'disabled', type: 'boolean', default: 'false', description: 'Keep the header always visible.' },
      { name: 'bordered', type: 'boolean', default: 'false', description: 'Render a bottom hairline border.' },
      { name: 'blurred', type: 'boolean', default: 'false', description: 'Apply translucent backdrop blur.' },
      { name: 'onHiddenChange', type: '(hidden: boolean) => void', default: '—', description: 'Called when hidden state changes.' },
    ],
    example: `import { AutoHideHeader } from '@umstack/react/auto-hide-header'

<AutoHideHeader scrollTarget="nearest" threshold={40} bordered blurred>
  <strong>Course Reader</strong>
</AutoHideHeader>`,
  },
  {
    name: 'Text',
    slug: 'text',
    category: 'Layout',
    description: 'Body and inline typography component sharing one unified size scale with Heading, plus logical alignment, tones, truncation, and clamping.',
    status: 'stable',
    props: [
      { name: 'as', type: "'p' | 'span' | 'div' | 'label' | 'strong' | 'em' | 'small'", default: "'p'", description: 'Semantic HTML element rendered.' },
      { name: 'size', type: "'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl' | '3xl' | '4xl'", default: "'md'", description: 'Visual size on the shared typography scale.' },
      { name: 'weight', type: "'regular' | 'medium' | 'semibold' | 'bold'", default: "'regular'", description: 'Font weight.' },
      { name: 'tone', type: "'default' | 'muted' | 'primary' | 'secondary' | 'success' | 'warning' | 'danger'", default: "'default'", description: 'Semantic text colour tone.' },
      { name: 'align', type: "'start' | 'center' | 'end'", default: "'start'", description: 'Logical inline text alignment.' },
      { name: 'truncate', type: 'boolean', default: 'false', description: 'Single-line ellipsis truncation.' },
      { name: 'clamp', type: 'number', default: '—', description: 'Multi-line clamp count.' },
      { name: 'wrap', type: "'normal' | 'balance' | 'pretty' | 'nowrap'", default: "'normal'", description: 'CSS text wrapping mode.' },
    ],
    example: `import { Text } from '@umstack/react/typography'

<Text size="lg" weight="semibold">Course overview</Text>
<Text size="sm" tone="muted" clamp={2}>Shared scale with Heading.</Text>`,
  },
  {
    name: 'Heading',
    slug: 'heading',
    category: 'Layout',
    description: 'Semantic heading (h1-h6) whose outline level is decoupled from its visual size on the shared typography scale.',
    status: 'stable',
    props: [
      { name: 'level', type: '1 | 2 | 3 | 4 | 5 | 6', default: '2', description: 'Semantic HTML heading tag (h1-h6), independent from visual size.' },
      { name: 'size', type: "'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl' | '3xl' | '4xl'", default: 'by level', description: 'Visual size overriding the default for the heading level.' },
      { name: 'weight', type: "'regular' | 'medium' | 'semibold' | 'bold'", default: "'bold'", description: 'Font weight.' },
      { name: 'tone', type: "'default' | 'muted' | 'primary' | 'secondary' | 'success' | 'warning' | 'danger'", default: "'default'", description: 'Semantic text colour tone.' },
      { name: 'align', type: "'start' | 'center' | 'end'", default: "'start'", description: 'Logical inline text alignment.' },
      { name: 'truncate', type: 'boolean', default: 'false', description: 'Single-line ellipsis truncation.' },
      { name: 'clamp', type: 'number', default: '—', description: 'Multi-line clamp count.' },
      { name: 'wrap', type: "'normal' | 'balance' | 'pretty' | 'nowrap'", default: "'balance'", description: 'CSS text wrapping mode.' },
    ],
    example: `import { Heading } from '@umstack/react/typography'

<Heading level={3} size="3xl">Visual display heading as h3</Heading>
<Heading level={1} size="lg">Compact page title as h1</Heading>`,
  },
  {
    name: 'VisuallyHidden',
    slug: 'visually-hidden',
    category: 'Layout',
    description: 'Hides content visually while keeping it available to screen readers, with an optional focusable mode that reveals on focus (such as skip links).',
    status: 'stable',
    props: [
      { name: 'focusable', type: 'boolean', default: 'false', description: 'Reveal visibly on :focus, :focus-visible, or :focus-within.' },
      { name: 'as', type: "'span' | 'div'", default: "'span'", description: 'Underlying HTML element.' },
    ],
    example: `import { VisuallyHidden } from '@umstack/react/visually-hidden'

<VisuallyHidden focusable>
  <a href="#main">Skip to main content</a>
</VisuallyHidden>`,
  },

  // ── Frameworks ───────────────────────────────────────────
  {
    name: 'Next.js Guide',
    slug: 'nextjs-guide',
    category: 'Frameworks',
    description: 'Use @umstack/react in Next.js 16: static components on the server, interactive ones in your own client files.',
    status: 'stable',
    props: [
      { name: 'Card, Badge, Chip, Table, …', type: 'Server Components', default: 'Any server file', description: 'Import these straight into a server file. The browser downloads no code for them. The guide has the full list.' },
      { name: '@umstack/core/css', type: 'Global CSS import', default: 'app/layout.tsx', description: 'Import the styles once, in the root layout.' },
      { name: "'use client'", type: 'Directive', default: 'Interactive modules', description: 'Everything interactive, and also Button and Alert, needs a file of your own with this directive.' },
    ],
    example: `// app/layout.tsx (Server Component)
import '@umstack/core/css'

// app/page.tsx (Server Component)
import { Card, CardBody } from '@umstack/react/card'

// app/components/EnrollmentForm.tsx (Client Component)
'use client'
import { Input } from '@umstack/react/input'
import { Button } from '@umstack/react/button'`,
  },
  {
    name: 'Nuxt 4 Module',
    slug: 'nuxt-module',
    category: 'Frameworks',
    description: 'A Nuxt 4 module that imports the @umstack/vue components and composables by itself and adds the styles.',
    status: 'stable',
    props: [
      { name: 'prefix', type: 'string', default: "'Um'", description: 'Prefix added to auto-imported Vue component names such as UmButton.' },
      { name: 'css', type: 'boolean', default: 'true', description: 'Add @umstack/core/css to nuxt.options.css automatically.' },
      { name: 'composables', type: 'boolean', default: 'true', description: 'Imports the composables. One that Nuxt already has gets another name: useUmAnnouncer.' },
      { name: 'include / exclude', type: 'string[]', description: 'Limit or filter which base component names are auto-imported.' },
    ],
    example: `// nuxt.config.ts (Nuxt 4)
export default defineNuxtConfig({
  modules: ['@umstack/vue/nuxt'],
})

// app/pages/index.vue
<UmInput v-model="name" name="name" label="Name" />
<UmSelect v-model:value="faculty" name="faculty" label="Faculty" :options="faculties" />`,
  },
  {
    name: 'SvelteKit 3 Guide',
    slug: 'sveltekit-guide',
    category: 'Frameworks',
    description: 'A SvelteKit 3 form with @umstack/svelte. The server checks it, and it also works without JavaScript.',
    status: 'stable',
    props: [
      { name: 'sveltekit({ adapter })', type: 'Vite plugin', default: 'vite.config.ts', description: 'Configure the SvelteKit 3 adapter inside vite.config.ts without svelte.config.js.' },
      { name: '#lib/*', type: 'package.json imports', default: './src/lib/*', description: 'Use native Node subpath imports instead of the removed $lib alias.' },
      { name: 'form', type: 'Page prop', default: '+page.server.ts', description: 'The answer of the action. Pass its values and errors to the fields.' },
    ],
    example: `// vite.config.ts (SvelteKit 3)
import adapter from '@sveltejs/adapter-node'
import { sveltekit } from '@sveltejs/kit/vite'
import { defineConfig } from 'vite'

export default defineConfig({ plugins: [sveltekit({ adapter: adapter() })] })

// src/routes/+page.svelte
<form method="POST" {@attach enhance()}>
  <Input name="fullName" value={form?.values?.fullName ?? ''} errorMessage={form?.errors?.fullName} />
</form>`,
  },
  {
    name: 'Angular ng add',
    slug: 'angular-ng-add',
    category: 'Frameworks',
    description: 'One command that adds @umstack/core, the stylesheet and, if you want, a theme to an Angular 22 application.',
    status: 'stable',
    props: [
      { name: '--project', type: 'string', default: 'the only application', description: 'Which application to change. Needed when the workspace has several.' },
      { name: '--theme', type: "'system' | 'light' | 'dark'", default: "'system'", description: 'Optionally write a data-theme attribute onto the root html element.' },
      { name: '--skip-css', type: 'boolean', default: 'false', description: 'Skip inserting @umstack/core styles into angular.json.' },
      { name: '--skip-package-json', type: 'boolean', default: 'false', description: 'Skip adding @umstack/core to package.json dependencies.' },
    ],
    example: `ng add @umstack/angular
ng add @umstack/angular --project=web --theme=dark`,
  },
  {
    name: 'ASP.NET Razor Guide',
    slug: 'aspnet-razor-guide',
    category: 'Frameworks',
    description: 'um-* fields in a Razor Pages form on .NET 10 or 11. The server checks the values and shows the errors in the fields.',
    status: 'stable',
    props: [
      { name: '<form method="post">', type: 'Form tag helper', description: 'Adds the anti-forgery token by itself when _ViewImports.cshtml has the ASP.NET tag helpers.' },
      { name: 'error-message', type: 'HTML attribute', description: 'The error from ModelState. Razor leaves the attribute out when there is none.' },
      { name: 'name / value', type: 'HTML attributes', description: 'The name of the PageModel property and its value. asp-for does nothing on these elements.' },
    ],
    example: `<form method="post">
  <um-input name="FullName" label="Full name" value="@Model.FullName" error-message="@fullNameError" required></um-input>
  <um-button type="submit" color="primary">Submit</um-button>
</form>`,
  },
  {
    name: 'Astro 7 Guide',
    slug: 'astro-guide',
    category: 'Frameworks',
    description: 'Static HTML with the library styles, um-* elements and framework islands on one Astro 7 page.',
    status: 'stable',
    props: [
      { name: '@umstack/core/css', type: 'Layout CSS import', default: 'BaseLayout.astro', description: 'Share design tokens and layers across static HTML and hydrated islands.' },
      { name: '<script> import', type: 'Bundled script', description: 'Load individual @umstack/web subpaths without shipping a UI framework.' },
      { name: 'vite.resolve.noExternal', type: '[/^@umstack\\//]', default: 'astro.config.mjs', description: 'Needed for islands. Without it the build stops at the .css files of the components.' },
      { name: 'client:visible', type: 'Astro directive', description: 'Hydrate interactive @umstack/react, Vue, Svelte, or Solid islands on demand.' },
    ],
    example: `---
import BaseLayout from '../layouts/BaseLayout.astro'
import { ContactIsland } from '../components/ContactIsland'
---
<BaseLayout title="Astro 7 + umstack">
  <um-alert color="primary" title="Zero-framework Web Component"></um-alert>
  <ContactIsland client:visible />
</BaseLayout>
<script>import '@umstack/web/alert'</script>`,
  },
  {
    name: 'One-File CDN Bundle',
    slug: 'cdn-standalone',
    category: 'Frameworks',
    description: 'One script with every um-* element and all styles, for a page without a bundler. 215 kB with gzip.',
    status: 'stable',
    props: [
      { name: 'umstack.cdn.js', type: 'IIFE bundle', default: 'packages/web/dist/umstack.cdn.js', description: 'Comes from the local build of @umstack/web. The CDN address works after the first release.' },
      { name: 'integrity', type: 'string', default: 'umstack.cdn.integrity.json', description: 'Each build writes the value for this attribute. Use it with crossorigin="anonymous".' },
      { name: 'nonce', type: 'string', description: 'Copied from the script to its style element, for a strict security policy.' },
      { name: 'window.Umstack', type: 'Global API', description: 'Exposes ready flag, injectUmstackStyles, createToastQueue, and defaultToastQueue.' },
    ],
    example: `<!doctype html>
<html lang="en">
<head>
  <script defer src="https://cdn.jsdelivr.net/npm/@umstack/web@0.2.0/dist/umstack.cdn.js"></script>
</head>
<body>
  <um-button color="primary">Save</um-button>
</body>
</html>`,
  },
  {
    name: 'TanStack Form Recipe',
    slug: 'tanstack-form-recipe',
    category: 'Frameworks',
    description: 'TanStack Form with a Zod schema and umstack fields. No adapter package is needed.',
    status: 'stable',
    props: [
      { name: 'validators.onDynamic', type: 'Standard Schema (Zod 4)', description: 'Validate the whole form directly with Zod 4 without @tanstack/zod-form-adapter.' },
      { name: 'revalidateLogic', type: "{ mode: 'submit', modeAfterSubmission: 'change' }", description: 'Show errors on submit and revalidate live on change afterward.' },
      { name: 'field.state.meta.errors', type: '{ message: string }[]', description: 'Pass the message of the first error to errorMessage.' },
    ],
    example: `const form = useForm({
  defaultValues: { fullName: '', email: '' },
  validationLogic: revalidateLogic({ mode: 'submit', modeAfterSubmission: 'change' }),
  validators: { onDynamic: registrationSchema },
  onSubmit: async ({ value }) => saveAccount(value),
})`,
  },
  {
    name: 'Angular Signal Forms',
    slug: 'angular-signal-forms-recipe',
    category: 'Frameworks',
    description: 'Angular Signal Forms with umstack fields: a schema, submit() and two small components for [formField].',
    status: 'stable',
    props: [
      { name: 'FormValueControl<T>', type: 'Interface (value = model<T>())', description: 'Bridge UmInput and other controlled inputs to the Angular 22 [formField] directive.' },
      { name: 'FormCheckboxControl', type: 'Interface (checked = model<boolean>())', description: 'Bridge UmCheckbox to [formField] without exposing a conflicting value property.' },
      { name: 'submit(form, action)', type: 'Function', description: 'Mark fields touched, run schema validators, and execute the handler only when valid.' },
    ],
    example: `readonly model = signal({ fullName: '', email: '', accepted: false })
readonly registrationForm = form(this.model, (schema) => {
  required(schema.fullName, { message: 'Full name is required.' })
  email(schema.email, { message: 'Enter a valid email address.' })
})`,
  },
  {
    name: 'Plain HTML Form Participation',
    slug: 'html-form-participation',
    category: 'Frameworks',
    description: 'um-* fields work in a plain HTML form: they add their value to FormData, reset, stop an invalid submit and show errors from the server.',
    status: 'stable',
    props: [
      { name: 'new FormData(form, submitter)', type: 'Native browser API', description: 'Reads every named um-* field and submit button value without JavaScript wrappers.' },
      { name: 'form.checkValidity()', type: 'boolean', description: 'Required empty um-* fields block native form submission automatically.' },
      { name: 'disabled / readonly', type: 'HTML attributes', description: 'Disabled fields are omitted from FormData while readonly fields remain submitted.' },
    ],
    example: `<form id="enrollment">
  <um-input name="student" label="Student" required></um-input>
  <um-select name="faculty" label="Faculty" value="cs" options='[{"value":"cs","label":"CS"}]'></um-select>
  <um-button type="submit" name="intent" value="save">Save</um-button>
</form>`,
  },

  // ── Screens ──────────────────────────────────────────────
  {
    name: 'Sign-in Screens',
    slug: 'screen-auth',
    category: 'Screens',
    description: 'Sign-in, sign-up, new password, and code check in one flow, with errors next to the fields they belong to.',
    status: 'stable',
    props: screenProps,
    example: `import '@umstack/core/css'\nimport { mountAuthScreen } from './screens/auth/web-auth'\n\nmountAuthScreen(document.querySelector('main')!, { locale: 'en' })`,
  },
  {
    name: 'List with Filters',
    slug: 'screen-list',
    category: 'Screens',
    description: 'Course list with search, two filters, a table, pages, and a way out when nothing matches.',
    status: 'stable',
    props: screenProps,
    example: `import '@umstack/core/css'\nimport { mountListScreen } from './screens/list/web-list'\n\nmountListScreen(document.querySelector('main')!, { locale: 'en' })`,
  },
  {
    name: 'Detail Page',
    slug: 'screen-detail',
    category: 'Screens',
    description: 'One course with its status, actions, and tabs for facts, history, and notes.',
    status: 'stable',
    props: screenProps,
    example: `import '@umstack/core/css'\nimport { mountDetailScreen } from './screens/detail/web-detail'\n\nmountDetailScreen(document.querySelector('main')!, { locale: 'en' })`,
  },
  {
    name: 'Settings',
    slug: 'screen-settings',
    category: 'Screens',
    description: 'Settings in sections, with checks, a mark for unsaved changes, and a way to discard them.',
    status: 'stable',
    props: screenProps,
    example: `import '@umstack/core/css'\nimport { mountSettingsScreen } from './screens/settings/web-settings'\n\nmountSettingsScreen(document.querySelector('main')!, { locale: 'en' })`,
  },
  {
    name: 'Members and Invitations',
    slug: 'screen-members',
    category: 'Screens',
    description: 'People with their roles, invitations by email, and undo for everything that was removed.',
    status: 'stable',
    props: screenProps,
    example: `import '@umstack/core/css'\nimport { mountMembersScreen } from './screens/members/web-members'\n\nmountMembersScreen(document.querySelector('main')!, { locale: 'en' })`,
  },
  {
    name: 'Approval Inbox',
    slug: 'screen-approvals',
    category: 'Screens',
    description: 'Requests to approve, return, or reject, with a note and a move to the next one after each decision.',
    status: 'stable',
    props: screenProps,
    example: `import '@umstack/core/css'\nimport { mountApprovalsScreen } from './screens/approvals/web-approvals'\n\nmountApprovalsScreen(document.querySelector('main')!, { locale: 'en' })`,
  },
  {
    name: 'Dashboard',
    slug: 'screen-dashboard',
    category: 'Screens',
    description: 'Numbers with their change and three charts for a week, a month, or a year.',
    status: 'stable',
    props: screenProps,
    example: `import '@umstack/core/css'\nimport { mountDashboardScreen } from './screens/dashboard/web-dashboard'\n\nmountDashboardScreen(document.querySelector('main')!, { locale: 'en' })`,
  },
  {
    name: 'Chat with Sources',
    slug: 'screen-chat',
    category: 'Screens',
    description: 'Questions to an assistant, answers with links to their sources, and another try when an answer does not arrive.',
    status: 'stable',
    props: screenProps,
    example: `import '@umstack/core/css'\nimport { mountChatScreen } from './screens/chat/web-chat'\n\nmountChatScreen(document.querySelector('main')!, { locale: 'en' })`,
  },
  {
    name: 'File Manager',
    slug: 'screen-files',
    category: 'Screens',
    description: 'Folder tree, upload of several files, search, and details of the chosen file.',
    status: 'stable',
    props: screenProps,
    example: `import '@umstack/core/css'\nimport { mountFilesScreen } from './screens/files/web-files'\n\nmountFilesScreen(document.querySelector('main')!, { locale: 'en' })`,
  },
  {
    name: 'Notification Settings',
    slug: 'screen-notifications',
    category: 'Screens',
    description: 'A switch for each topic and channel, a pause for everything, quiet hours, and a digest.',
    status: 'stable',
    props: screenProps,
    example: `import '@umstack/core/css'\nimport { mountNotificationsScreen } from './screens/notifications/web-notifications'\n\nmountNotificationsScreen(document.querySelector('main')!, { locale: 'en' })`,
  },
  {
    name: 'Audit Log',
    slug: 'screen-audit-log',
    category: 'Screens',
    description: 'Events with search and filters, and export of the shown events to CSV for Excel or to JSON.',
    status: 'stable',
    props: screenProps,
    example: `import '@umstack/core/css'\nimport { mountAuditLogScreen } from './screens/audit-log/web-audit-log'\n\nmountAuditLogScreen(document.querySelector('main')!, { locale: 'en' })`,
  },
  {
    name: 'Printable Report',
    slug: 'screen-report',
    category: 'Screens',
    description: 'Report with totals, a chart, and a table that keeps its header on every printed page.',
    status: 'stable',
    props: screenProps,
    example: `import '@umstack/core/css'\nimport { mountReportScreen } from './screens/report/web-report'\n\nmountReportScreen(document.querySelector('main')!, { locale: 'en' })`,
  },
  {
    name: 'First Steps',
    slug: 'screen-onboarding',
    category: 'Screens',
    description: 'Checklist for a new user with progress, the next step, and steps that can be skipped and returned to.',
    status: 'stable',
    props: screenProps,
    example: `import '@umstack/core/css'\nimport { mountOnboardingScreen } from './screens/onboarding/web-onboarding'\n\nmountOnboardingScreen(document.querySelector('main')!, { locale: 'en' })`,
  },
  {
    name: 'Online Shop',
    slug: 'screen-shop',
    category: 'Screens',
    description: 'Products with search and filters, a cart with counts and undo, delivery with sums, and the result of an order.',
    status: 'stable',
    props: screenProps,
    example: `import '@umstack/core/css'\nimport { mountShopScreen } from './screens/shop/web-shop'\n\nmountShopScreen(document.querySelector('main')!, { locale: 'en' })`,
  },
  {
    name: 'Testing Helpers',
    slug: 'testing-helpers',
    category: 'Hooks',
    description: 'Test helpers for applications that use any umstack adapter. They act like a person: with the pointer, the keyboard and the focus.',
    status: 'stable',
    props: [
      { name: 'chooseInSelect', type: '(container, option, { label?, matchValue?, flush? }) => Promise<string>', description: 'Choose an option in Select by its text or value.' },
      { name: 'pickDate', type: '(container, date, { label?, maxMonthSteps?, flush? }) => Promise<string>', description: 'Open the calendar, go to the month and press the day in DatePicker or Calendar, or type the date in DateInput.' },
      { name: 'chooseInAutocomplete', type: '(container, option, { label?, query?, flush? }) => Promise<string>', description: 'Type in Autocomplete and press an option.' },
      { name: 'selectTab', type: '(container, tab, { flush? }) => Promise<HTMLElement | null>', description: 'Press a tab and return its panel.' },
      { name: 'toggleCheckbox / toggleSwitch / chooseRadio', type: '(container, label?, options?) => Promise<boolean | string>', description: 'Press a checkbox or switch, or make sure it is on or off. Choose a radio button by its label or value.' },
      { name: 'chooseMenuItem', type: '(container, item, { trigger?, flush? }) => Promise<HTMLElement>', description: 'Open a Dropdown and press an item.' },
      { name: 'openDialog / closeDialog / getOpenDialog', type: '(container, labelOrOptions?) => Promise<HTMLElement | void>', description: 'Open and close Modal, Drawer or AlertDialog, with a button or the Escape key.' },
      { name: 'fillField / fillMoneyField / fillOtp', type: '(container, value, options?) => Promise<...>', description: 'Type in a text field, a MoneyField or an InputOTP, key by key.' },
      { name: 'submitForm / resetForm / getFieldError', type: '(container, label?) => Promise<void> | string', description: 'Press the submit or reset button of a form and read the error of a field.' },
    ],
    example: `import { chooseInSelect, pickDate, selectTab } from '@umstack/core/testing'

await chooseInSelect(container, 'Lviv', { label: 'City' })
await pickDate(container, '2026-06-15', { label: 'Event date' })
await selectTab(container, 'Details')`,
  },
  {
    name: 'List Benchmark',
    slug: 'list-benchmark',
    category: 'Data Display',
    description: 'Measures how fast large Table, Listbox and Select lists react in this browser, for example on a slow phone.',
    status: 'stable',
    example: `# Open http://<lan-ip>:3000/#list-benchmark on a real phone, export JSON, then summarize:
node scripts/bench/list-response-phone.mjs --summarize phone-list-report.json`,
  },

  // ── Pickers & Query Inputs ───────────────────────────────
  {
    name: 'MentionField',
    slug: 'mention-field',
    category: 'Forms',
    description: 'Text area where typing @ opens searchable person suggestions and tracks structured mentions.',
    status: 'stable',
    props: [
      { name: 'items', type: 'MentionItem[]', description: 'People or entities offered when the trigger character is typed.' },
      { name: 'loadItems', type: '(query, { trigger, signal }) => Promise<MentionItem[]>', description: 'Loads people from a server while the user types. Answers to older queries are ignored.' },
      { name: 'trigger / triggers', type: 'string / string[]', default: "'@'", description: 'One or more single-character prefixes that open the suggestion list.' },
      { name: 'allowSpaces', type: 'boolean', default: 'false', description: 'Lets the user type a full name with spaces after the trigger.' },
      { name: 'value / defaultValue', type: 'string', default: "''", description: 'Controlled or initial field text.' },
      { name: 'name / mentionsName', type: 'string', description: 'Form field names for the plain text and structured JSON mentions.' },
      { name: 'maxSuggestions / rows', type: 'number', default: '8 / 3', description: 'Maximum suggestions shown at once and visible textarea rows.' },
      { name: 'onValueChange / onSelect', type: '(value, mentions) => void / (item) => void', description: 'Callbacks fired on text edits and mention insertion (Web: um-value-change, um-select).' },
    ],
    example: `import '@umstack/web'

// <um-mention-field label="Review comment" name="comment" mentions-name="mentions" required></um-mention-field>`,
  },
  {
    name: 'FilterBuilder',
    slug: 'filter-builder',
    category: 'Forms',
    description: 'Visual filter builder with field, condition, value, and nested AND / OR groups backed by the shared filter model.',
    status: 'stable',
    props: [
      { name: 'fields', type: 'FilterFieldDefinition[]', description: 'Filterable field definitions (text, number, date, boolean, select) with optional operators and choices.' },
      { name: 'value / defaultValue', type: 'FilterGroup', description: 'Controlled or initial filter tree.' },
      { name: 'maxDepth / allowGroups', type: 'number / boolean', default: '3 / true', description: 'Maximum nesting depth and whether nested AND/OR groups can be added.' },
      { name: 'name / required / disabled / readOnly', type: 'string / boolean', default: 'false', description: 'Submits serialized JSON in FormData and enforces completeness when required.' },
      { name: 'onValueChange', type: '(group: FilterGroup) => void', description: 'Called whenever a condition, combinator, or group changes (Web: um-value-change).' },
    ],
    example: `import { createFilterPredicate, formatFilterSummary } from '@umstack/core'
import '@umstack/web'

// <um-filter-builder label="Course filters" name="filters" required></um-filter-builder>
// const matches = courses.filter(createFilterPredicate(builder.value, fields))`,
  },
  {
    name: 'CountryPicker',
    slug: 'country-picker',
    category: 'Forms',
    description: 'Searchable ISO 3166-1 country picker with localized names, flags, preferred pinning, and native form support.',
    status: 'stable',
    props: [
      { name: 'value / defaultValue', type: 'string', default: "''", description: 'Controlled or initial ISO 3166-1 alpha-2 country code (such as UA).' },
      { name: 'countries / preferred', type: 'string[]', description: 'Optional subset of country codes and codes pinned to the top of the list.' },
      { name: 'locale / showFlags / showCode', type: 'string / boolean', default: "'en' / true / true", description: 'Display language, regional-indicator flag visibility, and ISO code visibility.' },
      { name: 'clearable / required / disabled / readOnly', type: 'boolean', default: 'false', description: 'Form participation and locking controls.' },
      { name: 'onValueChange', type: '(value: string) => void', description: 'Called with the selected two-letter country code (Web: um-value-change).' },
    ],
    example: `import '@umstack/web'

// <um-country-picker label="Country" name="country" preferred="UA PL DE" default-value="UA" clearable required></um-country-picker>`,
  },
  {
    name: 'LanguagePicker',
    slug: 'language-picker',
    category: 'Forms',
    description: 'Searchable BCP-47 language picker with localized names, native autonyms, and script-aware search.',
    status: 'stable',
    props: [
      { name: 'value / defaultValue', type: 'string', default: "''", description: 'Controlled or initial BCP-47 language tag (such as uk or en-GB).' },
      { name: 'languages / preferred', type: 'string[]', description: 'Optional subset of language tags and tags pinned to the top.' },
      { name: 'locale / showNativeName / showCode', type: 'string / boolean', default: "'en' / true / true", description: 'Display language, native autonym visibility, and BCP-47 tag visibility.' },
      { name: 'clearable / required / disabled / readOnly', type: 'boolean', default: 'false', description: 'Form participation and locking controls.' },
      { name: 'onValueChange', type: '(value: string) => void', description: 'Called with the selected BCP-47 tag (Web: um-value-change).' },
    ],
    example: `import '@umstack/web'

// <um-language-picker label="Language" name="language" preferred="uk en pl" default-value="uk" clearable required></um-language-picker>`,
  },
  {
    name: 'TimeZonePicker',
    slug: 'time-zone-picker',
    category: 'Forms',
    description: 'Searchable IANA time zone picker showing UTC offsets and the current local time in each zone.',
    status: 'stable',
    props: [
      { name: 'value / defaultValue', type: 'string', default: "''", description: 'Controlled or initial IANA time zone identifier (such as Europe/Kyiv).' },
      { name: 'timeZones / preferred', type: 'string[]', description: 'Optional subset of IANA identifiers and zones pinned to the top.' },
      { name: 'cityNames', type: 'Record<string, string>', description: 'City names in the language of the page. Ukrainian names are in @umstack/core/time-zone-cities-uk.' },
      { name: 'hour12 / now / showCurrentTime / showOffset', type: 'boolean / Date | number', default: 'locale / live / true / true', description: 'Clock format, optional fixed timestamp, and current time / UTC offset visibility.' },
      { name: 'clearable / required / disabled / readOnly', type: 'boolean', default: 'false', description: 'Form participation and locking controls.' },
      { name: 'onValueChange', type: '(value: string) => void', description: 'Called with the selected IANA time zone (Web: um-value-change).' },
    ],
    example: `import '@umstack/web'

// <um-time-zone-picker label="Time zone" name="timezone" preferred="Europe/Kyiv UTC" default-value="Europe/Kyiv" clearable required></um-time-zone-picker>`,
  },
  {
    name: 'CurrencyPicker',
    slug: 'currency-picker',
    category: 'Forms',
    description: 'Searchable ISO 4217 currency picker with narrow symbols, localized names, and everyday aliases.',
    status: 'stable',
    props: [
      { name: 'value / defaultValue', type: 'string', default: "''", description: 'Controlled or initial ISO 4217 currency code (such as UAH or EUR).' },
      { name: 'currencies / preferred', type: 'string[]', description: 'Optional subset of currency codes and codes pinned to the top.' },
      { name: 'locale / showSymbol / showCode', type: 'string / boolean', default: "'en' / true / true", description: 'Display language, narrow symbol badge visibility, and ISO code visibility.' },
      { name: 'clearable / required / disabled / readOnly', type: 'boolean', default: 'false', description: 'Form participation and locking controls.' },
      { name: 'onValueChange', type: '(value: string) => void', description: 'Called with the selected three-letter currency code (Web: um-value-change).' },
    ],
    example: `import '@umstack/web'

// <um-currency-picker label="Currency" name="currency" preferred="UAH USD EUR" default-value="UAH" clearable required></um-currency-picker>`,
  },
  {
    name: 'EmojiPicker',
    slug: 'emoji-picker',
    category: 'Forms',
    description: 'Accessible Unicode emoji picker with search, categories, skin tones, recents, and popover or inline modes.',
    status: 'stable',
    props: [
      { name: 'value / defaultValue', type: 'string', default: "''", description: 'Controlled or initial selected emoji string.' },
      { name: 'inline / columns', type: 'boolean / number', default: 'false / 8', description: 'Render inline instead of a trigger popover, and number of grid columns.' },
      { name: 'skinTone / recent / maxRecent', type: 'EmojiSkinTone / string[] / number', default: "'' / [] / 12", description: 'Fitzpatrick skin-tone modifier and recently used emoji list.' },
      { name: 'recentStorageKey', type: 'string', description: 'Remembers the recently used emojis in the browser under this key (Web: recent-storage-key).' },
      { name: 'clearable / required / disabled / readOnly', type: 'boolean', default: 'false', description: 'Form participation and locking controls.' },
      { name: 'onValueChange / onRecentChange / onSkinToneChange', type: 'callbacks', description: 'Called when an emoji, recent list, or skin tone changes (Web: um-value-change, um-recent-change, um-skin-tone-change).' },
    ],
    example: `import '@umstack/web'

// <um-emoji-picker label="Reaction" name="emoji" default-value="🚀" clearable></um-emoji-picker>`,
  },
]

export function getBySlug(slug: string): ComponentEntry | undefined {
  return registry.find((c) => c.slug === slug)
}
