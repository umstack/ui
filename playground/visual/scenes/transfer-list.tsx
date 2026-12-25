import { TransferList } from '@umstack/react'
import { Col, col, type Scene } from '../scene'

const items = [
  { value: 'anna', label: 'Anna', description: 'Group 1' },
  { value: 'bohdan', label: 'Bohdan', description: 'Group 2' },
  { value: 'clara', label: 'Clara', description: 'On leave', disabled: true },
  { value: 'diana', label: 'Diana' },
]
const json = JSON.stringify(items)

export default {
  react: () => (
    <Col>
      <TransferList label="Students" description="Mark students and move them" required reorderable items={items} defaultValue={['diana', 'bohdan']} />
      <TransferList label="Invalid" searchable={false} items={items} errorMessage="Choose at least one student" />
      <TransferList label="Disabled" searchable={false} disabled items={items} defaultValue={['anna']} />
      <div style={{ inlineSize: 280 }}>
        <TransferList label="Narrow" reorderable items={items} defaultValue={['diana']} />
      </div>
    </Col>
  ),
  web: col(
    `<um-transfer-list label="Students" description="Mark students and move them" required reorderable items='${json}' default-value='["diana","bohdan"]'></um-transfer-list>`,
    `<um-transfer-list label="Invalid" searchable="false" items='${json}' error-message="Choose at least one student"></um-transfer-list>`,
    `<um-transfer-list label="Disabled" searchable="false" disabled items='${json}' default-value='["anna"]'></um-transfer-list>`,
    `<div style="inline-size: 280px"><um-transfer-list label="Narrow" reorderable items='${json}' default-value='["diana"]'></um-transfer-list></div>`,
  ),
  // Marks one row, which also shows the enabled move button.
  steps: [{ click: '.transfer-list[data-required="true"] [data-side="available"] .transfer-list-item[data-value="anna"]' }],
} satisfies Scene
