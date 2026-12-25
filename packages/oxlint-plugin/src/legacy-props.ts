import type { Framework } from './jsx.js'

/** Props of HeroUI and NextUI 2, where umstack got its look, under the names that umstack uses. */
export interface LegacyProp {
  old: string
  current: string
  components: readonly string[]
  /** The adapters where the components have the current prop. All three when it is missing. */
  frameworks?: readonly Framework[]
  /** Remix takes the current prop inside `setup`, not next to it. */
  remixSetup?: true
}

/** `test/legacy-props.test.ts` checks every entry against the types of the adapters. */
export const legacyProps: readonly LegacyProp[] = [
  {
    old: 'isDisabled',
    current: 'disabled',
    components: [
      'Autocomplete', 'Avatar', 'Button', 'ButtonGroup', 'Checkbox', 'CheckboxGroup', 'DateInput', 'DatePicker', 'DropdownItem', 'Input', 'Link',
      'Listbox', 'ListboxItem', 'MenuItem', 'NumberInput', 'Pagination', 'Radio', 'RadioGroup', 'Select', 'Slider', 'Switch', 'Tab', 'Textarea', 'ToggleButton',
    ],
  },
  { old: 'isDisabled', current: 'disabled', components: ['Card', 'Chip'], remixSetup: true },
  { old: 'isLoading', current: 'loading', components: ['Button'] },
  { old: 'isIconOnly', current: 'iconOnly', components: ['Button', 'ToggleButton'], remixSetup: true },
  {
    old: 'isRequired',
    current: 'required',
    components: ['Autocomplete', 'Checkbox', 'CheckboxGroup', 'DateInput', 'DatePicker', 'Input', 'NumberInput', 'RadioGroup', 'Select', 'Switch', 'Textarea'],
  },
  { old: 'isReadOnly', current: 'readOnly', components: ['Autocomplete', 'Calendar', 'Checkbox', 'CheckboxGroup', 'DateInput', 'NumberInput', 'Switch', 'Textarea'] },
  { old: 'isReadOnly', current: 'readOnly', components: ['Input'], frameworks: ['react', 'remix'] },
  { old: 'isInvalid', current: 'validationState', components: ['CheckboxGroup'] },
  { old: 'isInvalid', current: 'validationState', components: ['Input'], frameworks: ['react', 'remix'] },
  { old: 'isSelected', current: 'checked', components: ['Checkbox', 'Switch'] },
  { old: 'defaultSelected', current: 'defaultChecked', components: ['Checkbox', 'Switch'] },
  { old: 'isIndeterminate', current: 'indeterminate', components: ['Checkbox'] },
  { old: 'isIndeterminate', current: 'indeterminate', components: ['Progress'], remixSetup: true },
  { old: 'isStriped', current: 'striped', components: ['Progress', 'Table'], remixSetup: true },
  { old: 'isClearable', current: 'clearable', components: ['Autocomplete', 'Select', 'Textarea'], remixSetup: true },
  { old: 'isOpen', current: 'open', components: ['Drawer', 'Dropdown', 'Modal', 'Popover'] },
  { old: 'isDismissable', current: 'dismissable', components: ['Drawer', 'Modal'], frameworks: ['react', 'remix'] },
  { old: 'isKeyboardDismissDisabled', current: 'keyboardDismissDisabled', components: ['Drawer', 'Modal'], frameworks: ['react', 'remix'] },
  { old: 'isExternal', current: 'external', components: ['Link'], remixSetup: true },
  { old: 'isBlock', current: 'block', components: ['Link'], remixSetup: true },
  { old: 'isBordered', current: 'bordered', components: ['Avatar', 'Navbar'] },
  { old: 'isInvisible', current: 'invisible', components: ['Badge'] },
  { old: 'isDot', current: 'dot', components: ['Badge'] },
  { old: 'isBlurred', current: 'blurred', components: ['Card'], remixSetup: true },
  { old: 'isFooterBlurred', current: 'footerBlurred', components: ['Card'], remixSetup: true },
  { old: 'isHoverable', current: 'hoverable', components: ['Card'], remixSetup: true },
  { old: 'isCompact', current: 'compact', components: ['Accordion', 'Pagination'] },
  { old: 'onPress', current: 'onClick', components: ['Button', 'DropdownItem', 'ListboxItem', 'MenuItem', 'ToggleButton'], frameworks: ['react', 'solid'] },
]

/** Second names that the React dialogs still accept. */
export const reactDialogAliases = {
  noDismiss: { current: 'dismissable', components: ['AlertDialog', 'Drawer', 'Modal'] },
  noKeyboardDismiss: { current: 'keyboardDismissDisabled', components: ['AlertDialog', 'Modal'] },
} as const
