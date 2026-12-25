import type { Migration, MigrationResult } from '../migrations/index'
import { located } from '../syntax'
import { findAttr, isZeroArgFunction, renameAttr, replaceBooleanTrueAttr, runLibraryCodemod } from './shared'

const HEROUI_PACKAGE = /^(?:@heroui|@nextui-org)\/[a-z0-9-]+$/

const COMPONENT_RENAMES: Record<string, string> = {
  CircularProgress: 'ProgressCircle',
  useDisclosure: 'useDisclosure',
}

const UNSUPPORTED_NOTES: Record<string, string> = {
  HeroUIProvider: 'Remove `HeroUIProvider`. umstack needs no root provider — import `@umstack/core/css` once in your application entry.',
  NextUIProvider: 'Remove `NextUIProvider`. umstack needs no root provider — import `@umstack/core/css` once in your application entry.',
  ModalContent: 'Remove `ModalContent`. In umstack, place `ModalHeader`, `ModalBody`, and `ModalFooter` directly inside `Modal`.',
  DrawerContent: 'Remove `DrawerContent`. In umstack, place `DrawerHeader`, `DrawerBody`, and `DrawerFooter` directly inside `Drawer`.',
  PopoverTrigger: 'In umstack, pass the trigger element to `Popover` directly instead of wrapping it in `PopoverTrigger`.',
  PopoverContent: 'In umstack, pass popover content directly inside `Popover` instead of `PopoverContent`.',
  DropdownTrigger: 'In umstack, pass the trigger to `Dropdown` directly instead of `DropdownTrigger`.',
  DropdownMenu: 'In umstack, render `DropdownItem` children directly inside `Dropdown` instead of `DropdownMenu`.',
  SelectItem: 'In umstack, pass an `options` array to `Select` instead of `SelectItem` children.',
  AutocompleteItem: 'In umstack, pass an `items` array to `Autocomplete` instead of `AutocompleteItem` children.',
}

const COMPONENT_NOTES: Record<string, string> = {
  useDisclosure: '`useDisclosure` in umstack returns `{ isOpen, open, close, toggle, setOpen }` instead of HeroUI’s `{ isOpen, onOpen, onClose, onOpenChange }`. Update destructured names.',
}

const OPEN_COMPONENTS = new Set(['Modal', 'Drawer', 'AlertDialog', 'Popover', 'Tooltip', 'Dropdown'])
const CHECKED_COMPONENTS = new Set(['Checkbox', 'Switch'])
const DISMISS_COMPONENTS = new Set(['Modal', 'Drawer', 'AlertDialog'])
const PRESS_COMPONENTS = new Set(['Button', 'Link', 'ToggleButton'])

export function migrateFromHeroUI(path: string, source: string, adapter = 'react'): MigrationResult {
  return runLibraryCodemod(path, source, adapter, {
    sourceHint: /@heroui\/|@nextui-org\//,
    sourcePattern: HEROUI_PACKAGE,
    sourceLabel: 'HeroUI',
    componentRenames: COMPONENT_RENAMES,
    unsupportedNotes: UNSUPPORTED_NOTES,
    componentNotes: COMPONENT_NOTES,
    transformElement(element, name, _source, edits, manual) {
      const opening = element.openingElement

      if (name !== 'Tooltip') renameAttr(opening, 'isDisabled', 'disabled', edits, manual)
      renameAttr(opening, 'isLoading', 'loading', edits, manual)
      renameAttr(opening, 'isIconOnly', 'iconOnly', edits, manual)
      renameAttr(opening, 'isRequired', 'required', edits, manual)
      renameAttr(opening, 'isReadOnly', 'readOnly', edits, manual)
      renameAttr(opening, 'isFullWidth', 'fullWidth', edits, manual)
      renameAttr(opening, 'isExternal', 'external', edits, manual)
      renameAttr(opening, 'isIndeterminate', 'indeterminate', edits, manual)

      if (name === 'Select') {
        renameAttr(opening, 'isClearable', 'clearable', edits, manual)
      } else {
        const clearable = findAttr(opening, 'isClearable')
        if (clearable) {
          manual.push({
            offset: located(clearable).start,
            message: `umstack \`${name}\` enables the clear button by default (use \`noClear\` to disable it). Review \`isClearable\`.`,
          })
        }
      }

      if (CHECKED_COMPONENTS.has(name)) {
        renameAttr(opening, 'isSelected', 'checked', edits, manual)
        renameAttr(opening, 'defaultSelected', 'defaultChecked', edits, manual)
      }

      if (OPEN_COMPONENTS.has(name)) {
        renameAttr(opening, 'isOpen', 'open', edits, manual)
      }

      if (DISMISS_COMPONENTS.has(name)) {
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
            message: '`onPress` receives a HeroUI PressEvent while umstack `onClick` receives a DOM MouseEvent. Verify the handler arguments before renaming to `onClick`.',
          })
        }
      }

      const classNames = findAttr(opening, 'classNames')
      if (classNames) {
        manual.push({
          offset: located(classNames).start,
          message: 'umstack does not use HeroUI slot `classNames`. Style the component with `className` and `--um-*` CSS custom properties.',
        })
      }
    },
  })
}

export const fromHeroUI: Migration = {
  name: 'from-heroui',
  changed: '2026-12-25',
  summary: 'Migrate HeroUI / NextUI v2 imports and props (`@heroui/*`, `@nextui-org/*`) to `@umstack/react`',
  files: /\.[cm]?[jt]sx?$/,
  migrate(path, source) {
    return migrateFromHeroUI(path, source, 'react')
  },
}
