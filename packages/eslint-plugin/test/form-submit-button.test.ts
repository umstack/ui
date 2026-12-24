import plugin from '../dist/index.js'
import { file, tester } from './support.ts'

const names = 'Button, ButtonGroup, Form, Input, Modal, ModalFooter, Tooltip, Popover'
const react = (jsx: string) => file('react', names, jsx)
const remix = (jsx: string) => file('remix', names, jsx)
const solid = (jsx: string) => file('solid', names, jsx)
const idle = (output: string) => [{ messageId: 'idle', suggestions: [{ messageId: 'submit', output }] }]

tester.run('form-submit-button', plugin.rules['form-submit-button'], {
  valid: [
    { name: 'submit type', code: react(`<form onSubmit={save}><Button type="submit">Save</Button></form>`) },
    { name: 'click handler', code: react(`<form onSubmit={save}><Button onClick={save}>Save</Button></form>`) },
    { name: 'explicit button type', code: react(`<form onSubmit={save}><Button type="button">Later</Button></form>`) },
    { name: 'form without a submit handler', code: react(`<form><Button>Save</Button></form>`) },
    { name: 'button outside a form', code: react(`<div><Button>Save</Button></div>`) },
    { name: 'another submit button', code: react(`<form onSubmit={save}><Button>Later</Button><Button type="submit">Save</Button></form>`) },
    { name: 'native submit button', code: react(`<form onSubmit={save}><Button>Later</Button><button>Save</button></form>`) },
    { name: 'application submit button', code: react(`<form onSubmit={save}><Button>Later</Button><SubmitButton /></form>`) },
    { name: 'spread props', code: react(`<form onSubmit={save}><Button {...props}>Save</Button></form>`) },
    { name: 'ref', code: react(`<form onSubmit={save}><Button ref={button}>Save</Button></form>`) },
    { name: 'dialog close action', code: react(`<form method="dialog" onSubmit={save}><Button data-dialog-close="cancel">Cancel</Button></form>`) },
    { name: 'disabled placeholder', code: react(`<form onSubmit={save}><Button disabled>Save</Button></form>`) },
    { name: 'trigger that adds a handler', code: react(`<form onSubmit={save}><Popover><Button>Help</Button></Popover></form>`) },
    { name: 'clicks handled by a parent', code: react(`<form onSubmit={save}><div onClick={choose}><Button value="a">A</Button></div></form>`) },
    { name: 'application wrapper', code: react(`<form onSubmit={save}><Confirm><Button>Save</Button></Confirm></form>`) },
    { name: 'Remix submit type', code: remix(`<form mix={[on('submit', save)]}><Button setup={{ type: 'submit' }}>Save</Button></form>`) },
    { name: 'Remix setup from elsewhere', code: remix(`<form mix={[on('submit', save)]}><Button setup={submitSetup}>Save</Button></form>`) },
    { name: 'Remix click mixin', code: remix(`<form mix={[on('submit', save)]}><Button mix={[on('click', save)]}>Save</Button></form>`) },
  ],
  invalid: [
    { name: 'native form', code: react(`<form onSubmit={save}><Button color="primary">Save</Button></form>`), errors: idle(react(`<form onSubmit={save}><Button type="submit" color="primary">Save</Button></form>`)) },
    { name: 'umstack Form', code: react(`<Form onSubmit={save}><Input label="Name" /><Button>Save</Button></Form>`), errors: idle(react(`<Form onSubmit={save}><Input label="Name" /><Button type="submit">Save</Button></Form>`)) },
    { name: 'React form action', code: react(`<form action={save}><Button>Save</Button></form>`), errors: idle(react(`<form action={save}><Button type="submit">Save</Button></form>`)) },
    { name: 'nested in plain containers', code: react(`<form onSubmit={save}><ModalFooter>{ready && <ButtonGroup><Button>Save</Button></ButtonGroup>}</ModalFooter></form>`), errors: idle(react(`<form onSubmit={save}><ModalFooter>{ready && <ButtonGroup><Button type="submit">Save</Button></ButtonGroup>}</ModalFooter></form>`)) },
    { name: 'Remix without setup', code: remix(`<form mix={[on('submit', save)]}><Button>Save</Button></form>`), errors: idle(remix(`<form mix={[on('submit', save)]}><Button setup={{ type: 'submit' }}>Save</Button></form>`)) },
    { name: 'Remix with setup', code: remix(`<Form action="/save"><Button setup={{ color: 'primary' }}>Save</Button></Form>`), errors: idle(remix(`<Form action="/save"><Button setup={{ type: 'submit', color: 'primary' }}>Save</Button></Form>`)) },
    { name: 'Solid', code: solid(`<form onSubmit={save}><Button loading={saving()}>Save</Button></form>`), errors: idle(solid(`<form onSubmit={save}><Button type="submit" loading={saving()}>Save</Button></form>`)) },
  ],
})
