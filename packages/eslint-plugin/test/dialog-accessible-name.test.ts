import plugin from '../dist/index.js'
import { file, tester } from './support.ts'

const names = 'Modal, ModalHeader, ModalBody, ModalFooter, Drawer, DrawerHeader, DrawerBody, AlertDialog, AlertDialogHeader, AlertDialogHeading, AlertDialogBody, Stack, Button'
const react = (jsx: string) => file('react', names, jsx)

tester.run('dialog-accessible-name', plugin.rules['dialog-accessible-name'], {
  valid: [
    { name: 'header', code: react(`<Modal open={open}><ModalHeader>Edit</ModalHeader><ModalBody>Text</ModalBody></Modal>`) },
    { name: 'aria-label', code: react(`<Drawer aria-label="Filters"><DrawerBody>Text</DrawerBody></Drawer>`) },
    { name: 'aria-labelledby', code: react(`<Modal aria-labelledby={titleId}><ModalBody>Text</ModalBody></Modal>`) },
    { name: 'nested header', code: react(`<Modal><form><Stack><ModalHeader>Edit</ModalHeader></Stack></form></Modal>`) },
    { name: 'header in the body', code: react(`<Modal><ModalBody><ModalHeader>Edit</ModalHeader></ModalBody></Modal>`) },
    { name: 'conditional header', code: react(`<Modal>{title && <ModalHeader>{title}</ModalHeader>}<ModalBody>Text</ModalBody></Modal>`) },
    { name: 'alert heading', code: react(`<AlertDialog><AlertDialogHeader><AlertDialogHeading>Delete?</AlertDialogHeading></AlertDialogHeader></AlertDialog>`) },
    { name: 'native heading with the shared class', code: react(`<Modal><h2 className="modal-header">Edit</h2></Modal>`) },
    { name: 'children from outside', code: react(`<Modal>{children}</Modal>`) },
    { name: 'component that may render the header', code: react(`<Modal><EditForm /></Modal>`) },
    { name: 'component in the body', code: react(`<Modal><ModalBody><EditForm /></ModalBody></Modal>`) },
    { name: 'spread props', code: react(`<Modal {...props}><ModalBody>Text</ModalBody></Modal>`) },
    { name: 'empty dialog used as a value', code: `import { Modal } from '@umstack/react'\nexport const shell = <Modal size="lg" />` },
    { name: 'Remix header', code: file('remix', names, `<Modal defaultOpen><ModalHeader>Edit</ModalHeader></Modal>`) },
  ],
  invalid: [
    { name: 'body only', code: react(`<Modal open={open}><ModalBody>{message}</ModalBody><ModalFooter><Button>OK</Button></ModalFooter></Modal>`), errors: [{ messageId: 'missing', data: { component: 'Modal', heading: 'ModalHeader' } }] },
    { name: 'plain heading', code: react(`<Drawer><h2>Filters</h2><DrawerBody>Text</DrawerBody></Drawer>`), errors: [{ messageId: 'missing', data: { component: 'Drawer', heading: 'DrawerHeader' } }] },
    { name: 'blank label', code: react(`<Modal aria-label=" "><ModalBody>Text</ModalBody></Modal>`), errors: [{ messageId: 'missing' }] },
    { name: 'alert header without a heading', code: react(`<AlertDialog><AlertDialogHeader>Delete?</AlertDialogHeader><AlertDialogBody>Text</AlertDialogBody></AlertDialog>`), errors: [{ messageId: 'alertHeader' }] },
    { name: 'header of a nested dialog', code: react(`<Modal><ModalBody>Text</ModalBody><Modal><ModalHeader>Inner</ModalHeader></Modal></Modal>`), errors: [{ messageId: 'missing', line: 3, column: 28 }] },
    { name: 'header of another dialog type', code: react(`<Drawer><ModalHeader>Filters</ModalHeader></Drawer>`), errors: [{ messageId: 'missing' }] },
    { name: 'Remix', code: file('remix', names, `<Modal defaultOpen><ModalBody>Text</ModalBody></Modal>`), errors: [{ messageId: 'missing' }] },
    { name: 'Solid', code: file('solid', names, `<Modal open={open()}><ModalBody>{text()}</ModalBody></Modal>`), errors: [{ messageId: 'missing' }] },
  ],
})
