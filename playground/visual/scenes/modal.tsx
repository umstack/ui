import { Button, Modal, ModalBody, ModalFooter, ModalHeader } from '@umstack/react'
import type { Scene } from '../scene'

export default {
  viewport: { width: 560, height: 320 },
  react: () => (
    <>
      The page behind the dialog.
      <Modal defaultOpen size="sm" placement="center">
        <ModalHeader>Enrolment details</ModalHeader>
        <ModalBody>Enrolment closes on Friday.</ModalBody>
        <ModalFooter><Button variant="light">Cancel</Button><Button color="primary">Confirm</Button></ModalFooter>
      </Modal>
    </>
  ),
  web: `
    The page behind the dialog.
    <um-modal open size="sm" placement="center">
      <um-modal-header>Enrolment details</um-modal-header>
      <um-modal-body>Enrolment closes on Friday.</um-modal-body>
      <um-modal-footer><um-button variant="light">Cancel</um-button><um-button color="primary">Confirm</um-button></um-modal-footer>
    </um-modal>`,
} satisfies Scene
