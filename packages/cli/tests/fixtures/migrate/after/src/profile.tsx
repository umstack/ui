import { Input, Textarea } from '@umstack/react'
import { Input as Field } from '@umstack/react/input'
import * as UI from '@umstack/react'
import { Input as OtherInput } from './other-input'

export function Profile({ name, onName }: { name: string; onName: (name: string) => void }) {
  return (
    <form>
      <Input label="City" defaultValue="Kyiv" />
      <Field name="country" defaultValue={'Ukraine'} onClear={() => {}} />
      <UI.Input name="note" defaultValue={``} />

      <Input name="name" value={name} onValueChange={onName} />
      <Input name="id" value="42" readOnly />
      <Input name="empty" value={undefined} />
      <Input name="ready" defaultValue="yes" />
      <Textarea name="bio" value="Unchanged" />
      <OtherInput value="Unchanged" />
      <input value="Unchanged" />
    </form>
  )
}
