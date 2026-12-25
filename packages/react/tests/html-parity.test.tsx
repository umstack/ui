import { StrictMode } from 'react'
import { flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'
import { htmlParityContract } from '../../core/test-support/html-parity.js'
import { Button } from '../src/button.js'
import { Badge } from '../src/badge.js'
import { Alert } from '../src/alert.js'
import { Divider } from '../src/divider.js'
import { Code } from '../src/code.js'
import { Kbd } from '../src/kbd.js'
import { Spinner } from '../src/spinner.js'
import { Progress } from '../src/progress.js'
import { Skeleton } from '../src/skeleton.js'
import { Link } from '../src/link.js'
import { Chip } from '../src/chip.js'
import { Card, CardBody } from '../src/card.js'
import { Input } from '../src/input.js'
import { Textarea } from '../src/textarea.js'
import { Select } from '../src/select.js'
import { Checkbox } from '../src/checkbox.js'
import { Switch } from '../src/switch.js'
import { Tabs, TabList, Tab, TabPanel } from '../src/tabs.js'
import { Pagination } from '../src/pagination.js'
import { Modal, ModalBody } from '../src/modal.js'
import { EmptyState } from '../src/empty-state.js'
import { Stat } from '../src/stat.js'
import { Banner } from '../src/banner.js'

function renderSlug(slug: string) {
  switch (slug) {
    case 'button': return <Button variant="solid" color="primary" size="md">Save</Button>
    case 'badge': return <Badge content="New"><span>Inbox</span></Badge>
    case 'alert': return <Alert color="warning" title="Heads up">Check settings</Alert>
    case 'divider': return <Divider />
    case 'code': return <Code>pnpm test</Code>
    case 'kbd': return <Kbd>K</Kbd>
    case 'spinner': return <Spinner label="Loading" />
    case 'progress': return <Progress value={40} label="Upload" />
    case 'skeleton': return <Skeleton />
    case 'link': return <Link href="https://example.com">Docs</Link>
    case 'chip': return <Chip color="primary">Beta</Chip>
    case 'card': return <Card><CardBody>Summary</CardBody></Card>
    case 'input': return <Input label="Email" name="email" />
    case 'textarea': return <Textarea label="Notes" name="notes" />
    case 'select': return <Select label="City" options={[{ value: 'kyiv', label: 'Kyiv' }]} />
    case 'checkbox': return <Checkbox>Accept</Checkbox>
    case 'switch': return <Switch>Alerts</Switch>
    case 'tabs': return <Tabs defaultSelectedKey="one"><TabList><Tab id="one">One</Tab><Tab id="two">Two</Tab></TabList><TabPanel id="one">First</TabPanel><TabPanel id="two">Second</TabPanel></Tabs>
    case 'pagination': return <Pagination total={5} defaultPage={1} />
    case 'modal': return <Modal><ModalBody>Dialog body</ModalBody></Modal>
    case 'empty-state': return <EmptyState title="No items" />
    case 'stat': return <Stat label="Active" value="42" />
    case 'banner': return <Banner>Maintenance tonight</Banner>
    default: throw new Error(`Unknown HTML parity slug: ${slug}`)
  }
}

htmlParityContract('react', async slug => {
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  flushSync(() => root.render(<StrictMode>{renderSlug(slug)}</StrictMode>))
  return {
    container,
    destroy: () => flushSync(() => root.unmount()),
  }
})
