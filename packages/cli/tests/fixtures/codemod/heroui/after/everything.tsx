// Every component and prop that the HeroUI codemod converts.
import { Avatar, Badge, Button, ButtonGroup, Card, CardBody, CardFooter, CardHeader, Checkbox, Chip, Code, Divider, Drawer, DrawerBody, DrawerFooter, DrawerHeader, Input, Link, Modal, ModalBody, ModalFooter, ModalHeader, Progress, Skeleton, Spinner, Switch, Textarea, Tooltip, useDisclosure } from '@umstack/react'
import { useRef, useState } from 'react'

export function Everything({ busy, invalid }: { busy: boolean; invalid: boolean }) {
  const { isOpen, open: onOpen, close: onClose, toggle: onOpenChange } = useDisclosure()
  const [on, setOn] = useState(false)
  const [text, setText] = useState('')
  const field = useRef<HTMLInputElement>(null)
  const save = () => setText('saved')

  return (
    <main>
      <Button
        aria-pressed={on}
        className="save"
        color="primary"
        data-test="save"
        disableRipple
        endContent={<span>→</span>}
        fullWidth
        disabled={busy}
        loading={busy}
        key="save"
        onClick={save}
        radius="full"
        size="lg"
        spinnerPlacement="end"
        startContent={<span>+</span>}
        type="submit"
        variant="shadow"
      >
        Save
      </Button>
      <Button iconOnly aria-label="Open" onClick={onOpen}>+</Button>
      <Button onClick={() => setOn(!on)}>Toggle</Button>
      <Button onClick={event => event.preventDefault()}>Click</Button>
      <ButtonGroup aria-label="Pages" color="success" fullWidth disabled radius="sm" size="sm" variant="flat">
        <Button>One</Button>
        <Button>Two</Button>
      </ButtonGroup>

      <Input
        autoComplete="email"
        color="secondary"
        description="We send one message."
        errorMessage={invalid ? "Enter an address." : undefined}
        required
        label="Email"
        labelPlacement="outside"
        name="email"
        onValueChange={setText}
        placeholder="you@example.com"
        inputRef={field}
        type="email"
        value={text}
        variant="bordered"
      />
      <Input label="City" disabled validationState="invalid" noClear labelPlacement="inside" />
      <Input aria-label="Search" validationState={invalid ? 'invalid' : undefined} readOnly onChange={event => setText(event.target.value)} onClear={() => setText('')} value={text} />
      <Textarea label="Notes" errorMessage={'Write "something".'} defaultValue="" clearable maxLength={200} labelPlacement="inside" />

      <Checkbox defaultChecked disabled lineThrough name="terms" value="yes">Agree</Checkbox>
      <Checkbox indeterminate checked={on} onValueChange={setOn}>All</Checkbox>
      <Switch checked={on} onChange={event => setOn?.(event.currentTarget.checked)} startContent={<span>on</span>}>Notify</Switch>
      <Switch defaultChecked onChange={event => setOn(event.target.checked)}>Sound</Switch>

      <Avatar bordered disabled color="danger" name="Olena" size="sm" src="/olena.png" />
      <Badge color="danger" content="5" invisible={!busy} placement="bottom-right" shape="circle"><span>Inbox</span></Badge>
      <Badge content="" dot><span>News</span></Badge>
      <Chip color="warning" disabled onClose={save} variant="dot">Draft</Chip>
      <Code color="primary" size="md">pnpm add</Code>
      <Divider className="gap" orientation="vertical" />
      <Link href="/help" block external showAnchorIcon underline="hover">Help</Link>
      <Progress indeterminate striped label="Upload" size="sm" />
      <Progress label={`${text.length} letters`} maxValue={10} minValue={0} showValueLabel value={4} valueLabel="4 of 10" />
      <Skeleton isLoaded={!busy}><p>Ready</p></Skeleton>
      <Spinner color="success" label="Loading" size="lg" variant="wave" />
      <Tooltip closeDelay={100} color="foreground" content={<b>More</b>} isDisabled={busy} placement="right-start" showArrow>
        <Button>Info</Button>
      </Tooltip>

      <Card blurred footerBlurred hoverable fullWidth radius="lg" shadow="sm">
        <CardHeader className="head">Title</CardHeader>
        <CardBody>
          <p>Text</p>
        </CardBody>
        {busy && <CardFooter>Wait</CardFooter>}
      </Card>

      <Modal
        backdrop="blur"
        dismissable={false}
        keyboardDismissDisabled
        open={isOpen}
        onOpenChange={onOpenChange}
        placement="top-center"
        scrollBehavior="inside"
        size="2xl"
      >
          <ModalHeader>Rules</ModalHeader>
          <ModalBody>
            <p>Read them.</p>
          </ModalBody>
          <ModalFooter>
            <Button onClick={onClose}>Close</Button>
          </ModalFooter>
      </Modal>
      <Modal open={on} onOpenChange={() => setOn(false)}>
        <>
              <ModalHeader>More</ModalHeader>
              <ModalBody>Text</ModalBody>
            </>
      </Modal>
      <Drawer hideCloseButton open={on} onOpenChange={setOn} placement="left" size="sm">
          <DrawerHeader>Filters</DrawerHeader>
          <DrawerBody>None</DrawerBody>
          <DrawerFooter>0 found</DrawerFooter>
      </Drawer>
    </main>
  )
}
