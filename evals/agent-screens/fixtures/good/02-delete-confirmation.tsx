import { useState } from 'react'
import { AlertDialog, AlertDialogBody, AlertDialogFooter, AlertDialogHeading } from '@umstack/react/alert-dialog'
import { Button } from '@umstack/react/button'
import '@umstack/core/css'

export function DeleteProjectFlow() {
  const [open, setOpen] = useState(false)

  return (
    <section>
      <Button color="danger" variant="flat" onClick={() => setOpen(true)}>Delete project</Button>
      <AlertDialog open={open} onOpenChange={setOpen}>
        <AlertDialogHeading>Delete workspace project?</AlertDialogHeading>
        <AlertDialogBody>This removes all environments and cannot be undone.</AlertDialogBody>
        <AlertDialogFooter>
          <Button variant="light" onClick={() => setOpen(false)}>Cancel</Button>
          <Button color="danger" variant="solid" onClick={() => setOpen(false)}>Delete</Button>
        </AlertDialogFooter>
      </AlertDialog>
    </section>
  )
}
