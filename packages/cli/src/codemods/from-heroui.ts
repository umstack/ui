import type { JSXElement, Node } from '@babel/types'
import type { Edit } from '../edits'
import type { MigrationResult } from '../migrations/index'
import { isFunction, located, walk } from '../syntax'
import { convertLibrary, findAttribute, ignoresArguments, valueOf } from './convert'
import type { ComponentRule, ElementContext, LibraryRules, PropOutcome, PropRule } from './convert'
import { addProps, callback, checkedFromEvent, invalidWhen, names, notFunction, oneOf, press, removeProp, rename, same, text } from './rules'

const look = { variant: same, color: same, size: same, radius: same, className: same }
const ends = { startContent: same, endContent: same }

const field: Record<string, PropRule> = {
  ...names,
  ...look,
  ...ends,
  name: same,
  value: same,
  defaultValue: same,
  placeholder: same,
  label: text,
  description: text,
  errorMessage: text,
  labelPlacement: oneOf('inside', 'outside', 'outside-left'),
  minLength: same,
  maxLength: same,
  isDisabled: rename('disabled'),
  isReadOnly: rename('readOnly'),
  isRequired: rename('required'),
  onChange: same,
  onValueChange: same,
  onClear: callback,
  // These two depend on other props; `fieldElement` converts them.
  isInvalid: same,
  isClearable: same,
}

const toggle: Record<string, PropRule> = {
  ...names,
  color: same,
  size: same,
  className: same,
  disableAnimation: same,
  name: same,
  value: same,
  isSelected: rename('checked'),
  defaultSelected: rename('defaultChecked'),
  isDisabled: rename('disabled'),
  isReadOnly: rename('readOnly'),
  isRequired: rename('required'),
  onChange: same,
}

/**
 * HeroUI shows `errorMessage` only while `isInvalid` is set, and the clear button only on request.
 * umstack shows an error text whenever it gets one, and `Input` has the clear button unless `noClear` is set.
 */
function fieldElement(kind: 'Input' | 'Textarea') {
  return (element: JSXElement, context: ElementContext): PropOutcome => {
    const { openingElement: opening } = element
    const edits: Edit[] = []
    const added: string[] = []

    const invalid = invalidWhen(element, context)
    const error = findAttribute(opening, 'errorMessage')
    if (error && !invalid) return { refuse: 'HeroUI shows `errorMessage` only for invalid input, umstack always. Add `isInvalid`, or remove the text.' }
    if (invalid) {
      const attribute = findAttribute(opening, 'isInvalid')!
      if (error) {
        const value = valueOf(error)!
        edits.push(removeProp(attribute, context))
        if (invalid.condition !== true) {
          const { start, end } = located(error)
          edits.push({ start, end, text: `errorMessage={${invalid.condition} ? ${jsText(value, context)} : undefined}` })
        }
      } else if (kind === 'Textarea') {
        return { refuse: 'umstack `Textarea` is invalid only while it has an `errorMessage`.' }
      } else {
        const { start, end } = located(attribute)
        edits.push({ start, end, text: invalid.condition === true ? 'validationState="invalid"' : `validationState={${invalid.condition} ? 'invalid' : undefined}` })
      }
    }

    const clearable = findAttribute(opening, 'isClearable')
    const hasClear = findAttribute(opening, 'onClear') !== undefined
    if (clearable) {
      const value = valueOf(clearable)
      const always = hasClear || !value || (value.type === 'BooleanLiteral' && value.value)
      const { start, end } = located(clearable)
      if (kind === 'Textarea') edits.push({ start, end, text: always ? 'clearable' : `clearable={${context.slice(value!)}}` })
      else if (always) edits.push(removeProp(clearable, context))
      else edits.push({ start, end, text: `noClear={!(${context.slice(value!)})}` })
    } else if (kind === 'Textarea' && hasClear) {
      added.push('clearable')
    } else if (kind === 'Input' && !hasClear) {
      added.push('noClear')
    }

    // HeroUI puts the label inside unless told otherwise, umstack above.
    if (findAttribute(opening, 'label') && !findAttribute(opening, 'labelPlacement')) added.push('labelPlacement="inside"')
    if (added.length > 0) edits.push(addProps(element, added.join(' ')))
    return { edits }
  }
}

/** A string attribute has no escapes, so it is written again as a JavaScript string. */
function jsText(value: Node, context: ElementContext): string {
  return value.type === 'StringLiteral' ? JSON.stringify(value.value) : `(${context.slice(value)})`
}

/** HeroUI closes a dialog through `onClose` alone. umstack asks through `onOpenChange` and reports `onClose` afterwards. */
const modalClose: PropRule = attribute => {
  const { start, end } = located(attribute.name)
  return { edits: [{ start, end, text: 'onOpenChange' }] }
}

function dialogElement(element: JSXElement, context: ElementContext): PropOutcome {
  const { openingElement: opening } = element
  const close = findAttribute(opening, 'onClose')
  if (close && findAttribute(opening, 'onOpenChange')) {
    return { refuse: 'Both `onClose` and `onOpenChange` are set. umstack asks to close through `onOpenChange` only.' }
  }
  const handler = close ? valueOf(close) : undefined
  if (close && !(handler && ignoresArguments(handler, context))) {
    return { refuse: 'umstack sends the new state to `onOpenChange`, and this `onClose` handler may read it. Use `onClose={() => handler()}` and run the codemod again.' }
  }
  return { edits: [] }
}

/** `ModalContent` has no umstack counterpart. Its content moves up when nothing depends on the wrapper. */
function unwrap(element: JSXElement, context: ElementContext): PropOutcome {
  const { openingElement: opening, closingElement: closing } = element
  if (!closing) return { edits: [removeLine(located(element).start, located(element).end, context)] }
  const content = element.children.filter(child => !(child.type === 'JSXText' && child.value.trim() === ''))
  const [only] = content
  let start = located(opening).end
  let end = located(closing).start
  if (only?.type === 'JSXExpressionContainer' && isFunction(only.expression)) {
    const render = only.expression
    if (content.length > 1 || render.type !== 'ArrowFunctionExpression' || render.body.type === 'BlockStatement') {
      return { refuse: 'Its content is a function with its own code.' }
    }
    const [close, ...others] = render.params
    if (others.length > 0 || (close && (close.type !== 'Identifier' || uses(render.body, close.name)))) {
      return { refuse: 'Its content uses the `onClose` function that HeroUI passes in. Close the dialog through your own state, or give the button `data-dialog-close` in umstack.' }
    }
    if (render.body.type !== 'JSXElement' && render.body.type !== 'JSXFragment') return { refuse: 'Its content is not written as JSX.' }
    if (hasComment(context, located(only).start, located(render.body).start) || hasComment(context, located(render.body).end, located(only).end)) {
      return { refuse: 'Comments around its content function would be lost.' }
    }
    start = located(render.body).start
    end = located(render.body).end
  }
  return {
    edits: [
      removeLine(located(opening).start, start, context),
      removeLine(end, located(closing).end, context),
    ],
  }
}

/** Deletes a range, and the rest of its line when nothing else is on it. */
function removeLine(start: number, end: number, { source }: ElementContext): Edit {
  const lineStart = source.lastIndexOf('\n', start - 1) + 1
  const lineEnd = source.indexOf('\n', end)
  if (lineEnd !== -1 && source.slice(lineStart, start).trim() === '' && source.slice(end, lineEnd).trim() === '') {
    return { start: lineStart, end: lineEnd + 1, text: '' }
  }
  return { start, end, text: '' }
}

function uses(node: Node, name: string): boolean {
  let found = false
  walk(node, child => { if (child.type === 'Identifier' && child.name === name) found = true })
  return found
}

function hasComment({ file }: ElementContext, start: number, end: number): boolean {
  return (file.comments ?? []).some(comment => (comment.start ?? 0) >= start && (comment.end ?? 0) <= end)
}

function dialog(name: 'Modal' | 'Drawer', props: Record<string, PropRule>): Record<string, ComponentRule> {
  const sections = [`${name}Header`, `${name}Body`, `${name}Footer`]
  const part = { root: name, props: { className: same } }
  return {
    [name]: {
      to: name,
      props: {
        ...names,
        ...props,
        id: same,
        className: same,
        hideCloseButton: same,
        disableAnimation: same,
        defaultOpen: same,
        isOpen: rename('open'),
        onOpenChange: same,
        onClose: modalClose,
        isDismissable: rename('dismissable'),
        isKeyboardDismissDisabled: rename('keyboardDismissDisabled'),
      },
      parts: [`${name}Content`, ...sections],
      requires: `${name}Content`,
      element: dialogElement,
    },
    [`${name}Content`]: { to: null, root: name, props: {}, parts: sections, element: unwrap },
    [`${name}Header`]: { ...part, to: `${name}Header`, props: { className: same, id: same } },
    [`${name}Body`]: { ...part, to: `${name}Body`, props: { className: same, id: same } },
    [`${name}Footer`]: { ...part, to: `${name}Footer` },
  }
}

const cardPart = { root: 'Card', props: { className: same } }

export const heroUI: LibraryRules = {
  label: 'HeroUI',
  hint: /@heroui\/|@nextui-org\//,
  source: /^(?:@heroui|@nextui-org)\/[a-z0-9-]+$/,
  components: {
    Avatar: {
      to: 'Avatar',
      children: 'none',
      props: { color: same, size: same, radius: same, className: same, src: same, alt: same, name: same, icon: same, fallback: same, isBordered: rename('bordered'), isDisabled: rename('disabled') },
    },
    Badge: {
      to: 'Badge',
      props: { variant: same, color: same, size: same, className: same, content: text, placement: same, shape: same, showOutline: same, disableAnimation: same, isInvisible: rename('invisible'), isDot: rename('dot') },
    },
    Button: {
      to: 'Button',
      forwardsAttributes: true,
      props: {
        ...look, ...ends, id: same, ref: same, type: same, name: same, value: same, form: same, formAction: same, title: same, style: same,
        autoFocus: same, tabIndex: same, fullWidth: same, spinner: same, spinnerPlacement: same, disableRipple: same, disableAnimation: same,
        onClick: same, onPress: press, isDisabled: rename('disabled'), isLoading: rename('loading'), isIconOnly: rename('iconOnly'),
      },
    },
    ButtonGroup: {
      to: 'ButtonGroup',
      forwardsAttributes: true,
      parts: ['Button'],
      props: { ...look, id: same, style: same, fullWidth: same, isDisabled: rename('disabled') },
    },
    Card: {
      to: 'Card',
      parts: ['CardHeader', 'CardBody', 'CardFooter'],
      props: { radius: same, shadow: same, fullWidth: same, disableAnimation: same, className: same, isBlurred: rename('blurred'), isFooterBlurred: rename('footerBlurred'), isHoverable: rename('hoverable'), isDisabled: rename('disabled') },
    },
    CardHeader: { ...cardPart, to: 'CardHeader' },
    CardBody: { ...cardPart, to: 'CardBody' },
    CardFooter: { ...cardPart, to: 'CardFooter' },
    Checkbox: {
      to: 'Checkbox',
      props: { ...toggle, radius: same, lineThrough: same, icon: notFunction, isIndeterminate: rename('indeterminate'), onValueChange: same },
    },
    Chip: {
      to: 'Chip',
      props: { ...look, ...ends, avatar: same, isDisabled: rename('disabled'), onClose: callback },
    },
    Code: { to: 'Code', props: { color: same, size: same, radius: same, className: same } },
    Divider: { to: 'Divider', children: 'none', props: { orientation: same, className: same } },
    ...dialog('Drawer', { size: oneOf('sm', 'md', 'lg', 'xl', 'full'), placement: same }),
    Input: {
      to: 'Input',
      forwardsAttributes: true,
      children: 'none',
      props: {
        ...field, id: same, type: same, autoComplete: same, autoFocus: same, tabIndex: same, form: same, min: same, max: same, step: same,
        pattern: same, inputMode: same, title: same, onBlur: same, onFocus: same, ref: rename('inputRef'),
      },
      element: fieldElement('Input'),
    },
    Link: {
      to: 'Link',
      props: { ...names, color: same, size: same, underline: same, href: same, showAnchorIcon: same, disableAnimation: same, className: same, isBlock: rename('block'), isDisabled: rename('disabled'), isExternal: rename('external') },
    },
    ...dialog('Modal', { size: same, radius: same, placement: same, shadow: same, backdrop: same, scrollBehavior: same }),
    Progress: {
      to: 'Progress',
      children: 'none',
      props: { color: same, size: same, radius: same, className: same, value: same, minValue: same, maxValue: same, disableAnimation: same, label: text, valueLabel: text, showValueLabel: same, isStriped: rename('striped'), isIndeterminate: rename('indeterminate') },
    },
    Skeleton: { to: 'Skeleton', props: { isLoaded: same, disableAnimation: same, className: same } },
    Spinner: {
      to: 'Spinner',
      children: 'none',
      props: { variant: same, size: same, className: same, label: same, color: oneOf('default', 'primary', 'secondary', 'success', 'warning', 'danger') },
    },
    Switch: { to: 'Switch', props: { ...toggle, ...ends, id: same, thumbIcon: notFunction, onValueChange: checkedFromEvent } },
    Textarea: { to: 'Textarea', children: 'none', props: field, element: fieldElement('Textarea') },
    Tooltip: {
      to: 'Tooltip',
      props: {
        content: same, color: same, radius: same, delay: same, closeDelay: same, showArrow: same, isDisabled: same, disableAnimation: same, className: same,
        placement: oneOf('top', 'top-start', 'top-end', 'bottom', 'bottom-start', 'bottom-end', 'left', 'left-start', 'left-end', 'right', 'right-start', 'right-end'),
      },
    },
  },
  hooks: {
    useDisclosure: {
      to: 'useDisclosure',
      returns: { isOpen: 'isOpen', onOpen: 'open', onClose: 'close', onOpenChange: 'toggle' },
      handlers: new Set(['onOpen', 'onClose', 'onOpenChange']),
    },
  },
  notes: {
    HeroUIProvider: 'umstack needs no provider. Remove it when no HeroUI component is left, and import `@umstack/core/css` once.',
    NextUIProvider: 'umstack needs no provider. Remove it when no NextUI component is left, and import `@umstack/core/css` once.',
    Autocomplete: 'umstack `Autocomplete` takes an `items` array instead of `AutocompleteItem` children.',
    AutocompleteItem: 'umstack `Autocomplete` takes an `items` array.',
    CircularProgress: 'umstack calls it `ProgressCircle`. It takes `label` instead of `aria-label`, and shows progress unless `indeterminate` is set.',
    Dropdown: 'umstack `Dropdown` holds the trigger and `DropdownItem` children without `DropdownTrigger` and `DropdownMenu`.',
    DropdownItem: 'Convert it together with `Dropdown`.',
    DropdownMenu: 'umstack `Dropdown` holds `DropdownItem` children directly.',
    DropdownTrigger: 'umstack `Dropdown` takes the trigger directly.',
    Popover: 'umstack `Popover` takes the trigger as a prop instead of `PopoverTrigger` and `PopoverContent`.',
    PopoverContent: 'Convert it together with `Popover`.',
    PopoverTrigger: 'Convert it together with `Popover`.',
    Select: 'umstack `Select` takes an `options` array and one value instead of `SelectItem` children and a set of keys.',
    SelectItem: 'umstack `Select` takes an `options` array.',
  },
  plainContainers: new Set([
    'HeroUIProvider', 'NextUIProvider', 'Accordion', 'AccordionItem', 'Card', 'CardHeader', 'CardBody', 'CardFooter',
    'Drawer', 'DrawerContent', 'DrawerHeader', 'DrawerBody', 'DrawerFooter', 'Form',
    'Modal', 'ModalContent', 'ModalHeader', 'ModalBody', 'ModalFooter',
    'Navbar', 'NavbarBrand', 'NavbarContent', 'NavbarItem', 'ScrollShadow', 'Skeleton', 'Tab', 'Tabs',
  ]),
  boundaries: new Set(),
}

export function migrateFromHeroUI(path: string, source: string): MigrationResult {
  return convertLibrary(path, source, heroUI)
}
