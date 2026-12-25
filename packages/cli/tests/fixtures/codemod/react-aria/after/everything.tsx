// Every component and prop that the React Aria codemod converts.
import { Dialog, Form } from 'react-aria-components'
import { Button, Checkbox, Link, Divider, Switch, Input } from '@umstack/react'
import { useCallback, useState } from 'react'

export function Everything({ busy }: { busy: boolean }) {
  const [on, setOn] = useState(false)
  const [email, setEmail] = useState('')
  const save = useCallback(() => setOn(true), [])

  return (
    <Form>
      <Input required readOnly={busy} name="email" onValueChange={setEmail} type="email" value={email} label="Email" placeholder="you@example.com" description="We send one message." noClear />
      <Input aria-label="City" disabled className="city" noClear />
      <Input label={busy ? 'Wait' : 'Name'} noClear />
      <Checkbox className="check" indeterminate required checked={on} onValueChange={setOn}>Agree</Checkbox>
      <Checkbox defaultChecked disabled name="news" value="yes">News</Checkbox>
      <Switch id="sound" checked={on} onChange={event => setOn?.(event.currentTarget.checked)}>Sound</Switch>
      <Divider className="line" orientation="vertical" />
      <Link className="more" href="/help" disabled={busy}>Help</Link>
      <Button aria-label="Save" autoFocus className="save" data-test="save" disabled={busy} onClick={save} type="submit">Save</Button>
      <Dialog>
        <Button onClick={() => setOn(false)}>Close</Button>
      </Dialog>
    </Form>
  )
}
