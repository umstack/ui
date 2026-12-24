import plugin from '../dist/index.js'
import { tester } from './support.ts'

/** A Remix component: `state` runs once, `jsx` is returned by each render. */
const component = (state: string, jsx: string, beforeReturn = '') => `
import { on } from '@remix-run/component'
import { Button, Chip } from '@umstack/remix'
export function Example(handle) {
  ${state}
  return () => {
    ${beforeReturn}
    return ${jsx}
  }
}`
const toggle = `let danger = false
  const flip = () => { danger = !danger; handle.update() }`

tester.run('remix-static-setup', plugin.rules['remix-static-setup'], {
  valid: [
    { name: 'constant setup', code: component('', `<Button setup={{ color: 'danger' }}>Save</Button>`) },
    { name: 'value fixed before the first render', code: component(`let color = 'primary'\nif (handle.props.danger) color = 'danger'`, `<Button setup={{ color }}>Save</Button>`) },
    { name: 'key remounts the component', code: component(toggle, `<Button key={String(danger)} setup={{ color: danger ? 'danger' : 'primary' }}>Save</Button>`) },
    { name: 'key on a parent', code: component(toggle, `<div key={String(danger)}><Button setup={{ color: danger ? 'danger' : 'primary' }}>Save</Button></div>`) },
    { name: 'rendered after an early return', code: component(`let user = null\nload().then(value => { user = value; handle.update() })`, `<Chip setup={{ color: user.color }}>{user.name}</Chip>`, `if (!user) return <p>Loading</p>`) },
    { name: 'rendered only while the value exists', code: component(`let user = null\nload().then(value => { user = value; handle.update() })`, `<div>{user && <Chip setup={{ color: user.color }}>{user.name}</Chip>}</div>`) },
    { name: 'state used in a regular prop', code: component(toggle, `<Button setup={{ color: 'primary' }} disabled={danger}>Save</Button>`) },
    { name: 'callback reads the current value', code: component(toggle, `<Chip setup={{ onClose: () => log(danger) }}>Tag</Chip>`) },
    { name: 'write that never requests a render', code: component(`let node\nconst keep = value => { node = value }`, `<Button setup={{ size: node }}>Save</Button>`) },
    { name: 'setup of an application component', code: component(toggle, `<Panel setup={{ danger }} />`) },
  ],
  invalid: [
    { name: 'changing state', code: component(toggle, `<Button setup={{ color: danger ? 'danger' : 'primary' }} mix={[on('click', flip)]}>Save</Button>`), errors: [{ messageId: 'changing', data: { name: 'danger', component: 'Button' } }] },
    { name: 'setter guarded in the handler', code: component(`let busy = false\nconst start = async () => { if (busy) return; busy = true; await handle.update() }`, `<Button setup={{ variant: busy ? 'flat' : 'solid' }}>Save</Button>`), errors: [{ messageId: 'changing' }] },
    { name: 'whole setup object', code: component(`let look = { color: 'primary' }\nconst warn = () => { look = { color: 'danger' }; handle.update() }`, `<Button setup={look}>Save</Button>`), errors: [{ messageId: 'changing', data: { name: 'look', component: 'Button' } }] },
    { name: 'inline handler', code: component(`let count = 0`, `<div mix={[on('click', () => { count++; handle.update() })]}><Chip setup={{ size: count > 9 ? 'lg' : 'sm' }}>{count}</Chip></div>`), errors: [{ messageId: 'changing', data: { name: 'count', component: 'Chip' } }] },
  ],
})
