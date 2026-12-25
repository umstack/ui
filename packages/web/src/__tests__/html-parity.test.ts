import '../register.js'
import { htmlParityContract } from '../../../core/test-support/html-parity.js'

const WEB_MARKUP: Record<string, string> = {
  button: `<um-button variant="solid" color="primary" size="md">Save</um-button>`,
  badge: `<um-badge content="New"><span>Inbox</span></um-badge>`,
  alert: `<um-alert color="warning" title="Heads up">Check settings</um-alert>`,
  divider: `<um-divider></um-divider>`,
  code: `<um-code>pnpm test</um-code>`,
  kbd: `<um-kbd>K</um-kbd>`,
  spinner: `<um-spinner label="Loading"></um-spinner>`,
  progress: `<um-progress value="40" label="Upload"></um-progress>`,
  skeleton: `<um-skeleton></um-skeleton>`,
  link: `<um-link href="https://example.com">Docs</um-link>`,
  chip: `<um-chip color="primary">Beta</um-chip>`,
  card: `<um-card><um-card-body>Summary</um-card-body></um-card>`,
  input: `<um-input label="Email" name="email"></um-input>`,
  textarea: `<um-textarea label="Notes" name="notes"></um-textarea>`,
  select: `<um-select label="City" options='[{"value":"kyiv","label":"Kyiv"}]'></um-select>`,
  checkbox: `<um-checkbox>Accept</um-checkbox>`,
  switch: `<um-switch>Alerts</um-switch>`,
  tabs: `<um-tabs default-selected-key="one"><um-tab-list><um-tab tab-id="one">One</um-tab><um-tab tab-id="two">Two</um-tab></um-tab-list><um-tab-panel tab-id="one">First</um-tab-panel><um-tab-panel tab-id="two">Second</um-tab-panel></um-tabs>`,
  pagination: `<um-pagination total="5" default-page="1"></um-pagination>`,
  modal: `<um-modal><um-modal-body>Dialog body</um-modal-body></um-modal>`,
  'empty-state': `<um-empty-state title="No items"></um-empty-state>`,
  stat: `<um-stat label="Active" value="42"></um-stat>`,
  banner: `<um-banner>Maintenance tonight</um-banner>`,
}

htmlParityContract('web', async slug => {
  const container = document.createElement('div')
  container.innerHTML = WEB_MARKUP[slug] ?? ''
  document.body.append(container)
  await Promise.resolve()
  await Promise.resolve()
  return {
    container,
    destroy: () => container.remove(),
  }
})
