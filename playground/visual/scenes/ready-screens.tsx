import { Alert, Button, Checkbox, Chip, KeyValue, KeyValueItem, Progress, Stat } from '@umstack/react'
import type { Scene } from '../scene'

export default {
  react: () => (
    <div style={{ display: 'grid', gap: '1rem', maxInlineSize: '42rem' }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '0.75rem' }}>
        <Stat label="Active learners" value="1,240" trend="+8% vs prior week" direction="up" tone="primary" variant="card" />
        <Stat label="Completion rate" value="91%" trend="+2.4% this week" direction="up" tone="success" variant="card" />
      </div>
      <Alert color="success" variant="flat" title="All setup steps are complete">
        Northstar Campus workspace is ready for spring registration.
      </Alert>
      <Progress value={75} color="primary" label="3 of 4 steps completed" showValueLabel />
      <KeyValue divided>
        <KeyValueItem label="Requester">Bohdan Kovalchuk</KeyValueItem>
        <KeyValueItem label="Status"><Chip size="sm" variant="flat" color="warning">Pending</Chip></KeyValueItem>
      </KeyValue>
      <Checkbox color="success" lineThrough defaultChecked>Confirm workspace profile</Checkbox>
      <div style={{ display: 'flex', gap: '0.5rem' }}>
        <Button color="primary" size="sm">Approve</Button>
        <Button variant="bordered" size="sm">Discard changes</Button>
      </div>
    </div>
  ),
  web: `
    <div style="display:grid;gap:1rem;max-inline-size:42rem">
      <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0.75rem">
        <um-stat label="Active learners" value="1,240" trend="+8% vs prior week" direction="up" tone="primary" variant="card"></um-stat>
        <um-stat label="Completion rate" value="91%" trend="+2.4% this week" direction="up" tone="success" variant="card"></um-stat>
      </div>
      <um-alert color="success" variant="flat" title="All setup steps are complete">Northstar Campus workspace is ready for spring registration.</um-alert>
      <um-progress value="75" color="primary" label="3 of 4 steps completed" show-value-label></um-progress>
      <um-key-value divided>
        <um-key-value-item label="Requester">Bohdan Kovalchuk</um-key-value-item>
        <um-key-value-item label="Status"><um-chip size="sm" variant="flat" color="warning">Pending</um-chip></um-key-value-item>
      </um-key-value>
      <um-checkbox color="success" line-through checked>Confirm workspace profile</um-checkbox>
      <div style="display:flex;gap:0.5rem">
        <um-button color="primary" size="sm">Approve</um-button>
        <um-button variant="bordered" size="sm">Discard changes</um-button>
      </div>
    </div>`,
  angular: async () => {
    const { UmAlert, UmButton, UmCheckbox, UmChip, UmKeyValue, UmKeyValueItem, UmProgress, UmStat } = await import('@umstack/angular')
    return {
      imports: [UmAlert, UmButton, UmCheckbox, UmChip, UmKeyValue, UmKeyValueItem, UmProgress, UmStat],
      template: `
        <div style="display:grid;gap:1rem;max-inline-size:42rem">
          <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0.75rem">
            <um-stat label="Active learners" value="1,240" trend="+8% vs prior week" direction="up" tone="primary" variant="card" />
            <um-stat label="Completion rate" value="91%" trend="+2.4% this week" direction="up" tone="success" variant="card" />
          </div>
          <um-alert color="success" variant="flat" title="All setup steps are complete">Northstar Campus workspace is ready for spring registration.</um-alert>
          <um-progress [value]="75" color="primary" label="3 of 4 steps completed" [showValueLabel]="true" />
          <dl um-key-value [divided]="true">
            <div um-key-value-item label="Requester">Bohdan Kovalchuk</div>
            <div um-key-value-item label="Status"><um-chip size="sm" variant="flat" color="warning">Pending</um-chip></div>
          </dl>
          <um-checkbox color="success" [lineThrough]="true" [checked]="true">Confirm workspace profile</um-checkbox>
          <div style="display:flex;gap:0.5rem">
            <um-btn color="primary" size="sm">Approve</um-btn>
            <um-btn variant="bordered" size="sm">Discard changes</um-btn>
          </div>
        </div>`,
    }
  },
} satisfies Scene
