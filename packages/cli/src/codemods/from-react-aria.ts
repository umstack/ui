import type { JSXElement } from '@babel/types'
import type { MigrationResult } from '../migrations/index'
import { located } from '../syntax'
import { convertLibrary, isStaticText } from './convert'
import type { ElementContext, LibraryRules, PropOutcome, PropRule } from './convert'
import { className, checkedFromEvent, names, press, rename, same } from './rules'

const toggle: Record<string, PropRule> = {
  ...names,
  className,
  name: same,
  value: same,
  isSelected: rename('checked'),
  defaultSelected: rename('defaultChecked'),
  isDisabled: rename('disabled'),
  isReadOnly: rename('readOnly'),
}

/** `<TextField><Label>Email</Label><Input /></TextField>` becomes one umstack `Input`. */
function textField(element: JSXElement, context: ElementContext): PropOutcome {
  const { openingElement: opening, closingElement: closing } = element
  const props: string[] = []
  const found = new Set<string>()
  const refuse = (message: string): PropOutcome => ({ refuse: message })

  if (!closing) return refuse('It has no `Input` inside.')
  const { start } = located(opening)
  const { end } = located(closing)
  if (context.file.comments?.some(comment => (comment.start ?? 0) >= start && (comment.end ?? 0) <= end)) {
    return refuse('Comments inside it would be lost.')
  }
  for (const child of element.children) {
    if (child.type === 'JSXText' && child.value.trim() === '') continue
    const tag = child.type === 'JSXElement' ? child.openingElement.name : undefined
    const part = tag?.type === 'JSXIdentifier' ? context.importedAs(tag.name) : undefined
    if (child.type !== 'JSXElement' || !part || !['Label', 'Input', 'Text'].includes(part) || found.has(part)) {
      return refuse('umstack `Input` replaces a `TextField` that holds only a `Label`, an `Input` and a `Text` description. This one has other content.')
    }
    found.add(part)
    if (part === 'Input') {
      props.push(...child.openingElement.attributes.map(attribute => context.slice(attribute)))
      continue
    }
    const value = plainText(child, context)
    if (value === undefined) return refuse(`umstack needs plain text for the ${part === 'Label' ? 'label' : 'description'}.`)
    props.push(`${part === 'Label' ? 'label' : 'description'}=${value}`)
  }
  if (!found.has('Input')) return refuse('It has no `Input` inside.')
  // React Aria has no clear button.
  props.push('noClear')
  return { edits: [{ start: located(opening).end - 1, end, text: `${/\s$/.test(context.source.slice(0, located(opening).end - 1)) ? '' : ' '}${props.join(' ')} />` }] }
}

function plainText(element: JSXElement, context: ElementContext): string | undefined {
  const content = element.children.filter(child => !(child.type === 'JSXText' && child.value.trim() === ''))
  const [only] = content
  if (content.length !== 1) return undefined
  if (only?.type === 'JSXText') {
    const text = only.value.trim()
    return /["\n&]/.test(text) ? undefined : `"${text}"`
  }
  return only?.type === 'JSXExpressionContainer' && isStaticText(only.expression) ? context.slice(only) : undefined
}

const descriptionSlot: PropRule = attribute => attribute.value?.type === 'StringLiteral' && attribute.value.value === 'description'
  ? { edits: [] }
  : { refuse: 'Only `slot="description"` has a counterpart in umstack `Input`.' }

export const reactAria: LibraryRules = {
  label: 'React Aria Components',
  hint: /react-aria-components/,
  source: /^react-aria-components(?:\/[A-Za-z]+)?$/,
  components: {
    Button: {
      to: 'Button',
      forwardsAttributes: true,
      props: { className, id: same, type: same, name: same, value: same, form: same, formAction: same, autoFocus: same, onPress: press, isDisabled: rename('disabled') },
    },
    Checkbox: {
      to: 'Checkbox',
      children: 'text',
      props: { ...toggle, isRequired: rename('required'), isIndeterminate: rename('indeterminate'), onChange: rename('onValueChange') },
    },
    Input: { to: null, root: 'TextField', props: { placeholder: same } },
    Label: { to: null, root: 'TextField', props: {} },
    Link: { to: 'Link', props: { ...names, className, href: same, isDisabled: rename('disabled') } },
    Separator: { to: 'Divider', children: 'none', props: { className: same, orientation: same } },
    Switch: { to: 'Switch', children: 'text', props: { ...toggle, id: same, onChange: checkedFromEvent } },
    Text: { to: null, root: 'TextField', props: { slot: descriptionSlot } },
    TextField: {
      to: 'Input',
      replacesContent: true,
      forwardsAttributes: true,
      parts: ['Label', 'Input', 'Text'],
      props: {
        className, id: same, name: same, type: same, value: same, defaultValue: same, autoComplete: same, autoFocus: same, inputMode: same,
        minLength: same, maxLength: same, pattern: same, onChange: rename('onValueChange'),
        isDisabled: rename('disabled'), isReadOnly: rename('readOnly'), isRequired: rename('required'),
      },
      element: textField,
    },
  },
  hooks: {},
  notes: {
    ComboBox: 'umstack calls it `Autocomplete` and takes an `items` array.',
    Dialog: 'Use umstack `Modal` with `ModalHeader`, `ModalBody` and `ModalFooter`, or `AlertDialog`.',
    DialogTrigger: 'umstack opens `Modal`, `Drawer` and `Popover` with `open` and `onOpenChange` instead of a trigger component.',
    FieldError: 'umstack fields take the text as `errorMessage`, and show it whenever it is set.',
    Group: 'Use a native `<fieldset>`, or umstack `Stack` or `ButtonGroup`.',
    ListBox: 'umstack `Listbox` items take `value` instead of `id`, and selection returns an array instead of a set.',
    ListBoxItem: 'Convert it together with `ListBox`.',
    MenuTrigger: 'Use umstack `Dropdown` with the trigger and `DropdownItem` children.',
    Modal: 'umstack `Modal` is the dialog itself. Use it instead of `ModalOverlay`, `Modal` and `Dialog` together.',
    ModalOverlay: 'umstack `Modal` draws its own backdrop.',
    NumberField: 'umstack calls it `NumberInput`. It draws its own label, field and buttons.',
    ProgressBar: 'umstack calls it `Progress`. It draws its own label and bar.',
    SearchField: 'umstack calls it `SearchInput`. It draws its own label, field and button.',
    Select: 'umstack `Select` takes an `options` array.',
    Slider: 'umstack `Slider` draws its own label, value and track.',
    TextArea: 'Use umstack `Textarea` with `label` instead of `TextField` and `TextArea`.',
    ToggleButton: 'umstack `ToggleButton` has no `onChange`. Set `isSelected` and change it in `onClick`.',
    Tooltip: 'umstack `Tooltip` goes around the trigger and takes the text as `content`.',
    TooltipTrigger: 'umstack `Tooltip` goes around the trigger and takes the text as `content`.',
    Tree: 'umstack calls it `TreeView` and takes the nodes as data.',
  },
  plainContainers: new Set(['Form', 'Group', 'Modal', 'ModalOverlay', 'Popover']),
  // `Dialog` starts its own button context, and overlays do not pass a press on to a trigger outside.
  boundaries: new Set(['Dialog']),
}

export function migrateFromReactAria(path: string, source: string): MigrationResult {
  return convertLibrary(path, source, reactAria)
}
