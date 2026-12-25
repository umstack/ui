/**
 * The umstack components each rule knows. Names must match the React, Remix and Solid exports;
 * `test/repository.test.ts` fails when one is renamed or removed.
 */

/** Buttons and links that take their name from their content. */
export const contentNamedControls = new Set(['Button', 'Link', 'ToggleButton'])

/** Fields whose label is their children. */
export const childLabelledFields = new Set(['Checkbox', 'Radio', 'Switch'])

/** Fields that take a `label` prop. */
export const propLabelledFields = new Set(['Input', 'NumberInput', 'Select', 'Slider', 'Textarea'])

/** Fields whose Remix version does not forward ARIA naming props to the native control. */
export const remixLabelOnlyFields = new Set(['Input', 'NumberInput', 'Textarea'])

/** Each dialog and the part whose element core uses as its title. */
export const dialogHeadings = new Map([
  ['AlertDialog', { component: 'AlertDialogHeading', className: 'alert-dialog-heading' }],
  ['Drawer', { component: 'DrawerHeader', className: 'drawer-header' }],
  ['Modal', { component: 'ModalHeader', className: 'modal-header' }],
])

/** Dialog parts that show content and never hold the title. */
export const dialogBodies = new Set([
  'AlertDialogBody', 'AlertDialogFooter', 'AlertDialogIcon', 'DrawerBody', 'DrawerFooter', 'ModalBody', 'ModalFooter',
])

/** Containers that render their children as they are, without adding handlers. */
export const plainContainers = new Set([
  'AlertDialogBody', 'AlertDialogFooter', 'ButtonGroup', 'Card', 'CardBody', 'CardFooter', 'CardHeader', 'Container',
  'DrawerBody', 'DrawerFooter', 'Grid', 'ModalBody', 'ModalFooter', 'Stack',
])
