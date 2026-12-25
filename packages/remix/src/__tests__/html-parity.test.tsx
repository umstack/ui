import { createRoot } from '@remix-run/component'
import { htmlParityContract } from '../../../core/test-support/html-parity.js'
import { Button } from '../button.js'
import { Badge } from '../badge.js'
import { Alert } from '../alert.js'
import { Divider } from '../divider.js'
import { Code } from '../code.js'
import { Kbd } from '../kbd.js'
import { Spinner } from '../spinner.js'
import { Progress } from '../progress.js'
import { Skeleton } from '../skeleton.js'
import { Link } from '../link.js'
import { Chip } from '../chip.js'
import { Card, CardBody } from '../card.js'
import { Input } from '../input.js'
import { Textarea } from '../textarea.js'
import { Select } from '../select.js'
import { Checkbox } from '../checkbox.js'
import { Switch } from '../switch.js'
import { Tabs, TabList, Tab, TabPanel } from '../tabs.js'
import { Pagination } from '../pagination.js'
import { Modal, ModalBody } from '../modal.js'
import { EmptyState } from '../empty-state.js'
import { Stat } from '../stat.js'
import { Banner } from '../banner.js'

function renderSlug(slug: string) {
  switch (slug) {
    case 'button': return <Button setup={{ variant: 'solid', color: 'primary', size: 'md' }}>Save</Button>
    case 'badge': return <Badge content="New"><span>Inbox</span></Badge>
    case 'alert': return <Alert setup={{ color: 'warning' }} title="Heads up">Check settings</Alert>
    case 'divider': return <Divider />
    case 'code': return <Code>pnpm test</Code>
    case 'kbd': return <Kbd>K</Kbd>
    case 'spinner': return <Spinner label="Loading" />
    case 'progress': return <Progress value={40} label="Upload" />
    case 'skeleton': return <Skeleton />
    case 'link': return <Link href="https://example.com">Docs</Link>
    case 'chip': return <Chip setup={{ color: 'primary' }}>Beta</Chip>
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

htmlParityContract('remix', async slug => {
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  root.render(renderSlug(slug))
  root.flush()
  return {
    container,
    destroy: () => root.dispose(),
  }
})
