import type { Migration, MigrationResult } from '../migrations/index'
import { located } from '../syntax'
import { findAttr, isZeroArgFunction, renameAttr, replaceBooleanTrueAttr, runLibraryCodemod } from './shared'

const REACT_ARIA_PACKAGE = /^react-aria-components$/

const COMPONENT_RENAMES: Record<string, string> = {
  Breadcrumb: 'BreadcrumbItem',
  Cell: 'TableCell',
  Column: 'TableColumn',
  ComboBox: 'Autocomplete',
  ListBox: 'Listbox',
  ListBoxItem: 'ListboxItem',
  ListBoxSection: 'ListboxSection',
  NumberField: 'NumberInput',
  ProgressBar: 'Progress',
  Row: 'TableRow',
  SearchField: 'SearchInput',
  Separator: 'Divider',
  TextField: 'Input',
  Tree: 'TreeView',
}

const UNSUPPORTED_NOTES: Record<string, string> = {
  DialogTrigger: 'In umstack, control `Modal`, `Drawer`, or `Popover` with `open` / `onOpenChange` instead of `DialogTrigger`.',
  TooltipTrigger: 'In umstack, wrap the trigger directly in `<Tooltip content="...">` instead of `TooltipTrigger`.',
  MenuTrigger: 'In umstack, wrap trigger and items in `Dropdown` or `Popover` instead of `MenuTrigger`.',
  ModalOverlay: 'Remove `ModalOverlay`. umstack `Modal` uses the native `<dialog>` top layer and `backdrop` prop.',
  Dialog: 'Replace `Dialog` with `Modal` / `ModalHeader` / `ModalBody` / `ModalFooter` (or `AlertDialog`).',
  Label: 'In umstack form fields, pass `label="..."` as a prop (or use children on `Checkbox`, `Radio`, `Switch`).',
  FieldError: 'In umstack form fields, pass `errorMessage="..."` directly on the field.',
  Text: 'Pass helper text via `description="..."` on fields or use plain HTML text elements.',
  SliderTrack: 'umstack `Slider` renders the native range track and thumb internally; remove `SliderTrack`.',
  SliderThumb: 'umstack `Slider` renders the native range thumb internally; remove `SliderThumb`.',
  SliderOutput: 'umstack `Slider` displays its value via `showValue`; remove `SliderOutput`.',
  Input: 'When migrating React Aria `TextField` + `Input`, collapse them into a single umstack `<Input label="..." />`.',
  TextArea: 'Replace `TextField` + `TextArea` with umstack `<Textarea label="..." />`.',
  Group: 'Use native `<fieldset>` or umstack layout primitives (`Stack`, `ButtonGroup`) instead of React Aria `Group`.',
}

const CHECKED_COMPONENTS = new Set(['Checkbox', 'Switch'])
const OPEN_COMPONENTS = new Set(['Modal', 'Popover', 'Tooltip'])
const PRESS_COMPONENTS = new Set(['Button', 'Link', 'ToggleButton'])

export function migrateFromReactAria(path: string, source: string, adapter = 'react'): MigrationResult {
  return runLibraryCodemod(path, source, adapter, {
    sourceHint: /react-aria-components/,
    sourcePattern: REACT_ARIA_PACKAGE,
    sourceLabel: 'React Aria Components',
    componentRenames: COMPONENT_RENAMES,
    unsupportedNotes: UNSUPPORTED_NOTES,
    transformElement(element, name, _source, edits, manual) {
      const opening = element.openingElement

      if (name !== 'Tooltip') renameAttr(opening, 'isDisabled', 'disabled', edits, manual)
      renameAttr(opening, 'isRequired', 'required', edits, manual)
      renameAttr(opening, 'isReadOnly', 'readOnly', edits, manual)
      renameAttr(opening, 'isIndeterminate', 'indeterminate', edits, manual)

      if (CHECKED_COMPONENTS.has(name)) {
        renameAttr(opening, 'isSelected', 'checked', edits, manual)
        renameAttr(opening, 'defaultSelected', 'defaultChecked', edits, manual)
      }

      if (OPEN_COMPONENTS.has(name)) {
        renameAttr(opening, 'isOpen', 'open', edits, manual)
      }

      if (name === 'Modal') {
        renameAttr(opening, 'isDismissable', 'dismissable', edits, manual)
        renameAttr(opening, 'isKeyboardDismissDisabled', 'keyboardDismissDisabled', edits, manual)
      }

      replaceBooleanTrueAttr(
        opening,
        'isInvalid',
        'validationState="invalid"',
        'validationState',
        'Replace dynamic `isInvalid` with `validationState={condition ? "invalid" : undefined}` or `errorMessage`.',
        edits,
        manual,
      )

      const onPress = findAttr(opening, 'onPress')
      if (onPress && PRESS_COMPONENTS.has(name)) {
        if (isZeroArgFunction(onPress)) {
          renameAttr(opening, 'onPress', 'onClick', edits, manual)
        } else {
          manual.push({
            offset: located(onPress).start,
            message: '`onPress` receives a React Aria PressEvent while umstack `onClick` receives a DOM MouseEvent. Verify the handler arguments before renaming to `onClick`.',
          })
        }
      }

      if (name === 'Checkbox') {
        renameAttr(opening, 'onChange', 'onValueChange', edits, manual)
      } else if (name === 'Switch') {
        const onChange = findAttr(opening, 'onChange')
        if (onChange) {
          manual.push({
            offset: located(onChange).start,
            message: 'React Aria `Switch` passes a boolean to `onChange`, whereas umstack `Switch` passes a DOM `ChangeEvent<HTMLInputElement>` (read `event.currentTarget.checked`).',
          })
        }
      }

      const className = findAttr(opening, 'className')
      if (
        className?.value?.type === 'JSXExpressionContainer'
        && (className.value.expression.type === 'ArrowFunctionExpression' || className.value.expression.type === 'FunctionExpression')
      ) {
        manual.push({
          offset: located(className).start,
          message: 'umstack `className` expects a string instead of a React Aria render function. Style states with CSS `data-*` selectors instead.',
        })
      }

      for (const child of element.children) {
        if (
          child.type === 'JSXExpressionContainer'
          && (child.expression.type === 'ArrowFunctionExpression' || child.expression.type === 'FunctionExpression')
        ) {
          manual.push({
            offset: located(child).start,
            message: `umstack \`${name}\` does not take a React Aria render-prop child function. Pass JSX children directly.`,
          })
        }
      }
    },
  })
}

export const fromReactAria: Migration = {
  name: 'from-react-aria',
  changed: '2026-12-25',
  summary: 'Migrate React Aria Components imports and props (`react-aria-components`) to `@umstack/react`',
  files: /\.[cm]?[jt]sx?$/,
  migrate(path, source) {
    return migrateFromReactAria(path, source, 'react')
  },
}
