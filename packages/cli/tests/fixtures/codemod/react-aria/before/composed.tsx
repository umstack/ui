import { Button, DialogTrigger, Input, Label, ListBox, ListBoxItem, Modal, Separator, TextField, ToggleButton } from 'react-aria-components'

export function Composed({ divider: Divider }: { divider: string }) {
  return (
    <>
      <DialogTrigger>
        <Button onPress={() => {}}>Open</Button>
        <Modal>Text</Modal>
      </DialogTrigger>
      <ToggleButton isSelected>Pin</ToggleButton>
      <ListBox><ListBoxItem>{({ isSelected }) => (isSelected ? 'Yes' : 'No')}</ListBoxItem></ListBox>
      <Separator />
      <TextField><Label>City</Label><Input /></TextField>
      {Divider}
    </>
  )
}
