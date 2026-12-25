import type { ComponentEntry } from './registry'

export type MigrationSource = 'heroui' | 'react-aria'

export interface BilingualText {
  readonly en: string
  readonly uk: string
}

export interface ComponentMappingRow {
  /** Names in the old library. */
  readonly source: string
  /** Exports of `@umstack/react` that replace them. Empty when there is no such component. */
  readonly umstack: readonly string[]
  /** Pages of the catalog. */
  readonly slugs: readonly string[]
  readonly notes: BilingualText
}

export interface PropMappingRow {
  readonly before: string
  readonly after: string
  readonly notes: BilingualText
  /** Components and their props that this row speaks about. A test compares them with the types of the package. */
  readonly uses: Readonly<Record<string, readonly string[]>>
}

export interface BeforeAfterExample {
  readonly title: BilingualText
  readonly beforeCode: string
  /** A whole file. A test checks its types. */
  readonly afterCode: string
}

export interface MigrationGuideData {
  /** Name of the old library in code headings. */
  readonly library: string
  readonly tabLabel: BilingualText
  readonly summary: BilingualText
  readonly keyDifferences: readonly BilingualText[]
  readonly componentMap: readonly ComponentMappingRow[]
  readonly propMap: readonly PropMappingRow[]
  readonly examples: readonly BeforeAfterExample[]
  readonly checklist: readonly BilingualText[]
}

const text = (en: string, uk: string): BilingualText => ({ en, uk })
const row = (source: string, umstack: readonly string[], slugs: readonly string[], en: string, uk: string): ComponentMappingRow =>
  ({ source, umstack, slugs, notes: { en, uk } })
const prop = (before: string, after: string, uses: PropMappingRow['uses'], en: string, uk: string): PropMappingRow =>
  ({ before, after, uses, notes: { en, uk } })

/** Plain data, so other tools can turn the guide into text. */
export const MIGRATION_GUIDES: Readonly<Record<MigrationSource, MigrationGuideData>> = {
  heroui: {
    library: 'HeroUI',
    tabLabel: text('From HeroUI', 'З HeroUI'),
    summary: text(
      'This guide is for HeroUI 2, which was called NextUI before. umstack looks almost the same: variants, colours, sizes and corner radii have the same names. The code differs, because umstack uses plain CSS and native HTML elements.',
      'Цей посібник стосується HeroUI 2, яка раніше називалася NextUI. umstack має майже такий самий вигляд: варіанти, кольори, розміри й заокруглення називаються однаково. Код відрізняється, бо umstack використовує звичайний CSS і нативні елементи HTML.',
    ),
    keyDifferences: [
      text('Neither Tailwind CSS nor a provider component is needed. Import @umstack/core/css once and change colours with --um-* variables.', 'Не потрібні ні Tailwind CSS, ні компонент-провайдер. Один раз підключіть @umstack/core/css і змінюйте кольори змінними --um-*.'),
      text('Props have the usual HTML names: disabled, required and readOnly, without “is” at the start.', 'Властивості мають звичні назви з HTML: disabled, required і readOnly, без «is» на початку.'),
      text('Lists in Select and Autocomplete are passed as data, not as nested elements.', 'Списки в Select і Autocomplete передаються як дані, а не як вкладені елементи.'),
      text('Dates are strings such as “2026-09-15”, not objects.', 'Дати — це рядки на кшталт «2026-09-15», а не об’єкти.'),
      text('An error text is visible whenever you pass it. HeroUI also needs isInvalid.', 'Текст помилки видно щоразу, коли ви його передаєте. HeroUI потребує ще й isInvalid.'),
    ],
    componentMap: [
      row('Button, ButtonGroup', ['Button', 'ButtonGroup'], ['button', 'icon-button', 'button-group'], 'Use onClick instead of onPress.', 'Замість onPress використовуйте onClick.'),
      row('Input', ['Input'], ['input'], 'The clear button is on by default. Add noClear to hide it.', 'Кнопка очищення є одразу. Щоб прибрати її, додайте noClear.'),
      row('Textarea', ['Textarea'], ['textarea'], 'It grows with the text, too.', 'Теж збільшується разом із текстом.'),
      row('NumberInput', ['NumberInput', 'MoneyField'], ['number-input', 'money-field'], 'onValueChange returns a string. Use MoneyField for sums of money.', 'onValueChange повертає рядок. Для грошей є MoneyField.'),
      row('InputOtp', ['InputOTP'], ['input-otp'], 'It accepts digits only and sends nothing with a form: keep the value in your state.', 'Приймає лише цифри й нічого не надсилає з формою: зберігайте значення у своєму стані.'),
      row('Select, SelectItem', ['Select', 'MultiAutocomplete'], ['select', 'multi-autocomplete'], 'It is a real <select> with one choice. Use MultiAutocomplete for several.', 'Це справжній <select> з одним вибором. Для кількох є MultiAutocomplete.'),
      row('Autocomplete, AutocompleteItem', ['Autocomplete'], ['autocomplete'], 'Pass the items prop instead of nested elements.', 'Передайте властивість items замість вкладених елементів.'),
      row('Checkbox, CheckboxGroup', ['Checkbox', 'CheckboxGroup'], ['checkbox', 'checkbox-group'], 'Use checked and defaultChecked instead of isSelected.', 'Замість isSelected використовуйте checked і defaultChecked.'),
      row('RadioGroup, Radio', ['RadioGroup', 'Radio'], ['radio'], 'Name the group with aria-label or aria-labelledby: there is no label prop.', 'Назвіть групу через aria-label або aria-labelledby: властивості label немає.'),
      row('Switch', ['Switch'], ['switch'], 'There is no onValueChange. Read event.currentTarget.checked in onChange.', 'onValueChange немає. Беріть event.currentTarget.checked в onChange.'),
      row('Slider', ['Slider'], ['slider'], 'It has one handle. For a range, use two fields.', 'Має один повзунок. Для діапазону використайте два поля.'),
      row('DateInput, DatePicker, Calendar', ['DateInput', 'DatePicker', 'Calendar'], ['date-input', 'date-picker', 'calendar'], 'Values are strings: “2026-09-15”. Limits are min and max.', 'Значення — рядки: «2026-09-15». Межі задають min і max.'),
      row('DateRangePicker, RangeCalendar', ['DatePicker'], ['date-picker'], 'There is no date range. Use two DatePicker fields, for the start and for the end.', 'Вибору діапазону дат немає. Поставте два поля DatePicker: для початку й для кінця.'),
      row('TimeInput', ['Input'], ['input'], 'There is no such component. Use Input with type="time".', 'Такого компонента немає. Використайте Input із type="time".'),
      row('Form', ['Form'], ['form'], 'It works with FormData and reset, too.', 'Теж працює з FormData та reset.'),
      row('Modal, ModalContent', ['Modal', 'ModalHeader', 'ModalBody', 'ModalFooter', 'AlertDialog'], ['modal', 'alert-dialog'], 'Remove ModalContent. Use AlertDialog to confirm something dangerous.', 'Приберіть ModalContent. Для підтвердження небезпечної дії є AlertDialog.'),
      row('Drawer, DrawerContent', ['Drawer', 'DrawerHeader', 'DrawerBody', 'DrawerFooter'], ['drawer'], 'Remove DrawerContent.', 'Приберіть DrawerContent.'),
      row('Popover, PopoverTrigger, PopoverContent', ['Popover'], ['popover'], 'Pass the button as trigger. The rest is the content.', 'Передайте кнопку у trigger. Решта — вміст.'),
      row('Dropdown, DropdownTrigger, DropdownMenu, DropdownItem', ['Dropdown', 'DropdownItem', 'Menu'], ['dropdown', 'menu'], 'Pass the button as trigger, and put DropdownItem directly inside.', 'Передайте кнопку у trigger, а DropdownItem ставте одразу всередину.'),
      row('Tooltip', ['Tooltip'], ['tooltip'], 'This one keeps the name isDisabled.', 'Тут назва isDisabled зберігається.'),
      row('Tabs, Tab', ['Tabs', 'TabList', 'Tab', 'TabPanel'], ['tabs'], 'Tabs and their content are separate: Tab and TabPanel with the same id.', 'Вкладка та її вміст розділені: Tab і TabPanel з однаковим id.'),
      row('Accordion, AccordionItem', ['Accordion', 'AccordionItem'], ['accordion'], 'Use itemKey next to key when you control which items are open.', 'Якщо керуєте відкритими пунктами, разом із key передайте itemKey.'),
      row('Breadcrumbs, BreadcrumbItem', ['Breadcrumbs', 'BreadcrumbItem'], ['breadcrumb'], 'Mark the last item with isCurrent.', 'Останній пункт позначте через isCurrent.'),
      row('Navbar', ['Navbar', 'NavbarBrand', 'NavbarContent', 'NavbarItem', 'NavbarMenuToggle', 'NavbarMenu'], ['navbar'], 'The parts have the same names. There is no NavbarMenuItem: put links into NavbarMenu.', 'Частини називаються так само. NavbarMenuItem немає: ставте посилання в NavbarMenu.'),
      row('Pagination', ['Pagination'], ['pagination'], 'Use onPageChange instead of onChange.', 'Замість onChange використовуйте onPageChange.'),
      row('Link', ['Link'], ['link'], 'Use external instead of isExternal.', 'Замість isExternal використовуйте external.'),
      row('Table', ['Table', 'TableHeader', 'TableColumn', 'TableBody', 'TableRow', 'TableCell'], ['table'], 'Put a TableRow into TableHeader. Rows are ordinary children, not a function.', 'У TableHeader поставте TableRow. Рядки — звичайні вкладені елементи, а не функція.'),
      row('Listbox, ListboxItem', ['Listbox', 'ListboxItem', 'ListboxSection'], ['list'], 'Items have value instead of key.', 'Пункти мають value замість key.'),
      row('Card', ['Card', 'CardHeader', 'CardBody', 'CardFooter'], ['card'], 'Put a link or a button inside instead of making the whole card pressable.', 'Поставте посилання чи кнопку всередину, а не робіть натискною всю картку.'),
      row('Avatar, User', ['Avatar', 'AvatarGroup', 'User'], ['avatar', 'user'], 'Use bordered instead of isBordered.', 'Замість isBordered використовуйте bordered.'),
      row('Badge, Chip', ['Badge', 'Chip'], ['badge', 'chip'], 'The names of variants and colours are the same.', 'Назви варіантів і кольорів збігаються.'),
      row('Image', ['Image'], ['image'], 'fallback is a text that is shown when the picture does not load.', 'fallback — це текст, який видно, коли зображення не завантажилося.'),
      row('Snippet, Code, Kbd', ['Snippet', 'Code', 'Kbd'], ['snippet', 'code', 'kbd'], 'Snippet takes one command.', 'Snippet приймає одну команду.'),
      row('Alert', ['Alert'], ['alert'], 'Pass the description as the content.', 'Опис передайте як вміст.'),
      row('addToast, ToastProvider', ['Toaster', 'useToast', 'createToastQueue'], ['toast'], 'Place Toaster on the page once and add messages with useToast.', 'Один раз поставте на сторінку Toaster і додавайте повідомлення через useToast.'),
      row('Progress', ['Progress'], ['progress'], 'minValue and maxValue have the same names.', 'minValue і maxValue називаються так само.'),
      row('CircularProgress', ['ProgressCircle'], ['progress-circle'], 'Only the name is different.', 'Відрізняється лише назва.'),
      row('Spinner, Skeleton', ['Spinner', 'Skeleton'], ['spinner', 'skeleton'], 'Give Spinner a label, so that it is read aloud.', 'Дайте Spinner властивість label, щоб його було озвучено.'),
      row('Divider, Spacer, ScrollShadow', ['Divider', 'Spacer', 'ScrollShadow'], ['divider', 'spacer', 'scroll-area'], 'Pass the size of Spacer as a CSS length, such as 1rem.', 'Розмір Spacer передавайте як довжину CSS, наприклад 1rem.'),
    ],
    propMap: [
      prop('isDisabled', 'disabled', { Button: ['disabled'], Input: ['disabled'], Select: ['disabled'], Checkbox: ['disabled'], Tooltip: ['isDisabled'] }, 'Only Tooltip keeps isDisabled.', 'Лише Tooltip зберігає isDisabled.'),
      prop('isRequired, isReadOnly', 'required, readOnly', { Input: ['required', 'readOnly'], Checkbox: ['required', 'readOnly'], DateInput: ['required'] }, 'The browser itself checks required fields.', 'Обов’язкові поля перевіряє сам браузер.'),
      prop('isInvalid, errorMessage', 'errorMessage', { Input: ['errorMessage', 'validationState'], Select: ['errorMessage'], DatePicker: ['errorMessage'] }, 'Pass the text only while there is an error. Input also has validationState="invalid" for a red field without a text.', 'Передавайте текст, лише коли є помилка. Input має ще validationState="invalid" для червоного поля без тексту.'),
      prop('onPress', 'onClick', { Button: ['onClick'] }, 'It also works with a finger, Enter and Space.', 'Працює і від дотику, і від Enter та пробілу.'),
      prop('isLoading, isIconOnly', 'loading, iconOnly', { Button: ['loading', 'iconOnly'] }, 'Add aria-label to a button that has only an icon.', 'Кнопці лише з іконкою додайте aria-label.'),
      prop('isSelected, onValueChange', 'checked, onValueChange', { Checkbox: ['checked', 'defaultChecked', 'onValueChange'], Switch: ['checked', 'defaultChecked', 'onChange'] }, 'For Checkbox. Switch has only onChange with a DOM event.', 'Для Checkbox. Switch має лише onChange із подією DOM.'),
      prop('isOpen, onOpenChange, onClose', 'open, onOpenChange', { Modal: ['open', 'onOpenChange', 'onClose', 'onBeforeClose'], Drawer: ['open', 'onOpenChange'], Popover: ['open', 'onOpenChange'], Dropdown: ['open', 'onOpenChange'] }, 'Change your state in onOpenChange. onClose is called after the window has closed. Return false from onBeforeClose to keep it open.', 'Змінюйте свій стан в onOpenChange. onClose викликається вже після закриття. Щоб не закривати вікно, поверніть false з onBeforeClose.'),
      prop('isDismissable, isKeyboardDismissDisabled', 'dismissable, keyboardDismissDisabled', { Modal: ['dismissable', 'keyboardDismissDisabled'], Drawer: ['dismissable', 'keyboardDismissDisabled'] }, 'They mean the same as before.', 'Означають те саме, що й раніше.'),
      prop('selectedKeys, onSelectionChange', 'value, onSelectionChange', { Select: ['value', 'defaultValue', 'onSelectionChange', 'options'] }, 'For Select. You receive the value and the label, not a set.', 'Для Select. Ви отримуєте значення й підпис, а не набір.'),
      prop('minValue, maxValue', 'min, max', { NumberInput: ['min', 'max'], Slider: ['min', 'max'], DatePicker: ['min', 'max'], Progress: ['minValue', 'maxValue'] }, 'Only Progress and ProgressCircle keep the old names.', 'Старі назви зберігають лише Progress і ProgressCircle.'),
      prop('labelPlacement="inside"', 'labelPlacement="inside"', { Input: ['labelPlacement'], Select: ['labelPlacement'] }, 'HeroUI puts the label inside the field by default, umstack above it. Set it yourself to keep the old look.', 'HeroUI ставить підпис усередині поля, а umstack — над ним. Щоб зберегти старий вигляд, задайте його самі.'),
      prop('classNames', 'className, --um-*', { Input: ['className'], Modal: ['className'], Card: ['className'] }, 'There is one class for the whole component. Change colours and sizes with CSS variables.', 'Є один клас для всього компонента. Кольори й розміри змінюйте змінними CSS.'),
    ],
    examples: [
      {
        title: text('A form with a text field and a list', 'Форма з текстовим полем і списком'),
        beforeCode: `import { Button, Input, Select, SelectItem } from '@heroui/react'

export function CourseForm({ onSave }: { onSave: (data: FormData) => void }) {
  return (
    <form onSubmit={event => { event.preventDefault(); onSave(new FormData(event.currentTarget)) }}>
      <Input name="title" label="Course title" isRequired />
      <Select name="format" label="Format" isRequired>
        <SelectItem key="online">Online</SelectItem>
        <SelectItem key="campus">On campus</SelectItem>
      </Select>
      <Button type="submit" color="primary">Save</Button>
    </form>
  )
}`,
        afterCode: `import '@umstack/core/css'
import { Button, Input, Select } from '@umstack/react'

export function CourseForm({ onSave }: { onSave: (data: FormData) => void }) {
  return (
    <form onSubmit={event => { event.preventDefault(); onSave(new FormData(event.currentTarget)) }}>
      <Input name="title" label="Course title" required />
      <Select
        name="format"
        label="Format"
        required
        options={[
          { value: 'online', label: 'Online' },
          { value: 'campus', label: 'On campus' },
        ]}
      />
      <Button type="submit" color="primary">Save</Button>
    </form>
  )
}`,
      },
      {
        title: text('A question before deleting', 'Запитання перед видаленням'),
        beforeCode: `import { Button, Modal, ModalBody, ModalContent, ModalFooter, ModalHeader } from '@heroui/react'

export function DeleteCourse({ open, setOpen, onDelete }: {
  open: boolean
  setOpen: (open: boolean) => void
  onDelete: () => void
}) {
  return (
    <Modal isOpen={open} onOpenChange={setOpen}>
      <ModalContent>
        <ModalHeader>Delete the course?</ModalHeader>
        <ModalBody>All lessons will be deleted.</ModalBody>
        <ModalFooter>
          <Button variant="light" onPress={() => setOpen(false)}>Keep the course</Button>
          <Button color="danger" onPress={onDelete}>Delete the course</Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  )
}`,
        afterCode: `import {
  AlertDialog, AlertDialogBody, AlertDialogFooter, AlertDialogHeader, AlertDialogHeading, Button,
} from '@umstack/react'

export function DeleteCourse({ open, setOpen, onDelete }: {
  open: boolean
  setOpen: (open: boolean) => void
  onDelete: () => void
}) {
  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogHeader>
        <AlertDialogHeading>Delete the course?</AlertDialogHeading>
      </AlertDialogHeader>
      <AlertDialogBody>All lessons will be deleted.</AlertDialogBody>
      <AlertDialogFooter>
        <Button variant="light" onClick={() => setOpen(false)}>Keep the course</Button>
        <Button color="danger" onClick={onDelete}>Delete the course</Button>
      </AlertDialogFooter>
    </AlertDialog>
  )
}`,
      },
    ],
    checklist: [
      text('Install @umstack/core and @umstack/react, and import @umstack/core/css once. Both libraries can work on the same page.', 'Встановіть @umstack/core і @umstack/react та один раз підключіть @umstack/core/css. Обидві бібліотеки можуть працювати на одній сторінці.'),
      text('Move your colours: choose them in the theme builder and copy the finished CSS.', 'Перенесіть кольори: оберіть їх у конструкторі теми й скопіюйте готовий CSS.'),
      text('Replace the components of one screen, starting with buttons and fields.', 'Замініть компоненти одного екрана, починаючи з кнопок і полів.'),
      text('Check that screen with the keyboard, and send and reset its forms.', 'Перевірте цей екран із клавіатури, надішліть і скиньте його форми.'),
      text('When no HeroUI component is left, remove its packages, its provider and its Tailwind plugin.', 'Коли компонентів HeroUI не лишиться, видаліть її пакети, провайдер і плагін Tailwind.'),
    ],
  },

  'react-aria': {
    library: 'React Aria Components',
    tabLabel: text('From React Aria Components', 'З React Aria Components'),
    summary: text(
      'React Aria Components gives you behaviour without styles, and you build each field from several parts. In umstack a component is ready: it has a label, a field, an error text and styles.',
      'React Aria Components дає поведінку без стилів, і кожне поле складається з кількох частин. В umstack компонент уже готовий: має підпис, поле, текст помилки й стилі.',
    ),
    keyDifferences: [
      text('One Input replaces TextField, Label, Input, Text and FieldError.', 'Один Input замінює TextField, Label, Input, Text і FieldError.'),
      text('Styles are included. Change them with --um-* variables instead of styling each state yourself.', 'Стилі вже є. Змінюйте їх змінними --um-*, а не описуйте кожен стан самостійно.'),
      text('Windows open with your own state: pass open and onOpenChange. There is no DialogTrigger.', 'Вікнами керує ваш стан: передайте open і onOpenChange. DialogTrigger немає.'),
      text('Lists in Select and Autocomplete are passed as data, not as nested elements.', 'Списки в Select і Autocomplete передаються як дані, а не як вкладені елементи.'),
      text('Dates are strings such as “2026-09-15”, not objects.', 'Дати — це рядки на кшталт «2026-09-15», а не об’єкти.'),
    ],
    componentMap: [
      row('Button', ['Button'], ['button', 'icon-button'], 'Use onClick instead of onPress.', 'Замість onPress використовуйте onClick.'),
      row('ToggleButton, ToggleButtonGroup', ['ToggleButton', 'ToggleButtonGroup'], ['toggle-button'], 'There is no onChange: pass isSelected and change it in onClick.', 'onChange немає: передайте isSelected і змінюйте його в onClick.'),
      row('TextField, Input, TextArea', ['Input', 'Textarea'], ['input', 'textarea'], 'Pass label, description and errorMessage as props.', 'Передайте label, description і errorMessage як властивості.'),
      row('NumberField', ['NumberInput', 'MoneyField'], ['number-input', 'money-field'], 'onValueChange returns a string. Use MoneyField for sums of money.', 'onValueChange повертає рядок. Для грошей є MoneyField.'),
      row('SearchField', ['SearchInput'], ['search-input'], 'The clear button is already inside.', 'Кнопка очищення вже всередині.'),
      row('Select, SelectValue, ListBox', ['Select'], ['select'], 'It is a real <select>. Pass options instead of the nested parts.', 'Це справжній <select>. Передайте options замість вкладених частин.'),
      row('ComboBox', ['Autocomplete', 'MultiAutocomplete'], ['autocomplete', 'multi-autocomplete'], 'Pass items. Use MultiAutocomplete for several choices.', 'Передайте items. Для кількох варіантів є MultiAutocomplete.'),
      row('Checkbox, CheckboxGroup', ['Checkbox', 'CheckboxGroup'], ['checkbox', 'checkbox-group'], 'The box is already drawn: pass only the text.', 'Квадратик уже намальовано: передайте лише текст.'),
      row('RadioGroup, Radio', ['RadioGroup', 'Radio'], ['radio'], 'Name the group with aria-label or aria-labelledby: there is no label prop.', 'Назвіть групу через aria-label або aria-labelledby: властивості label немає.'),
      row('Switch', ['Switch'], ['switch'], 'onChange gives a DOM event: read event.currentTarget.checked.', 'onChange передає подію DOM: беріть event.currentTarget.checked.'),
      row('Slider, SliderTrack, SliderThumb', ['Slider'], ['slider'], 'It has one handle. For a range, use two fields.', 'Має один повзунок. Для діапазону використайте два поля.'),
      row('DateField, DatePicker, Calendar', ['DateInput', 'DatePicker', 'Calendar'], ['date-input', 'date-picker', 'calendar'], 'Values are strings: “2026-09-15”. Limits are min and max.', 'Значення — рядки: «2026-09-15». Межі задають min і max.'),
      row('DateRangePicker, RangeCalendar', ['DatePicker'], ['date-picker'], 'There is no date range. Use two DatePicker fields, for the start and for the end.', 'Вибору діапазону дат немає. Поставте два поля DatePicker: для початку й для кінця.'),
      row('TimeField', ['Input'], ['input'], 'There is no such component. Use Input with type="time".', 'Такого компонента немає. Використайте Input із type="time".'),
      row('ColorPicker, ColorField, ColorSwatchPicker', ['ColorPicker'], ['color-picker'], 'One component has both the ready colours and the field for a code.', 'Один компонент має і готові кольори, і поле для коду.'),
      row('FileTrigger, DropZone', ['Upload'], ['file-upload'], 'It has both a button and an area for dragging.', 'Має і кнопку, і зону для перетягування.'),
      row('Form', ['Form'], ['form'], 'The browser checks the fields and shows its messages.', 'Поля перевіряє браузер і показує свої повідомлення.'),
      row('DialogTrigger, ModalOverlay, Modal, Dialog, Heading', ['Modal', 'ModalHeader', 'ModalBody', 'ModalFooter', 'Drawer', 'AlertDialog'], ['modal', 'drawer', 'alert-dialog'], 'One Modal replaces all of them. Use AlertDialog instead of role="alertdialog".', 'Один Modal замінює їх усі. Замість role="alertdialog" використовуйте AlertDialog.'),
      row('Popover', ['Popover'], ['popover'], 'Pass the button as trigger. The rest is the content.', 'Передайте кнопку у trigger. Решта — вміст.'),
      row('TooltipTrigger, Tooltip', ['Tooltip'], ['tooltip'], 'Put Tooltip around the button and pass the text as content.', 'Обгорніть кнопку в Tooltip, а текст передайте в content.'),
      row('MenuTrigger, Menu, MenuItem', ['Dropdown', 'DropdownItem', 'Menu', 'MenuItem'], ['dropdown', 'menu'], 'Dropdown opens from a button. Menu is a list that is always visible.', 'Dropdown відкривається з кнопки. Menu — це список, який видно завжди.'),
      row('Disclosure, DisclosureGroup', ['Accordion', 'AccordionItem'], ['accordion'], 'Pass the heading as title.', 'Заголовок передайте в title.'),
      row('Tabs, TabList, Tab, TabPanel', ['Tabs', 'TabList', 'Tab', 'TabPanel'], ['tabs'], 'The parts have the same names, but id is required. TabList takes ariaLabel.', 'Частини називаються так само, але id обов’язковий. TabList приймає ariaLabel.'),
      row('ListBox, ListBoxItem', ['Listbox', 'ListboxItem', 'ListboxSection'], ['list'], 'Items have value instead of id.', 'Пункти мають value замість id.'),
      row('Table, Row, Cell', ['Table', 'TableHeader', 'TableColumn', 'TableBody', 'TableRow', 'TableCell'], ['table'], 'It is a plain table: arrow keys do not move between cells, and you choose rows yourself.', 'Це звичайна таблиця: стрілки не переміщують між клітинками, а вибір рядків ви робите самі.'),
      row('Tree, TreeItem', ['TreeView'], ['tree-view'], 'Pass the whole tree as items.', 'Передайте все дерево в items.'),
      row('TagGroup, Tag', ['Chip'], ['chip', 'tag'], 'Pass onClose to show the remove button.', 'Щоб показати кнопку видалення, передайте onClose.'),
      row('Breadcrumbs, Breadcrumb', ['Breadcrumbs', 'BreadcrumbItem'], ['breadcrumb'], 'Mark the last item with isCurrent.', 'Останній пункт позначте через isCurrent.'),
      row('Link', ['Link'], ['link'], 'Add external for another site.', 'Для іншого сайту додайте external.'),
      row('ProgressBar, Meter', ['Progress', 'ProgressCircle'], ['progress', 'progress-circle'], 'The bar and the label are already drawn.', 'Смугу й підпис уже намальовано.'),
      row('Separator', ['Divider'], ['divider'], 'Only the name is different.', 'Відрізняється лише назва.'),
      row('Toolbar, Group', ['ButtonGroup', 'Stack'], ['button-group', 'stack'], 'There is no toolbar with arrow keys: Tab moves between the buttons.', 'Панелі з керуванням стрілками немає: між кнопками переходять клавішею Tab.'),
    ],
    propMap: [
      prop('onPress', 'onClick', { Button: ['onClick'] }, 'It also works with a finger, Enter and Space.', 'Працює і від дотику, і від Enter та пробілу.'),
      prop('isDisabled, isRequired, isReadOnly', 'disabled, required, readOnly', { Input: ['disabled', 'required', 'readOnly'], Checkbox: ['disabled', 'required', 'readOnly'], Button: ['disabled'], Tooltip: ['isDisabled'] }, 'Only Tooltip keeps isDisabled.', 'Лише Tooltip зберігає isDisabled.'),
      prop('isInvalid, FieldError', 'errorMessage', { Input: ['errorMessage', 'validationState'], Select: ['errorMessage'] }, 'Pass the text only while there is an error. The field becomes invalid by itself.', 'Передавайте текст, лише коли є помилка. Поле саме стане позначеним як неправильне.'),
      prop('onChange(value) in TextField', 'onValueChange', { Input: ['onValueChange'], NumberInput: ['onValueChange'], DatePicker: ['onValueChange'] }, 'It gives the value at once, without an event.', 'Одразу передає значення, без події.'),
      prop('isSelected, onChange in Checkbox', 'checked, onValueChange', { Checkbox: ['checked', 'defaultChecked', 'onValueChange'], Switch: ['checked', 'defaultChecked', 'onChange'] }, 'For Checkbox. Switch has only onChange with a DOM event.', 'Для Checkbox. Switch має лише onChange із подією DOM.'),
      prop('isOpen, onOpenChange', 'open, onOpenChange', { Modal: ['open', 'defaultOpen', 'onOpenChange'], Popover: ['open', 'defaultOpen', 'onOpenChange'] }, 'Use defaultOpen if you do not keep the state yourself.', 'Якщо не зберігаєте стан самі, передайте defaultOpen.'),
      prop('selectedKey, onSelectionChange', 'value, onSelectionChange', { Select: ['value', 'defaultValue', 'onSelectionChange'], Tabs: ['selectedKey', 'onSelectionChange'] }, 'For Select. Tabs keep the old names.', 'Для Select. Tabs зберігають старі назви.'),
      prop('minValue, maxValue', 'min, max', { NumberInput: ['min', 'max'], Slider: ['min', 'max'], DatePicker: ['min', 'max'], Progress: ['minValue', 'maxValue'] }, 'Only Progress and ProgressCircle keep the old names.', 'Старі назви зберігають лише Progress і ProgressCircle.'),
      prop('I18nProvider', 'locale', { DateInput: ['locale'], Calendar: ['locale'], MoneyField: ['locale'] }, 'Pass locale to DateInput, Calendar and MoneyField. Set dir="rtl" on the page for right-to-left languages.', 'Передавайте locale в DateInput, Calendar і MoneyField. Для мов із письмом справа наліво задайте dir="rtl" на сторінці.'),
      prop('className={({ isFocused }) => …}', 'className', { Button: ['className'], Input: ['className'] }, 'It is a string. For states, write ordinary CSS such as :focus-visible and :disabled.', 'Це рядок. Для станів пишіть звичайний CSS, як-от :focus-visible і :disabled.'),
    ],
    examples: [
      {
        title: text('A field with an explanation and an error', 'Поле з поясненням і помилкою'),
        beforeCode: `import { FieldError, Input, Label, Text, TextField } from 'react-aria-components'

export function EmailField({ error }: { error?: string }) {
  return (
    <TextField name="email" type="email" isRequired isInvalid={Boolean(error)}>
      <Label>Work email</Label>
      <Input />
      <Text slot="description">We will send course news here.</Text>
      <FieldError>{error}</FieldError>
    </TextField>
  )
}`,
        afterCode: `import '@umstack/core/css'
import { Input } from '@umstack/react'

export function EmailField({ error }: { error?: string }) {
  return (
    <Input
      name="email"
      type="email"
      label="Work email"
      description="We will send course news here."
      errorMessage={error}
      required
    />
  )
}`,
      },
      {
        title: text('A list in a form', 'Список у формі'),
        beforeCode: `import { Button, Label, ListBox, ListBoxItem, Popover, Select, SelectValue } from 'react-aria-components'

export function RoleField() {
  return (
    <Select name="role" isRequired>
      <Label>Role</Label>
      <Button><SelectValue /></Button>
      <Popover>
        <ListBox>
          <ListBoxItem id="student">Student</ListBoxItem>
          <ListBoxItem id="teacher">Teacher</ListBoxItem>
        </ListBox>
      </Popover>
    </Select>
  )
}`,
        afterCode: `import { Select } from '@umstack/react'

export function RoleField() {
  return (
    <Select
      name="role"
      label="Role"
      required
      options={[
        { value: 'student', label: 'Student' },
        { value: 'teacher', label: 'Teacher' },
      ]}
    />
  )
}`,
      },
    ],
    checklist: [
      text('Install @umstack/core and @umstack/react, and import @umstack/core/css once. Both libraries can work on the same page.', 'Встановіть @umstack/core і @umstack/react та один раз підключіть @umstack/core/css. Обидві бібліотеки можуть працювати на одній сторінці.'),
      text('Start with fields: each of them becomes one component instead of four or five.', 'Почніть із полів: кожне стане одним компонентом замість чотирьох-п’яти.'),
      text('Then replace windows, menus and hints, and move their state to open and onOpenChange.', 'Потім замініть вікна, меню й підказки та перенесіть їхній стан в open і onOpenChange.'),
      text('Check each screen with the keyboard, and send and reset its forms.', 'Перевірте кожен екран із клавіатури, надішліть і скиньте його форми.'),
      text('Remove your old styles for React Aria Components, and then the package.', 'Видаліть свої старі стилі для React Aria Components, а потім і сам пакет.'),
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
    const names = [...row.umstack, ...row.slugs.map(slug => `${slug} ${nameBySlug.get(slug) ?? ''}`)].join(' ')
    const haystack = `${row.source} ${names} ${row.notes.en} ${row.notes.uk}`.toLocaleLowerCase()
    return haystack.includes(q)
  })
}
