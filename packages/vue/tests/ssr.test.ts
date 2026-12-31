// @vitest-environment node
import { createSSRApp, h } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { describe, expect, it } from 'vitest'
import {
  Accordion,
  AccordionItem,
  Alert,
  Badge,
  Button,
  Checkbox,
  Input,
  Select,
  Switch,
  Tab,
  TabList,
  TabPanel,
  Tabs,
  Textarea,
} from '../src/index.js'

async function renderHtml(render: () => ReturnType<typeof h>) {
  const app = createSSRApp({ render })
  return renderToString(app)
}

describe('Vue SSR (node environment without browser globals)', () => {
  it('runs without window or document globals', () => {
    expect(typeof window).toBe('undefined')
    expect(typeof document).toBe('undefined')
  })

  it('renders Button, Alert, and Badge to valid HTML with expected attributes', async () => {
    const html = await renderHtml(() => h('div', [
      h(Button, { color: 'primary', variant: 'solid', type: 'submit' }, () => 'Save changes'),
      h(Button, { href: '/guide', variant: 'light' }, () => 'Read guide'),
      h(Alert, { color: 'warning', title: 'Heads up', dismissible: true }, () => 'Session expires soon.'),
      h(Badge, { content: 5, color: 'danger' }, () => h('span', 'Inbox')),
    ]))

    expect(html).toContain('<button')
    expect(html).toContain('type="submit"')
    expect(html).toContain('data-color="primary"')
    expect(html).toContain('Save changes')
    expect(html).toContain('<a href="/guide"')
    expect(html).toContain('Read guide')
    expect(html).toContain('role="alert"')
    expect(html).toContain('Heads up')
    expect(html).toContain('Session expires soon.')
    expect(html).toContain('aria-label="Dismiss"')
    expect(html).toContain('class="badge"')
    expect(html).toContain('<bdi>5</bdi>')
    expect(html).toContain('Inbox')
  })

  it('renders form controls (Input, Textarea, Switch, Checkbox, Select) with accessible labels and state', async () => {
    const html = await renderHtml(() => h('form', [
      h(Input, {
        label: 'Email',
        name: 'email',
        modelValue: 'ada@example.com',
        errorMessage: 'Required field',
        required: true,
      }),
      h(Textarea, {
        label: 'Notes',
        name: 'notes',
        modelValue: 'Initial notes',
        description: 'Max 200 chars',
      }),
      h(Switch, { name: 'alerts', defaultChecked: true }, () => 'Enable alerts'),
      h(Checkbox, { name: 'terms', defaultChecked: true }, () => 'Accept terms'),
      h(Select, {
        label: 'Country',
        name: 'country',
        defaultValue: 'ua',
        options: [
          { value: 'ua', label: 'Ukraine' },
          { value: 'pl', label: 'Poland' },
        ],
      }),
    ]))

    expect(html).toContain('class="input-label"')
    expect(html).toContain('Email')
    expect(html).toContain('value="ada@example.com"')
    expect(html).toContain('aria-invalid="true"')
    expect(html).toContain('Required field')

    expect(html).toContain('class="textarea-label"')
    expect(html).toContain('Notes')
    expect(html).toContain('Max 200 chars')

    expect(html).toContain('role="switch"')
    expect(html).toContain('Enable alerts')

    expect(html).toContain('type="checkbox"')
    expect(html).toContain('Accept terms')

    expect(html).toContain('<select')
    expect(html).toContain('Country')
    expect(html).toContain('Ukraine')
    expect(html).toContain('Poland')
  })

  it('renders Tabs and Accordion with linked ARIA/details semantics', async () => {
    const html = await renderHtml(() => h('div', [
      h(Tabs, { id: 'account-tabs', variant: 'underlined' }, () => [
        h(TabList, { ariaLabel: 'Account sections' }, () => [
          h(Tab, { tabId: 'profile', selected: true }, () => 'Profile'),
          h(Tab, { tabId: 'security' }, () => 'Security'),
        ]),
        h(TabPanel, { tabId: 'profile' }, () => 'Profile content'),
        h(TabPanel, { tabId: 'security', hidden: true }, () => 'Security content'),
      ]),
      h(Accordion, { selectionMode: 'single', variant: 'bordered' }, () => [
        h(AccordionItem, { title: 'FAQ 1', defaultOpen: true }, () => 'Answer 1'),
        h(AccordionItem, { title: 'FAQ 2', disabled: true }, () => 'Answer 2'),
      ]),
    ]))

    expect(html).toContain('role="tablist"')
    expect(html).toContain('aria-label="Account sections"')
    expect(html).toContain('id="account-tabs-tab-profile"')
    expect(html).toContain('aria-controls="account-tabs-panel-profile"')
    expect(html).toContain('aria-selected="true"')
    expect(html).toContain('id="account-tabs-panel-profile"')
    expect(html).toContain('aria-labelledby="account-tabs-tab-profile"')
    expect(html).toContain('Profile content')
    expect(html).toContain('Security content')

    expect(html).toContain('<details')
    expect(html).toContain('FAQ 1')
    expect(html).toContain('Answer 1')
    expect(html).toContain('FAQ 2')
    expect(html).toContain('aria-disabled="true"')
  })
})
