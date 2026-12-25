import { file, testRule } from './support.ts'

const names = 'AlertDialog, Button, Checkbox, Drawer, Input, Link, Modal, NavbarMenuToggle, Select, Switch, ToggleButton, Tooltip'
const react = (jsx: string) => file('react', names, jsx)
const remix = (jsx: string) => file('remix', 'Button, Checkbox', jsx)
const report = (messageId: string, output?: string) => ({ messageId, suggestions: output === undefined ? [] : [{ messageId: 'replace', output }] })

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
      name: 'the second names of the React dialogs mean the same, so they are fixed',
      code: react(`<AlertDialog open={open} noDismiss noKeyboardDismiss />`),
      output: react(`<AlertDialog open={open} dismissable={false} keyboardDismissDisabled />`),
      errors: [report('alias'), report('alias')],
    },
    {
      name: 'noDismiss with a constant and with a condition',
      code: react(`<><Modal noDismiss={false} /><Modal noDismiss={busy} /><Modal noDismiss={busy || saving} /></>`),
      output: react(`<><Modal dismissable={true} /><Modal dismissable={!busy} /><Modal dismissable={!(busy || saving)} /></>`),
      errors: [report('alias'), report('alias'), report('alias')],
    },
    { name: 'no fix when a spread could set the current prop', code: react(`<Modal {...props} noDismiss />`), errors: [report('alias')] },
    { name: 'no fix when the current prop is set', code: react(`<Modal dismissable noDismiss />`), errors: [report('alias')] },
    {
      name: 'an old boolean has no effect today, so it is a suggestion',
      code: react(`<Button isDisabled={saving}>Go</Button>`),
      errors: [report('legacy', react(`<Button disabled={saving}>Go</Button>`))],
    },
    {
      name: 'isInvalid becomes a state',
      code: react(`<><Input isInvalid /><Input isInvalid={a && b} /></>`),
      errors: [
        report('legacy', react(`<><Input validationState="invalid" /><Input isInvalid={a && b} /></>`)),
        report('legacy', react(`<><Input isInvalid /><Input validationState={(a && b) ? 'invalid' : undefined} /></>`)),
      ],
    },
    { name: 'no suggestion next to the current prop', code: react(`<Button isDisabled disabled>Save</Button>`), errors: [report('legacy')] },
    { name: 'no suggestion next to a spread', code: react(`<Button isDisabled {...props}>Save</Button>`), errors: [report('legacy')] },
    {
      name: 'onPress without parameters',
      code: react(`<Button onPress={() => save()}>Save</Button>`),
      errors: [report('legacy', react(`<Button onClick={() => save()}>Save</Button>`))],
    },
    {
      name: 'onPress that may read the press event gets no suggestion',
      code: react(`<><Button onPress={save}>Save</Button><Button onPress={event => save(event)}>Save</Button></>`),
      errors: [report('legacy'), report('legacy')],
    },
    {
      name: 'Remix setup option as a prop',
      code: remix(`<Button isIconOnly>Save</Button>`),
      errors: [report('legacySetup')],
    },
    {
      name: 'Remix setup option',
      code: remix(`<Button setup={{ isIconOnly: true, color: 'danger' }}>Save</Button>`),
      errors: [report('legacySetup', remix(`<Button setup={{ iconOnly: true, color: 'danger' }}>Save</Button>`))],
    },
    {
      name: 'Remix setup option in short form',
      code: remix(`<Button setup={{ isIconOnly }}>Save</Button>`),
      errors: [report('legacySetup', remix(`<Button setup={{ iconOnly: isIconOnly }}>Save</Button>`))],
    },
    {
      name: 'a prop inside setup has another place, so there is no suggestion',
      code: remix(`<Checkbox setup={{ isSelected: true }}>Agree</Checkbox>`),
      errors: [report('legacy')],
    },
    { name: 'Remix setup with a spread', code: remix(`<Button setup={{ ...options, isIconOnly: true }}>Save</Button>`), errors: [report('legacySetup')] },
  ],
})
