import { useState } from 'react'
import { AlertDialog, AlertDialogBody, AlertDialogHeader } from '@umstack/react/alert-dialog'
import { Button } from '@umstack/react/button'

export function DeleteProjectFlow() {
  const [open, setOpen] = useState(false)
  return (
    <div>
      <Button color="danger" onClick={() => setOpen(true)}>Delete</Button>
      <AlertDialog open={open} onClose={() => setOpen(false)}>
        <AlertDialogHeader>Delete project?</AlertDialogHeader>
        <AlertDialogBody>Cannot be undone.</AlertDialogBody>
      </AlertDialog>
    </div>
  )
}
