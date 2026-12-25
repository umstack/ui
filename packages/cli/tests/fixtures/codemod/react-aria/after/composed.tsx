import { Button, DialogTrigger, ListBox, ListBoxItem, Modal, ToggleButton } from 'react-aria-components'
import { Divider as Separator, Input } from '@umstack/react'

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
      <Input label="City" noClear />
      {Divider}
    </>
  )
}
