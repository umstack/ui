import type { ComponentEntry } from './registry'

export type MigrationSource = 'heroui' | 'react-aria'

export interface BilingualText {
  readonly en: string
  readonly uk: string
}

export interface ComponentMappingRow {
  readonly source: string
  readonly umstackSlugs: readonly string[]
  readonly notes: BilingualText
}

export interface PropMappingRow {
  readonly before: string
  readonly after: string
  readonly notes: BilingualText
}

export interface BeforeAfterExample {
  readonly title: BilingualText
  readonly beforeLabel: string
  readonly beforeCode: string
  readonly afterLabel: string
  readonly afterCode: string
}

export interface MigrationGuideData {
  readonly source: MigrationSource
  readonly tabLabel: BilingualText
  readonly summary: BilingualText
  readonly keyDifferences: readonly BilingualText[]
  readonly componentMap: readonly ComponentMappingRow[]
  readonly propMap: readonly PropMappingRow[]
  readonly examples: readonly BeforeAfterExample[]
  readonly checklist: readonly BilingualText[]
}

export const MIGRATION_GUIDES: Readonly<Record<MigrationSource, MigrationGuideData>> = {
  heroui: {
    source: 'heroui',
    tabLabel: { en: 'From HeroUI (NextUI v2)', uk: 'З HeroUI (NextUI v2)' },
    summary: {
      en: 'umstack keeps the familiar NextUI v2 visual language (variants, colours, sizes, radii) while dropping the Tailwind/Framer runtime in favour of plain CSS layers, native HTML controls, and seven framework adapters.',
      uk: 'umstack зберігає знайому візуальну систему NextUI v2 (варіанти, кольори, розміри, заокруглення), але прибирає залежність від Tailwind і Framer на користь нативного HTML, шарів CSS і семи фреймворків.',
    },
    keyDifferences: [
      {
        en: 'No Tailwind CSS or HeroUIProvider required: import @umstack/core/css once and theme with --um-* CSS custom properties.',
        uk: 'Не потрібні Tailwind CSS або HeroUIProvider: імпортуйте @umstack/core/css один раз і налаштовуйте тему через --um-*.',
      },
      {
        en: 'Native HTML controls underneath: Select renders a real <select>, Modal/Drawer/AlertDialog render <dialog>.showModal(), Accordion uses <details>/<summary>, and Progress uses <progress>.',
        uk: 'Нативний HTML під капотом: Select рендерить справжній <select>, Modal/Drawer/AlertDialog — <dialog>.showModal(), Accordion — <details>/<summary>, Progress — <progress>.',
      },
      {
        en: 'Standard DOM boolean and event names: disabled instead of isDisabled, required instead of isRequired, onClick instead of onPress.',
        uk: 'Стандартні імена DOM-властивостей і подій: disabled замість isDisabled, required замість isRequired, onClick замість onPress.',
      },
      {
        en: 'Additional built-in components beyond HeroUI v2: AlertDialog, CommandPalette, DiffViewer, FileViewer, Kanban, Carousel, ChatMessage, MaskedInput, MoneyField, PhoneField, SignaturePad, TransferList, TreeSelect, TreeView, ProductTour, and Charts.',
        uk: 'Додаткові вбудовані компоненти, яких немає в HeroUI v2: AlertDialog, CommandPalette, DiffViewer, FileViewer, Kanban, Carousel, ChatMessage, MaskedInput, MoneyField, PhoneField, SignaturePad, TransferList, TreeSelect, TreeView, ProductTour і графіки.',
      },
    ],
    componentMap: [
      {
        source: 'Button / ButtonGroup',
        umstackSlugs: ['button', 'icon-button', 'button-group'],
        notes: { en: 'Use onClick instead of onPress; use disabled/loading/iconOnly.', uk: 'Використовуйте onClick замість onPress; disabled/loading/iconOnly.' },
      },
      {
        source: 'Input / Textarea / NumberInput / InputOtp',
        umstackSlugs: ['input', 'textarea', 'number-input', 'input-otp'],
        notes: { en: 'Participate natively in <form>, FormData, and form.reset().', uk: 'Нативно працюють із <form>, FormData та form.reset().' },
      },
      {
        source: 'Select / SelectItem',
        umstackSlugs: ['select'],
        notes: { en: 'Native <select> for single choice; move searchable multi-selects to MultiAutocomplete.', uk: 'Нативний <select> для одного вибору; для пошуку й множинного вибору використовуйте MultiAutocomplete.' },
      },
      {
        source: 'Autocomplete',
        umstackSlugs: ['autocomplete', 'multi-autocomplete'],
        notes: { en: 'Single-choice Autocomplete and dedicated MultiAutocomplete with removable chips.', uk: 'Окремі Autocomplete для одного вибору та MultiAutocomplete з чипами.' },
      },
      {
        source: 'DateInput / DatePicker / Calendar',
        umstackSlugs: ['date-input', 'date-picker', 'calendar'],
        notes: { en: 'Pass explicit locale for consistent SSR and browser formatting.', uk: 'Передавайте locale явно для узгодженого форматування в SSR і браузері.' },
      },
      {
        source: 'Checkbox / CheckboxGroup / RadioGroup / Switch / Slider',
        umstackSlugs: ['checkbox', 'checkbox-group', 'radio', 'switch', 'slider'],
        notes: { en: 'Use native checked/defaultChecked/disabled/required; CheckboxGroup uses <fieldset>.', uk: 'Використовуйте нативні checked/defaultChecked/disabled/required; CheckboxGroup будується на <fieldset>.' },
      },
      {
        source: 'Modal / Drawer',
        umstackSlugs: ['modal', 'drawer', 'alert-dialog'],
        notes: { en: 'Backed by native <dialog>; use AlertDialog for destructive confirmations.', uk: 'Побудовано на <dialog>; для підтверджень видалення використовуйте AlertDialog.' },
      },
      {
        source: 'Popover / Tooltip / Dropdown',
        umstackSlugs: ['popover', 'tooltip', 'dropdown', 'menu'],
        notes: { en: 'Use the native Popover API; DropdownItem renders a native <button>.', uk: 'Використовують нативний Popover API; DropdownItem рендерить нативну <button>.' },
      },
      {
        source: 'Tabs / Accordion / Breadcrumbs / Navbar / Pagination / Link',
        umstackSlugs: ['tabs', 'accordion', 'breadcrumb', 'navbar', 'pagination', 'link'],
        notes: { en: 'Accordion uses native <details>; Tabs and Pagination handle RTL arrows automatically.', uk: 'Accordion використовує нативний <details>; Tabs і Pagination автоматично підтримують RTL.' },
      },
      {
        source: 'Table / Listbox / Card / Avatar / User / Badge / Chip / Snippet / Code / Kbd',
        umstackSlugs: ['table', 'list', 'card', 'avatar', 'user', 'badge', 'chip', 'snippet', 'code', 'kbd'],
        notes: { en: 'Card stays a structural container — keep actions on inner buttons or links.', uk: 'Card залишається контейнером — розміщуйте дії на внутрішніх кнопках або посиланнях.' },
      },
      {
        source: 'Alert / Toast / Progress / CircularProgress / Spinner / Skeleton',
        umstackSlugs: ['alert', 'toast', 'progress', 'progress-circle', 'spinner', 'skeleton'],
        notes: { en: 'CircularProgress is named ProgressCircle; both progress controls use native <progress>.', uk: 'CircularProgress називається ProgressCircle; обидва індикатори використовують нативний <progress>.' },
      },
    ],
    propMap: [
      { before: 'isDisabled', after: 'disabled', notes: { en: 'Standard HTML attribute across all adapters.', uk: 'Стандартний HTML-атрибут в усіх адаптерах.' } },
      { before: 'isRequired / isReadOnly', after: 'required / readOnly', notes: { en: 'Forwarded directly to the underlying native control.', uk: 'Передається напряму нативному полю.' } },
      { before: 'isInvalid', after: 'errorMessage / invalid', notes: { en: 'Supplying errorMessage automatically marks the field invalid and wires aria-describedby.', uk: 'Передача errorMessage автоматично позначає поле невалідним і підключає aria-describedby.' } },
      { before: 'isLoading / isIconOnly', after: 'loading / iconOnly', notes: { en: 'Web Components use kebab-case (loading, icon-only).', uk: 'У Web Components використовується kebab-case (loading, icon-only).' } },
      { before: 'onPress', after: 'onClick', notes: { en: 'Native button click handles mouse, touch, Enter, and Space.', uk: 'Нативний click обробляє мишу, дотик, Enter і Space.' } },
      { before: 'isOpen / onOpenChange', after: 'open / onOpenChange', notes: { en: 'Controlled dialogs accept onBeforeClose to veto dismissal.', uk: 'Керовані діалоги підтримують onBeforeClose для заборони закриття.' } },
      { before: 'classNames={{ ... }}', after: '--um-* tokens / className', notes: { en: 'Override CSS variables in a stylesheet after @umstack/core/css.', uk: 'Перевизначайте CSS-змінні --um-* у стилях після @umstack/core/css.' } },
    ],
    examples: [
      {
        title: { en: 'Form with Input, Select, and Button', uk: 'Форма з Input, Select та Button' },
        beforeLabel: 'HeroUI (@heroui/react)',
        beforeCode: `import { Button, Input, Select, SelectItem } from '@heroui/react'

export function CourseForm({ onSave }: { onSave: (fd: FormData) => void }) {
  return (
    <form onSubmit={e => { e.preventDefault(); onSave(new FormData(e.currentTarget)) }}>
      <Input name="title" label="Course title" isRequired isInvalid={false} />
      <Select name="track" label="Track" isRequired>
        <SelectItem key="web">Web</SelectItem>
        <SelectItem key="data">Data</SelectItem>
      </Select>
      <Button type="submit" color="primary" onPress={() => {}}>Save</Button>
    </form>
  )
}`,
        afterLabel: 'umstack (@umstack/react)',
        afterCode: `import '@umstack/core/css'
import { Button, Input, Select } from '@umstack/react'

export function CourseForm({ onSave }: { onSave: (fd: FormData) => void }) {
  return (
    <form onSubmit={e => { e.preventDefault(); onSave(new FormData(e.currentTarget)) }}>
      <Input name="title" label="Course title" required />
      <Select
        name="track"
        label="Track"
        required
        options={[
          { value: 'web', label: 'Web' },
          { value: 'data', label: 'Data' },
        ]}
      />
      <Button type="submit" color="primary">Save</Button>
    </form>
  )
}`,
      },
      {
        title: { en: 'Controlled confirmation dialog', uk: 'Керований діалог підтвердження' },
        beforeLabel: 'HeroUI (@heroui/react)',
        beforeCode: `import { Modal, ModalContent, ModalHeader, ModalBody, ModalFooter, Button } from '@heroui/react'

<Modal isOpen={open} onOpenChange={setOpen}>
  <ModalContent>
    <ModalHeader>Archive course?</ModalHeader>
    <ModalBody>Students can still view past grades.</ModalBody>
    <ModalFooter>
      <Button variant="light" onPress={() => setOpen(false)}>Cancel</Button>
      <Button color="danger" onPress={confirm}>Archive</Button>
    </ModalFooter>
  </ModalContent>
</Modal>`,
        afterLabel: 'umstack (@umstack/react)',
        afterCode: `import { AlertDialog } from '@umstack/react/alert-dialog'

<AlertDialog
  open={open}
  onOpenChange={setOpen}
  title="Archive course?"
  confirmLabel="Archive"
  cancelLabel="Cancel"
  onConfirm={confirm}
>
  Students can still view past grades.
</AlertDialog>`,
      },
    ],
    checklist: [
      { en: 'Import @umstack/core/css once at your app entry; its @layer structure avoids clashing with existing Tailwind styles while migrating screen by screen.', uk: 'Імпортуйте @umstack/core/css один раз у точці входу; @layer не конфліктує з наявним Tailwind під час поступової міграції.' },
      { en: 'Map your brand palette with the playground Theme Builder (#theme-builder) and paste the generated --um-* block into your stylesheet.', uk: 'Налаштуйте палітру бренду в Конструкторі теми (#theme-builder) і додайте згенерований блок --um-*.' },
      { en: 'Replace isDisabled/isRequired/isReadOnly/onPress with standard disabled/required/readOnly/onClick props.', uk: 'Замініть isDisabled/isRequired/isReadOnly/onPress на стандартні disabled/required/readOnly/onClick.' },
      { en: 'Remove HeroUIProvider and Framer Motion once the last HeroUI component is migrated.', uk: 'Видаліть HeroUIProvider і Framer Motion після міграції останнього компонента HeroUI.' },
    ],
  },

  'react-aria': {
    source: 'react-aria',
    tabLabel: { en: 'From React Aria Components', uk: 'З React Aria Components' },
    summary: {
      en: 'React Aria Components provides unstyled headless primitives composed from 4–6 sub-elements per widget. umstack gives you styled, accessible, native-HTML-first components out of the box with a flatter JSX tree and parity across seven frameworks.',
      uk: 'React Aria Components надає нестилізовані примітиви з 4–6 вкладених тегів на кожен віджет. umstack дає готові стилізовані й доступні компоненти на основі нативного HTML із простішою розміткою та підтримкою семи фреймворків.',
    },
    keyDifferences: [
      {
        en: 'Flatter composition for forms and dialogs: one <Input label="..." errorMessage="..." /> replaces TextField + Label + Input + Text + FieldError; one <Modal> replaces DialogTrigger + ModalOverlay + Modal + Dialog + Heading.',
        uk: 'Простіша композиція форм і діалогів: один <Input label="..." errorMessage="..." /> замінює TextField + Label + Input + Text + FieldError; один <Modal> замінює 4–5 обгорток.',
      },
      {
        en: 'Styled out of the box with --um-* tokens and NextUI v2 look, dark mode, high-contrast support, and RTL — no need to style every data-[focused] / data-[pressed] state from scratch.',
        uk: 'Готові стилі з токенами --um-*, темною темою, високим контрастом і RTL — не потрібно описувати кожен data-[focused] стан із нуля.',
      },
      {
        en: 'Native browser primitives first: native <select>, native <dialog>.showModal(), native Popover API, and native <details>/<summary> instead of JS-emulated overlays and portals.',
        uk: 'Пріоритет нативних можливостей браузера: <select>, <dialog>.showModal(), Popover API та <details>/<summary> замість JS-порталів.',
      },
      {
        en: 'Framework-agnostic core: if parts of your stack use Remix 3, Vue, Svelte, Solid, Angular, or plain HTML, the same component contracts and CSS apply everywhere.',
        uk: 'Ядро без прив’язки до React: ті самі контракти та стилі працюють у Remix 3, Vue, Svelte, Solid, Angular і звичайному HTML.',
      },
    ],
    componentMap: [
      {
        source: 'Button / ToggleButton / ToggleButtonGroup',
        umstackSlugs: ['button', 'toggle-button', 'button-group'],
        notes: { en: 'Use native onClick instead of onPress; ToggleButton uses pressed / onPressedChange.', uk: 'Використовуйте нативний onClick замість onPress; у ToggleButton — pressed / onPressedChange.' },
      },
      {
        source: 'TextField + Label + Input + FieldError',
        umstackSlugs: ['input', 'textarea', 'search-input'],
        notes: { en: 'Single component with label, description, errorMessage, and native validation.', uk: 'Один компонент із label, description, errorMessage та нативною валідацією.' },
      },
      {
        source: 'NumberField / SearchField',
        umstackSlugs: ['number-input', 'search-input', 'money-field'],
        notes: { en: 'Use MoneyField directly for currency values instead of manual formatOptions.', uk: 'Для грошових сум використовуйте MoneyField замість ручних formatOptions.' },
      },
      {
        source: 'Select + SelectValue + Popover + ListBox',
        umstackSlugs: ['select'],
        notes: { en: 'Collapses four RAC primitives into one native <select>-backed component.', uk: 'Замінює чотири примітиви RAC одним компонентом на нативному <select>.' },
      },
      {
        source: 'ComboBox',
        umstackSlugs: ['autocomplete', 'multi-autocomplete'],
        notes: { en: 'Includes built-in filtering, keyboard listbox navigation, and multi-select chips.', uk: 'Має вбудовану фільтрацію, клавіатурну навігацію та множинний вибір із чипами.' },
      },
      {
        source: 'DateField / DatePicker / Calendar',
        umstackSlugs: ['date-input', 'date-picker', 'calendar'],
        notes: { en: 'Segmented keyboard dates + popup calendar without requiring @internationalized/date wrappers.', uk: 'Сегментні дати й календар без обов’язкових обгорток @internationalized/date.' },
      },
      {
        source: 'DialogTrigger + ModalOverlay + Modal + Dialog',
        umstackSlugs: ['modal', 'drawer', 'alert-dialog'],
        notes: { en: 'Uses native <dialog>.showModal() for inert background, Escape, and focus restoration.', uk: 'Використовує <dialog>.showModal() для інертного фону, Escape і повернення фокусу.' },
      },
      {
        source: 'MenuTrigger + Popover + Menu + MenuItem',
        umstackSlugs: ['dropdown', 'menu'],
        notes: { en: 'Dropdown opens a native popover menu; Menu provides standalone keyboard menu items.', uk: 'Dropdown відкриває нативне спливаюче меню; Menu підходить для вбудованого меню.' },
      },
      {
        source: 'Disclosure / DisclosureGroup',
        umstackSlugs: ['accordion'],
        notes: { en: 'Native <details>/<summary> with exclusive selection support and Find-in-Page expansion.', uk: 'Нативні <details>/<summary> з підтримкою одного активного пункту та пошуку на сторінці.' },
      },
      {
        source: 'Tabs / TabList / Tab / TabPanel',
        umstackSlugs: ['tabs'],
        notes: { en: 'WAI-ARIA tabs with automatic LTR/RTL arrow-key handling.', uk: 'Вкладки WAI-ARIA з автоматичною підтримкою стрілок у LTR і RTL.' },
      },
      {
        source: 'ListBox / Table / Tree / Breadcrumbs / Tooltip / Popover',
        umstackSlugs: ['list', 'table', 'tree-view', 'breadcrumb', 'tooltip', 'popover'],
        notes: { en: 'All styled and wired for keyboard roving focus and RTL out of the box.', uk: 'Усі стилізовані й налаштовані для клавіатурної навігації та RTL з коробки.' },
      },
    ],
    propMap: [
      { before: 'onPress', after: 'onClick', notes: { en: 'Standard DOM event on real <button> elements.', uk: 'Стандартна DOM-подія на справжніх елементах <button>.' } },
      { before: 'isSelected / onChange', after: 'checked / onChange (or onValueChange)', notes: { en: 'Matches native checkbox/switch semantics.', uk: 'Відповідає нативній семантиці checkbox/switch.' } },
      { before: 'isDisabled / isRequired / isReadOnly', after: 'disabled / required / readOnly', notes: { en: 'Native HTML attributes without the is- prefix.', uk: 'Нативні HTML-атрибути без префікса is-.' } },
      { before: 'isOpen / onOpenChange', after: 'open / onOpenChange', notes: { en: 'Supports both controlled and uncontrolled (defaultOpen) flows.', uk: 'Підтримує керований і некерований (defaultOpen) режими.' } },
      { before: 'I18nProvider locale="uk-UA"', after: 'locale="uk-UA" + dir="rtl"', notes: { en: 'Set dir on the document or container; pass locale on date/number/chart controls.', uk: 'Задавайте dir на документі чи контейнері та locale на датах, числах і графіках.' } },
      { before: 'className={({ isFocused }) => ...}', after: 'CSS classes + --um-* tokens', notes: { en: 'Standard CSS :focus-visible and data-* attributes handle state styling.', uk: 'Стан стилізується стандартними :focus-visible та атрибутами data-*.' } },
    ],
    examples: [
      {
        title: { en: 'Labelled field with helper & validation error', uk: 'Підписане поле з описом та помилкою' },
        beforeLabel: 'React Aria Components',
        beforeCode: `import { TextField, Label, Input, Text, FieldError } from 'react-aria-components'

<TextField name="email" type="email" isRequired isInvalid={Boolean(error)}>
  <Label>Work email</Label>
  <Input />
  <Text slot="description">Used for course announcements.</Text>
  <FieldError>{error}</FieldError>
</TextField>`,
        afterLabel: 'umstack (@umstack/react)',
        afterCode: `import '@umstack/core/css'
import { Input } from '@umstack/react/input'

<Input
  name="email"
  type="email"
  label="Work email"
  description="Used for course announcements."
  errorMessage={error}
  required
/>`,
      },
      {
        title: { en: 'Select control inside a form', uk: 'Вибір Select усередині форми' },
        beforeLabel: 'React Aria Components',
        beforeCode: `import { Select, Label, Button, SelectValue, Popover, ListBox, ListBoxItem } from 'react-aria-components'

<Select name="role" isRequired>
  <Label>Role</Label>
  <Button><SelectValue /></Button>
  <Popover>
    <ListBox>
      <ListBoxItem id="student">Student</ListBoxItem>
      <ListBoxItem id="lecturer">Lecturer</ListBoxItem>
    </ListBox>
  </Popover>
</Select>`,
        afterLabel: 'umstack (@umstack/react)',
        afterCode: `import { Select } from '@umstack/react/select'

<Select
  name="role"
  label="Role"
  required
  options={[
    { value: 'student', label: 'Student' },
    { value: 'lecturer', label: 'Lecturer' },
  ]}
/>`,
      },
    ],
    checklist: [
      { en: 'Import @umstack/core/css once; you can migrate one form or dialog at a time alongside existing React Aria Components.', uk: 'Імпортуйте @umstack/core/css один раз — можна переносити по одній формі чи діалогу поруч із React Aria Components.' },
      { en: 'Collapse multi-element TextField, Select, and ModalOverlay trees into single umstack components.', uk: 'Спростіть багатошарові дерева TextField, Select і ModalOverlay до окремих компонентів umstack.' },
      { en: 'Switch onPress handlers to onClick and remove react-aria-components state-function className callbacks.', uk: 'Замініть onPress на onClick і приберіть колбеки className зі станами.' },
      { en: 'Verify form submission and reset — native controls now participate directly in FormData without hidden inputs.', uk: 'Перевірте надсилання та скидання форм — нативні поля працюють із FormData напряму.' },
    ],
  },
}

export function filterMigrationMappings(
  rows: readonly ComponentMappingRow[],
  query: string,
  entries: readonly Pick<ComponentEntry, 'slug' | 'name'>[],
): ComponentMappingRow[] {
  const q = query.trim().toLocaleLowerCase()
  if (!q) return [...rows]
  const nameBySlug = new Map(entries.map(entry => [entry.slug, entry.name]))
  return rows.filter(row => {
    const names = row.umstackSlugs.map(slug => `${slug} ${nameBySlug.get(slug) ?? ''}`).join(' ')
    const haystack = `${row.source} ${names} ${row.notes.en} ${row.notes.uk}`.toLocaleLowerCase()
    return haystack.includes(q)
  })
}
