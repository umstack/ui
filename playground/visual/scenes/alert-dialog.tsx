import {
  AlertDialog, AlertDialogBody, AlertDialogFooter, AlertDialogHeader, AlertDialogHeading, AlertDialogIcon, Button,
} from '@umstack/react'
import type { Scene } from '../scene'

export default {
  viewport: { width: 520, height: 320 },
  own: ['web'],
  react: () => (
    <AlertDialog defaultOpen>
      <AlertDialogHeader>
        <AlertDialogIcon status="danger">!</AlertDialogIcon>
        <AlertDialogHeading>Remove this draft?</AlertDialogHeading>
      </AlertDialogHeader>
      <AlertDialogBody>Removing a draft permanently deletes its content.</AlertDialogBody>
      <AlertDialogFooter>
        <Button variant="light">Keep draft</Button>
        <Button color="danger">Remove draft</Button>
      </AlertDialogFooter>
    </AlertDialog>
  ),
  web: `
    <um-alert-dialog open>
      <um-alert-dialog-header>
        <um-alert-dialog-icon status="danger">!</um-alert-dialog-icon>
        <um-alert-dialog-heading>Remove this draft?</um-alert-dialog-heading>
      </um-alert-dialog-header>
      <um-alert-dialog-body>Removing a draft permanently deletes its content.</um-alert-dialog-body>
      <um-alert-dialog-footer>
        <um-button variant="light">Keep draft</um-button>
        <um-button color="danger">Remove draft</um-button>
      </um-alert-dialog-footer>
    </um-alert-dialog>`,
} satisfies Scene
