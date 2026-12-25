// Every component and prop that the React Aria codemod converts.
import { Button, Checkbox, Dialog, Form, Input, Label, Link, Separator, Switch, Text, TextField } from 'react-aria-components'
import { useCallback, useState } from 'react'

export function Everything({ busy }: { busy: boolean }) {
  const [on, setOn] = useState(false)
  const [email, setEmail] = useState('')
  const save = useCallback(() => setOn(true), [])

  return (
    <Form>
      <TextField isRequired isReadOnly={busy} name="email" onChange={setEmail} type="email" value={email}>
        <Label>Email</Label>
        <Input placeholder="you@example.com" />
        <Text slot="description">We send one message.</Text>
      </TextField>
      <TextField aria-label="City" isDisabled className="city">
        <Input />
      </TextField>
      <TextField><Label>{busy ? 'Wait' : 'Name'}</Label><Input /></TextField>
      <Checkbox className="check" isIndeterminate isRequired isSelected={on} onChange={setOn}>Agree</Checkbox>
      <Checkbox defaultSelected isDisabled name="news" value="yes">News</Checkbox>
      <Switch id="sound" isSelected={on} onChange={setOn}>Sound</Switch>
      <Separator className="line" orientation="vertical" />
      <Link className="more" href="/help" isDisabled={busy}>Help</Link>
      <Button aria-label="Save" autoFocus className="save" data-test="save" isDisabled={busy} onPress={save} type="submit">Save</Button>
      <Dialog>
        <Button onPress={() => setOn(false)}>Close</Button>
      </Dialog>
    </Form>
  )
}
