import { useState, type FormEvent } from 'react'
import { Button } from '@umstack/react/button'
import { MultiAutocomplete } from '@umstack/react/multi-autocomplete'
import '@umstack/core/css'

const directory = Array.from({ length: 500 }, (_, i) => ({ value: `u-${i + 1}`, label: `Member ${i + 1}` }))

export function BulkMemberPicker() {
  const [members, setMembers] = useState<string[]>([])

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
  }

  return (
    <form onSubmit={handleSubmit}>
      <MultiAutocomplete
        name="members"
        label="Assign team members"
        items={directory}
        value={members}
        onSelectionChange={setMembers}
      />
      <Button type="submit" color="primary" disabled={members.length === 0}>Assign selected</Button>
    </form>
  )
}
