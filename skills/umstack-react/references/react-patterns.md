# React composition with umstack

Import `@umstack/core/css` once in the application's global entry, then import components from `@umstack/react` or per-component subpaths:

```tsx
import { useState, type FormEvent } from 'react'
import { Button } from '@umstack/react/button'
import { Input } from '@umstack/react/input'
import { AlertDialog, AlertDialogBody, AlertDialogFooter, AlertDialogHeading } from '@umstack/react/alert-dialog'
import { useDisclosure } from '@umstack/react/hooks'
import '@umstack/core/css'

export function ProjectSettings() {
  const [name, setName] = useState('umstack')
  const [saved, setSaved] = useState('')
  const confirmDelete = useDisclosure()

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSaved(name)
  }

  return (
    <section aria-label="Project settings">
      <form onSubmit={handleSubmit}>
        <Input
          name="projectName"
          label="Project name"
          value={name}
          onValueChange={setName}
          required
        />
        <Button type="submit" color="primary" disabled={!name.trim()}>
          Save changes
        </Button>
        <Button color="danger" variant="flat" onClick={confirmDelete.open}>
          Delete project
        </Button>
        {saved ? <output aria-live="polite">Saved {saved}</output> : null}
      </form>

      <AlertDialog
        open={confirmDelete.isOpen}
        onOpenChange={(next) => { if (!next) confirmDelete.close() }}
      >
        <AlertDialogHeading>Delete project?</AlertDialogHeading>
        <AlertDialogBody>This permanently removes the project and its deployments.</AlertDialogBody>
        <AlertDialogFooter>
          <Button variant="light" onClick={confirmDelete.close}>Cancel</Button>
          <Button color="danger" onClick={confirmDelete.close}>Delete</Button>
        </AlertDialogFooter>
      </AlertDialog>
    </section>
  )
}
```

Key checks:

- `Button` inside `<form>` explicitly sets `type="submit"`.
- `AlertDialog` uses `AlertDialogHeading` for its accessible name and updates `open` through `onOpenChange`.
- `Input` uses `label` and `onValueChange` (not `onChange` on the component wrapper).
