import { createApp, h, nextTick } from 'vue'
import { htmlParityContract } from '../../core/test-support/html-parity.js'
import Button from '../src/Button.vue'
import Badge from '../src/Badge.vue'
import Alert from '../src/Alert.vue'
import Divider from '../src/Divider.vue'
import Code from '../src/Code.vue'
import Kbd from '../src/Kbd.vue'
import Spinner from '../src/Spinner.vue'
import Progress from '../src/Progress.vue'
import Skeleton from '../src/Skeleton.vue'
import Link from '../src/Link.vue'
import Chip from '../src/Chip.vue'
import Card from '../src/Card.vue'
import CardBody from '../src/CardBody.vue'
import Input from '../src/Input.vue'
import Textarea from '../src/Textarea.vue'
import Select from '../src/Select.vue'
import Checkbox from '../src/Checkbox.vue'
import Switch from '../src/Switch.vue'
import Tabs from '../src/Tabs.vue'
import TabList from '../src/TabList.vue'
import Tab from '../src/Tab.vue'
import TabPanel from '../src/TabPanel.vue'
import Pagination from '../src/Pagination.vue'
import Modal from '../src/Modal.vue'
import ModalBody from '../src/ModalBody.vue'
import EmptyState from '../src/EmptyState.vue'
import Stat from '../src/Stat.vue'
import Banner from '../src/Banner.vue'

function renderSlug(slug: string) {
  switch (slug) {
    case 'button': return h(Button, { variant: 'solid', color: 'primary', size: 'md' }, () => 'Save')
    case 'badge': return h(Badge, { content: 'New' }, () => h('span', 'Inbox'))
    case 'alert': return h(Alert, { color: 'warning', title: 'Heads up' }, () => 'Check settings')
    case 'divider': return h(Divider)
    case 'code': return h(Code, null, () => 'pnpm test')
    case 'kbd': return h(Kbd, null, () => 'K')
    case 'spinner': return h(Spinner, { label: 'Loading' })
    case 'progress': return h(Progress, { value: 40, label: 'Upload' })
    case 'skeleton': return h(Skeleton)
    case 'link': return h(Link, { href: 'https://example.com' }, () => 'Docs')
    case 'chip': return h(Chip, { color: 'primary' }, () => 'Beta')
    case 'card': return h(Card, null, () => h(CardBody, null, () => 'Summary'))
    case 'input': return h(Input, { label: 'Email', name: 'email' })
    case 'textarea': return h(Textarea, { label: 'Notes', name: 'notes' })
    case 'select': return h(Select, { label: 'City', options: [{ value: 'kyiv', label: 'Kyiv' }] })
    case 'checkbox': return h(Checkbox, null, () => 'Accept')
    case 'switch': return h(Switch, null, () => 'Alerts')
    case 'tabs': return h(Tabs, null, () => [
      h(TabList, null, () => [
        h(Tab, { tabId: 'one', selected: true }, () => 'One'),
        h(Tab, { tabId: 'two', selected: false }, () => 'Two'),
      ]),
      h(TabPanel, { tabId: 'one', hidden: false }, () => 'First'),
      h(TabPanel, { tabId: 'two', hidden: true }, () => 'Second'),
    ])
    case 'pagination': return h(Pagination, { total: 5, defaultPage: 1 })
    case 'modal': return h(Modal, null, () => h(ModalBody, null, () => 'Dialog body'))
    case 'empty-state': return h(EmptyState, { title: 'No items' })
    case 'stat': return h(Stat, { label: 'Active', value: '42' })
    case 'banner': return h(Banner, null, () => 'Maintenance tonight')
    default: throw new Error(`Unknown HTML parity slug: ${slug}`)
  }
}

htmlParityContract('vue', async slug => {
  const container = document.createElement('div')
  document.body.append(container)
  const app = createApp({ render: () => renderSlug(slug) })
  app.mount(container)
  await nextTick()
  return {
    container,
    destroy: () => app.unmount(),
  }
})
