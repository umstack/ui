import { file, testRule } from './support.ts'

const react = (jsx: string) => file('react', 'AlertDialog, Button, Checkbox, Drawer, Input, Link, Modal, NavbarMenuToggle, Select, Switch, ToggleButton, Tooltip', jsx)

testRule('no-deprecated-props', {
  valid: [
    { name: 'current React Button props', code: react(`<Button disabled loading iconOnly fullWidth onClick={() => {}}>Save</Button>`) },
    { name: 'current React AlertDialog dismissal props', code: react(`<AlertDialog open={open} dismissable={false} keyboardDismissDisabled />`) },
    { name: 'Tooltip keeps isDisabled', code: react(`<Tooltip content="Info" isDisabled><Button>Go</Button></Tooltip>`) },
    { name: 'ToggleButton keeps isSelected', code: react(`<ToggleButton isSelected>Pinned</ToggleButton>`) },
    { name: 'NavbarMenuToggle keeps isOpen', code: react(`<NavbarMenuToggle isOpen={open} />`) },
    { name: 'Solid AlertDialog keeps noDismiss and noKeyboardDismiss', code: file('solid', 'AlertDialog', `<AlertDialog open={open()} noDismiss noKeyboardDismiss />`) },
    { name: 'foreign Button with HeroUI props', code: `import { Button } from './legacy'\nexport const view = () => <Button isDisabled isLoading onPress={() => {}} />` },
  ],
  invalid: [
    {
      name: 'React AlertDialog noDismiss and noKeyboardDismiss autofix',
      code: react(`<AlertDialog open={open} noDismiss noKeyboardDismiss />`),
      output: react(`<AlertDialog open={open} dismissable={false} keyboardDismissDisabled />`),
      errors: [{ messageId: 'deprecated' }, { messageId: 'deprecated' }],
    },
    {
      name: 'React Modal noDismiss={false} autofix',
      code: react(`<Modal open={open} noDismiss={false} />`),
      output: react(`<Modal open={open} dismissable />`),
      errors: [{ messageId: 'deprecated' }],
    },
    {
      name: 'Button isDisabled, isLoading, isIconOnly, isFullWidth autofix',
      code: react(`<Button isDisabled isLoading isIconOnly isFullWidth>Go</Button>`),
      output: react(`<Button disabled loading iconOnly fullWidth>Go</Button>`),
      errors: [{ messageId: 'deprecated' }, { messageId: 'deprecated' }, { messageId: 'deprecated' }, { messageId: 'deprecated' }],
    },
    {
      name: 'Input isRequired, isReadOnly, isInvalid autofix',
      code: react(`<Input label="Name" isRequired isReadOnly isInvalid />`),
      output: react(`<Input label="Name" required readOnly validationState="invalid" />`),
      errors: [{ messageId: 'deprecated' }, { messageId: 'deprecated' }, { messageId: 'deprecated' }],
    },
    {
      name: 'Checkbox isSelected, defaultSelected, isIndeterminate autofix',
      code: react(`<Checkbox isSelected defaultSelected isIndeterminate>Agree</Checkbox>`),
      output: react(`<Checkbox checked defaultChecked indeterminate>Agree</Checkbox>`),
      errors: [{ messageId: 'deprecated' }, { messageId: 'deprecated' }, { messageId: 'deprecated' }],
    },
    {
      name: 'Button zero-arg onPress autofix to onClick',
      code: react(`<Button onPress={() => save()}>Save</Button>`),
      output: react(`<Button onClick={() => save()}>Save</Button>`),
      errors: [{ messageId: 'deprecated' }],
    },
    {
      name: 'Button onPress with handler reference offers suggestion without autofix',
      code: react(`<Button onPress={handleSave}>Save</Button>`),
      errors: [{ messageId: 'deprecated', suggestions: [{ messageId: 'replace', output: react(`<Button onClick={handleSave}>Save</Button>`) }] }],
    },
    {
      name: 'Select isClearable and Link isExternal autofix',
      code: react(`<><Select label="City" isClearable /><Link href="/docs" isExternal>Docs</Link></>`),
      output: react(`<><Select label="City" clearable /><Link href="/docs" external>Docs</Link></>`),
      errors: [{ messageId: 'deprecated' }, { messageId: 'deprecated' }],
    },
    {
      name: 'Remix setup object deprecated key autofix',
      code: file('remix', 'Button', `<Button setup={{ isDisabled: true }}>Save</Button>`),
      output: file('remix', 'Button', `<Button setup={{ disabled: true }}>Save</Button>`),
      errors: [{ messageId: 'deprecated' }],
    },
    {
      name: 'conflict with existing new prop reports without autofix',
      code: react(`<Button isDisabled disabled>Save</Button>`),
      errors: [{ messageId: 'deprecated' }],
    },
  ],
})
