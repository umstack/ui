// Every component and prop that the HeroUI codemod converts.
import {
  Avatar,
  Badge,
  Button,
  ButtonGroup,
  Card,
  CardBody,
  CardFooter,
  CardHeader,
  Checkbox,
  Chip,
  Code,
  Divider,
  Drawer,
  DrawerBody,
  DrawerContent,
  DrawerFooter,
  DrawerHeader,
  Input,
  Link,
  Modal,
  ModalBody,
  ModalContent,
  ModalFooter,
  ModalHeader,
  Progress,
  Skeleton,
  Spinner,
  Switch,
  Textarea,
  Tooltip,
  useDisclosure,
} from '@heroui/react'
import { useRef, useState } from 'react'

export function Everything({ busy, invalid }: { busy: boolean; invalid: boolean }) {
  const { isOpen, onOpen, onClose, onOpenChange } = useDisclosure()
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
        isDisabled={busy}
        isLoading={busy}
        key="save"
        onPress={save}
        radius="full"
        size="lg"
        spinnerPlacement="end"
        startContent={<span>+</span>}
        type="submit"
        variant="shadow"
      >
        Save
      </Button>
      <Button isIconOnly aria-label="Open" onPress={onOpen}>+</Button>
      <Button onPress={() => setOn(!on)}>Toggle</Button>
      <Button onClick={event => event.preventDefault()}>Click</Button>
      <ButtonGroup aria-label="Pages" color="success" fullWidth isDisabled radius="sm" size="sm" variant="flat">
        <Button>One</Button>
        <Button>Two</Button>
      </ButtonGroup>

      <Input
        autoComplete="email"
        color="secondary"
        description="We send one message."
        errorMessage="Enter an address."
        isClearable
        isInvalid={invalid}
        isRequired
        label="Email"
        labelPlacement="outside"
        name="email"
        onValueChange={setText}
        placeholder="you@example.com"
        ref={field}
        type="email"
        value={text}
        variant="bordered"
      />
      <Input label="City" isDisabled isInvalid />
      <Input aria-label="Search" isInvalid={invalid} isReadOnly onChange={event => setText(event.target.value)} onClear={() => setText('')} value={text} />
      <Textarea label="Notes" isInvalid errorMessage={'Write "something".'} defaultValue="" isClearable maxLength={200} />

      <Checkbox defaultSelected isDisabled lineThrough name="terms" value="yes">Agree</Checkbox>
      <Checkbox isIndeterminate isSelected={on} onValueChange={setOn}>All</Checkbox>
      <Switch isSelected={on} onValueChange={setOn} startContent={<span>on</span>}>Notify</Switch>
      <Switch defaultSelected onChange={event => setOn(event.target.checked)}>Sound</Switch>

      <Avatar isBordered isDisabled color="danger" name="Olena" size="sm" src="/olena.png" />
      <Badge color="danger" content="5" isInvisible={!busy} placement="bottom-right" shape="circle"><span>Inbox</span></Badge>
      <Badge content="" isDot><span>News</span></Badge>
      <Chip color="warning" isDisabled onClose={save} variant="dot">Draft</Chip>
      <Code color="primary" size="md">pnpm add</Code>
      <Divider className="gap" orientation="vertical" />
      <Link href="/help" isBlock isExternal showAnchorIcon underline="hover">Help</Link>
      <Progress isIndeterminate isStriped label="Upload" size="sm" />
      <Progress label={`${text.length} letters`} maxValue={10} minValue={0} showValueLabel value={4} valueLabel="4 of 10" />
      <Skeleton isLoaded={!busy}><p>Ready</p></Skeleton>
      <Spinner color="success" label="Loading" size="lg" variant="wave" />
      <Tooltip closeDelay={100} color="foreground" content={<b>More</b>} isDisabled={busy} placement="right-start" showArrow>
        <Button>Info</Button>
      </Tooltip>

      <Card isBlurred isFooterBlurred isHoverable fullWidth radius="lg" shadow="sm">
        <CardHeader className="head">Title</CardHeader>
        <CardBody>
          <p>Text</p>
        </CardBody>
        {busy && <CardFooter>Wait</CardFooter>}
      </Card>

      <Modal
        backdrop="blur"
        isDismissable={false}
        isKeyboardDismissDisabled
        isOpen={isOpen}
        onOpenChange={onOpenChange}
        placement="top-center"
        scrollBehavior="inside"
        size="2xl"
      >
        <ModalContent>
          <ModalHeader>Rules</ModalHeader>
          <ModalBody>
            <p>Read them.</p>
          </ModalBody>
          <ModalFooter>
            <Button onPress={onClose}>Close</Button>
          </ModalFooter>
        </ModalContent>
      </Modal>
      <Modal isOpen={on} onClose={() => setOn(false)}>
        <ModalContent>
          {() => (
            <>
              <ModalHeader>More</ModalHeader>
              <ModalBody>Text</ModalBody>
            </>
          )}
        </ModalContent>
      </Modal>
      <Drawer hideCloseButton isOpen={on} onOpenChange={setOn} placement="left" size="sm">
        <DrawerContent>
          <DrawerHeader>Filters</DrawerHeader>
          <DrawerBody>None</DrawerBody>
          <DrawerFooter>0 found</DrawerFooter>
        </DrawerContent>
      </Drawer>
    </main>
  )
}
