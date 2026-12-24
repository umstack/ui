import plugin from '../dist/index.js'
import { file, tester } from './support.ts'

const names = 'Modal, Drawer, AlertDialog'
const react = (jsx: string) => file('react', names, jsx)
const remix = (jsx: string) => file('remix', names, jsx)
const solid = (jsx: string) => file('solid', names, jsx)

tester.run('dialog-open-change', plugin.rules['dialog-open-change'], {
  valid: [
    { name: 'onOpenChange', code: react(`<Modal open={open} onOpenChange={setOpen} onClose={reset} />`) },
    { name: 'uncontrolled', code: react(`<Modal defaultOpen onClose={reset} />`) },
    { name: 'closed', code: react(`<Modal open={false} onClose={reset} />`) },
    { name: 'always open without a close callback', code: react(`<Modal open />`) },
    { name: 'spread props', code: react(`<Modal open={open} {...props} />`) },
    { name: 'onBeforeClose may update state', code: react(`<Modal open={open} onBeforeClose={() => setOpen(false)} />`) },
    { name: 'Escape disabled', code: react(`<Modal open={open} noKeyboardDismiss noDismiss hideCloseButton />`) },
    { name: 'Escape disabled by a value', code: react(`<AlertDialog open={open} keyboardDismissDisabled={busy} />`) },
    { name: 'Drawer onClose is a request in React', code: react(`<Drawer open={open} onClose={() => setOpen(false)} />`) },
    { name: 'Drawer onClose is a request in Solid', code: solid(`<Drawer open={open()} onClose={() => setOpen(false)} />`) },
    { name: 'Drawer noDismiss also disables Escape', code: react(`<Drawer open={open} noDismiss />`) },
    { name: 'Drawer dismissable={false} also disables Escape', code: remix(`<Drawer open={open} dismissable={false} />`) },
    { name: 'Remix setup disables Escape', code: remix(`<Modal open={open} setup={{ keyboardDismissDisabled: true }} />`) },
    { name: 'Remix AlertDialog ignores Escape by default', code: remix(`<AlertDialog open={open} onClose={reset} />`) },
    { name: 'Remix mixin may listen for closing', code: remix(`<Modal open={open} mix={[on('cancel', close)]} />`) },
  ],
  invalid: [
    { name: 'no handler', code: react(`<Modal open={open} />`), errors: [{ messageId: 'missing' }] },
    { name: 'Escape explicitly enabled', code: react(`<Modal open={open} noKeyboardDismiss={false} />`), errors: [{ messageId: 'missing' }] },
    { name: 'backdrop alone disabled', code: react(`<Modal open={open} noDismiss />`), errors: [{ messageId: 'missing' }] },
    {
      name: 'onClose used to close',
      code: react(`<Modal open={open} onClose={() => setOpen(false)} />`),
      errors: [{ messageId: 'closedCallback', suggestions: [{ messageId: 'rename', output: react(`<Modal open={open} onOpenChange={() => setOpen(false)} />`) }] }],
    },
    { name: 'no suggestion when the callback reads its argument', code: react(`<AlertDialog open={open} onClose={details => close(details)} />`), errors: [{ messageId: 'closedCallback' }] },
    { name: 'mounted while open', code: react(`<>{open && <Modal open onClose={close} />}</>`), errors: [{ messageId: 'closedCallback' }] },
    { name: 'Remix Drawer onClose follows closing', code: remix(`<Drawer open={open} onClose={close} />`), errors: [{ messageId: 'closedCallback' }] },
    { name: 'Remix AlertDialog with Escape enabled', code: remix(`<AlertDialog open={open} keyboardDismissDisabled={false} />`), errors: [{ messageId: 'missing' }] },
    { name: 'Solid', code: solid(`<Modal open={open()} />`), errors: [{ messageId: 'missing' }] },
  ],
})
