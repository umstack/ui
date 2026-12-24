import plugin from '../dist/index.js'
import { file, tester } from './support.ts'

const names = 'Checkbox, Radio, Switch, Input, NumberInput, Select, Slider, Textarea, Card, CardBody'
const react = (jsx: string) => file('react', names, jsx)

tester.run('field-accessible-name', plugin.rules['field-accessible-name'], {
  valid: [
    { name: 'text children', code: react(`<div><Checkbox>Remember me</Checkbox><Switch>{label}</Switch><Radio value="a">A</Radio></div>`) },
    { name: 'label prop', code: react(`<div><Input label="Email" /><Select label={t('role')} /><Slider label="Volume" /></div>`) },
    { name: 'aria-label', code: react(`<div><Switch aria-label="Dark mode" /><Slider aria-label="Volume" /></div>`) },
    { name: 'placeholder fallback', code: react(`<div><Input placeholder="Search" /></div>`) },
    { name: 'id may be a label target', code: react(`<div><label htmlFor="mail">Email</label><Input id="mail" /></div>`) },
    { name: 'wrapped in a label', code: react(`<label>Email <span><Input /></span></label>`) },
    { name: 'wrapped in an application field', code: react(`<Field label="Email"><div><Input /></div></Field>`) },
    { name: 'render function of an application field', code: react(`<Field>{field => <div><Input name={field.name} /></div>}</Field>`) },
    { name: 'passed as a prop', code: react(`<Row control={<div><Switch /></div>} />`) },
    { name: 'returned on its own', code: react(`<Switch checked={on} />`) },
    { name: 'returned in a fragment', code: react(`<><Switch checked={on} /></>`) },
    { name: 'hidden input', code: react(`<form><Input type="hidden" name="id" /></form>`) },
    { name: 'spread props', code: react(`<form><Input {...register('email')} /></form>`) },
    { name: 'field from another library', code: `import { Input } from './input'\nexport const view = () => <form><Input /></form>` },
  ],
  invalid: [
    { name: 'switch without text', code: react(`<div><Switch checked={on} onValueChange={setOn} /></div>`), errors: [{ messageId: 'missing', data: { component: 'Switch', fix: 'text between its tags, or `aria-label`' } }] },
    { name: 'checkbox in a table cell', code: react(`<table><tbody><tr><td><Checkbox /></td></tr></tbody></table>`), errors: [{ messageId: 'missing' }] },
    { name: 'checkbox with only an icon', code: react(`<div><Checkbox><svg /></Checkbox></div>`), errors: [{ messageId: 'missing' }] },
    { name: 'form inside an application layout', code: react(`<Page><form><Input name="email" /></form></Page>`), errors: [{ messageId: 'missing' }] },
    { name: 'every labelled field', code: react(`<Card><CardBody><Input /><NumberInput /><Select options={roles} /><Slider /><Textarea /></CardBody></Card>`), errors: Array.from({ length: 5 }, () => ({ messageId: 'missing' })) },
    { name: 'Remix fields accept only label', code: file('remix', names, `<form><Input name="email" /></form>`), errors: [{ messageId: 'missing', data: { component: 'Input', fix: 'a `label` prop' } }] },
    { name: 'Solid', code: file('solid', names, `<form><Switch checked={on()} /></form>`), errors: [{ messageId: 'missing' }] },
  ],
})
